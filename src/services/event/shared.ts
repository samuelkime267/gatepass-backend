import { prisma } from "@/lib/prisma";
import { cacheDelByPrefix } from "@/lib/cache";

export type Db = {
  orm: {
    public: {
      Event: {
        create: (data: Record<string, unknown>) => Promise<any>;
        where: (filter: Record<string, unknown>) => {
          first: (args?: Record<string, unknown>) => Promise<any>;
          update: (data: Record<string, unknown>) => Promise<any>;
          all: (args?: Record<string, unknown>) => Promise<any[]>;
        };
        all: (args?: Record<string, unknown>) => Promise<any[]>;
      };
      TicketType: {
        create: (data: Record<string, unknown>) => Promise<any>;
        where: (filter: Record<string, unknown>) => {
          first: (args?: Record<string, unknown>) => Promise<any>;
          update: (data: Record<string, unknown>) => Promise<any>;
          all: (args?: Record<string, unknown>) => Promise<any[]>;
        };
      };
      EventMedia: {
        create: (data: Record<string, unknown>) => Promise<any>;
        where: (filter: Record<string, unknown>) => {
          all: (args?: Record<string, unknown>) => Promise<any[]>;
        };
      };
    };
  };
};

export const db = prisma as unknown as Db;

export function err(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

export async function invalidateEventCache(eventId?: number) {
  await cacheDelByPrefix("events:");
  if (eventId) await cacheDelByPrefix(`event:${eventId}`);
}
