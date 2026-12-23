import type { Request, Response, NextFunction, RequestHandler } from "express";
import { verifyToken } from "@/utilities/jwt";
import { prisma } from "@/lib/prisma";

export type Role = "USER" | "ORGANIZER" | "ADMIN" | "STAFF";

export type AuthUser = { id: number; role: Role; email: string; isEmailVerified: boolean };
export type AuthRequest = Request & { user?: AuthUser };

type DbUserRow = {
  id: number;
  role: Role;
  email: string;
  isEmailVerified: boolean;
  deletedAt: Date | null;
};

type UserModel = {
  where: (filter: Record<string, unknown>) => { first: () => Promise<DbUserRow | null> };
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
      res.status(401).json({ status: "error", message: "Unauthorized", data: null });
      return;
    }

    const payload = verifyToken(token);
    if (payload.type !== "access") {
      res.status(401).json({ status: "error", message: "Invalid token", data: null });
      return;
    }

    const db = prisma as unknown as Orm;
    const user = await db.orm.public.User.where({ id: payload.sub }).first();
    if (!user || user.deletedAt) {
      res.status(401).json({ status: "error", message: "Unauthorized", data: null });
      return;
    }

    authReq.user = {
      id: user.id,
      role: user.role,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    };
    next();
  } catch {
    res.status(401).json({ status: "error", message: "Unauthorized", data: null });
  }
}

export function authorize(...roles: Role[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as AuthRequest;
    if (!authReq.user) {
      res.status(401).json({ status: "error", message: "Unauthorized", data: null });
      return;
    }
    if (!roles.includes(authReq.user.role)) {
      res.status(403).json({ status: "error", message: "Forbidden", data: null });
      return;
    }
    next();
  };
}
