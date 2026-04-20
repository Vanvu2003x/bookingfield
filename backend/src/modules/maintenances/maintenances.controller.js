import { sendSuccess } from "../../core/http/http-response.js";
import { maintenancesService } from "./maintenances.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

export const maintenancesController = {
  list: asyncHandler(async (req, res) => {
    const data = await maintenancesService.listMaintenances({
      fieldId: req.query.fieldId,
      date: req.query.date
    });
    return sendSuccess(res, data);
  }),

  create: asyncHandler(async (req, res) => {
    const data = await maintenancesService.createMaintenance(req.body ?? {}, req.auth);
    return sendSuccess(res, data, 201);
  }),

  update: asyncHandler(async (req, res) => {
    const data = await maintenancesService.updateMaintenance(req.params.maintenanceId, req.body ?? {});
    return sendSuccess(res, data);
  }),

  remove: asyncHandler(async (req, res) => {
    const data = await maintenancesService.deleteMaintenance(req.params.maintenanceId);
    return sendSuccess(res, data);
  })
};
