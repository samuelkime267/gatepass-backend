import { db, err, invalidateEventCache } from "@/services/event/shared";
import { writeAuditLog } from "@/services/audit";
import type { TicketTierInput, UpdateTicketTierInput } from "@/schemas/event.schema";

export async function addTicketTier(
  eventId: number,
  input: TicketTierInput,
  actor: { id: number; organizationId: number },
) {
  const event = await db.orm.public.Event.where({ id: eventId }).first();
  if (!event || event.organizationId !== actor.organizationId || event.deletedAt)
    throw err("Event not found", 404);

  const now = new Date();
  const tier = await db.orm.public.TicketType.create({
    eventId,
    name: input.name,
    description: input.description ?? null,
    price: input.price,
    currency: input.currency ?? "NGN",
    totalQuantity: input.totalQuantity,
    soldCount: 0,
    heldCount: 0,
    ticketsPerUnit: input.ticketsPerUnit ?? 1,
    purchaseLimit: input.purchaseLimit ?? null,
    createdAt: now,
    updatedAt: now,
  });
  await invalidateEventCache(eventId);
  await writeAuditLog({
    actorId: actor.id,
    action: "ticket_tier.created",
    target: `ticket_tier:${tier.id}`,
    metadata: { eventId, tierId: tier.id },
  });
  return tier;
}

export async function updateTicketTier(
  eventId: number,
  tierId: number,
  input: UpdateTicketTierInput,
  actor: { id: number; organizationId: number },
) {
  const event = await db.orm.public.Event.where({ id: eventId }).first();
  if (!event || event.organizationId !== actor.organizationId || event.deletedAt)
    throw err("Event not found", 404);
  const tier = await db.orm.public.TicketType.where({ id: tierId }).first();
  if (!tier || tier.eventId !== eventId || tier.deletedAt) throw err("Ticket tier not found", 404);

  // Quantity invariant: totalQuantity >= soldCount + heldCount
  const nextTotal = input.totalQuantity ?? tier.totalQuantity;
  if (nextTotal < tier.soldCount + tier.heldCount) {
    throw err(
      `totalQuantity cannot be less than soldCount + heldCount (${tier.soldCount + tier.heldCount})`,
      400,
    );
  }

  const updated = await db.orm.public.TicketType.where({ id: tierId }).update({
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.price !== undefined ? { price: input.price } : {}),
    ...(input.totalQuantity !== undefined ? { totalQuantity: input.totalQuantity } : {}),
    ...(input.purchaseLimit !== undefined ? { purchaseLimit: input.purchaseLimit } : {}),
    updatedAt: new Date(),
  });

  await invalidateEventCache(eventId);
  await writeAuditLog({
    actorId: actor.id,
    action: "ticket_tier.updated",
    target: `ticket_tier:${tierId}`,
    metadata: { eventId, tierId },
  });
  return updated;
}
