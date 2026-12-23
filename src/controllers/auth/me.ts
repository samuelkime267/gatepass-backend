import type { Request, Response } from "express";
import type { AuthRequest } from "@/middleware/auth";

export async function me(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  return res
    .status(200)
    .json({ status: "success", message: "OK", data: { user: authReq.user ?? null } });
}
