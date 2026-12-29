import IORedis from "ioredis";
import { env } from "@/config";
import { logger } from "@/utilities/logger";

let redis: IORedis | null = null;

export function getRedis(): IORedis | null {
  if (!env.REDIS_URL) return null;
  if (!redis) {
    redis = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
    redis.on("error", (err) => logger.error({ err }, "Redis error"));
  }
  return redis;
}

export async function closeRedis(): Promise<void> {
  if (redis) {
    await redis.quit();
    redis = null;
  }
}
