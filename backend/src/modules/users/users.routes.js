import { Router } from "express";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { requireRole } from "../../core/middleware/require-role.js";
import { usersController } from "./users.controller.js";

export const usersRouter = Router();

usersRouter.use(authGuard, requireRole("admin"));

usersRouter.get("/", usersController.listUsers);
usersRouter.put("/:id/role", usersController.updateUserRole);
usersRouter.delete("/:id", usersController.deleteUser);
