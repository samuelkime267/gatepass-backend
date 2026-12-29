import type { CreateInviteInput } from "@/schemas/invite.schema";
import type { Role } from "@/services/auth/types";
import {
  assertInviteRoleAllowed,
  createInviteRecord,
  makeHttpError,
  normalizeEmail,
  userModel,
} from "@/services/invite/shared";
import { writeAuditLog } from "@/services/audit";

export async function createAdminInvite(input: CreateInviteInput, createdById: number) {
  const role = input.role as Role;
  if (role !== "ADMIN") throw makeHttpError("Admin invites must use ADMIN role", 400);

  const email = normalizeEmail(input.email);
  const existing = await userModel().where({ email }).first();
  if (existing && !existing.deletedAt) throw makeHttpError("User already exists", 409);

  const result = await createInviteRecord({
    type: "ADMIN",
    email,
    role: "ADMIN",
    organizationId: null,
    createdById,
  });
  await writeAuditLog({
    actorId: createdById,
    action: "invite.created",
    target: `invite:${result.invite.id}`,
    metadata: { type: "ADMIN", email, role: "ADMIN" },
  });
  return result;
}

export async function createOrgInvite(
  input: CreateInviteInput,
  actor: { id: number; role: Role; organizationId: number | null },
) {
  const role = input.role as Role;
  assertInviteRoleAllowed(role, actor.role);
  if (!actor.organizationId) throw makeHttpError("Organization context required", 403);
  if (role === "ADMIN") throw makeHttpError("Cannot invite ADMIN to organization", 400);

  const email = normalizeEmail(input.email);
  const existing = await userModel().where({ email }).first();
  if (existing && !existing.deletedAt) throw makeHttpError("User already exists", 409);

  const result = await createInviteRecord({
    type: "ORG_STAFF",
    email,
    role,
    organizationId: actor.organizationId,
    createdById: actor.id,
  });
  await writeAuditLog({
    actorId: actor.id,
    action: "invite.created",
    target: `invite:${result.invite.id}`,
    metadata: { type: "ORG_STAFF", email, role, organizationId: actor.organizationId },
  });
  return result;
}
