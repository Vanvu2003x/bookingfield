import { Router } from "express";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { bookingsController } from "./bookings.controller.js";

export const bookingsRouter = Router();

bookingsRouter.use(authGuard);

bookingsRouter.get("/me", bookingsController.listMine);
bookingsRouter.get("/my", bookingsController.listMine);
bookingsRouter.post("/", bookingsController.create);
bookingsRouter.post("/:bookingId/confirm-deposit", bookingsController.confirmDeposit);
bookingsRouter.post("/:bookingId/cancel", bookingsController.cancel);
