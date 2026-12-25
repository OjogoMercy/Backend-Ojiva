import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export const verifyToken = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    throw new AppError("No token provided", 401);
  }

  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }
  if (typeof payload === "string" || typeof payload.userId !== "string") {
    throw new AppError("Invalid or expired token", 401);
  }

  req.user = { userId: payload.userId };
  next();
};

/** The signed-in user's id, for handlers mounted behind verifyToken. */
export const userIdOf = (req: Request): string => {
  if (!req.user) throw new AppError("Unauthorized", 401);
  return req.user.userId;
};
