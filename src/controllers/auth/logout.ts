import type { Request, Response } from "express";
import * as authService from "@/services/auth";
import { clearAuthCookies } from "@/utilities/authCookies";
import type { AuthRequest } from "@/middleware/auth";

export async function logout(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  if (authReq.user?.id) {
    await authService.logout({ userId: authReq.user.id });
  }
  clearAuthCookies(res);
  return res
    .status(200)
    .json({ status: "success", message: "Logged out successfully", data: null });
}
