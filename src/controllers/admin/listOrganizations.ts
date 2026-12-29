import type { Request, Response } from "express";
import { listOrganizations } from "@/services/admin";

export async function listOrganizationsController(req: Request, res: Response) {
  const status = req.query.status;
  const allowed = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;
  const value =
    typeof status === "string" && allowed.includes(status as (typeof allowed)[number])
      ? (status as (typeof allowed)[number])
      : undefined;
  const organizations = await listOrganizations(value);
  return res.status(200).json({ success: true, data: { organizations } });
}
