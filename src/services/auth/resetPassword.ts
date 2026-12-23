import { hashPassword } from "@/utilities/password";
import { hashToken } from "@/utilities/token";
import type { ResetPasswordInput } from "@/schemas/auth.schema";
import { findUserByEmail, makeHttpError, userModel } from "@/services/auth/shared";

export async function resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
  const user = await findUserByEmail(input.email);
  if (!user || user.deletedAt || !user.resetPasswordTokenHash || !user.resetPasswordExpires) {
    throw makeHttpError("Invalid or expired reset token", 400);
  }
  if (new Date(user.resetPasswordExpires).getTime() < Date.now()) {
    throw makeHttpError("Invalid or expired reset token", 400);
  }
  if (hashToken(input.token) !== user.resetPasswordTokenHash) {
    throw makeHttpError("Invalid or expired reset token", 400);
  }

  const passwordHash = await hashPassword(input.newPassword);
  await userModel().where({ id: user.id }).update({
    passwordHash,
    resetPasswordTokenHash: null,
    resetPasswordExpires: null,
    refreshTokenHash: null,
  });
  return { message: "Password reset successful. Please log in." };
}
