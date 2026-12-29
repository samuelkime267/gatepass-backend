import type { Request, Response, NextFunction, RequestHandler } from "express";
import { verifyToken } from "@/utilities/jwt";
import { prisma } from "@/lib/prisma";

export type Role = "USER" | "ADMIN" | "ORG_OWNER" | "ORG_MANAGER" | "GATE_STAFF";
export type OrganizationStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AuthUser = {
  id: number;
  role: Role;
  email: string;
  isEmailVerified: boolean;
  organizationId: number | null;
  organizationStatus: OrganizationStatus | null;
};
export type AuthRequest = Request & { user?: AuthUser };

type DbOrgRow = { id: number; status: OrganizationStatus } | null;
type DbUserRow = {
  id: number;
  role: Role;
  email: string;
  isEmailVerified: boolean;
  organizationId: number | null;
  deletedAt: Date | null;
  organization: DbOrgRow;
};

type UserModel = {
  where: (filter: Record<string, unknown>) => {
    first: (args?: Record<string, unknown>) => Promise<DbUserRow | null>;
  };
};
type Orm = { orm: { public: { User: UserModel } } };

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authReq = req as AuthRequest;
  try {
    const header = authReq.headers.authorization;
    const bearer = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    const cookieToken =
      typeof authReq.cookies?.accessToken === "string" ? authReq.cookies.accessToken : undefined;
    const token = bearer || cookieToken;
    if (!token) {
      res.status(401).json({ success: false, error: { message: "Unauthorized" } });
      return;
    }

    const payload = verifyToken(token);
    if (payload.type !== "access") {
      res.status(401).json({ success: false, error: { message: "Invalid token" } });
      return;
    }

    const db = prisma as unknown as Orm;
    const user = await db.orm.public.User.where({ id: payload.sub }).first({
      include: { organization: true },
    });
    if (!user || user.deletedAt) {
      res.status(401).json({ success: false, error: { message: "Unauthorized" } });
      return;
    }

    authReq.user = {
      id: user.id,
      role: user.role,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      organizationId: user.organizationId ?? null,
      organizationStatus: user.organization?.status ?? null,
    };
    next();
  } catch {
    res.status(401).json({ success: false, error: { message: "Unauthorized" } });
  }
}

export function authorize(...roles: Role[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      res.status(401).json({ success: false, error: { message: "Unauthorized" } });
      return;
    }
    if (!roles.includes(authReq.user.role)) {
      res.status(403).json({ success: false, error: { message: "Forbidden" } });
      return;
    }
    next();
  };
}

export const requireRole = authorize;

export function requireApprovedOrganization(): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    const user = authReq.user;
    if (!user) {
      res.status(401).json({ success: false, error: { message: "Unauthorized" } });
      return;
    }
    if (user.role === "ADMIN") {
      next();
      return;
    }
    if (!user.organizationId) {
      res.status(403).json({ success: false, error: { message: "Organization context required" } });
      return;
    }
    if (user.organizationStatus === "PENDING") {
      res.status(403).json({
        success: false,
        error: { message: "Organization approval pending", details: { code: "ORG_PENDING" } },
      });
      return;
    }
    if (user.organizationStatus === "REJECTED") {
      res.status(403).json({
        success: false,
        error: { message: "Organization was rejected", details: { code: "ORG_REJECTED" } },
      });
      return;
    }
    if ((user.organizationStatus as string) === "SUSPENDED") {
      res.status(403).json({
        success: false,
        error: { message: "Organization is suspended", details: { code: "ORG_SUSPENDED" } },
      });
      return;
    }
    next();
  };
}

export function requireOrganizationMatch(paramName = "orgId"): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    const user = authReq.user;
    if (!user) {
      res.status(401).json({ success: false, error: { message: "Unauthorized" } });
      return;
    }
    if (user.role === "ADMIN") {
      next();
      return;
    }
    const raw = req.params[paramName];
    const orgId = Number(raw);
    if (!Number.isInteger(orgId) || !user.organizationId || user.organizationId !== orgId) {
      res
        .status(403)
        .json({ success: false, error: { message: "Forbidden for this organization" } });
      return;
    }
    next();
  };
}
