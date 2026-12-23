import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { setAuthCookies } from "@/utilities/authCookies";
import { parseBody } from "@/utilities/validate";
import { loginSchema } from "@/schemas/auth.schema";

export async function login(req: Request, res: Response) {
  const parsed = parseBody(loginSchema, req.body);
  if (!parsed.success) {
    return res.status(400).json({ status: "error", message: parsed.message, data: null });
  }

  const result = await authService.login(parsed.data);
  if (!("accessToken" in result)) {
    return res.status(403).json({
      status: "error",
      message: result.message,
      data: { user: result.user, requiresEmailVerification: true },
    });
  }

  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return res.status(200).json({
    status: "success",
    message: "Login successful",
    data: { user: result.user, accessToken: result.accessToken, refreshToken: result.refreshToken },
  });
}
