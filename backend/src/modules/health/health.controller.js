import { sendSuccess } from "../../core/http/http-response.js";
import { healthService } from "./health.service.js";

export const healthController = {
  getHealth(_req, res) {
    return sendSuccess(res, healthService.getStatus());
  }
};
