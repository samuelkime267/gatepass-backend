import type { Request, Response, NextFunction } from "express";
import { logger } from "../utilities/logger";

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  const statusCode = err?.statusCode || err?.status || 500;
  const message =
    typeof err?.message === "string" && err.message.trim().length > 0
      ? err.message
      : "Internal Server Error";

  logger.error(
    {
      err,
      method: req.method,
      url: req.originalUrl,
    },
    "Request failed"
  );

  res.status(typeof statusCode === "number" ? statusCode : 500).json({
    status: "error",
    message,
    data: null,
  });
}
