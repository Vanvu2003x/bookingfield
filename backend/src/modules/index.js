import { Router } from "express";
import { healthRouter } from "./health/health.routes.js";
import { authRouter } from "./auth/auth.routes.js";
import { fieldsRouter } from "./fields/fields.routes.js";
import { uploadsRouter } from "./uploads/uploads.routes.js";
import { usersRouter } from "./users/users.routes.js";
import { bookingsRouter } from "./bookings/bookings.routes.js";
import { adminBookingsRouter } from "./bookings/bookings.admin.routes.js";
import { maintenancesRouter } from "./maintenances/maintenances.routes.js";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/fields", fieldsRouter);
apiRouter.use("/bookings", bookingsRouter);
apiRouter.use("/uploads", uploadsRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/admin/bookings", adminBookingsRouter);
apiRouter.use("/admin/maintenances", maintenancesRouter);
