import { AppError } from "../errors/app-error.js";

export const requireRole = (...allowedRoles) => {
  return (req, _res, next) => {
    const roleName = req.auth?.roleName;

    if (!roleName) {
      throw new AppError("Unauthorized.", 401);
    }

    if (!allowedRoles.includes(roleName)) {
      throw new AppError("Forbidden.", 403);
    }

    next();
  };
};
