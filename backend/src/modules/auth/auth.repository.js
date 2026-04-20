import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users } from "../../db/schema.js";

const passwordResetTokens = new Map();

const normalizeEmail = (email) => email.trim().toLowerCase();
const envOrDefault = (key, fallback) => {
  const value = process.env[key];
  return value && value.trim() ? value.trim() : fallback;
};

const toIso = (value) => {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return String(value);
};

const mapUser = (record) => {
  if (!record) {
    return null;
  }

  return {
    id: Number(record.id),
    fullName: record.fullName,
    email: record.email,
    passwordHash: record.passwordHash ?? null,
    roleName: record.roleName,
    provider: record.provider,
    createdAt: toIso(record.createdAt),
    updatedAt: toIso(record.updatedAt)
  };
};

const findById = async (userId) => {
  const [record] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return mapUser(record);
};

export const ensureDefaultAdmin = async () => {
  const defaultAdminEmail = envOrDefault("DEFAULT_ADMIN_EMAIL", "admin@sanphui.vn");
  const defaultAdminPassword = envOrDefault("DEFAULT_ADMIN_PASSWORD", "Admin@123456");
  const defaultAdminName = envOrDefault("DEFAULT_ADMIN_NAME", "System Admin");

  const existingUser = await authRepository.findUserByEmail(defaultAdminEmail);
  if (existingUser) {
    return existingUser;
  }

  return authRepository.createUser({
    fullName: defaultAdminName,
    email: defaultAdminEmail,
    passwordHash: bcrypt.hashSync(defaultAdminPassword, 10),
    roleName: "admin",
    provider: "password"
  });
};

export const authRepository = {
  normalizeEmail,

  async createUser(input) {
    const [created] = await db
      .insert(users)
      .values({
        fullName: input.fullName.trim(),
        email: normalizeEmail(input.email),
        passwordHash: input.passwordHash ?? null,
        roleName: input.roleName ?? "user",
        provider: input.provider ?? "password"
      })
      .$returningId();

    return findById(Number(created.id));
  },

  async findUserByEmail(email) {
    const normalized = normalizeEmail(email);
    const [record] = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
    return mapUser(record);
  },

  async findUserById(userId) {
    return findById(userId);
  },

  async findAllUsers() {
    const records = await db.select().from(users);
    return records.map(mapUser);
  },

  async deleteUser(userId) {
    const user = await findById(userId);
    if (!user) {
      return false;
    }

    await db.delete(users).where(eq(users.id, userId));
    this.removeUserResetTokens(userId);
    return true;
  },

  async updatePassword(userId, passwordHash) {
    await db
      .update(users)
      .set({
        passwordHash,
        provider: "password"
      })
      .where(eq(users.id, userId));

    return findById(userId);
  },

  async updateUserRole(userId, roleName) {
    await db
      .update(users)
      .set({
        roleName
      })
      .where(eq(users.id, userId));

    return findById(userId);
  },

  async updateUserProfile(userId, { fullName }) {
    await db
      .update(users)
      .set({
        fullName: fullName.trim()
      })
      .where(eq(users.id, userId));

    return findById(userId);
  },

  savePasswordResetToken({ userId, token, expiresAt }) {
    passwordResetTokens.set(token, { userId, expiresAt });
  },

  findPasswordResetToken(token) {
    return passwordResetTokens.get(token) ?? null;
  },

  removePasswordResetToken(token) {
    passwordResetTokens.delete(token);
  },

  removeUserResetTokens(userId) {
    for (const [token, session] of passwordResetTokens.entries()) {
      if (session.userId === userId) {
        passwordResetTokens.delete(token);
      }
    }
  }
};

await ensureDefaultAdmin();
