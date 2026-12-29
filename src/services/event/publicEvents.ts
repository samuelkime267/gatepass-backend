import { db } from "@/services/event/shared";
import { cacheGet, cacheSet } from "@/lib/cache";

const TTL = 60; // seconds

export async function listPublicEvents() {
  const key = "events:public:list";
  const cached = await cacheGet<unknown[]>(key);
  if (cached) return cached;

  // Published, not deleted. Keep simple.
  const events = await (db.orm.public.Event.where({ isPublished: true }) as any).all({
    include: { ticketTypes: true, media: true },
    orderBy: { startTime: "asc" },
  });
  const visible = (events as any[]).filter((e) => !e.deletedAt);
  await cacheSet(key, visible, TTL);
  return visible;
}

export async function getPublicEventById(eventId: number) {
  const key = `event:${eventId}:public`;
  const cached = await cacheGet<unknown>(key);
  if (cached) return cached;

  const event = await (db.orm.public.Event.where({ id: eventId }) as any).first({
    include: { ticketTypes: true, media: true },
  });
  if (!event || event.deletedAt || !event.isPublished) {
    return null;
  }
  await cacheSet(key, event, TTL);
  return event;
}
