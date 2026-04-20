import { AppError } from "../errors/app-error.js";
import { sendError } from "../http/http-response.js";

export const notFoundHandler = (_req, res) => {
  return sendError(res, "Route not found", 404);
};

export const errorHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    return sendError(res, error.message, error.statusCode);
  }

  if (error instanceof SyntaxError) {
    return sendError(res, "Malformed JSON payload.", 400);
  }

  console.error(error);
  return sendError(res, "Internal server error", 500);
};
