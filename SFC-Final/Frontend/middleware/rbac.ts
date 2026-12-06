import type { NextFunction, Request, Response } from 'express';
import { ROLE_VALUES, type UserRole } from '../db/schema';
import { ForbiddenError, UnauthorizedError } from '../lib/errors';
import type { AuthenticatedUser } from './auth';

export const ALL_ROLES: readonly UserRole[] = ROLE_VALUES;

export const MANAGEMENT_ROLES: readonly UserRole[] = [
  'Area Leader',
  '5S Champion',
  'Plant Head',
];

export const ADMIN_ROLES: readonly UserRole[] = ['5S Champion', 'Plant Head'];

export const AUDIT_ROLES: readonly UserRole[] = [
  'Auditor',
  '5S Champion',
  'Plant Head',
];

export const VERIFIER_ROLES: readonly UserRole[] = [
  'Auditor',
  'Area Leader',
  '5S Champion',
  'Plant Head',
];

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new ForbiddenError(
          `Role "${req.user.role}" does not have permission for this operation`,
          {
            currentRole: req.user.role,
            requiredRoles: allowedRoles,
          }
        )
      );
      return;
    }

    next();
  };
}

export function assertRole(
  user: AuthenticatedUser | undefined,
  allowedRoles: readonly UserRole[],
  actionDescription: string
): void {
  if (!user) {
    throw new UnauthorizedError('Authentication required');
  }
  if (!allowedRoles.includes(user.role)) {
    throw new ForbiddenError(
      `Role "${user.role}" is not permitted to ${actionDescription}`,
      {
        currentRole: user.role,
        requiredRoles: [...allowedRoles],
      }
    );
  }
}
