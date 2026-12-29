import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { createInviteSchema } from "@/schemas/invite.schema";
import { createOrgInvite, listOrgInvites, revokeInvite } from "@/services/invite";
import type { AuthRequest } from "@/middleware/auth";

export async function createOrgInviteController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const parsed = parseBody(createInviteSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const result = await createOrgInvite(parsed.data, {
    id: authReq.user!.id,
    role: authReq.user!.role,
    organizationId: authReq.user!.organizationId,
  });
  return res.status(201).json({ success: true, data: { invite: result.invite } });
}

export async function listOrgInvitesController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user!.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const invites = await listOrgInvites(orgId);
  return res.status(200).json({ success: true, data: { invites } });
}

export async function revokeOrgInviteController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const inviteId = Number(req.params.inviteId);
  if (!Number.isInteger(inviteId))
    return res.status(400).json({ success: false, error: { message: "Invalid invite id" } });
  const orgId = authReq.user!.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const invite = await revokeInvite(inviteId, orgId, authReq.user?.id);
  return res.status(200).json({ success: true, data: { invite } });
}
