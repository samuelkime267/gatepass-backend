import type { Request, Response } from "express";
import { updateOrganizationStatus } from "@/services/admin";
import { parseBody } from "@/utilities/validate";
import { orgStatusSchema } from "@/schemas/org.schema";
import type { AuthRequest } from "@/middleware/auth";

export async function updateOrganizationStatusController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = Number(req.params.orgId);
  if (!Number.isInteger(orgId)) {
    return res.status(400).json({ success: false, error: { message: "Invalid organization id" } });
  }
  const parsed = parseBody(orgStatusSchema, req.body);
  if (!parsed.success) {
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  }
  const organization = await updateOrganizationStatus(orgId, parsed.data.status, authReq.user?.id);
  return res.status(200).json({ success: true, data: { organization } });
}
