import type { Request, Response } from "express";
import type { AuthRequest } from "@/middleware/auth";
import { listOrgEvents, getEventByIdForOrg } from "@/services/event";

export async function listOrgEventsController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user?.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const events = await listOrgEvents(orgId);
  return res.status(200).json({ success: true, data: { events } });
}

export async function getOrgEventController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user?.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const eventId = Number(req.params.eventId);
  if (!Number.isInteger(eventId))
    return res.status(400).json({ success: false, error: { message: "Invalid event id" } });
  const event = await getEventByIdForOrg(eventId, orgId);
  return res.status(200).json({ success: true, data: { event } });
}
