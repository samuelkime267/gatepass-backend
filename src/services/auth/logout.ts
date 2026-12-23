import { userModel } from "@/services/auth/shared";

export async function logout(input: { userId: number }): Promise<{ message: string }> {
  await userModel().where({ id: input.userId }).update({ refreshTokenHash: null });
  return { message: "Logged out successfully." };
}
