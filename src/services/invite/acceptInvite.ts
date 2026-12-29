import type { AcceptInviteInput } from "@/schemas/invite.schema";
import { hashPassword } from "@/utilities/password";
import { hashToken } from "@/utilities/token";
import { prisma } from "@/lib/prisma";
import {
  getInviteExpiryState,
  inviteModel,
  makeHttpError,
  normalizeEmail,
} from "@/services/invite/shared";
import { writeAuditLog } from "@/services/audit";

type UserModel = {
  where: (filter: Record<string, unknown>) => { first: () => Promise<any> };
  create: (data: Record<string, unknown>) => Promise<any>;
  update?: (data: Record<string, unknown>) => Promise<any>;
};
const db = prisma as unknown as { orm: { public: { User: UserModel } } };

export async function acceptInvite(input: AcceptInviteInput) {
  const tokenHash = hashToken(input.token);
  const invite = await inviteModel().where({ tokenHash }).first();
  if (!invite) throw makeHttpError("Invite not found", 404);

  const status = getInviteExpiryState(invite);
  if (status !== "PENDING") {
    throw makeHttpError(`Invite is ${status.toLowerCase()}`, 400);
  }

  const email = normalizeEmail(invite.email);
  const existing = await db.orm.public.User.where({ email }).first();
  if (existing && !existing.deletedAt) {
    throw makeHttpError("User already exists", 409);
  }

  const now = new Date();
  const passwordHash = await hashPassword(input.password);
  const user = await db.orm.public.User.create({
    email,
    name: input.name.trim(),
    passwordHash,
    provider: "credentials",
    role: invite.role,
    organizationId: invite.organizationId,
    isEmailVerified: true,
    createdAt: now,
    updatedAt: now,
  });

  await inviteModel().where({ id: invite.id }).update({
    status: "ACCEPTED",
    acceptedById: user.id,
    usedAt: now,
    updatedAt: now,
  });

  await writeAuditLog({
    actorId: user.id,
    action: "invite.accepted",
    target: `invite:${invite.id}`,
    metadata: {
      inviteId: invite.id,
      role: invite.role,
      organizationId: invite.organizationId,
      email,
    },
  });

  return { user, invite };
}
