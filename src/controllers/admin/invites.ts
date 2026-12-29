import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { createInviteSchema } from "@/schemas/invite.schema";
import { createAdminInvite, listAdminInvites, revokeInvite } from "@/services/invite";
import type { AuthRequest } from "@/middleware/auth";

export async function createAdminInviteController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const parsed = parseBody(createInviteSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const result = await createAdminInvite(parsed.data, authReq.user!.id);
  return res.status(201).json({ success: true, data: { invite: result.invite } });
}

export async function listAdminInvitesController(_req: Request, res: Response) {
  const invites = await listAdminInvites();
  return res.status(200).json({ success: true, data: { invites } });
}

export async function revokeAdminInviteController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const inviteId = Number(req.params.inviteId);
  if (!Number.isInteger(inviteId))
    return res.status(400).json({ success: false, error: { message: "Invalid invite id" } });
  const invite = await revokeInvite(inviteId, undefined, authReq.user?.id);
  return res.status(200).json({ success: true, data: { invite } });
}
