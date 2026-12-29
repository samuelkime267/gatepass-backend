import type { Request, Response } from "express";
import { listAuditLogs } from "@/services/audit";

export async function listAuditLogsController(req: Request, res: Response) {
  const limit = Math.min(Number(req.query.limit ?? 100) || 100, 500);
  const logs = await listAuditLogs(limit);
  return res.status(200).json({ success: true, data: { logs } });
}
