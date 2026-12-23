import { verifyOtp } from "@/utilities/otp";
import type { VerifyEmailInput } from "@/schemas/auth.schema";
import type { AuthTokens, SafeUser } from "@/services/auth/types";
import {
  findUserByEmail,
  findUserById,
  issueTokens,
  makeHttpError,
  sanitizeUser,
  userModel,
} from "@/services/auth/shared";

export async function verifyEmail(
  input: VerifyEmailInput,
): Promise<{ user: SafeUser; message: string } & AuthTokens> {
  const user = await findUserByEmail(input.email);
  if (!user || user.deletedAt) {
    throw makeHttpError("Invalid verification request", 400);
  }
  if (user.isEmailVerified) {
    const tokens = await issueTokens({ id: user.id, role: user.role });
    return { user: sanitizeUser(user), ...tokens, message: "Email already verified." };
  }
  if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpires) {
    throw makeHttpError("No OTP found. Please request a new one.", 400);
  }
  if (new Date(user.emailVerificationOtpExpires).getTime() < Date.now()) {
    throw makeHttpError("OTP expired. Please request a new one.", 400);
  }
  if (!verifyOtp(input.otp, user.emailVerificationOtpHash)) {
    throw makeHttpError("Invalid OTP", 400);
  }

  await userModel().where({ id: user.id }).update({
    isEmailVerified: true,
    emailVerificationOtpHash: null,
    emailVerificationOtpExpires: null,
  });

  const updated = await findUserById(user.id);
  if (!updated) throw makeHttpError("User not found", 404);
  const tokens = await issueTokens({ id: updated.id, role: updated.role });
  return { user: sanitizeUser(updated), ...tokens, message: "Email verified successfully." };
}
