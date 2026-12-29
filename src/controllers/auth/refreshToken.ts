import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { setAuthCookies } from "@/utilities/authCookies";

export async function refreshToken(req: Request, res: Response) {
  const refreshTokenValue =
    typeof req.cookies?.refreshToken === "string" ? req.cookies.refreshToken : undefined;
  if (!refreshTokenValue) {
    return res
      .status(400)
      .json({ success: false, error: { message: "Refresh token cookie is required" } });
  }

  const result = await authService.refresh({ refreshToken: refreshTokenValue });
  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return res
    .status(200)
    .json({ success: true, data: { user: result.user, accessToken: result.accessToken } });
}
