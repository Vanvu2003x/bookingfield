const readPort = (value) => {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }

  return 5000;
};

const readString = (value, fallback) => {
  const normalized = value?.trim();
  return normalized ? normalized : fallback;
};

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: readPort(process.env.PORT),
  FRONTEND_URL: readString(process.env.FRONTEND_URL, "http://localhost:3000"),
  GOOGLE_CLIENT_ID: readString(process.env.GOOGLE_CLIENT_ID, "dev_google_client_id"),
  GOOGLE_CLIENT_SECRET: readString(process.env.GOOGLE_CLIENT_SECRET, "dev_google_client_secret"),
  GOOGLE_CALLBACK_URL: readString(
    process.env.GOOGLE_CALLBACK_URL,
    `http://localhost:${readPort(process.env.PORT)}/api/auth/oauth/google/callback`
  ),
  JWT_SECRET: readString(
    process.env.JWT_SECRET ?? process.env.JWT_ACCESS_SECRET,
    "dev_jwt_secret_change_me"
  ),
  JWT_EXPIRES_IN: readString(
    process.env.JWT_EXPIRES_IN ?? process.env.JWT_ACCESS_EXPIRES_IN,
    "7d"
  )
};
