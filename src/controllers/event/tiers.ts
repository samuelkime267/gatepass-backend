import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { ticketTierInputSchema, updateTicketTierSchema } from "@/schemas/event.schema";
import { addTicketTier, updateTicketTier } from "@/services/event";
import type { AuthRequest } from "@/middleware/auth";

export async function addTicketTierController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user?.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const eventId = Number(req.params.eventId);
  if (!Number.isInteger(eventId))
    return res.status(400).json({ success: false, error: { message: "Invalid event id" } });
  const parsed = parseBody(ticketTierInputSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const tier = await addTicketTier(eventId, parsed.data, {
    id: authReq.user!.id,
    organizationId: orgId,
  });
  return res.status(201).json({ success: true, data: { tier } });
}

export async function updateTicketTierController(req: Request, res: Response) {
  const authReq = req as AuthRequest;
  const orgId = authReq.user?.organizationId;
  if (!orgId)
    return res
      .status(403)
      .json({ success: false, error: { message: "Organization context required" } });
  const eventId = Number(req.params.eventId);
  const tierId = Number(req.params.tierId);
  if (!Number.isInteger(eventId) || !Number.isInteger(tierId)) {
    return res.status(400).json({ success: false, error: { message: "Invalid id" } });
  }
  const parsed = parseBody(updateTicketTierSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const tier = await updateTicketTier(eventId, tierId, parsed.data, {
    id: authReq.user!.id,
    organizationId: orgId,
  });
  return res.status(200).json({ success: true, data: { tier } });
}
