import { rateLimit } from "express-rate-limit";
import type { Request, Response } from "express";

function rateLimitHandler(_req: Request, res: Response) {
  res
    .status(429)
    .json({ success: false, error: { message: "Too many requests. Please try again later." } });
}

// General limiter for all endpoints
export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: rateLimitHandler,
});

// OTP: 1 request per 60 seconds (cooldown), then max 5 requests per 15 minutes
export const otpCooldownLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 1,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: { message: "Please wait 60 seconds before requesting a new OTP." },
    });
  },
});

export const otpBurstLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: { message: "Too many OTP attempts. Please try again after 15 minutes." },
    });
  },
});

// Password reset: 1 request per 60 seconds (cooldown), then max 3 requests per 1 hour
export const passwordResetCooldownLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 1,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: { message: "Please wait 60 seconds before requesting another password reset." },
    });
  },
});

export const passwordResetBurstLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: { message: "Too many password reset attempts. Please try again after 1 hour." },
    });
  },
});
