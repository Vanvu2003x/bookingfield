import { AppError } from "../../core/errors/app-error.js";
import { sendSuccess } from "../../core/http/http-response.js";

export const uploadImage = (req, res) => {
  if (!req.file) {
    throw new AppError("Vui long chon anh hop le de upload.", 400);
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;

  return sendSuccess(res, {
    imageUrl,
    fileName: req.file.filename
  }, 201);
};
