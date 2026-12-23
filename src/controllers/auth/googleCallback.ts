import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { env } from "@/config";
import { setAuthCookies } from "@/utilities/authCookies";

type GoogleProfile = { email?: string; name?: string; googleId?: string };

export async function googleCallback(req: Request, res: Response) {
  const googleUser = req.user as GoogleProfile | undefined;
  if (!googleUser?.email || !googleUser?.googleId) {
    return res
      .status(401)
      .json({ status: "error", message: "Google authentication failed", data: null });
  }

  const result = await authService.handleGoogleUser({
    email: googleUser.email,
    name: googleUser.name,
    googleId: googleUser.googleId,
  });

  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });

  const redirectUrl = new URL("/auth/callback", env.FRONTEND_URL);
  redirectUrl.searchParams.set("accessToken", result.accessToken);
  redirectUrl.searchParams.set("refreshToken", result.refreshToken);
  return res.redirect(redirectUrl.toString());
}
