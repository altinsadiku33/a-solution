import { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";

export interface AuthRequest extends Request {
  userId?: number;
}

let cachedUserId: number | null = null;

// ponytail: single-user personal app, no login. Add real auth back if this ever has multiple users.
export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (cachedUserId === null) {
    const user = await prisma.user.findFirst({ orderBy: { id: "asc" } });
    if (!user) {
      return res.status(500).json({ error: "No user found. Run npm run db:seed." });
    }
    cachedUserId = user.id;
  }
  req.userId = cachedUserId;
  next();
}
