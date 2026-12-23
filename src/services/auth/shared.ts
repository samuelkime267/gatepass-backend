import { prisma } from "@/lib/prisma";
import { signAccessToken, signRefreshToken } from "@/utilities/jwt";
import { generateOtp, hashOtp } from "@/utilities/otp";
import { hashToken } from "@/utilities/token";
import { sendEmail } from "@/utilities/mailer";
import type { AuthTokens, DbUser, Orm, Role, SafeUser } from "@/services/auth/types";

const db = prisma as unknown as Orm;

export function userModel() {
  return db.orm.public.User;
}

export function sanitizeUser(user: DbUser): SafeUser {
  const {
    passwordHash,
    refreshTokenHash,
    emailVerificationOtpHash,
    resetPasswordTokenHash,
    ...safe
  } = user;
  return safe;
}

export function makeHttpError(message: string, statusCode: number): Error & { statusCode: number } {
  return Object.assign(new Error(message), { statusCode });
}

export async function findUserByEmail(email: string): Promise<DbUser | null> {
  return userModel().where({ email: email.toLowerCase() }).first();
}

export async function findUserById(id: number): Promise<DbUser | null> {
  return userModel().where({ id }).first();
}

export async function issueTokens(user: { id: number; role: Role }): Promise<AuthTokens> {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken({ sub: user.id, role: user.role });
  const refreshTokenHash = hashToken(refreshToken);
  await userModel().where({ id: user.id }).update({ refreshTokenHash });
  return { accessToken, refreshToken };
}

export async function sendVerificationOtp(
  user: Pick<DbUser, "id" | "email" | "name">,
): Promise<void> {
  const otp = generateOtp(6);
  const emailVerificationOtpHash = hashOtp(otp);
  const emailVerificationOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await userModel().where({ id: user.id }).update({
    emailVerificationOtpHash,
    emailVerificationOtpExpires,
  });
  await sendEmail(
    user.email,
    "Verify your GatePass email",
    `Hi ${user.name || "there"},\n\nYour GatePass verification code is: ${otp}\nThis code expires in 10 minutes.\n\nIf you did not create this account, you can ignore this email.`,
  );
}
