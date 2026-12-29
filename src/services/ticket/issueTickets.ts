import crypto from "crypto";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { env } from "@/config";
import { sendEmail } from "@/utilities/mailer";
import { logger } from "@/utilities/logger";

type Db = {
  orm: {
    public: {
      Ticket: {
        create: (data: Record<string, unknown>) => Promise<any>;
        where: (f: Record<string, unknown>) => {
          all: (args?: any) => Promise<any[]>;
          first: (args?: any) => Promise<any>;
        };
      };
      Order: { where: (f: Record<string, unknown>) => { first: (args?: any) => Promise<any> } };
    };
  };
};
const db = prisma as unknown as Db;

function signPayload(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", env.HASH_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function makeTicketCode() {
  return `TKT-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

export async function issueTicketsForOrder(orderId: number): Promise<any[]> {
  const order = await (db.orm.public.Order.where({ id: orderId }) as any).first({
    include: { items: true },
  });
  if (!order) throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  if (order.status !== "PAID")
    throw Object.assign(new Error("Order is not paid"), { statusCode: 400 });

  // idempotent: if tickets already exist, return them
  const existing = await (db.orm.public.Ticket.where({ orderId }) as any).all();
  if (existing && existing.length > 0) return existing;

  const created: any[] = [];
  for (const item of order.items ?? []) {
    for (let i = 0; i < item.units; i++) {
      const ticketCode = makeTicketCode();
      const payload = {
        v: 1,
        ticketCode,
        orderId: order.id,
        ticketTypeId: item.ticketTypeId,
        eventId: order.eventId,
        ticketsPerUnit: item.ticketsPerUnit,
        unitIndex: i + 1,
      };
      const qrCodeData = signPayload(payload);
      const ticket = await db.orm.public.Ticket.create({
        orderId: order.id,
        ticketTypeId: item.ticketTypeId,
        ticketCode,
        status: "VALID",
        qrCodeData,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      created.push(ticket);
    }
  }

  await sendTicketEmail(order, created);
  return created;
}

async function sendTicketEmail(order: any, tickets: any[]) {
  try {
    const lines: string[] = [];
    lines.push(`Hello ${order.buyerName},`);
    lines.push("");
    lines.push("Your GatePass ticket(s) are confirmed.");
    lines.push("");
    lines.push(`Order reference: ${order.paymentReference}`);
    lines.push(`Event ID: ${order.eventId}`);
    lines.push(`Total paid: ${order.totalAmount} ${order.currency}`);
    lines.push("");
    lines.push("Tickets:");
    for (const t of tickets) {
      lines.push(`- Ticket code: ${t.ticketCode}`);
      lines.push(`  QR payload: ${t.qrCodeData}`);
      // Generate QR data URL for convenience (plain text email includes payload; data URL is informational)
      try {
        const dataUrl = await QRCode.toDataURL(t.qrCodeData, { margin: 1, width: 256 });
        lines.push(`  QR image data URL: ${dataUrl}`);
      } catch (e) {
        logger.warn({ err: e, ticketId: t.id }, "Failed to generate QR data URL");
      }
      lines.push("");
    }
    lines.push("Present your ticket code/QR payload at the gate.");
    lines.push("");
    lines.push("GatePass");

    await sendEmail(order.buyerEmail, "Your GatePass Tickets", lines.join("\n"));
  } catch (err) {
    // Ticket records are the source of truth; log email failure for retry/manual handling.
    logger.error({ err, orderId: order.id }, "Failed to send ticket email");
  }
}
