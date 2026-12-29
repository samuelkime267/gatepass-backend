import { db, err, invalidateEventCache } from "@/services/event/shared";
import { writeAuditLog } from "@/services/audit";
import type { CreateEventInput } from "@/schemas/event.schema";

export async function createEvent(
  input: CreateEventInput,
  actor: { id: number; organizationId: number },
) {
  if (input.salesCloseAt < new Date() && input.isPublished) {
    // allow past? probably not ideal; but "not past event date" is main rule. keep minimal.
  }
  if (input.salesCloseAt > input.endTime) {
    throw err("salesCloseAt must be <= endTime", 400);
  }

  const now = new Date();
  const event = await db.orm.public.Event.create({
    organizationId: actor.organizationId,
    name: input.name,
    description: input.description ?? null,
    venue: input.venue,
    state: input.state,
    country: input.country,
    startTime: input.startTime,
    endTime: input.endTime,
    salesCutoffAt: input.salesCloseAt,
    isHighDemand: input.isHighDemand,
    isPublished: input.isPublished,
    coverImageUrl: input.coverImageUrl ?? null,
    createdAt: now,
    updatedAt: now,
  });

  for (const tier of input.ticketTiers) {
    // totalQuantity >= soldCount + heldCount (both 0 now). enforced logically.
    await db.orm.public.TicketType.create({
      eventId: event.id,
      name: tier.name,
      description: tier.description ?? null,
      price: tier.price,
      currency: tier.currency ?? "NGN",
      totalQuantity: tier.totalQuantity,
      soldCount: 0,
      heldCount: 0,
      ticketsPerUnit: tier.ticketsPerUnit ?? 1,
      purchaseLimit: tier.purchaseLimit ?? null,
      createdAt: now,
      updatedAt: now,
    });
  }

  await invalidateEventCache(event.id);
  await writeAuditLog({
    actorId: actor.id,
    action: "event.created",
    target: `event:${event.id}`,
    metadata: { eventId: event.id, organizationId: actor.organizationId },
  });

  return getEventByIdForOrg(event.id, actor.organizationId);
}

export async function getEventByIdForOrg(eventId: number, organizationId: number) {
  const event = await (db.orm.public.Event.where({ id: eventId }) as any)
    .include({ ticketTypes: true, media: true })
    .first();
  if (!event || event.organizationId !== organizationId || event.deletedAt) {
    throw err("Event not found", 404);
  }
  return event;
}
