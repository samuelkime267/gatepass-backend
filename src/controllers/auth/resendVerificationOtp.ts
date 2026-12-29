import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { parseBody } from "@/utilities/validate";
import { resendOtpSchema } from "@/schemas/auth.schema";

export async function resendVerificationOtp(req: Request, res: Response) {
  const parsed = parseBody(resendOtpSchema, req.body);
  if (!parsed.success) {
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  }

  const result = await authService.resendVerificationOtp(parsed.data);
  return res.status(200).json({ success: true, data: { message: result.message } });
}
