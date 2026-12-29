import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { updateEventSchema } from "@/schemas/event.schema";
import { updateEvent } from "@/services/event";
import type { AuthRequest } from "@/middleware/auth";

export async function updateEventController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const eventId = Number(req.params.eventId);
  if (!Number.isInteger(eventId))
    return res.status(400).json({ success: false, error: { message: "Invalid event id" } });
  const parsed = parseBody(updateEventSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const orgId = authReq.user?.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const event = await updateEvent(eventId, parsed.data, {
    id: authReq.user!.id,
    organizationId: orgId,
  });
  return res.status(200).json({ success: true, data: { event } });
}
