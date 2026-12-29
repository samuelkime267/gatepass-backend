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
checkoutRoutes.post("/reserve", reserveCheckoutController);
checkoutRoutes.post("/payment/initialize", initializePaymentController);
checkoutRoutes.post("/payment/retry", initializePaymentController);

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
