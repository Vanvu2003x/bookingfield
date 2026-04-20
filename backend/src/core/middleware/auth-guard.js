import { AppError } from "../errors/app-error.js";
import { verifyAccessToken } from "../auth/jwt.js";

const getBearerToken = (authorizationHeader) => {
  if (!authorizationHeader) {
    throw new AppError("Access token is required.", 401);
  }

  const [scheme, token] = authorizationHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new AppError("Invalid authorization header.", 401);
  }

  return token;
};

export const authGuard = (req, _res, next) => {
  const token = getBearerToken(req.headers.authorization);
  const payload = verifyAccessToken(token);
  req.auth = payload;
  next();
};
