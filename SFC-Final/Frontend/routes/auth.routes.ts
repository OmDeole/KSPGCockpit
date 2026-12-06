import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { config } from '../lib/config';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import { ADMIN_ROLES, requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as authService from '../services/auth.service';
import { loginSchema, registerUserSchema } from '../validators/auth.schema';

const router = Router();

router.post(
  '/login',
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    res.cookie('sfc_5s_token', result.token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.NODE_ENV === 'production',
      maxAge: 8 * 60 * 60 * 1000,
      path: '/',
    });
    sendSuccess(res, result);
  })
);

router.post(
  '/logout',
  asyncHandler(async (_req, res) => {
    res.clearCookie('sfc_5s_token', { path: '/' });
    sendSuccess(res, { loggedOut: true });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const profile = await authService.getCurrentUserProfile(req.user!);
    sendSuccess(res, profile);
  })
);

router.post(
  '/users',
  authenticate,
  requireRoles(...ADMIN_ROLES),
  validate({ body: registerUserSchema }),
  asyncHandler(async (req, res) => {
    const created = await authService.registerUser(req.body);
    sendCreated(res, created);
  })
);

export default router;
