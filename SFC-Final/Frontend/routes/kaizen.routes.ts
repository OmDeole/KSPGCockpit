import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import {
  ADMIN_ROLES,
  ALL_ROLES,
  MANAGEMENT_ROLES,
  requireRoles,
} from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as kaizenService from '../services/kaizen.service';
import {
  aiAssistKaizenSchema,
  createImpactActionSchema,
  createKaizenSchema,
  updateImpactActionSchema,
  updateKaizenSchema,
} from '../validators/kaizen.schema';
import { idParamSchema } from '../validators/masters.schema';

export const kaizenRouter = Router();
kaizenRouter.use(authenticate);

kaizenRouter.get(
  '/',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await kaizenService.listKaizens();
    sendSuccess(res, items);
  })
);

kaizenRouter.get(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const item = await kaizenService.getKaizenById(req.params.id);
    sendSuccess(res, item);
  })
);

kaizenRouter.post(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ body: createKaizenSchema }),
  asyncHandler(async (req, res) => {
    const created = await kaizenService.createKaizen(req.body, req.user!);
    sendCreated(res, created);
  })
);

kaizenRouter.put(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: updateKaizenSchema }),
  asyncHandler(async (req, res) => {
    const updated = await kaizenService.updateKaizen(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

kaizenRouter.post(
  '/ai-assist',
  requireRoles(...ALL_ROLES),
  validate({ body: aiAssistKaizenSchema }),
  asyncHandler(async (req, res) => {
    const result = await kaizenService.aiAssistKaizen(req.body);
    sendSuccess(res, result);
  })
);

export const impactActionRouter = Router();
impactActionRouter.use(authenticate);

impactActionRouter.get(
  '/',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await kaizenService.listImpactActions();
    sendSuccess(res, items);
  })
);

impactActionRouter.post(
  '/',
  requireRoles(...MANAGEMENT_ROLES),
  validate({ body: createImpactActionSchema }),
  asyncHandler(async (req, res) => {
    const created = await kaizenService.createImpactAction(req.body, req.user!);
    sendCreated(res, created);
  })
);

impactActionRouter.put(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: updateImpactActionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await kaizenService.updateImpactAction(
      req.params.id,
      req.body
    );
    sendSuccess(res, updated);
  })
);

impactActionRouter.delete(
  '/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    await kaizenService.deleteImpactAction(req.params.id);
    sendSuccess(res, { message: 'Deleted successfully' });
  })
);
