import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { setAuthCookies } from "@/utilities/authCookies";
import { parseBody } from "@/utilities/validate";
import { verifyEmailSchema } from "@/schemas/auth.schema";

export async function verifyEmail(req: Request, res: Response) {
  const parsed = parseBody(verifyEmailSchema, req.body);
  if (!parsed.success) {
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  }

  const result = await authService.verifyEmail(parsed.data);
  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return res.status(200).json({
    success: true,
    data: { user: result.user, accessToken: result.accessToken, message: result.message },
  });
}
