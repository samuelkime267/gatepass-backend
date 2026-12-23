import type { AuthTokens, SafeUser } from "@/services/auth/types";
import {
  findUserByEmail,
  findUserById,
  issueTokens,
  makeHttpError,
  sanitizeUser,
  userModel,
} from "@/services/auth/shared";

export async function handleGoogleUser(profile: {
  email: string;
  name?: string;
  googleId: string;
}): Promise<{ user: SafeUser } & AuthTokens> {
  const email = profile.email.toLowerCase().trim();
  const existing = await findUserByEmail(email);
  let user = existing;

  if (user && user.deletedAt) {
    throw makeHttpError("Account is disabled", 403);
  }

  if (!user) {
    const now = new Date();
    user = await userModel().create({
      email,
      name: profile.name || null,
      googleId: profile.googleId,
      provider: "google",
      role: "USER",
      isEmailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  } else if (!user.googleId) {
    await userModel()
      .where({ id: user.id })
      .update({
        googleId: profile.googleId,
        isEmailVerified: true,
        provider: user.provider || "google",
      });
    user = await findUserById(user.id);
  } else if (user.googleId !== profile.googleId) {
    throw makeHttpError("Google account does not match", 401);
  }

  if (!user) throw makeHttpError("User not found", 404);
  const tokens = await issueTokens({ id: user.id, role: user.role });
  return { user: sanitizeUser(user), ...tokens };
}
