import { hashToken } from "@/utilities/token";
import { inviteModel, getInviteExpiryState, makeHttpError } from "@/services/invite/shared";

export async function verifyInvite(token: string) {
  const tokenHash = hashToken(token);
  const invite = await (inviteModel() as any)
    .where({ tokenHash })
    .first({ include: { organization: true } });
  if (!invite) throw makeHttpError("Invite not found", 404);

  const status = getInviteExpiryState(invite);
  if (status !== "PENDING") {
    if (status === "EXPIRED") {
      await (inviteModel() as any)
        .where({ id: invite.id })
        .update({ status: "EXPIRED", updatedAt: new Date() });
    }
    throw makeHttpError(`Invite is ${status.toLowerCase()}`, 400);
  }

  return {
    email: invite.email,
    role: invite.role,
    type: invite.type,
    organizationId: invite.organizationId,
    organizationName: invite.organization?.name ?? null,
    expiresAt: invite.expiresAt,
  };
}
