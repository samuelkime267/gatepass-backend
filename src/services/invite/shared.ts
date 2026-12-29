import { prisma } from "@/lib/prisma";
import { env } from "@/config";
import { generateToken, hashToken } from "@/utilities/token";
import { sendEmail } from "@/utilities/mailer";
import type { Role } from "@/services/auth/types";

export type InviteType = "ADMIN" | "ORG_STAFF";
export type InviteStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export type DbInvite = {
  id: number;
  type: InviteType;
  email: string;
  role: Role;
  organizationId: number | null;
  tokenHash: string;
  expiresAt: Date;
  status: InviteStatus;
  createdById: number;
  acceptedById: number | null;
  usedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type DbUser = {
  id: number;
  email: string;
  name: string | null;
  role: Role;
  organizationId: number | null;
  deletedAt: Date | null;
};

type InviteModel = {
  where: (filter: Record<string, unknown>) => {
    first: (args?: Record<string, unknown>) => Promise<DbInvite | null>;
    update: (data: Record<string, unknown>) => Promise<DbInvite>;
  };
  create: (data: Record<string, unknown>) => Promise<DbInvite>;
  findMany?: (args?: Record<string, unknown>) => Promise<DbInvite[]>;
};
type UserModel = {
  where: (filter: Record<string, unknown>) => { first: () => Promise<DbUser | null> };
};
type Orm = { orm: { public: { Invite: InviteModel; User: UserModel } } };

export const db = prisma as unknown as Orm;
export const inviteModel = () => db.orm.public.Invite;
export const userModel = () => db.orm.public.User;

export function makeHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  return Object.assign(new Error(message), { statusCode });
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function assertInviteRoleAllowed(role: Role, inviterRole: Role) {
  if (inviterRole === "ADMIN") {
    if (role !== "ADMIN") throw makeHttpError("Admins can only invite admins", 403);
    return;
  }
  if (inviterRole === "ORG_OWNER") {
    if (role !== "ORG_MANAGER" && role !== "GATE_STAFF") {
      throw makeHttpError("Owners can invite ORG_MANAGER or GATE_STAFF only", 403);
    }
    return;
  }
  if (inviterRole === "ORG_MANAGER") {
    if (role !== "GATE_STAFF") {
      throw makeHttpError("Managers can invite GATE_STAFF only", 403);
    }
    return;
  }
  throw makeHttpError("Forbidden", 403);
}

export async function createInviteRecord(input: {
  type: InviteType;
  email: string;
  role: Role;
  organizationId: number | null;
  createdById: number;
}) {
  const token = generateToken(32);
  const tokenHash = hashToken(token);
  const now = new Date();
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

  // best-effort: revoke existing pending invites for same email/scope/type
  // (Prisma 8 query API varies; keep simple by creating a new one and checking on accept)

  const invite = await inviteModel().create({
    type: input.type,
    email: normalizeEmail(input.email),
    role: input.role,
    organizationId: input.organizationId,
    tokenHash,
    expiresAt,
    status: "PENDING",
    createdById: input.createdById,
    createdAt: now,
    updatedAt: now,
  });

  const inviteLink = `${env.FRONTEND_URL.replace(/\/$/, "")}/accept-invite?token=${encodeURIComponent(token)}`;
  await sendEmail(
    input.email,
    "You have been invited to GatePass",
    `You have been invited to GatePass as ${input.role}.\n\nAccept your invite using this link (expires in 72 hours):\n${inviteLink}\n\nIf you did not expect this invite, you can ignore this email.`,
  );

  return { invite, inviteLink };
}

export function getInviteExpiryState(invite: DbInvite): InviteStatus {
  if (invite.status !== "PENDING") return invite.status;
  if (new Date(invite.expiresAt).getTime() < Date.now()) return "EXPIRED";
  return "PENDING";
}
