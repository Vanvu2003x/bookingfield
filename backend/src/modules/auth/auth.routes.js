import { Router } from "express";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { authController } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.post("/mock-login", authController.mockLogin);
authRouter.get("/me", authGuard, authController.me);
authRouter.put("/profile", authGuard, authController.updateProfile);
authRouter.post("/logout", authController.logout);
authRouter.post("/forgot-password", authController.forgotPassword);
authRouter.post("/reset-password", authController.resetPassword);
authRouter.post("/change-password", authGuard, authController.changePassword);

authRouter.get("/oauth/google/start", authController.oauthGoogleStart);
authRouter.get("/oauth/google/callback", authController.oauthGoogleCallback);
