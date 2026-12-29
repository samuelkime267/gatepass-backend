import type { Request, Response } from "express";
import type { AuthRequest } from "@/middleware/auth";

export async function me(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  return res.status(200).json({ success: true, data: { user: authReq.user ?? null } });
}
