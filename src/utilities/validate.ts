import type { ZodType } from "zod";

export function parseBody<T>(
  schema: ZodType<T>,
  body: unknown,
): { success: true; data: T } | { success: false; message: string } {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues.map((i) => i.message).join(", ") || "Invalid request body";
    return { success: false, message };
  }
  return { success: true, data: result.data };
}
