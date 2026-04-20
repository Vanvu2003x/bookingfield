import { Router } from "express";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { requireRole } from "../../core/middleware/require-role.js";
import { maintenancesController } from "./maintenances.controller.js";

export const maintenancesRouter = Router();

maintenancesRouter.use(authGuard, requireRole("admin"));

maintenancesRouter.get("/", maintenancesController.list);
maintenancesRouter.post("/", maintenancesController.create);
maintenancesRouter.put("/:maintenanceId", maintenancesController.update);
maintenancesRouter.delete("/:maintenanceId", maintenancesController.remove);
