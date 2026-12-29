import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { initializePaystackTransaction } from "@/lib/paystack";
import { err } from "@/services/event/shared";

type Db = {
  orm: {
    public: {
      Order: {
        where: (f: Record<string, unknown>) => {
          first: (args?: any) => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
        };
      };
      IdempotencyKey: {
        create: (d: Record<string, unknown>) => Promise<any>;
        where: (f: Record<string, unknown>) => {
          first: () => Promise<any>;
          update: (d: Record<string, unknown>) => Promise<any>;
        };
      };
    };
  };
};
const db = prisma as unknown as Db;

function hashRequest(input: unknown) {
  return crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

export async function initializeOrderPayment(
  input: { orderId: number; callbackUrl?: string; email?: string },
  idempotencyKey: string,
) {
  if (!idempotencyKey?.trim()) throw err("Idempotency-Key header is required", 400);
  const scope = "checkout:pay";
  const requestHash = hashRequest(input);

  const staleBefore = new Date(Date.now() - 2 * 60 * 1000);
  let existing = await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).first();
  if (existing) {
    if (existing.requestHash !== requestHash)
      throw err("Idempotency-Key has already been used with a different request payload", 409);
    if (existing.status === "COMPLETED" && existing.responseBody)
      return JSON.parse(existing.responseBody);
    const isStale =
      existing.status === "IN_PROGRESS" &&
      !existing.resourceId &&
      new Date(existing.updatedAt).getTime() < staleBefore.getTime();
    if ((existing.status === "FAILED" && !existing.resourceId) || isStale) {
      await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
        status: "IN_PROGRESS",
        requestHash,
        updatedAt: new Date(),
      });
    } else {
      if (existing.resourceId) {
        const order = await db.orm.public.Order.where({ id: Number(existing.resourceId) }).first();
        if (order?.paystackAccessCode) {
          return {
            orderId: order.id,
            reference: order.paymentReference,
            accessCode: order.paystackAccessCode,
            authorizationUrl: existing.responseBody
              ? JSON.parse(existing.responseBody).authorizationUrl
              : null,
            reused: true,
          };
        }
      }
      throw err("Payment initialization is already being processed. Retry shortly.", 409);
    }
  } else {
    try {
      await db.orm.public.IdempotencyKey.create({
        key: idempotencyKey,
        scope,
        requestHash,
        status: "IN_PROGRESS",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    } catch {
      existing = await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).first();
      if (existing?.status === "COMPLETED" && existing.responseBody)
        return JSON.parse(existing.responseBody);
      if (existing?.resourceId) {
        const order = await db.orm.public.Order.where({ id: Number(existing.resourceId) }).first();
        if (order?.paystackAccessCode) {
          return {
            orderId: order.id,
            reference: order.paymentReference,
            accessCode: order.paystackAccessCode,
            authorizationUrl: null,
            reused: true,
          };
        }
      }
      throw err("Payment initialization is already being processed. Retry shortly.", 409);
    }
  }

  try {
    const order = await (db.orm.public.Order.where({ id: input.orderId }) as any)
      .include({ items: true })
      .first();
    if (!order) throw err("Order not found", 404);
    if (order.status !== "PENDING") {
      // If already paid, return success-ish payload
      if (order.status === "PAID") {
        const payload = {
          orderId: order.id,
          reference: order.paymentReference,
          status: order.status,
          alreadyPaid: true,
        };
        await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
          status: "COMPLETED",
          responseStatus: 200,
          responseBody: JSON.stringify(payload),
          resourceId: String(order.id),
          updatedAt: new Date(),
        });
        return payload;
      }
      throw err(`Order cannot be paid in status ${order.status}`, 400);
    }
    if (new Date(order.expiresAt).getTime() < Date.now())
      throw err("Order reservation has expired", 400);
    if (!order.emailOtpVerified)
      throw err("Checkout email OTP must be verified before payment", 400);

    // Reuse existing Paystack init if we already have access code for this order.
    if (order.paystackAccessCode && order.paymentReference) {
      const payload = {
        orderId: order.id,
        reference: order.paymentReference,
        accessCode: order.paystackAccessCode,
        authorizationUrl: null,
        reused: true,
      };
      await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
        status: "COMPLETED",
        responseStatus: 200,
        responseBody: JSON.stringify(payload),
        resourceId: String(order.id),
        updatedAt: new Date(),
      });
      return payload;
    }

    const init = await initializePaystackTransaction({
      email: order.buyerEmail,
      amount: order.totalAmount, // kobo
      reference: order.paymentReference,
      callbackUrl: input.callbackUrl,
      metadata: { orderId: order.id, eventId: order.eventId },
    });

    await db.orm.public.Order.where({ id: order.id }).update({
      paymentReference: init.reference,
      paystackAccessCode: init.accessCode,
      updatedAt: new Date(),
    });

    const payload = {
      orderId: order.id,
      reference: init.reference,
      accessCode: init.accessCode,
      authorizationUrl: init.authorizationUrl,
    };
    await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
      status: "COMPLETED",
      responseStatus: 200,
      responseBody: JSON.stringify(payload),
      resourceId: String(order.id),
      updatedAt: new Date(),
    });
    return payload;
  } catch (e) {
    const current = await db.orm.public.IdempotencyKey.where({
      key: idempotencyKey,
      scope,
    }).first();
    if (current && current.status === "IN_PROGRESS" && !current.resourceId) {
      await db.orm.public.IdempotencyKey.where({ key: idempotencyKey, scope }).update({
        status: "FAILED",
        updatedAt: new Date(),
      });
    }
    throw e;
  }
}
