import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { env } from "../../config/env.js";
import { AppError } from "../../core/errors/app-error.js";
import { signAccessToken } from "../../core/auth/jwt.js";
import { authRepository } from "./auth.repository.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
const RESET_TOKEN_LIFETIME_MS = 15 * 60 * 1000;
const ALLOWED_ROLES = new Set(["user", "admin"]);
const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

const validateEmail = (email) => {
  if (!email || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError("Email is invalid.", 400);
  }
};

const validatePassword = (password) => {
  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    throw new AppError("Password must be at least 8 characters.", 400);
  }
};

const validateName = (fullName) => {
  if (!fullName || fullName.trim().length < 2) {
    throw new AppError("Full name must be at least 2 characters.", 400);
  }
};

const toPublicUser = (user) => {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    roleName: user.roleName
  };
};

const createAuthPayload = (user) => {
  const accessToken = signAccessToken({
    sub: String(user.id),
    email: user.email,
    roleName: user.roleName
  });

  return {
    accessToken,
    user: toPublicUser(user)
  };
};

const getUserByTokenSubject = async (subject) => {
  const userId = Number(subject);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError("Invalid access token payload.", 401);
  }

  const user = await authRepository.findUserById(userId);
  if (!user) {
    throw new AppError("User not found.", 404);
  }

  return user;
};

