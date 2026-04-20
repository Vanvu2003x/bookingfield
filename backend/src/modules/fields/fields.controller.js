import { sendSuccess } from "../../core/http/http-response.js";
import { fieldsService } from "./fields.service.js";
import { fieldSlotsService } from "./field-slots.service.js";

const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

export const fieldsController = {
  list: asyncHandler(async (_req, res) => {
    return sendSuccess(res, await fieldsService.listFields());
  }),

  slots: asyncHandler(async (req, res) => {
    const data = await fieldSlotsService.listSlots(req.params.fieldId, req.query.date);
    return sendSuccess(res, data);
  }),

  create: asyncHandler(async (req, res) => {
    const field = await fieldsService.createField(req.body ?? {});
    return sendSuccess(res, field, 201);
  }),

  update: asyncHandler(async (req, res) => {
    const field = await fieldsService.updateField(req.params.fieldId, req.body ?? {});
    return sendSuccess(res, field);
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await fieldsService.deleteField(req.params.fieldId);
    return sendSuccess(res, result);
  })
};
