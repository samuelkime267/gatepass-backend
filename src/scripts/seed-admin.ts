import { env } from "@/config";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/utilities/password";
import type { Role } from "@/services/auth/types";

type SeedUser = { id: number; email: string };
type UserModel = {
  where: (filter: Record<string, unknown>) => { first: () => Promise<SeedUser | null> };
  create: (data: Record<string, unknown>) => Promise<SeedUser>;
};
type Orm = { orm: { public: { User: UserModel } } };

async function main() {
  const email = (env.ADMIN_EMAIL || "admin@gatepass.local").toLowerCase();
  const password = env.ADMIN_PASSWORD || "ChangeMe123!";
  const name = env.ADMIN_NAME || "GatePass Admin";

  const db = prisma as unknown as Orm;
  const existing = await db.orm.public.User.where({ email }).first();
  if (existing) {
    console.log("Admin already exists:", email);
    return;
  }

  const now = new Date();
  const role: Role = "ADMIN";
  await db.orm.public.User.create({
    email,
    name,
    passwordHash: await hashPassword(password),
    provider: "credentials",
    role,
    isEmailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log("Admin created:", email);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
