import { env } from "../../config/env.js";

export const healthService = {
  getStatus() {
    return {
      status: "ok",
      env: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    };
  }
};
