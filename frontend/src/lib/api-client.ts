"use client";

import { getAccessToken } from "./client-auth";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

type ApiResponse<T> = {
  success: boolean;
  data: T;
  error: null | {
    message: string;
    details?: unknown;
  };
};

export const apiFetch = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const token = getAccessToken();
  const headers = new Headers(init?.headers);
  const isFormData = init?.body instanceof FormData;

  if (!isFormData) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.error?.message ?? "API request failed");
  }

  return payload.data;
};

export const backendAuthUrl = (path: string) => `${API_BASE}${path}`;
