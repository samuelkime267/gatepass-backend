import { db } from "../prisma/db";

const globalForPrisma = globalThis as unknown as { prisma?: typeof db };

export const prisma = globalForPrisma.prisma ?? db;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
