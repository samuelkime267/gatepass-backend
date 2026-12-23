import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/utilities/password";

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@gatepass.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const name = process.env.ADMIN_NAME || "GatePass Admin";

  const db: any = prisma as any;
  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) {
    console.log("Admin already exists:", email);
    return;
  }

  const now = new Date();
  await db.orm.public.User.create({
    email,
    name,
    passwordHash: await hashPassword(password),
    provider: "credentials",
    role: "ADMIN",
    isEmailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log("Admin created:", email);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
