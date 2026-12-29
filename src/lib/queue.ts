import { Queue, Worker, type JobsOptions } from "bullmq";
import { env } from "@/config";
import { logger } from "@/utilities/logger";

export const ORDER_EXPIRY_QUEUE = "order-expiry";

let orderExpiryQueue: Queue | null = null;

function getConnection() {
  if (!env.REDIS_URL) return null;
  // BullMQ accepts ioredis connection options via URL by passing connection.
  return { url: env.REDIS_URL, maxRetriesPerRequest: null as null };
}

export function getOrderExpiryQueue(): Queue | null {
  const connection = getConnection();
  if (!connection) return null;
  if (!orderExpiryQueue) {
    orderExpiryQueue = new Queue(ORDER_EXPIRY_QUEUE, { connection });
  }
  return orderExpiryQueue;
}

export async function enqueueOrderExpiry(orderId: number, expiresAt: Date): Promise<void> {
  const queue = getOrderExpiryQueue();
  if (!queue) {
    logger.warn({ orderId }, "REDIS_URL not configured; order expiry job not scheduled");
    return;
  }
  const delay = Math.max(0, expiresAt.getTime() - Date.now());
  const options: JobsOptions = {
    delay,
    jobId: `order-expiry-${orderId}`,
    removeOnComplete: true,
    removeOnFail: 100,
  };
  await queue.add("expire-order", { orderId }, options);
}

export function createOrderExpiryWorker(
  processor: (orderId: number) => Promise<void>,
): Worker | null {
  const connection = getConnection();
  if (!connection) return null;
  const worker = new Worker(
    ORDER_EXPIRY_QUEUE,
    async (job) => {
      const orderId = Number((job.data as { orderId?: unknown }).orderId);
      if (!Number.isInteger(orderId)) return;
      await processor(orderId);
    },
    { connection },
  );
  worker.on("failed", (job, err) => {
    logger.error({ err, jobId: job?.id }, "Order expiry job failed");
  });
  return worker;
}
