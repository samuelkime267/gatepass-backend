import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { parseBody } from "@/utilities/validate";
import { registerSchema } from "@/schemas/auth.schema";

export async function register(req: Request, res: Response) {
  const parsed = parseBody(registerSchema, req.body);
  if (!parsed.success) {
    return res.status(400).json({ status: "error", message: parsed.message, data: null });
  }

  const result = await authService.register(parsed.data);
  return res
    .status(201)
    .json({ status: "success", message: result.message, data: { user: result.user } });
}
