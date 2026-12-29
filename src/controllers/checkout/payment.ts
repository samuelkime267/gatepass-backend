import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { paymentInitSchema } from "@/schemas/checkout.schema";
import { initializeOrderPayment } from "@/services/checkout";

export async function initializePaymentController(req: Request, res: Response) {
  const parsed = parseBody(paymentInitSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const idempotencyKey = req.header("Idempotency-Key") ?? req.header("idempotency-key") ?? "";
  const result = await initializeOrderPayment(parsed.data, idempotencyKey);
  return res.status(200).json({ success: true, data: result });
}
