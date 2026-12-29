import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { db, err } from "@/services/event/shared";
import { assertCheckoutEmailVerified } from "@/services/checkout/otp";
import { enqueueOrderExpiry } from "@/lib/queue";
import { invalidateEventCache } from "@/services/event/shared";
import type { ReserveCheckoutInput } from "@/schemas/checkout.schema";

type Idem = {
  id: number;
  key: string;
  scope: string;
  requestHash: string;
  status: string;
  responseStatus: number | null;
  responseBody: string | null;
  resourceId: string | null;
  createdAt: Date;
  updatedAt: Date;
};
type IdemModel = {
  create: (data: Record<string, unknown>) => Promise<Idem>;
  where: (filter: Record<string, unknown>) => {
    first: () => Promise<Idem | null>;
    update: (data: Record<string, unknown>) => Promise<Idem>;
  };
};
type OrderModel = {
  create: (data: Record<string, unknown>) => Promise<any>;
  where: (filter: Record<string, unknown>) => {
    first: (args?: Record<string, unknown>) => Promise<any>;
    update: (data: Record<string, unknown>) => Promise<any>;
  };
};
type OrderItemModel = { create: (data: Record<string, unknown>) => Promise<any> };
type TierModel = {
  where: (filter: Record<string, unknown>) => {
    first: () => Promise<any>;
    update: (data: Record<string, unknown>) => Promise<any>;
  };
};
type Db2 = {
  orm: {
    public: {
      IdempotencyKey: IdemModel;
      Order: OrderModel;
      OrderItem: OrderItemModel;
      TicketType: TierModel;
      Event: any;
    };
  };
};
const d = prisma as unknown as Db2;
const rawDb = prisma as unknown as { transaction: <T>(fn: (tx: any) => Promise<T>) => Promise<T> };

