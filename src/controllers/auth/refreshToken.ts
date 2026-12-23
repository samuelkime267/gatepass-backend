import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { setAuthCookies } from "@/utilities/authCookies";
import { parseBody } from "@/utilities/validate";
import { refreshTokenSchema } from "@/schemas/auth.schema";

export async function refreshToken(req: Request, res: Response) {
  const parsed = parseBody(refreshTokenSchema, req.body ?? {});
  const token = parsed.success ? parsed.data.refreshToken : undefined;
  const cookieToken =
    typeof req.cookies?.refreshToken === "string" ? req.cookies.refreshToken : undefined;
  const refreshTokenValue = token || cookieToken;
  if (!refreshTokenValue) {
    return res
      .status(400)
      .json({ status: "error", message: "Refresh token is required", data: null });
  }

  const result = await authService.refresh({ refreshToken: refreshTokenValue });
  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return res.status(200).json({
    status: "success",
    message: "Token refreshed",
    data: { user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken },
  });
}
