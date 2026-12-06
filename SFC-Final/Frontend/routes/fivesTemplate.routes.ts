import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import { ADMIN_ROLES, ALL_ROLES, requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as templateService from '../services/checklistTemplate.service';
import {
  createChecklistTemplateSchema,
  listChecklistTemplateQuerySchema,
  updateChecklistTemplateSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ query: listChecklistTemplateQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: { includeInactive?: boolean; pillar?: string };
      }
    ).validatedQuery;
    const items = await templateService.listChecklistTemplates(q);
    sendSuccess(res, items);
  })
);

router.get(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const item = await templateService.getChecklistTemplateById(req.params.id);
    sendSuccess(res, item);
  })
);

router.post(
  '/',
  requireRoles(...ADMIN_ROLES),
  validate({ body: createChecklistTemplateSchema }),
  asyncHandler(async (req, res) => {
    const created = await templateService.createChecklistTemplate(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.put(
  '/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateChecklistTemplateSchema }),
  asyncHandler(async (req, res) => {
    const updated = await templateService.updateChecklistTemplate(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.patch(
  '/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateChecklistTemplateSchema }),
  asyncHandler(async (req, res) => {
    const updated = await templateService.updateChecklistTemplate(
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
    const deactivated = await templateService.deactivateChecklistTemplate(
      req.params.id,
      req.user!
    );
    sendSuccess(res, deactivated);
  })
);

export default router;
