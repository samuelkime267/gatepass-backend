import { prisma } from "@/lib/prisma";
import { generateOtp, hashOtp } from "@/utilities/otp";
import { sendEmail } from "@/utilities/mailer";

type Db = {
  orm: {
    public: {
      CheckoutOtp: {
        create: (data: Record<string, unknown>) => Promise<any>;
        where: (filter: Record<string, unknown>) => {
          first: (args?: Record<string, unknown>) => Promise<any>;
          update: (data: Record<string, unknown>) => Promise<any>;
          all: (args?: Record<string, unknown>) => Promise<any[]>;
        };
      };
    };
  };
};
const db = prisma as unknown as Db;

function err(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function requestCheckoutOtp(email: string) {
  const normalized = email.trim().toLowerCase();
  const code = generateOtp(6);
  const codeHash = hashOtp(code);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  await db.orm.public.CheckoutOtp.create({
    email: normalized,
    codeHash,
    expiresAt,
    attempts: 0,
    createdAt: now,
    updatedAt: now,
  });

  await sendEmail(
    normalized,
    "Your GatePass checkout verification code",
    `Your GatePass checkout verification code is: ${code}\n\nThis code expires in 10 minutes.\nIf you did not request this, you can ignore this email.`,
  );

  return { message: "OTP sent" };
}

export async function verifyCheckoutOtp(email: string, otp: string) {
  const normalized = email.trim().toLowerCase();
  const rows = await (db.orm.public.CheckoutOtp.where({ email: normalized }) as any)
    .orderBy({ createdAt: "desc" })
    .limit(1)
    .all();
  const record = rows?.[0];
  if (!record) throw err("OTP not found. Request a new code.", 400);
  if (record.verifiedAt) return { verified: true };
  if (new Date(record.expiresAt).getTime() < Date.now()) throw err("OTP expired", 400);
  if (record.attempts >= MAX_ATTEMPTS) throw err("Too many OTP attempts. Request a new code.", 429);

  const matches = record.codeHash === hashOtp(otp.trim());
  if (!matches) {
    await db.orm.public.CheckoutOtp.where({ id: record.id }).update({
      attempts: (record.attempts ?? 0) + 1,
      updatedAt: new Date(),
    });
    throw err("Invalid OTP", 400);
  }

  await db.orm.public.CheckoutOtp.where({ id: record.id }).update({
    verifiedAt: new Date(),
    updatedAt: new Date(),
  });
  return { verified: true };
}

export async function assertCheckoutEmailVerified(email: string) {
  const normalized = email.trim().toLowerCase();
  const rows = await (db.orm.public.CheckoutOtp.where({ email: normalized }) as any)
    .orderBy({ createdAt: "desc" })
    .limit(5)
    .all();
  const ok = (rows as any[]).find(
    (r) => r.verifiedAt && new Date(r.verifiedAt).getTime() > Date.now() - 30 * 60 * 1000,
  );
  if (!ok) throw err("Email must be verified with OTP before payment initialization", 400);
}
