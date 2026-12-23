import { verifyToken } from "@/utilities/jwt";
import { hashToken } from "@/utilities/token";
import type { AuthTokens, SafeUser } from "@/services/auth/types";
import { findUserById, issueTokens, makeHttpError, sanitizeUser } from "@/services/auth/shared";

export async function refresh(input: {
  refreshToken: string;
}): Promise<{ user: SafeUser } & AuthTokens> {
  let payload: ReturnType<typeof verifyToken>;
  try {
    payload = verifyToken(input.refreshToken);
  } catch {
    throw makeHttpError("Invalid refresh token", 401);
  }
  if (payload.type !== "refresh") {
    throw makeHttpError("Invalid refresh token", 401);
  }

  const user = await findUserById(payload.sub);
  if (!user || user.deletedAt || !user.refreshTokenHash) {
    throw makeHttpError("Invalid refresh token", 401);
  }

  const matches = hashToken(input.refreshToken) === user.refreshTokenHash;
  if (!matches) {
    throw makeHttpError("Invalid refresh token", 401);
  }

  const tokens = await issueTokens({ id: user.id, role: user.role });
  return { user: sanitizeUser(user), ...tokens };
}
