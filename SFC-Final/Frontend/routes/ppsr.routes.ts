import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import { ALL_ROLES, requireRoles, VERIFIER_ROLES } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as ppsrService from '../services/ppsr.service';
import { idParamSchema } from '../validators/masters.schema';
import {
  aiPsqSchema,
  createPpsrMeetingSchema,
  createPpsrReportSchema,
  updatePpsrReportSchema,
} from '../validators/ppsr.schema';

export const ppsrReportRouter = Router();
ppsrReportRouter.use(authenticate);

ppsrReportRouter.get(
  '/',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await ppsrService.listPpsrReports();
    sendSuccess(res, items);
  })
);

ppsrReportRouter.post(
  '/',
  requireRoles(...VERIFIER_ROLES),
  validate({ body: createPpsrReportSchema }),
  asyncHandler(async (req, res) => {
    const created = await ppsrService.createPpsrReport(req.body, req.user!);
    sendCreated(res, created);
  })
);

ppsrReportRouter.put(
  '/:id',
  requireRoles(...VERIFIER_ROLES),
  validate({ params: idParamSchema, body: updatePpsrReportSchema }),
  asyncHandler(async (req, res) => {
    const updated = await ppsrService.updatePpsrReport(
      req.params.id,
      req.body,
      req.user!
    );
    sendSuccess(res, updated);
  })
);

export const ppsrMeetingRouter = Router();
ppsrMeetingRouter.use(authenticate);

ppsrMeetingRouter.get(
  '/',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    const items = await ppsrService.listPpsrMeetings();
    sendSuccess(res, items);
  })
);

ppsrMeetingRouter.post(
  '/',
  requireRoles(...VERIFIER_ROLES),
  validate({ body: createPpsrMeetingSchema }),
  asyncHandler(async (req, res) => {
    const created = await ppsrService.createPpsrMeeting(req.body, req.user!);
    sendCreated(res, created);
  })
);

export const ppsrAiRouter = Router();
ppsrAiRouter.use(authenticate);

ppsrAiRouter.post(
  '/ai-psq',
  requireRoles(...VERIFIER_ROLES),
  validate({ body: aiPsqSchema }),
  asyncHandler(async (req, res) => {
    const result = await ppsrService.generateAiPsq(req.body);
    sendSuccess(res, result);
  })
);
