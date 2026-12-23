import { Router } from "express";
import { passport } from "@/config/passport";
import {
  register,
  login,
  refreshToken,
  verifyEmail,
  resendVerificationOtp,
  requestPasswordReset,
  resetPassword,
  logout,
  googleCallback,
  me,
} from "@/controllers/auth";
import { authenticate } from "@/middleware/auth";
import {
  otpBurstLimiter,
  otpCooldownLimiter,
  passwordResetBurstLimiter,
  passwordResetCooldownLimiter,
} from "@/middleware/rateLimit";

export const authRoutes = Router();
const router = authRoutes;

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refreshToken);

router.post("/verify-email", otpCooldownLimiter, otpBurstLimiter, verifyEmail);
router.post("/resend-otp", otpCooldownLimiter, otpBurstLimiter, resendVerificationOtp);

router.post(
  "/forgot-password",
  passwordResetCooldownLimiter,
  passwordResetBurstLimiter,
  requestPasswordReset,
);
router.post(
  "/reset-password",
  passwordResetCooldownLimiter,
  passwordResetBurstLimiter,
  resetPassword,
);

router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"], session: false }),
);
router.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/auth/google/failure" }),
  googleCallback,
);
router.get("/google/failure", (_req, res) => {
  res.status(401).json({ status: "error", message: "Google authentication failed", data: null });
});

router.post("/logout", authenticate, logout);
router.get("/me", authenticate, me);
