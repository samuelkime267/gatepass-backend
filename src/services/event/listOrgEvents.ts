import { db } from "@/services/event/shared";

export async function listOrgEvents(organizationId: number) {
  const events = await (db.orm.public.Event.where({ organizationId }) as any)
    .include({ ticketTypes: true, media: true })
    .orderBy({ createdAt: "desc" })
    .all();
  return (events as any[]).filter((e) => !e.deletedAt);
}
