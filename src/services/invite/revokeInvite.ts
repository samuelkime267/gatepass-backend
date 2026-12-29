import { inviteModel, makeHttpError } from "@/services/invite/shared";
import { writeAuditLog } from "@/services/audit";

export async function revokeInvite(inviteId: number, organizationId?: number, actorId?: number) {
  const invite = await inviteModel().where({ id: inviteId }).first();
  if (!invite) throw makeHttpError("Invite not found", 404);
  if (organizationId && invite.organizationId !== organizationId) {
    throw makeHttpError("Forbidden for this organization", 403);
  }
  if (invite.status !== "PENDING") throw makeHttpError("Invite is not pending", 400);
  const updated = await inviteModel().where({ id: inviteId }).update({
    status: "REVOKED",
    revokedAt: new Date(),
    updatedAt: new Date(),
  });
  await writeAuditLog({
    actorId: actorId ?? null,
    action: "invite.revoked",
    target: `invite:${inviteId}`,
    metadata: { inviteId, organizationId: invite.organizationId },
  });
  return updated;
}
