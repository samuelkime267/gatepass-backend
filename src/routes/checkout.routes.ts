import { Router } from "express";
import {
  initializePaymentController,
  requestCheckoutOtpController,
  reserveCheckoutController,
  verifyCheckoutOtpController,
} from "@/controllers/checkout";
import { otpCooldownLimiter, otpBurstLimiter } from "@/middleware/rateLimit";

export const checkoutRoutes = Router();

checkoutRoutes.post(
  "/otp/request",
  otpCooldownLimiter,
  otpBurstLimiter,
  requestCheckoutOtpController,
);
checkoutRoutes.post("/otp/verify", otpBurstLimiter, verifyCheckoutOtpController);
// Canonical workflow names
checkoutRoutes.post("/reserve", otpBurstLimiter, reserveCheckoutController);
checkoutRoutes.post("/payment/initialize", otpBurstLimiter, initializePaymentController);
checkoutRoutes.post("/payment/retry", otpBurstLimiter, initializePaymentController);

// REST-style aliases (v1 resource naming)
checkoutRoutes.post("/", reserveCheckoutController); // POST /api/v1/reservations
checkoutRoutes.post("/:orderId/checkout", (req, res, next) => {
  req.body = { ...(req.body as object), orderId: Number(req.params.orderId) };
  return Promise.resolve(initializePaymentController(req, res)).catch(next);
});
checkoutRoutes.post("/:orderId/payment/retry", (req, res, next) => {
  req.body = { ...(req.body as object), orderId: Number(req.params.orderId) };
  return Promise.resolve(initializePaymentController(req, res)).catch(next);
});
checkoutRoutes.get("/orders/:reference", (req, res, next) =>
  Promise.resolve(
    (async () => {
      const { getOrderStatusController } = await import("@/controllers/checkout");
      return getOrderStatusController(req, res);
    })(),
  ).catch(next),
);
checkoutRoutes.post("/payment/verify", (req, res, next) =>
  Promise.resolve(
    (async () => {
      const { verifyPaymentController } = await import("@/controllers/checkout");
      return verifyPaymentController(req, res);
    })(),
  ).catch(next),
);
