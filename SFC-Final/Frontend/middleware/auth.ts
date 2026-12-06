import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { config } from '../lib/config';
import { UnauthorizedError } from '../lib/errors';
import { db } from '../db';
import { users, type UserRole } from '../db/schema';

export interface AuthenticatedUser {
  id: string;
  employeeCode: string;
  username: string;
  fullName: string;
  displayLabel: string;
  email: string;
  role: UserRole;
  plantId: string | null;
  zoneId: string | null;
  areaId: string | null;
  isServiceAccount?: boolean;
}

export interface JwtPayload {
  sub: string;
  username: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function timingSafeMatch(provided: string, expected: string): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function extractAuthToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieToken = req.cookies?.sfc_5s_token;
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }
  return null;
}

export function signAuthToken(user: {
  id: string;
  username: string;
  role: UserRole;
}): string {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    config.JWT_SECRET,
    {
      expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    }
  );
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const serviceHeader = req.headers['x-service-token'];
    const token = extractAuthToken(req);

    // Check internal Django-to-Express escalation service token
    const candidateServiceToken =
      typeof serviceHeader === 'string' ? serviceHeader.trim() : token;
    if (
      candidateServiceToken &&
      config.EXPRESS_SERVICE_TOKEN &&
      timingSafeMatch(candidateServiceToken, config.EXPRESS_SERVICE_TOKEN)
    ) {
      req.user = {
        id: 'svc-bridge',
        employeeCode: 'SVC-BRIDGE',
        username: 'django_bridge_service',
        fullName: 'RedFlag Escalation Bridge',
        displayLabel: 'RedFlag Escalation Bridge (5S Champion)',
        email: 'bridge@sfc.internal',
        role: '5S Champion',
        plantId: null,
        zoneId: null,
        areaId: null,
        isServiceAccount: true,
      };
      next();
      return;
    }

    if (!token) {
      throw new UnauthorizedError('Authentication token is required');
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }

    if (!decoded?.sub) {
      throw new UnauthorizedError('Invalid authentication token payload');
    }

    const [userRow] = await db
      .select({
        id: users.id,
        employeeCode: users.employeeCode,
        username: users.username,
        fullName: users.fullName,
        displayLabel: users.displayLabel,
        email: users.email,
        role: users.role,
        plantId: users.plantId,
        zoneId: users.zoneId,
        areaId: users.areaId,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.id, decoded.sub))
      .limit(1);

    if (!userRow || !userRow.isActive) {
      throw new UnauthorizedError('User account not found or deactivated');
    }

    req.user = {
      id: userRow.id,
      employeeCode: userRow.employeeCode,
      username: userRow.username,
      fullName: userRow.fullName,
      displayLabel: userRow.displayLabel,
      email: userRow.email,
      role: userRow.role,
      plantId: userRow.plantId,
      zoneId: userRow.zoneId,
      areaId: userRow.areaId,
    };

    next();
  } catch (err) {
    next(err);
  }
}
