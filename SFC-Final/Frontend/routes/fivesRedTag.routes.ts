import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import {
  ADMIN_ROLES,
  ALL_ROLES,
  MANAGEMENT_ROLES,
  requireRoles,
  VERIFIER_ROLES,
} from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as fivesRedTagService from '../services/fivesRedTag.service';
import {
  approveRedTagDisposalSchema,
  createRedTagFromRedFlagSchema,
  createRedTagSchema,
  disposeRedTagSchema,
  listRedTagsQuerySchema,
  moveRedTagToHoldingSchema,
  updateRedTagSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ query: listRedTagsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          status?: string;
          category?: string;
          areaId?: string;
          overdue?: boolean;
          sourceRedFlagId?: string;
          auditId?: string;
          search?: string;
        };
      }
    ).validatedQuery;
    const result = await fivesRedTagService.listRedTags(q);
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
    const tag = await fivesRedTagService.getRedTagById(req.params.id);
    sendSuccess(res, tag);
  })
);

router.post(
  '/from-redflag',
  requireRoles(...VERIFIER_ROLES),
  validate({ body: createRedTagFromRedFlagSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesRedTagService.createRedTagFromRedFlag(
      req.body,
      req.user!
    );
    sendCreated(res, created);
  })
);

router.post(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ body: createRedTagSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesRedTagService.createRedTag(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.post(
  '/:id/move-to-holding',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema, body: moveRedTagToHoldingSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesRedTagService.moveToHolding(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.post(
  '/:id/approve-disposal',
  requireRoles(...MANAGEMENT_ROLES),
  validate({ params: idParamSchema, body: approveRedTagDisposalSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesRedTagService.approveDisposal(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.post(
  '/:id/dispose',
  requireRoles(...MANAGEMENT_ROLES),
  validate({ params: idParamSchema, body: disposeRedTagSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesRedTagService.disposeRedTag(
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
  validate({ params: idParamSchema, body: updateRedTagSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesRedTagService.updateRedTag(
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
  validate({ params: idParamSchema, body: updateRedTagSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesRedTagService.updateRedTag(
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
    const deleted = await fivesRedTagService.deleteRedTag(req.params.id);
    sendSuccess(res, deleted);
  })
);

export default router;
