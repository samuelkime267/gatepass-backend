import { db } from "@/prisma/db";
import { env } from "@/config";

const globalForPrisma = globalThis as unknown as { prisma?: typeof db };

export const prisma = globalForPrisma.prisma ?? db;

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
