import { Router } from "express";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { requireRole } from "../../core/middleware/require-role.js";
import { bookingsController } from "./bookings.controller.js";

export const adminBookingsRouter = Router();

adminBookingsRouter.use(authGuard, requireRole("admin"));
adminBookingsRouter.get("/", bookingsController.listAdmin);
adminBookingsRouter.put("/:bookingId/status", bookingsController.updateAdminStatus);
