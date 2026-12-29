import { prisma } from "@/lib/prisma";

type Db = {
  orm: { public: { AuditLog: { all: (args?: any) => Promise<any[]> } } };
};
const db = prisma as unknown as Db;

export async function listAuditLogs(limit = 100) {
  return db.orm.public.AuditLog.all({ orderBy: { createdAt: "desc" }, take: limit });
}
