import { prisma } from "@/lib/prisma";
import { verifyPaystackSignature, createPaystackRefund } from "@/lib/paystack";
import { issueTicketsForOrder } from "@/services/ticket";
import { invalidateEventCache } from "@/services/event/shared";
import { logger } from "@/utilities/logger";

type Db = {
  orm: {
    public: {
      WebhookEvent: {
        create: (d: Record<string, unknown>) => Promise<any>;
        where: (f: Record<string, unknown>) => {
          first: () => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
        };
      };
      Order: {
        where: (f: Record<string, unknown>) => {
          first: (args?: any) => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
        };
      };
      TicketType: {
        where: (f: Record<string, unknown>) => {
          first: () => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
        };
      };
      Refund: { create: (d: Record<string, unknown>) => Promise<any> };
    };
  };
};
const db = prisma as unknown as Db;
const rawDb = prisma as unknown as { $transaction: <T>(fn: (tx: any) => Promise<T>) => Promise<T> };

type PaystackEvent = {
  event?: string;
  data?: { id?: number; reference?: string; status?: string; amount?: number; currency?: string };
};

function err(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

export async function handlePaystackWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!signature) throw err("Missing Paystack signature", 400);
  if (!verifyPaystackSignature(rawBody, signature)) throw err("Invalid Paystack signature", 400);

  const payload = JSON.parse(rawBody.toString("utf8")) as PaystackEvent;
  const eventType = payload.event ?? "unknown";
  const providerEventId = String(payload.data?.id ?? "");
  const reference = payload.data?.reference ?? null;

  if (!providerEventId) throw err("Missing webhook event id", 400);

  const existing = await db.orm.public.WebhookEvent.where({ eventId: providerEventId }).first();
  if (existing?.processedAt) {
    return { ok: true, idempotent: true };
  }
  if (!existing) {
    try {
      await db.orm.public.WebhookEvent.create({
        provider: "paystack",
        eventId: providerEventId,
        reference,
        payload: JSON.stringify(payload),
        createdAt: new Date(),
      });
    } catch (e) {
      // unique race - treat as idempotent
      const again = await db.orm.public.WebhookEvent.where({ eventId: providerEventId }).first();
      if (again?.processedAt) return { ok: true, idempotent: true };
    }
  }

  try {
    if (eventType === "charge.success") {
      await handleChargeSuccess(reference, payload.data?.amount, payload.data?.currency);
    } else if (eventType === "charge.failed") {
      await handleChargeFailed(reference);
    } else if (eventType === "refund.processed") {
      logger.info({ reference, providerEventId }, "Paystack refund processed");
      // no-op for now; refund record already marked when initiated
    } else {
      logger.info({ eventType, providerEventId }, "Unhandled Paystack webhook event");
    }

    await db.orm.public.WebhookEvent.where({ eventId: providerEventId }).update({
      processedAt: new Date(),
    });
    return { ok: true };
  } catch (e) {
    logger.error({ err: e, eventType, reference, providerEventId }, "Webhook processing failed");
    throw e;
  }
}

