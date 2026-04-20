import { authRepository } from "../auth/auth.repository.js";
import { AppError } from "../../core/errors/app-error.js";
import { sendSuccess } from "../../core/http/http-response.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

const toSafeUser = (user) => {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
};

const parseAuthUserId = (authPayload) => {
  const userId = Number(authPayload?.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError("Unauthorized.", 401);
  }
  return userId;
};

export const usersController = {
  listUsers: asyncHandler(async (_req, res) => {
    const allUsers = await authRepository.findAllUsers();
    const safeUsers = allUsers.map(toSafeUser);
    return sendSuccess(res, safeUsers);
  }),

  updateUserRole: asyncHandler(async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const { roleName } = req.body;
    const authUserId = parseAuthUserId(req.auth);

    if (!["user", "admin"].includes(roleName)) {
      throw new AppError("Invalid role.", 400);
    }

    if (userId === authUserId) {
      throw new AppError("Cannot change your own role.", 400);
    }

    const updatedUser = await authRepository.updateUserRole(userId, roleName);
    if (!updatedUser) {
      throw new AppError("User not found.", 404);
    }

    return sendSuccess(res, toSafeUser(updatedUser));
  }),

  deleteUser: asyncHandler(async (req, res) => {
    const userId = parseInt(req.params.id, 10);
    const authUserId = parseAuthUserId(req.auth);

    if (userId === authUserId) {
      throw new AppError("Cannot delete your own account.", 400);
    }

    const success = await authRepository.deleteUser(userId);
    if (!success) {
      throw new AppError("User not found.", 404);
    }

    return sendSuccess(res, { message: "User deleted." });
  })
};
