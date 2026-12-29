export type Role = "USER" | "ADMIN" | "ORG_OWNER" | "ORG_MANAGER" | "GATE_STAFF";

export type DbUser = {
  id: number;
  email: string;
  name: string | null;
  passwordHash: string | null;
  googleId: string | null;
  provider: string | null;
  role: Role;
  isEmailVerified: boolean;
  emailVerificationOtpHash: string | null;
  emailVerificationOtpExpires: Date | null;
  resetPasswordTokenHash: string | null;
  resetPasswordExpires: Date | null;
  refreshTokenHash: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type SafeUser = Omit<
  DbUser,
  "passwordHash" | "refreshTokenHash" | "emailVerificationOtpHash" | "resetPasswordTokenHash"
>;

export type AuthTokens = { accessToken: string; refreshToken: string };

export type LoginResult =
  | { user: SafeUser; accessToken: string; refreshToken: string }
  | { user: SafeUser; requiresEmailVerification: true; message: string };

type UserModel = {
  where: (filter: Record<string, unknown>) => {
    first: () => Promise<DbUser | null>;
    update: (data: Record<string, unknown>) => Promise<DbUser>;
  };
  create: (data: Record<string, unknown>) => Promise<DbUser>;
};

export type Orm = {
  orm: {
    public: {
      User: UserModel;
    };
  };
};
