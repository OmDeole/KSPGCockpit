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
import * as fivesSocService from '../services/fivesSoc.service';
import {
  createSocLogSchema,
  eliminateSocSchema,
  escalateSocSchema,
  listSocLogsQuerySchema,
  startSocSchema,
  updateSocLogSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ query: listSocLogsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          status?: string;
          contaminantType?: string;
          plantId?: string;
          overdue?: boolean;
          search?: string;
        };
      }
    ).validatedQuery;
    const result = await fivesSocService.listSocLogs(q);
    sendSuccess(
      res,
      result.items,
      200,
      result.meta as unknown as Record<string, unknown>
    );
  })
);

router.get(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const log = await fivesSocService.getSocLogById(req.params.id);
    sendSuccess(res, log);
  })
);

router.post(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ body: createSocLogSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesSocService.createSocLog(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.post(
  '/:id/start',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: startSocSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesSocService.startSocAbatement(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.post(
  '/:id/escalate',
  requireRoles(...VERIFIER_ROLES),
  validate({ params: idParamSchema, body: escalateSocSchema }),
  asyncHandler(async (req, res) => {
    const result = await fivesSocService.escalateOverdueSoc(
      req.params.id,
      req.body,
      req.user!
    );
    sendCreated(res, result);
  })
);

router.post(
  '/:id/eliminate',
  requireRoles(...VERIFIER_ROLES),
  validate({ params: idParamSchema, body: eliminateSocSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesSocService.verifySocElimination(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.put(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: updateSocLogSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesSocService.updateSocLog(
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
  validate({ params: idParamSchema, body: updateSocLogSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesSocService.updateSocLog(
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
    const deleted = await fivesSocService.deleteSocLog(req.params.id);
    sendSuccess(res, deleted);
  })
);

export default router;
