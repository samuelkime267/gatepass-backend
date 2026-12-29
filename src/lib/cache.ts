import { getRedis } from "@/lib/redis";

type CacheEntry = { value: string; expiresAt: number };
const memory = new Map<string, CacheEntry>();

function now() {
  return Date.now();
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (redis) {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now()) {
    memory.delete(key);
    return null;
  }
  return JSON.parse(entry.value) as T;
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const raw = JSON.stringify(value);
  const redis = getRedis();
  if (redis) {
    await redis.set(key, raw, "EX", ttlSeconds);
    return;
  }
  memory.set(key, { value: raw, expiresAt: now() + ttlSeconds * 1000 });
}

export async function cacheDel(key: string): Promise<void> {
  const redis = getRedis();
  if (redis) {
    await redis.del(key);
    return;
  }
  memory.delete(key);
}

export async function cacheDelByPrefix(prefix: string): Promise<void> {
  const redis = getRedis();
  if (redis) {
    const keys = await redis.keys(`${prefix}*`);
    if (keys.length > 0) await redis.del(...keys);
    return;
  }
  for (const key of memory.keys()) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
}
