import { app } from "@/app";
import { env } from "@/config";
import { logger } from "@/utilities/logger";
import { createOrderExpiryWorker } from "@/lib/queue";
import { expireOrderIfNeeded, sweepExpiredOrders } from "@/services/checkout";

const worker = createOrderExpiryWorker(async (orderId) => {
  await expireOrderIfNeeded(orderId);
});

if (worker) {
  logger.info("Order expiry worker started");
} else {
  logger.warn("Order expiry worker not started (REDIS_URL not configured)");
}

// Sweeper: reconcile missed/stuck expired holds (e.g. worker crash / missed delayed job).
const SWEEP_INTERVAL_MS = 60_000;
setInterval(async () => {
  try {
    const expired = await sweepExpiredOrders(100);
    if (expired > 0) logger.info({ expired }, "Swept expired orders");
  } catch (err) {
    logger.error({ err }, "Order sweeper failed");
  }
}, SWEEP_INTERVAL_MS).unref();

app.listen(env.PORT, "0.0.0.0", () => {
  logger.info({ port: env.PORT }, "Server started");
});
