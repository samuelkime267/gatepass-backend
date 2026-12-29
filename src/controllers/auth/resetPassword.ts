import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { clearAuthCookies } from "@/utilities/authCookies";
import { parseBody } from "@/utilities/validate";
import { resetPasswordSchema } from "@/schemas/auth.schema";

export async function resetPassword(req: Request, res: Response) {
  const parsed = parseBody(resetPasswordSchema, req.body);
  if (!parsed.success) {
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  }

  const result = await authService.resetPassword(parsed.data);
  clearAuthCookies(res);
  return res.status(200).json({ success: true, data: { message: result.message } });
}
