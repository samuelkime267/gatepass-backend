import type { Response } from "express";
import { env } from "@/config";

function cookieOptions() {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
  };
}

export function setAuthCookies(
  res: Response,
  tokens: { accessToken: string; refreshToken: string },
) {
  res.cookie("accessToken", tokens.accessToken, { ...cookieOptions(), maxAge: 15 * 60 * 1000 });
  res.cookie("refreshToken", tokens.refreshToken, {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie("accessToken", { ...cookieOptions() });
  res.clearCookie("refreshToken", { ...cookieOptions() });
}
