import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { checkoutOtpRequestSchema, checkoutOtpVerifySchema } from "@/schemas/checkout.schema";
import { requestCheckoutOtp, verifyCheckoutOtp } from "@/services/checkout";

export async function requestCheckoutOtpController(req: Request, res: Response) {
  const parsed = parseBody(checkoutOtpRequestSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const result = await requestCheckoutOtp(parsed.data.email);
  return res.status(200).json({ success: true, data: { message: result.message } });
}

export async function verifyCheckoutOtpController(req: Request, res: Response) {
  const parsed = parseBody(checkoutOtpVerifySchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const result = await verifyCheckoutOtp(parsed.data.email, parsed.data.otp);
  return res.status(200).json({ success: true, data: result });
}
