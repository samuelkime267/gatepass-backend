import express, { type Express, type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "@/config/index";
import { v1Router } from "@/routes/v1";
import { webhookRoutes } from "@/routes/webhook.routes";
import { docsRoutes } from "@/routes/docs.routes";
import { errorHandler } from "@/middleware/errorHandler";
import { passport } from "@/config/passport";
import { globalRateLimiter } from "@/middleware/rateLimit";
import { requestId } from "@/middleware/requestId";

const app: Express = express();

app.use(requestId);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(globalRateLimiter);
app.use(
  express.json({
    verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
      req.rawBody = Buffer.from(buf);
    },
  }),
);
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    message: "Server is healthy",
    data: {
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    },
  });
});

app.use("/docs", docsRoutes);

// Canonical versioned API
app.use("/api/v1", v1Router);

// Unversioned webhook endpoint (pinned for provider retries)
app.use("/api/webhooks", webhookRoutes);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: { message: "Route not found" } });
});

app.use(errorHandler);

export { app };
