import { db } from "@/services/event/shared";

export async function listOrgEvents(organizationId: number) {
  const events = await (db.orm.public.Event.where({ organizationId }) as any).all({
    include: { ticketTypes: true, media: true },
    orderBy: { createdAt: "desc" },
  });
  return (events as any[]).filter((e) => !e.deletedAt);
}
