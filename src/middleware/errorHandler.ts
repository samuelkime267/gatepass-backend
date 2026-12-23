import type { Request, Response, NextFunction } from "express";
import { logger } from "@/utilities/logger";

type ErrorWithStatus = {
  statusCode?: number;
  status?: number;
  message?: string;
};

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const error = (err ?? {}) as ErrorWithStatus;
  const statusCode = error.statusCode || error.status || 500;
  const message =
    typeof error.message === "string" && error.message.trim().length > 0
      ? error.message
      : "Internal Server Error";

  logger.error(
    {
      err,
      method: req.method,
      url: req.originalUrl,
    },
    "Request failed",
  );

  res.status(typeof statusCode === "number" ? statusCode : 500).json({
    status: "error",
    message,
    data: null,
  });
}
