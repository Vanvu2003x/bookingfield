import { Router } from "express";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { requireRole } from "../../core/middleware/require-role.js";
import { fieldsController } from "./fields.controller.js";

export const fieldsRouter = Router();

fieldsRouter.get("/", fieldsController.list);
fieldsRouter.get("/:fieldId/slots", fieldsController.slots);
fieldsRouter.post("/", authGuard, requireRole("admin"), fieldsController.create);
fieldsRouter.put("/:fieldId", authGuard, requireRole("admin"), fieldsController.update);
fieldsRouter.delete("/:fieldId", authGuard, requireRole("admin"), fieldsController.remove);
