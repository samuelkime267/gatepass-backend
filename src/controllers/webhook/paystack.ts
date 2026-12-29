import type { Request, Response } from "express";
import { handlePaystackWebhook } from "@/services/payment/paystackWebhook";

export async function paystackWebhookController(req: Request, res: Response) {
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!rawBody) {
    return res.status(400).json({ success: false, error: { message: "Missing raw body" } });
  }
  const signature = req.header("x-paystack-signature");
  const result = await handlePaystackWebhook(rawBody, signature);
  return res.status(200).json({ success: true, data: result });
}
