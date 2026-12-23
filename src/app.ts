import express, { type Express, type Request, type Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { env } from "@/config/index";
import { authRoutes } from "@/routes/auth.routes";
import { docsRoutes } from "@/routes/docs.routes";
import { errorHandler } from "@/middleware/errorHandler";
import { passport } from "@/config/passport";
import { globalRateLimiter } from "@/middleware/rateLimit";

const app: Express = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  }),
);
app.use(globalRateLimiter);
app.use(express.json());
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
app.use("/auth", authRoutes);

app.use(errorHandler);

export { app };
