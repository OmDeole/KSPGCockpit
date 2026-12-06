import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import mastersRoutes from './masters.routes';
import uploadRoutes from './upload.routes';
import fivesAuditRoutes from './fivesAudit.routes';
import fivesTemplateRoutes from './fivesTemplate.routes';
import fivesCapaRulesRoutes from './fivesCapaRules.routes';
import fivesRedTagRoutes from './fivesRedTag.routes';
import fivesActionRoutes from './fivesAction.routes';
import fivesSocRoutes from './fivesSoc.routes';
import fivesGembaRoutes from './fivesGemba.routes';
import fivesAnalyticsRoutes from './fivesAnalytics.routes';
import { impactActionRouter, kaizenRouter } from './kaizen.routes';
import safetyRoutes from './safety.routes';
import {
  ppsrAiRouter,
  ppsrMeetingRouter,
  ppsrReportRouter,
} from './ppsr.routes';
import { notFoundHandler } from '../middleware/errorHandler';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/masters', mastersRoutes);
apiRouter.use('/uploads', uploadRoutes);

// 5S Component Routes
apiRouter.use('/fivesaudits', fivesAuditRoutes);
apiRouter.use('/fives/audits', fivesAuditRoutes);
apiRouter.use('/fives/checklist-template', fivesTemplateRoutes);
apiRouter.use('/fives/capa-rules', fivesCapaRulesRoutes);
apiRouter.use('/fives/redtags', fivesRedTagRoutes);
apiRouter.use('/fives/actions', fivesActionRoutes);
apiRouter.use('/fives/soc', fivesSocRoutes);
apiRouter.use('/fives/gemba', fivesGembaRoutes);
apiRouter.use('/fives', fivesAnalyticsRoutes);

// Supporting Shopfloor Modules (persisted in Postgres)
apiRouter.use('/kaizens', kaizenRouter);
apiRouter.use('/impactactions', impactActionRouter);
apiRouter.use('/safetyincidents', safetyRoutes);
apiRouter.use('/ppsrreports', ppsrReportRouter);
apiRouter.use('/ppsrmeetings', ppsrMeetingRouter);
apiRouter.use('/ppsr', ppsrAiRouter);

apiRouter.use(notFoundHandler);

export default apiRouter;
