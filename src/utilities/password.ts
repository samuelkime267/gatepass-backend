import argon2 from "argon2";
import { env } from "@/config";

const hashOptions = {
  type: argon2.argon2id,
  secret: Buffer.from(env.HASH_SECRET),
};

export async function hashPassword(password: string): Promise<string> {
  return (argon2.hash as any)(password, hashOptions);
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  return (argon2.verify as any)(hash, password, hashOptions);
}
