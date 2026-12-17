import type { Request, Response } from "express";

export async function register(req: Request, res: Response) {
  res.status(501).json({
    status: "error",
    message: "Not implemented",
    data: null,
  });
}

export async function login(req: Request, res: Response) {
  res.status(501).json({
    status: "error",
    message: "Not implemented",
    data: null,
  });
}

export async function resetPassword(req: Request, res: Response) {
  res.status(501).json({
    status: "error",
    message: "Not implemented",
    data: null,
  });
}
