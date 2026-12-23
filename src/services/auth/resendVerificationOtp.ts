import type { ResendOtpInput } from "@/schemas/auth.schema";
import { findUserByEmail, sendVerificationOtp } from "@/services/auth/shared";

export async function resendVerificationOtp(input: ResendOtpInput): Promise<{ message: string }> {
  const user = await findUserByEmail(input.email);
  if (!user || user.deletedAt) {
    return { message: "If the account exists, an OTP has been sent." };
  }
  if (user.isEmailVerified) {
    return { message: "Email already verified." };
  }
  await sendVerificationOtp(user);
  return { message: "If the account exists, an OTP has been sent." };
}
