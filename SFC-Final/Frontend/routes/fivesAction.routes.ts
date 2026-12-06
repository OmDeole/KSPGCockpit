import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import {
  ADMIN_ROLES,
  ALL_ROLES,
  requireRoles,
  VERIFIER_ROLES,
} from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as fivesActionService from '../services/fivesAction.service';
import {
  convertActionToKaizenSchema,
  createFiveSActionSchema,
  listFiveSActionsQuerySchema,
  priorityParamSchema,
  startFiveSActionSchema,
  updateFiveSActionSchema,
  updatePrioritySlaSchema,
  verifyFiveSActionSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ query: listFiveSActionsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          pillar?: string;
          status?: string;
          priority?: string;
          auditId?: string;
          area?: string;
          overdue?: boolean;
          search?: string;
        };
      }
    ).validatedQuery;
    const result = await fivesActionService.listActions(q);
    sendSuccess(
      res,
      result.items,
      200,
      result.meta as unknown as Record<string, unknown>
    );
  })
);

router.get(
  '/slas',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const slas = await fivesActionService.listPrioritySlas();
    sendSuccess(res, slas);
  })
);

router.put(
  '/slas/:priority',
  requireRoles(...ADMIN_ROLES),
  validate({ params: priorityParamSchema, body: updatePrioritySlaSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesActionService.updatePrioritySla(
      req.params.priority,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.get(
  '/:id/audit-trail',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const logs = await fivesActionService.getActionAuditTrail(req.params.id);
    sendSuccess(res, logs);
  })
);

router.get(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const action = await fivesActionService.getActionById(req.params.id);
    sendSuccess(res, action);
  })
);

router.post(
  '/',
  requireRoles(...VERIFIER_ROLES),
  validate({ body: createFiveSActionSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesActionService.createAction(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.post(
  '/:id/start',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: startFiveSActionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesActionService.startAction(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.post(
  '/:id/verify',
  requireRoles(...VERIFIER_ROLES),
  validate({ params: idParamSchema, body: verifyFiveSActionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesActionService.verifyAction(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.post(
  '/:id/convert-to-kaizen',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: convertActionToKaizenSchema }),
  asyncHandler(async (req, res) => {
    const result = await fivesActionService.convertToKaizen(
      req.params.id,
      req.body,
      req.user!
    );
    sendCreated(res, result);
  })
);

router.put(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: updateFiveSActionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesActionService.updateAction(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.patch(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: updateFiveSActionSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesActionService.updateAction(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.delete(
  '/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const deleted = await fivesActionService.deleteAction(req.params.id);
    sendSuccess(res, deleted);
  })
);

export default router;
