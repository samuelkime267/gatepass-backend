import type { Request, Response } from "express";
import { getPublicEventById, listPublicEvents } from "@/services/event";

export async function listPublicEventsController(_req: Request, res: Response) {
  const events = await listPublicEvents();
  return res.status(200).json({ success: true, data: { events } });
}

export async function getPublicEventController(req: Request, res: Response) {
  const eventId = Number(req.params.eventId);
  if (!Number.isInteger(eventId))
    return res.status(400).json({ success: false, error: { message: "Invalid event id" } });
  const event = await getPublicEventById(eventId);
  if (!event)
    return res.status(404).json({ success: false, error: { message: "Event not found" } });
  return res.status(200).json({ success: true, data: { event } });
}
