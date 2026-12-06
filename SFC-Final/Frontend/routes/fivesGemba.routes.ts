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
import * as fivesGembaService from '../services/fivesGemba.service';
import {
  cosignGembaSignoffSchema,
  createGembaSignoffSchema,
  createGembaTemplateSchema,
  listGembaSignoffsQuerySchema,
  listGembaTemplateQuerySchema,
  missedGembaReportQuerySchema,
  updateGembaTemplateSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

// ===================== Daily Gemba Routine Template =====================

router.get(
  '/template',
  requireRoles(...ALL_ROLES),
  validate({ query: listGembaTemplateQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: { includeInactive?: boolean; pillar?: string };
      }
    ).validatedQuery;
    const items = await fivesGembaService.listTemplateItems(q);
    sendSuccess(res, items);
  })
);

router.post(
  '/template',
  requireRoles(...ADMIN_ROLES),
  validate({ body: createGembaTemplateSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesGembaService.createTemplateItem(
      req.body,
      req.user!
    );
    sendCreated(res, created);
  })
);

router.put(
  '/template/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateGembaTemplateSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesGembaService.updateTemplateItem(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.patch(
  '/template/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateGembaTemplateSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesGembaService.updateTemplateItem(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

router.delete(
  '/template/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const deactivated = await fivesGembaService.deactivateTemplateItem(
      req.params.id,
      req.user!
    );
    sendSuccess(res, deactivated);
  })
);

// ===================== Missed Gemba Report by Zone & Shift =====================

router.get(
  '/missed-report',
  requireRoles(...ALL_ROLES),
  validate({ query: missedGembaReportQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          date?: string;
          dateFrom?: string;
          dateTo?: string;
          plantId?: string;
          zoneId?: string;
          shifts?: string;
        };
      }
    ).validatedQuery;
    const report = await fivesGembaService.getMissedGembaReport(q ?? {});
    sendSuccess(res, report);
  })
);

// ===================== Daily Gemba Sign-Offs =====================

router.get(
  '/signoffs',
  requireRoles(...ALL_ROLES),
  validate({ query: listGembaSignoffsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          signoffDate?: string;
          dateFrom?: string;
          dateTo?: string;
          shift?: string;
          plantId?: string;
          zoneId?: string;
          areaId?: string;
          status?: string;
          limit?: number;
        };
      }
    ).validatedQuery;
    const result = await fivesGembaService.listSignoffs(q);
    sendSuccess(
      res,
      result.items,
      200,
      result.meta as unknown as Record<string, unknown>
    );
  })
);

router.get(
  '/signoffs/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const item = await fivesGembaService.getSignoffById(req.params.id);
    sendSuccess(res, item);
  })
);

router.post(
  '/signoffs',
  requireRoles(...ALL_ROLES),
  validate({ body: createGembaSignoffSchema }),
  asyncHandler(async (req, res) => {
    const created = await fivesGembaService.createSignoff(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.post(
  '/signoffs/:id/cosign',
  requireRoles(...VERIFIER_ROLES),
  validate({ params: idParamSchema, body: cosignGembaSignoffSchema }),
  asyncHandler(async (req, res) => {
    const updated = await fivesGembaService.cosignSignoff(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

export default router;
