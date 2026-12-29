import type { Request, Response } from "express";
import { getOrderByReference, verifyOrderPayment } from "@/services/checkout/status";

export async function getOrderStatusController(req: Request, res: Response) {
  const reference = String(req.params.reference ?? "");
  const email = String(req.query.email ?? "");
  if (!reference || !email)
    return res
      .status(400)
      .json({ success: false, error: { message: "reference and email are required" } });
  const order = await getOrderByReference(reference, email);
  return res.status(200).json({ success: true, data: { order } });
}

export async function verifyPaymentController(req: Request, res: Response) {
  const reference = String(req.body?.reference ?? "");
  if (!reference)
    return res.status(400).json({ success: false, error: { message: "reference is required" } });
  const result = await verifyOrderPayment(reference);
  return res.status(200).json({ success: true, data: { verification: result } });
}
