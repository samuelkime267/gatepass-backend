import { db, getInviteExpiryState } from "@/services/invite/shared";

export async function listAdminInvites() {
  const rows = (await (db.orm.public.Invite as any).where({ type: "ADMIN" }).all()) as any[];
  return rows.map((invite) => ({ ...invite, status: getInviteExpiryState(invite) }));
}

export async function listOrgInvites(organizationId: number) {
  const rows = (await (db.orm.public.Invite as any).where({ organizationId }).all()) as any[];
  return rows.map((invite) => ({ ...invite, status: getInviteExpiryState(invite) }));
}
