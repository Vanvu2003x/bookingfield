"use client";

import { notification } from "antd";

const baseOptions = {
  placement: "topRight" as const,
  duration: 3.8,
  className: "sanphui-toast"
};

const open = (
  type: "success" | "error" | "warning" | "info",
  message: string,
  description?: string
) => {
  notification[type]({
    ...baseOptions,
    message,
    description
  });
};

export const toast = {
  success(message: string, description?: string) {
    open("success", message, description);
  },
  error(message: string, description?: string) {
    open("error", message, description);
  },
  warning(message: string, description?: string) {
    open("warning", message, description);
  },
  info(message: string, description?: string) {
    open("info", message, description);
  }
};
