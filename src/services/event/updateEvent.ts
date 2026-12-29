import { db, err, invalidateEventCache } from "@/services/event/shared";
import { writeAuditLog } from "@/services/audit";
import type { UpdateEventInput } from "@/schemas/event.schema";

export async function updateEvent(
  eventId: number,
  input: UpdateEventInput,
  actor: { id: number; organizationId: number },
) {
  const event = await db.orm.public.Event.where({ id: eventId }).first();
  if (!event || event.organizationId !== actor.organizationId || event.deletedAt) {
    throw err("Event not found", 404);
  }

  // Venue/location is LOCKED after creation/sales start (reject edits).
  // We never accept venue in schema; defense in depth:
  if (
    (input as Record<string, unknown>).venue !== undefined ||
    (input as Record<string, unknown>).location !== undefined
  ) {
    throw err("Venue/location cannot be changed after event creation", 400);
  }

  const nextStart = input.startTime ?? event.startTime;
  const nextEnd = input.endTime ?? event.endTime;
  const nextSalesClose = input.salesCloseAt ?? event.salesCutoffAt;
  if (nextEnd < nextStart) throw err("endTime must be after startTime", 400);
  if (nextSalesClose > nextEnd) throw err("salesCloseAt must be <= endTime", 400);

  const updated = await db.orm.public.Event.where({ id: eventId }).update({
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.startTime !== undefined ? { startTime: input.startTime } : {}),
    ...(input.endTime !== undefined ? { endTime: input.endTime } : {}),
    ...(input.salesCloseAt !== undefined ? { salesCutoffAt: input.salesCloseAt } : {}),
    ...(input.isHighDemand !== undefined ? { isHighDemand: input.isHighDemand } : {}),
    ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
    ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl } : {}),
    updatedAt: new Date(),
  });

  await invalidateEventCache(eventId);
  await writeAuditLog({
    actorId: actor.id,
    action: "event.updated",
    target: `event:${eventId}`,
    metadata: { eventId, organizationId: actor.organizationId },
  });

  return updated;
}
