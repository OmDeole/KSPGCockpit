import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import {
  ALL_ROLES,
  requireRoles,
  VERIFIER_ROLES,
} from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as safetyService from '../services/safety.service';
import { idParamSchema } from '../validators/masters.schema';
import {
  createSafetyIncidentSchema,
  updateSafetyIncidentSchema,
} from '../validators/safety.schema';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await safetyService.listSafetyIncidents();
    sendSuccess(res, items);
  })
);

router.post(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ body: createSafetyIncidentSchema }),
  asyncHandler(async (req, res) => {
    const created = await safetyService.createSafetyIncident(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.put(
  '/:id',
  requireRoles(...VERIFIER_ROLES),
  validate({ params: idParamSchema, body: updateSafetyIncidentSchema }),
  asyncHandler(async (req, res) => {
    const updated = await safetyService.updateSafetyIncident(
      req.params.id,
      req.body
    );
    sendSuccess(res, updated);
  })
);

export default router;
