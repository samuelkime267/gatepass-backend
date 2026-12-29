import { z } from "zod";

export const orgRegisterSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  name: z.string().trim().min(1).max(100),
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
});

export const orgStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "SUSPENDED"]),
});

export const updateStaffRoleSchema = z.object({
  role: z.enum(["ORG_MANAGER", "GATE_STAFF"]),
});

export type OrgRegisterInput = z.infer<typeof orgRegisterSchema>;
export type OrgStatusInput = z.infer<typeof orgStatusSchema>;
export type UpdateStaffRoleInput = z.infer<typeof updateStaffRoleSchema>;
