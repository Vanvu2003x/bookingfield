import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { Router } from "express";
import { AppError } from "../../core/errors/app-error.js";
import { authGuard } from "../../core/middleware/auth-guard.js";
import { requireRole } from "../../core/middleware/require-role.js";
import { uploadImage } from "./uploads.controller.js";

const uploadsRouter = Router();

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, "uploads");
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = ext && ext.length <= 5 ? ext : ".jpg";
    const fileName = `${Date.now()}-${crypto.randomUUID()}${safeExt}`;
    cb(null, fileName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      cb(new AppError("Chi ho tro anh JPG, PNG, WEBP hoac GIF.", 400));
      return;
    }

    cb(null, true);
  }
});

const singleImageUpload = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(new AppError("Anh vuot qua gioi han 5MB.", 400));
        return;
      }

      next(new AppError("Upload anh that bai.", 400));
      return;
    }

    next(error);
  });
};

uploadsRouter.post("/image", authGuard, requireRole("admin"), singleImageUpload, uploadImage);

export { uploadsRouter };
