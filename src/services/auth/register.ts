import { hashPassword } from "@/utilities/password";
import type { RegisterInput } from "@/schemas/auth.schema";
import type { SafeUser } from "@/services/auth/types";
import {
  findUserByEmail,
  makeHttpError,
  sanitizeUser,
  sendVerificationOtp,
  userModel,
} from "@/services/auth/shared";

export async function register(input: RegisterInput): Promise<{ user: SafeUser; message: string }> {
  const existing = await findUserByEmail(input.email);
  if (existing && !existing.deletedAt) {
    throw makeHttpError("Email already in use", 409);
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();
  const user = await userModel().create({
    email: input.email,
    name: input.name?.trim() || null,
    passwordHash,
    provider: "credentials",
    role: "USER",
    isEmailVerified: false,
    createdAt: now,
    updatedAt: now,
  });

  await sendVerificationOtp(user);
  return { user: sanitizeUser(user), message: "Registration successful. OTP sent to email." };
}
