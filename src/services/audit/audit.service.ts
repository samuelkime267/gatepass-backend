import { prisma } from "@/lib/prisma";
import { logger } from "@/utilities/logger";

type AuditModel = {
  create: (data: Record<string, unknown>) => Promise<unknown>;
};
type Db = { orm: { public: { AuditLog: AuditModel } } };
const db = prisma as unknown as Db;

export async function writeAuditLog(input: {
  actorId?: number | null;
  action: string;
  target: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.orm.public.AuditLog.create({
      actorId: input.actorId ?? null,
      action: input.action,
      target: input.target,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      createdAt: new Date(),
    });
  } catch (err) {
    logger.error({ err, action: input.action, target: input.target }, "Failed to write audit log");
  }
}
