import { generateToken, hashToken } from "@/utilities/token";
import { sendEmail } from "@/utilities/mailer";
import { env } from "@/config";
import type { ForgotPasswordInput } from "@/schemas/auth.schema";
import { findUserByEmail, userModel } from "@/services/auth/shared";

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<{ message: string }> {
  const user = await findUserByEmail(input.email);
  if (!user || user.deletedAt) {
    return { message: "If the account exists, a reset link has been sent." };
  }

  const token = generateToken(32);
  const resetPasswordTokenHash = hashToken(token);
  const resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await userModel().where({ id: user.id }).update({
    resetPasswordTokenHash,
    resetPasswordExpires,
  });

  const resetLink = `${env.FRONTEND_URL.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(input.email)}`;
  await sendEmail(
    input.email,
    "Reset your GatePass password",
    `Hi ${user.name || "there"},\n\nUse the link below to reset your password (expires in 30 minutes):\n${resetLink}\n\nIf you did not request this, ignore this email.`,
  );
  return { message: "If the account exists, a reset link has been sent." };
}