async function handleChargeSuccess(reference: string | null, amount?: number, currency?: string) {
  if (!reference) return;
  const order = await (db.orm.public.Order.where({ paymentReference: reference }) as any).first({
    include: { items: true },
  });
  if (!order) {
    logger.warn({ reference }, "Paystack webhook for unknown order");
    return;
  }
  if (order.status === "REFUNDED_OUT_OF_STOCK") return;
  if (order.status === "PAID") {
    // Ensure tickets exist (idempotent) in case a previous attempt failed after payment.
    await issueTicketsForOrder(order.id);
    return;
  }

  // Verify amount/currency before fulfilling.
  if (typeof amount === "number" && amount !== order.totalAmount) {
    logger.error(
      { reference, orderId: order.id, expected: order.totalAmount, received: amount },
      "Paystack amount mismatch",
    );
    return;
  }
  if (currency && String(currency).toUpperCase() !== String(order.currency).toUpperCase()) {
    logger.error(
      { reference, orderId: order.id, expected: order.currency, received: currency },
      "Paystack currency mismatch",
    );
    return;
  }

  const now = new Date();
  const holdActive =
    order.status === "PENDING" && new Date(order.expiresAt).getTime() >= now.getTime();

  if (holdActive) {
    await rawDb.$transaction(async (tx: any) => {
      const fresh = await (tx.orm.public.Order.where({ id: order.id }) as any).first({
        include: { items: true },
      });
      if (!fresh || fresh.status === "PAID") return;
      if (fresh.status !== "PENDING") return;

      // convert heldCount -> soldCount for each item
      for (const item of fresh.items ?? []) {
        const tier = await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).first();
        if (!tier) throw err("Ticket tier not found during fulfillment", 500);
        const newHeld = Math.max(0, (tier.heldCount ?? 0) - item.units);
        const newSold = (tier.soldCount ?? 0) + item.units;
        if (newSold + newHeld > tier.totalQuantity) {
          throw err("Stock invariant violated during fulfillment", 409);
        }
        await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).update({
          heldCount: newHeld,
          soldCount: newSold,
          updatedAt: new Date(),
        });
      }

      await tx.orm.public.Order.where({ id: order.id }).update({
        status: "PAID",
        paidAt: new Date(),
        updatedAt: new Date(),
      });
    });

    await issueTicketsForOrder(order.id);
    await invalidateEventCache(order.eventId);
    return;
  }

  // Hold expired / order not pending-active: try to atomically claim remaining stock.
  const claimed = await rawDb.$transaction(async (tx: any) => {
    const fresh = await (tx.orm.public.Order.where({ id: order.id }) as any).first({
      include: { items: true },
    });
    if (!fresh) return { claimed: false, reason: "not_found" as const };
    if (fresh.status === "PAID") return { claimed: false, reason: "already_paid" as const };
    if (fresh.status === "REFUNDED_OUT_OF_STOCK")
      return { claimed: false, reason: "already_refunded" as const };

    // If still PENDING but expired, release stale holds first (idempotent with expiry worker:
    // we only release when status is still PENDING).
    if (fresh.status === "PENDING") {
      for (const item of fresh.items ?? []) {
        const tier = await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).first();
        if (!tier) continue;
        await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).update({
          heldCount: Math.max(0, (tier.heldCount ?? 0) - item.units),
          updatedAt: new Date(),
        });
      }
      await tx.orm.public.Order.where({ id: fresh.id }).update({
        status: "EXPIRED",
        updatedAt: new Date(),
      });
      // refresh tier counts after release
    }

    // For EXPIRED/FAILED orders, holds were already released by expiry worker (or just above).
    if (fresh.status === "PENDING" || fresh.status === "EXPIRED" || fresh.status === "FAILED") {
      // Re-read tiers after any release
      for (const item of fresh.items ?? []) {
        const tier = await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).first();
        if (!tier) return { claimed: false, reason: "tier_missing" as const };
        const available = tier.totalQuantity - tier.soldCount - tier.heldCount;
        if (item.units > available) return { claimed: false, reason: "no_stock" as const };
      }
      for (const item of fresh.items ?? []) {
        const tier = await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).first();
        await tx.orm.public.TicketType.where({ id: item.ticketTypeId }).update({
          soldCount: (tier.soldCount ?? 0) + item.units,
          updatedAt: new Date(),
        });
      }
      await tx.orm.public.Order.where({ id: order.id }).update({
        status: "PAID",
        paidAt: new Date(),
        updatedAt: new Date(),
      });
      return { claimed: true as const, reason: "ok" as const };
    }

    return { claimed: false, reason: "invalid_status" as const };
  });

  if (claimed.claimed) {
    await issueTicketsForOrder(order.id);
    await invalidateEventCache(order.eventId);
    return;
  }

  if (
    claimed.reason === "no_stock" ||
    claimed.reason === "tier_missing" ||
    claimed.reason === "invalid_status"
  ) {
    // trigger refund and mark order
    try {
      await createPaystackRefund({ transaction: reference });
    } catch (e) {
      logger.error(
        { err: e, reference, orderId: order.id },
        "Auto-refund failed for out-of-stock late payment",
      );
    }
    await db.orm.public.Order.where({ id: order.id }).update({
      status: "REFUNDED_OUT_OF_STOCK",
      updatedAt: new Date(),
    });
    await db.orm.public.Refund.create({
      orderId: order.id,
      amount: order.totalAmount,
      status: "PENDING",
      paystackReference: reference,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await invalidateEventCache(order.eventId);
  }
}

async function handleChargeFailed(reference: string | null) {
  if (!reference) return;
  const order = await db.orm.public.Order.where({ paymentReference: reference }).first();
  if (!order) return;
  if (order.status === "PAID") return; // never downgrade
  if (order.status === "PENDING") {
    // leave pending until expiry job handles hold release; mark failed? keep pending so user can retry before expiry.
    // But spec says "Handle ... failed charges cleanly." - do not release holds early; allow retry.
    logger.info(
      { reference, orderId: order.id },
      "Charge failed for pending order; hold remains until expiry",
    );
  }
}
