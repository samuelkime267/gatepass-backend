import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { createEventSchema } from "@/schemas/event.schema";
import { createEvent } from "@/services/event";
import type { AuthRequest } from "@/middleware/auth";

export async function createEventController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const parsed = parseBody(createEventSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const orgId = authReq.user?.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const event = await createEvent(parsed.data, { id: authReq.user!.id, organizationId: orgId });
  return res.status(201).json({ success: true, data: { event } });
}
