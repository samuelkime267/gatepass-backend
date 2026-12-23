import { verifyPassword } from "@/utilities/password";
import type { LoginInput } from "@/schemas/auth.schema";
import type { LoginResult } from "@/services/auth/types";
import {
  findUserByEmail,
  issueTokens,
  makeHttpError,
  sanitizeUser,
  sendVerificationOtp,
} from "@/services/auth/shared";

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await findUserByEmail(input.email);
  if (!user || user.deletedAt || !user.passwordHash) {
    throw makeHttpError("Invalid credentials", 401);
  }

  const ok = await verifyPassword(user.passwordHash, input.password);
  if (!ok) {
    throw makeHttpError("Invalid credentials", 401);
  }

  if (!user.isEmailVerified) {
    await sendVerificationOtp(user);
    return {
      user: sanitizeUser(user),
      requiresEmailVerification: true,
      message: "Email not verified. A new OTP has been sent.",
    };
  }

  const tokens = await issueTokens({ id: user.id, role: user.role });
  return { user: sanitizeUser(user), ...tokens };
}