function hashRequest(input: unknown) {
  return crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

function makeRef() {
  return `gp_${Date.now()}_${crypto.randomBytes(8).toString("hex")}`;
}

export function computeFees(items: Array<{ unitPrice: number; quantity: number }>) {
  // Processing/platform fee formula (documented): 5% of subtotal + ₦100 per ticket unit purchased.
  // "Per ticket" is interpreted as per stock unit (quantity). Amounts are in kobo.
  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const totalUnits = items.reduce((sum, it) => sum + it.quantity, 0);
  const percentageFee = Math.round(subtotal * 0.05);
  const flatFee = 100 * 100 * totalUnits; // ₦100 = 10000 kobo? wait - prices are in kobo; ₦100 = 10000 kobo.
  const platformFee = percentageFee + flatFee;
  const totalAmount = subtotal + platformFee;
  return { subtotal, platformFee, totalAmount, processingFee: 0, totalUnits };
}

export async function reserveCheckout(input: ReserveCheckoutInput, idempotencyKey: string) {
  if (!idempotencyKey?.trim()) throw err("Idempotency-Key header is required", 400);
  const scope = "checkout:reserve";
  const requestHash = hashRequest(input);

  const staleBefore = new Date(Date.now() - 2 * 60 * 1000);
  let existing = await d.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).first();
  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw err("Idempotency-Key has already been used with a different request payload", 409);
    }
    if (existing.status === "COMPLETED" && existing.responseBody) {
      return JSON.parse(existing.responseBody) as { order: unknown };
    }
    const isStale =
      existing.status === "IN_PROGRESS" &&
      !existing.resourceId &&
      new Date(existing.updatedAt).getTime() < staleBefore.getTime();
    if ((existing.status === "FAILED" && !existing.resourceId) || isStale) {
      await d.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
        status: "IN_PROGRESS",
        requestHash,
        updatedAt: new Date(),
      });
    } else {
      if (existing.resourceId) {
        const order = await (d.orm.public.Order.where({ id: Number(existing.resourceId) }) as any)
          .include({ items: true })
          .first();
        if (order) return { order, idempotent: true };
      }
      throw err("Reservation is already being processed. Retry shortly.", 409);
    }
  } else {
    try {
      await d.orm.public.IdempotencyKey.create({
        key: idempotencyKey,
        scope,
        requestHash,
        status: "IN_PROGRESS",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    } catch {
      existing = await d.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).first();
      if (existing?.status === "COMPLETED" && existing.responseBody) {
        return JSON.parse(existing.responseBody) as { order: unknown };
      }
      if (existing?.resourceId) {
        const order = await (d.orm.public.Order.where({ id: Number(existing.resourceId) }) as any)
          .include({ items: true })
          .first();
        if (order) return { order, idempotent: true };
      }
      throw err("Reservation is already being processed. Retry shortly.", 409);
    }
  }

  try {
    // Require email OTP verification before initializing/reserving for payment flow.
    await assertCheckoutEmailVerified(input.buyerEmail);

    const event = await db.orm.public.Event.where({ id: input.eventId }).first();
    if (!event || event.deletedAt || !event.isPublished) throw err("Event not found", 404);
    if (new Date(event.salesCutoffAt).getTime() < Date.now())
      throw err("Ticket sales are closed", 400);

    const result = await rawDb.transaction(async (tx: any) => {
      // tx uses same Prisma client model API in this setup
      const txTier = tx.orm.public.TicketType;
      const txOrder = tx.orm.public.Order;
      const txItem = tx.orm.public.OrderItem;

      const tierSnapshots: Array<any> = [];
      for (const item of input.items) {
        const tier = await txTier.where({ id: item.ticketTypeId }).first();
        if (!tier || tier.eventId !== input.eventId || tier.deletedAt) {
          throw err(`Ticket tier ${item.ticketTypeId} not found`, 404);
        }
        if (tier.purchaseLimit && item.quantity > tier.purchaseLimit) {
          throw err(`Quantity exceeds purchase limit for ${tier.name}`, 400);
        }
        const available = tier.totalQuantity - tier.soldCount - tier.heldCount;
        if (item.quantity > available) {
          throw err(`Not enough stock for ${tier.name}`, 409);
        }
        tierSnapshots.push({ tier, quantity: item.quantity });
      }

      // atomic hold increment
      for (const snap of tierSnapshots) {
        // Recheck with update condition by reading fresh row in tx.
        const fresh = await txTier.where({ id: snap.tier.id }).first();
        const available = fresh.totalQuantity - fresh.soldCount - fresh.heldCount;
        if (snap.quantity > available) {
          throw err(`Not enough stock for ${fresh.name}`, 409);
        }
        await txTier.where({ id: snap.tier.id }).update({
          heldCount: fresh.heldCount + snap.quantity,
          updatedAt: new Date(),
        });
      }

      const fees = computeFees(
        tierSnapshots.map((s: any) => ({ unitPrice: s.tier.price, quantity: s.quantity })),
      );
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
      const order = await txOrder.create({
        eventId: input.eventId,
        buyerName: input.buyerName,
        buyerEmail: input.buyerEmail.toLowerCase(),
        buyerPhone: input.buyerPhone,
        status: "PENDING",
        expiresAt,
        subtotalAmount: fees.subtotal,
        processingFee: fees.processingFee,
        platformFee: fees.platformFee,
        totalAmount: fees.totalAmount,
        currency: "NGN",
        paymentReference: makeRef(),
        emailOtpVerified: true,
        createdAt: now,
        updatedAt: now,
      });

      for (const snap of tierSnapshots) {
        await txItem.create({
          orderId: order.id,
          ticketTypeId: snap.tier.id,
          units: snap.quantity,
          unitPrice: snap.tier.price,
          ticketsPerUnit: snap.tier.ticketsPerUnit ?? 1,
          createdAt: now,
          updatedAt: now,
        });
      }

      const full = await (txOrder.where({ id: order.id }) as any).first({
        include: { items: true },
      });
      return full;
    });

    const body = JSON.stringify({ order: result });
    await d.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
      status: "COMPLETED",
      responseStatus: 201,
      responseBody: body,
      resourceId: String(result.id),
      updatedAt: new Date(),
    });

    await enqueueOrderExpiry(result.id, new Date(result.expiresAt));
    await invalidateEventCache(input.eventId);

    return { order: result };
  } catch (e) {
    // allow retry by removing in-progress marker only if no resource created
    const current = await d.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).first();
    if (current && current.status === "IN_PROGRESS" && !current.resourceId) {
      await d.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
        status: "FAILED",
        updatedAt: new Date(),
      });
    }
    throw e;
  }
}
