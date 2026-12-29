import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/services/audit";

type Org = { id: number; status: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED" };
type OrgModel = {
  all: () => Promise<Org[]>;
  where: (filter: Record<string, unknown>) => {
    all: () => Promise<Org[]>;
    first: () => Promise<Org | null>;
    update: (data: Record<string, unknown>) => Promise<Org>;
  };
};
type Db = { orm: { public: { Organization: OrgModel } } };
const db = prisma as unknown as Db;

export async function listOrganizations(
  status?: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED",
) {
  if (status) return db.orm.public.Organization.where({ status }).all();
  return db.orm.public.Organization.all();
}

export async function updateOrganizationStatus(
  orgId: number,
  status: "APPROVED" | "REJECTED" | "SUSPENDED",
  actorId?: number,
) {
  const existing = await db.orm.public.Organization.where({ id: orgId }).first();
  if (!existing) throw Object.assign(new Error("Organization not found"), { statusCode: 404 });
  const updated = await db.orm.public.Organization.where({ id: orgId }).update({
    status,
    updatedAt: new Date(),
  });
  await writeAuditLog({
    actorId: actorId ?? null,
    action: "organization.status_changed",
    target: `organization:${orgId}`,
    metadata: { organizationId: orgId, status },
  });
  return updated;
}
