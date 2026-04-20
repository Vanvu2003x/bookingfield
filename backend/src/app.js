import express from "express";
import cors from "cors";
import fs from "node:fs";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./core/middleware/error-handler.js";
import { apiRouter } from "./modules/index.js";

export const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true
    })
  );

  fs.mkdirSync("uploads", { recursive: true });

  app.use(express.json());
  app.use("/uploads", express.static("uploads"));
  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
