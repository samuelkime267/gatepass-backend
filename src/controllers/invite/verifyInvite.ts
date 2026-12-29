import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { verifyInviteQuerySchema } from "@/schemas/invite.schema";
import { verifyInvite } from "@/services/invite";

export async function verifyInviteController(req: Request, res: Response) {
  const parsed = parseBody(verifyInviteQuerySchema, req.query);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const invite = await verifyInvite(parsed.data.token);
  return res.status(200).json({ success: true, data: { invite } });
}
