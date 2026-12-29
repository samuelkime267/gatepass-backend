import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { reserveCheckoutSchema } from "@/schemas/checkout.schema";
import { reserveCheckout } from "@/services/checkout";

export async function reserveCheckoutController(req: Request, res: Response) {
  const parsed = parseBody(reserveCheckoutSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const idempotencyKey = req.header("Idempotency-Key") ?? req.header("idempotency-key") ?? "";
  const result = await reserveCheckout(parsed.data, idempotencyKey);
  return res.status(201).json({ success: true, data: result });
}
