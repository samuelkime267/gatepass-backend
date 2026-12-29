import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { updateStaffRoleSchema } from "@/schemas/org.schema";
import { listOrgStaff, removeOrgStaff, updateOrgStaffRole } from "@/services/org";
import type { AuthRequest } from "@/middleware/auth";

export async function listOrgStaffController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user!.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const staff = await listOrgStaff(orgId);
  return res.status(200).json({ success: true, data: { staff } });
}

export async function updateOrgStaffRoleController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user!.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId))
    return res.status(400).json({ success: false, error: { message: "Invalid user id" } });
  const parsed = parseBody(updateStaffRoleSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const role = authReq.user!.role;
  if (role !== "ORG_OWNER" && role !== "ORG_MANAGER" && role !== "ADMIN") {
    return res.status(403).json({ success: false, error: { message: "Forbidden" } });
  }
  const staff = await updateOrgStaffRole({
    organizationId: orgId,
    userId,
    role: parsed.data.role,
    actorRole: role,
  });
  return res.status(200).json({ success: true, data: { staff } });
}

export async function removeOrgStaffController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user!.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId))
    return res.status(400).json({ success: false, error: { message: "Invalid user id" } });
  const role = authReq.user!.role;
  if (role !== "ORG_OWNER" && role !== "ORG_MANAGER" && role !== "ADMIN") {
    return res.status(403).json({ success: false, error: { message: "Forbidden" } });
  }
  const staff = await removeOrgStaff({ organizationId: orgId, userId, actorRole: role });
  return res.status(200).json({ success: true, data: { staff } });
}
