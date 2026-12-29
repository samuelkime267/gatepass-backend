import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { acceptInviteSchema } from "@/schemas/invite.schema";
import { acceptInvite } from "@/services/invite";

export async function acceptInviteController(req: Request, res: Response) {
  const parsed = parseBody(acceptInviteSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const result = await acceptInvite(parsed.data);
  return res.status(201).json({
    success: true,
    data: {
      user: {
        id: result.user.id,
        email: result.user.email,
        role: result.user.role,
        organizationId: result.user.organizationId,
      },
    },
  });
}
