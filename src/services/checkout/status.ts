import { prisma } from "@/lib/prisma";
import { verifyPaystackTransaction } from "@/lib/paystack";
import { err } from "@/services/event/shared";
import { handlePaystackWebhook } from "@/services/payment/paystackWebhook";

type Db = {
  orm: {
    public: {
      Order: { where: (f: Record<string, unknown>) => { first: (args?: any) => Promise<any> } };
    };
  };
};
const db = prisma as unknown as Db;

export async function getOrderByReference(reference: string, email: string) {
  const order = await (db.orm.public.Order.where({ paymentReference: reference }) as any).first({
    include: { items: true, tickets: true },
  });
  if (!order) throw err("Order not found", 404);
  if (String(order.buyerEmail).toLowerCase() !== email.trim().toLowerCase())
    throw err("Forbidden", 403);
  return order;
}

export async function verifyOrderPayment(reference: string) {
  const verification = await verifyPaystackTransaction(reference);
  // Reuse webhook logic by synthesizing a minimal event is not ideal; instead do a direct status check.
  // Return verification result; webhook remains source of truth for fulfillment.
  return verification;
}
