import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";

const toClientError = (err: unknown): { status: number; message: string } => {
  if (err instanceof AppError) {
    return { status: err.statusCode, message: err.message };
  }
  if (err instanceof ZodError) {
    const messages = [...new Set(err.issues.map((issue) => issue.message))];
    return { status: 400, message: messages.join(", ") };
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return { status: 409, message: "Record already exists" };
    if (err.code === "P2025") return { status: 404, message: "Record not found" };
  }
  // Body parser errors (bad JSON, payload too large) carry a 4xx status.
  const status = (err as { status?: number } | null)?.status;
  if (status && status >= 400 && status < 500) {
    return { status, message: "Invalid request body" };
  }
  return { status: 500, message: "Something went wrong" };
};

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) return next(err);

  const { status, message } = toClientError(err);
  // Details stay in the server log and are never sent to the client.
  if (status >= 500) console.error(`${req.method} ${req.path} failed:`, err);

  return res.status(status).json({ status: "error", message });
};

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({ status: "error", message: "Route not found" });
};
