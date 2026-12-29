import { prisma } from "@/lib/prisma";
import { logger } from "@/utilities/logger";
import { invalidateEventCache } from "@/services/event/shared";

type Db = {
  orm: {
    public: {
      Order: {
        where: (f: Record<string, unknown>) => {
          first: (args?: any) => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
          all: (args?: any) => Promise<any[]>;
        };
      };
      TicketType: {
        where: (f: Record<string, unknown>) => {
          first: () => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
        };
      };
    };
  };
};
const db = prisma as unknown as Db;
const rawDb = prisma as unknown as { transaction: <T>(fn: (tx: any) => Promise<T>) => Promise<T> };

export async function expireOrderIfNeeded(orderId: number): Promise<boolean> {
  const result = await rawDb.transaction(async (tx: any) => {
    const order = await (tx.orm.public.Order.where({ id: orderId }) as any).first({
      include: { items: true },
    });
    if (!order) return { expired: false, eventId: null as number | null };
    if (order.status !== "PENDING") return { expired: false, eventId: order.eventId };
    if (new Date(order.expiresAt).getTime() > Date.now())
      return { expired: false, eventId: order.eventId };

    for (const item of order.items ?? []) {
      const tier = await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).first();
      if (!tier) continue;
      await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).update({
        heldCount: Math.max(0, (tier.heldCount ?? 0) - item.units),
        updatedAt: new Date(),
      });
    }

    await tx.orm.public.Order.where({ id: orderId }).update({
      status: "EXPIRED",
      updatedAt: new Date(),
    });
    return { expired: true, eventId: order.eventId as number };
  });

  if (result.expired && result.eventId) {
    await invalidateEventCache(result.eventId);
    logger.info({ orderId }, "Expired unpaid order and released holds");
  }
  return result.expired;
}

export async function sweepExpiredOrders(limit = 100): Promise<number> {
  // Find PENDING orders past expiry. Using all() then filter for portability across Prisma 8 query API.
  const pending = await (db.orm.public.Order.where({ status: "PENDING" }) as any).all({
    take: limit,
    orderBy: { expiresAt: "asc" },
  });
  const now = Date.now();
  let expired = 0;
  for (const order of (pending ?? []) as any[]) {
    if (new Date(order.expiresAt).getTime() <= now) {
      const did = await expireOrderIfNeeded(order.id);
      if (did) expired += 1;
    }
  }
  await cleanupIdempotencyKeys();
  return expired;
}

export async function cleanupIdempotencyKeys(): Promise<void> {
  // Best-effort cleanup placeholder: expired/stale keys are handled by stale retry logic.
  // Full row deletion can be added once Prisma delete API shape is confirmed.
  return;
}
