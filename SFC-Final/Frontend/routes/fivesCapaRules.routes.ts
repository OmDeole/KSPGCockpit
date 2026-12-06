import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import { ADMIN_ROLES, ALL_ROLES, requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as capaRuleService from '../services/capaRule.service';
import {
  createCapaRuleSchema,
  listCapaRulesQuerySchema,
  updateCapaRuleSchema,
} from '../validators/fives.schema';
import { idParamSchema } from '../validators/masters.schema';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRoles(...ALL_ROLES),
  validate({ query: listCapaRulesQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & { validatedQuery?: { includeInactive?: boolean } }
    ).validatedQuery;
    const rules = await capaRuleService.listCapaRules(Boolean(q?.includeInactive));
    sendSuccess(res, rules);
  })
);

router.get(
  '/:id',
  requireRoles(...ALL_ROLES),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const rule = await capaRuleService.getCapaRuleById(req.params.id);
    sendSuccess(res, rule);
  })
);

router.post(
  '/',
  requireRoles(...ADMIN_ROLES),
  validate({ body: createCapaRuleSchema }),
  asyncHandler(async (req, res) => {
    const created = await capaRuleService.createCapaRule(req.body, req.user!);
    sendCreated(res, created);
  })
);

router.put(
  '/:id',
  requireRoles(...ADMIN_ROLES),
  validate({ params: idParamSchema, body: updateCapaRuleSchema }),
  asyncHandler(async (req, res) => {
    const updated = await capaRuleService.updateCapaRule(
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
  validate({ params: idParamSchema, body: updateCapaRuleSchema }),
  asyncHandler(async (req, res) => {
    const updated = await capaRuleService.updateCapaRule(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

export default router;
