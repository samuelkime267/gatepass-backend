import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/services/audit";

type StaffUser = { id: number; organizationId: number | null; role: string };
type UserModel = {
  where: (filter: Record<string, unknown>) => {
    all: () => Promise<StaffUser[]>;
    first: () => Promise<StaffUser | null>;
    update: (data: Record<string, unknown>) => Promise<StaffUser>;
  };
};
type Db = { orm: { public: { User: UserModel } } };
const db = prisma as unknown as Db;

function err(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

export async function listOrgStaff(organizationId: number) {
  return db.orm.public.User.where({ organizationId }).all();
}

export async function updateOrgStaffRole(input: {
  organizationId: number;
  userId: number;
  role: "ORG_MANAGER" | "GATE_STAFF";
  actorRole: "ORG_OWNER" | "ORG_MANAGER" | "ADMIN";
}) {
  const user = await db.orm.public.User.where({ id: input.userId }).first();
  if (!user || user.organizationId !== input.organizationId)
    throw err("Staff member not found", 404);
  if (user.role === "ORG_OWNER" || user.role === "ADMIN") throw err("Cannot modify this user", 403);
  if (input.actorRole === "ORG_MANAGER" && user.role !== "GATE_STAFF") {
    throw err("Managers can only manage gate staff", 403);
  }
  const updated = await db.orm.public.User.where({ id: input.userId }).update({
    role: input.role,
    updatedAt: new Date(),
  });
  await writeAuditLog({
    action: "org.staff.role_updated",
    target: `user:${input.userId}`,
    metadata: {
      organizationId: input.organizationId,
      userId: input.userId,
      role: input.role,
      actorRole: input.actorRole,
    },
  });
  return updated;
}

export async function removeOrgStaff(input: {
  organizationId: number;
  userId: number;
  actorRole: "ORG_OWNER" | "ORG_MANAGER" | "ADMIN";
}) {
  const user = await db.orm.public.User.where({ id: input.userId }).first();
  if (!user || user.organizationId !== input.organizationId)
    throw err("Staff member not found", 404);
  if (user.role === "ORG_OWNER" || user.role === "ADMIN") throw err("Cannot remove this user", 403);
  if (input.actorRole === "ORG_MANAGER" && user.role !== "GATE_STAFF") {
    throw err("Managers can only remove gate staff", 403);
  }
  const updated = await db.orm.public.User.where({ id: input.userId }).update({
    deletedAt: new Date(),
    refreshTokenHash: null,
    updatedAt: new Date(),
  });
  await writeAuditLog({
    action: "org.staff.removed",
    target: `user:${input.userId}`,
    metadata: {
      organizationId: input.organizationId,
      userId: input.userId,
      actorRole: input.actorRole,
    },
  });
  return updated;
}