export const authService = {
  async register({ fullName, email, password }) {
    validateName(fullName);
    validateEmail(email);
    validatePassword(password);

    const existingUser = await authRepository.findUserByEmail(email);
    if (existingUser) {
      throw new AppError("Email already registered.", 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await authRepository.createUser({
      fullName,
      email,
      passwordHash,
      roleName: "user",
      provider: "password"
    });

    return createAuthPayload(createdUser);
  },

  async login({ email, password }) {
    validateEmail(email);
    validatePassword(password);

    const user = await authRepository.findUserByEmail(email);
    if (!user) {
      throw new AppError("Invalid email or password.", 401);
    }

    if (!user.passwordHash) {
      throw new AppError("This account uses OAuth. Please sign in with Google.", 400);
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password.", 401);
    }

    return createAuthPayload(user);
  },

  async getCurrentUser(jwtPayload) {
    const user = await getUserByTokenSubject(jwtPayload.sub);
    return toPublicUser(user);
  },

  async updateProfile({ jwtPayload, fullName }) {
    validateName(fullName);

    const user = await getUserByTokenSubject(jwtPayload.sub);
    const updatedUser = await authRepository.updateUserProfile(user.id, { fullName });
    if (!updatedUser) {
      throw new AppError("User not found.", 404);
    }

    return toPublicUser(updatedUser);
  },

  logout() {
    return { message: "Logged out." };
  },

  async forgotPassword({ email }) {
    validateEmail(email);
    const user = await authRepository.findUserByEmail(email);

    if (!user) {
      return {
        message: "If this email exists, a reset token has been generated.",
        resetToken: null,
        expiresAt: null
      };
    }

    const resetToken = randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_LIFETIME_MS).toISOString();

    authRepository.removeUserResetTokens(user.id);
    authRepository.savePasswordResetToken({
      userId: user.id,
      token: resetToken,
      expiresAt
    });

    return {
      message: "Reset token generated. Use it to reset your password.",
      resetToken,
      expiresAt
    };
  },

  async resetPassword({ email, resetToken, newPassword }) {
    validateEmail(email);
    validatePassword(newPassword);

    if (!resetToken || resetToken.length < 20) {
      throw new AppError("Reset token is invalid.", 400);
    }

    const session = authRepository.findPasswordResetToken(resetToken);
    if (!session) {
      throw new AppError("Reset token not found.", 400);
    }

    if (new Date(session.expiresAt).getTime() < Date.now()) {
      authRepository.removePasswordResetToken(resetToken);
      throw new AppError("Reset token has expired.", 400);
    }

    const user = await authRepository.findUserById(session.userId);
    if (!user || authRepository.normalizeEmail(email) !== user.email) {
      throw new AppError("Reset token does not match this account.", 400);
    }

    const nextPasswordHash = await bcrypt.hash(newPassword, 10);
    await authRepository.updatePassword(user.id, nextPasswordHash);
    authRepository.removePasswordResetToken(resetToken);

    return { message: "Password reset successfully." };
  },

  async changePassword({ jwtPayload, currentPassword, newPassword }) {
    validatePassword(currentPassword);
    validatePassword(newPassword);

    if (currentPassword === newPassword) {
      throw new AppError("New password must be different.", 400);
    }

    const user = await getUserByTokenSubject(jwtPayload.sub);
    if (!user.passwordHash) {
      throw new AppError("Password change is not available for OAuth-only accounts.", 400);
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Current password is incorrect.", 401);
    }

    const nextPasswordHash = await bcrypt.hash(newPassword, 10);
    await authRepository.updatePassword(user.id, nextPasswordHash);
    authRepository.removeUserResetTokens(user.id);

    return { message: "Password changed successfully." };
  },

  async loginWithGoogleProfile({ email, fullName }) {
    validateEmail(email);
    validateName(fullName);

    let user = await authRepository.findUserByEmail(email);
    if (!user) {
      user = await authRepository.createUser({
        fullName,
        email,
        passwordHash: null,
        roleName: "user",
        provider: "google"
      });
    }

    return createAuthPayload(user);
  },

  async mockLogin({ email, fullName, role }) {
    validateEmail(email);
    validateName(fullName);

    const roleName = ALLOWED_ROLES.has(role) ? role : "user";
    let user = await authRepository.findUserByEmail(email);

    if (!user) {
      user = await authRepository.createUser({
        fullName,
        email,
        passwordHash: null,
        roleName,
        provider: "mock"
      });
    } else if (user.roleName !== roleName) {
      user = (await authRepository.updateUserRole(user.id, roleName)) ?? user;
    }

    return createAuthPayload(user);
  },

  buildGoogleAuthorizeUrl(redirectUrl) {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CALLBACK_URL) {
      throw new AppError("Google OAuth is not configured on server.", 500);
    }

    const state = Buffer.from(
      JSON.stringify({
        redirect: redirectUrl || `${env.FRONTEND_URL}/auth/callback`
      }),
      "utf8"
    ).toString("base64url");

    const params = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: env.GOOGLE_CALLBACK_URL,
      response_type: "code",
      scope: "openid email profile",
      access_type: "online",
      prompt: "select_account",
      state
    });

    return `${GOOGLE_AUTH_URL}?${params.toString()}`;
  },

  parseOAuthStateRedirect(state) {
    if (!state) {
      return "";
    }

    try {
      const raw = Buffer.from(state, "base64url").toString("utf8");
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.redirect === "string" && parsed.redirect.trim()) {
        return parsed.redirect.trim();
      }
      return "";
    } catch {
      return "";
    }
  },

  async fetchGoogleProfileByCode(code) {
    if (!code) {
      throw new AppError("OAuth code is missing.", 400);
    }

    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CALLBACK_URL) {
      throw new AppError("Google OAuth is not configured on server.", 500);
    }

    const tokenBody = new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_CALLBACK_URL,
      grant_type: "authorization_code"
    });

    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: tokenBody.toString()
    });

    if (!tokenResponse.ok) {
      throw new AppError("Google token exchange failed.", 400);
    }

    const tokenPayload = await tokenResponse.json();
    const accessToken = String(tokenPayload?.access_token ?? "");
    if (!accessToken) {
      throw new AppError("Google access token is missing.", 400);
    }

    const profileResponse = await fetch(GOOGLE_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (!profileResponse.ok) {
      throw new AppError("Cannot read Google profile.", 400);
    }

    const profilePayload = await profileResponse.json();
    const email = String(profilePayload?.email ?? "");
    const fullName = String(profilePayload?.name ?? profilePayload?.given_name ?? "");

    validateEmail(email);
    validateName(fullName);

    return { email, fullName };
  },

  buildOAuthSuccessRedirect(accessToken, redirectUrl) {
    const callback = redirectUrl || `${env.FRONTEND_URL}/auth/callback`;
    return `${callback}?accessToken=${encodeURIComponent(accessToken)}`;
  },

  buildOAuthErrorRedirect(message) {
    return `${env.FRONTEND_URL}/auth/error?message=${encodeURIComponent(message)}`;
  }
};
