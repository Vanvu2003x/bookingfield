import { sendSuccess } from "../../core/http/http-response.js";
import { authService } from "./auth.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

export const authController = {
  register: asyncHandler(async (req, res) => {
    const payload = await authService.register(req.body ?? {});
    return sendSuccess(res, payload, 201);
  }),

  login: asyncHandler(async (req, res) => {
    const payload = await authService.login(req.body ?? {});
    return sendSuccess(res, payload);
  }),

  mockLogin: asyncHandler(async (req, res) => {
    const payload = await authService.mockLogin(req.body ?? {});
    return sendSuccess(res, payload);
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.auth);
    return sendSuccess(res, user);
  }),

  updateProfile: asyncHandler(async (req, res) => {
    const payload = await authService.updateProfile({
      jwtPayload: req.auth,
      ...(req.body ?? {})
    });
    return sendSuccess(res, payload);
  }),

  logout: asyncHandler(async (_req, res) => {
    return sendSuccess(res, authService.logout());
  }),

  forgotPassword: asyncHandler(async (req, res) => {
    const payload = await authService.forgotPassword(req.body ?? {});
    return sendSuccess(res, payload);
  }),

  resetPassword: asyncHandler(async (req, res) => {
    const payload = await authService.resetPassword(req.body ?? {});
    return sendSuccess(res, payload);
  }),

  changePassword: asyncHandler(async (req, res) => {
    const payload = await authService.changePassword({
      jwtPayload: req.auth,
      ...(req.body ?? {})
    });
    return sendSuccess(res, payload);
  }),

  oauthGoogleStart: asyncHandler(async (req, res) => {
    const redirect = String(req.query.redirect ?? "");
    const authUrl = authService.buildGoogleAuthorizeUrl(redirect);
    return res.redirect(authUrl);
  }),

  oauthGoogleCallback: asyncHandler(async (req, res) => {
    try {
      if (req.query.error) {
        throw new Error(`Google OAuth error: ${String(req.query.error)}`);
      }

      const code = String(req.query.code ?? "");
      const state = String(req.query.state ?? "");
      const redirect = authService.parseOAuthStateRedirect(state);
      const googleProfile = await authService.fetchGoogleProfileByCode(code);
      const payload = await authService.loginWithGoogleProfile(googleProfile);
      return res.redirect(authService.buildOAuthSuccessRedirect(payload.accessToken, redirect));
    } catch (error) {
      const message = error instanceof Error ? error.message : "OAuth login failed.";
      return res.redirect(authService.buildOAuthErrorRedirect(message));
    }
  })
};
