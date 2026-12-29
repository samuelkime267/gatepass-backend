import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/utilities/password";
import { sendVerificationOtp } from "@/services/auth/shared";
import type { OrgRegisterInput } from "@/schemas/org.schema";
import { writeAuditLog } from "@/services/audit";

type UserRow = {
  id: number;
  email: string;
  name: string | null;
  role: string;
  deletedAt: Date | null;
};
type OrgRow = { id: number; name: string; status: string; ownerId: number };
type Db = {
  orm: {
    public: {
      User: {
        where: (filter: Record<string, unknown>) => {
          first: () => Promise<UserRow | null>;
          update: (data: Record<string, unknown>) => Promise<UserRow>;
        };
        create: (data: Record<string, unknown>) => Promise<UserRow>;
      };
      Organization: {
        create: (data: Record<string, unknown>) => Promise<OrgRow>;
      };
    };
  };
};
const db = prisma as unknown as Db;

function err(message: string, statusCode: number) {
  return Object.assign(new Error(message), { statusCode });
}

export async function registerOrganization(input: OrgRegisterInput) {
  const email = input.email.toLowerCase().trim();
  const existing = await db.orm.public.User.where({ email }).first();
  if (existing && !existing.deletedAt) throw err("Email already in use", 409);

  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  const user = await db.orm.public.User.create({
    email,
    name: input.name.trim(),
    passwordHash,
    provider: "credentials",
    role: "ORG_OWNER",
    isEmailVerified: false,
    createdAt: now,
    updatedAt: now,
  });

  const org = await db.orm.public.Organization.create({
    name: input.organizationName.trim(),
    email,
    ownerId: user.id,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
  });

  await db.orm.public.User.where({ id: user.id }).update({
    organizationId: org.id,
    updatedAt: now,
  });

  await sendVerificationOtp(user);
  await writeAuditLog({
    actorId: user.id,
    action: "organization.registered",
    target: `organization:${org.id}`,
    metadata: { organizationId: org.id, ownerId: user.id, email: user.email },
  });

  return { user: { ...user, organizationId: org.id }, organization: org };
}
