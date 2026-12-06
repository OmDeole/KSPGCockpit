import { Router, type Request } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { sendCreated, sendSuccess } from '../lib/response';
import { authenticate } from '../middleware/auth';
import { ADMIN_ROLES, ALL_ROLES, requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import * as fivesAnalyticsService from '../services/fivesAnalytics.service';
import * as fivesStandardsService from '../services/fivesStandards.service';
import * as fivesSchedulerService from '../services/fivesScheduler.service';
import * as notificationHookService from '../services/notificationHook.service';
import * as fivesBackupService from '../services/fivesBackup.service';
import {
  dashboardQuerySchema,
  leaderboardQuerySchema,
  notificationsQuerySchema,
  presentationQuerySchema,
  radarQuerySchema,
  schedulerRunSchema,
  standardsQuerySchema,
  webhookTestSchema,
} from '../validators/fives.schema';

const router = Router();

router.use(authenticate);

// ===================== Phase 5: Read Analytics & Standards =====================

router.get(
  '/dashboard',
  requireRoles(...ALL_ROLES),
  validate({ query: dashboardQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          plantId?: string;
          zoneId?: string;
          dateFrom?: string;
          dateTo?: string;
        };
      }
    ).validatedQuery;
    const data = await fivesAnalyticsService.getDashboardAnalytics(q);
    sendSuccess(res, data);
  })
);

router.get(
  '/radar',
  requireRoles(...ALL_ROLES),
  validate({ query: radarQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          area?: string;
          areaId?: string;
          zoneId?: string;
          plantId?: string;
        };
      }
    ).validatedQuery;
    const data = await fivesAnalyticsService.getRadarAnalytics(q);
    sendSuccess(res, data);
  })
);

router.get(
  '/leaderboard',
  requireRoles(...ALL_ROLES),
  validate({ query: leaderboardQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: { month?: string; plantId?: string };
      }
    ).validatedQuery;
    const data = await fivesAnalyticsService.getLeaderboard(q);
    sendSuccess(res, data);
  })
);

router.get(
  '/presentation',
  requireRoles(...ALL_ROLES),
  validate({ query: presentationQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: { month?: string; plantId?: string };
      }
    ).validatedQuery;
    const data = await fivesAnalyticsService.getPresentationData(q);
    sendSuccess(res, data);
  })
);

router.get(
  '/standards',
  requireRoles(...ALL_ROLES),
  validate({ query: standardsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: { category?: string; includeInactive?: boolean };
      }
    ).validatedQuery;
    const result = await fivesStandardsService.listStandards(q);
    sendSuccess(res, result.items, 200, {
      grouped: result.grouped,
      total: result.total,
    });
  })
);

// ===================== Phase 6: Scheduler, Notifications & Backups =====================

router.get(
  '/notifications',
  requireRoles(...ALL_ROLES),
  validate({ query: notificationsQuerySchema }),
  asyncHandler(async (req, res) => {
    const q = (
      req as Request & {
        validatedQuery?: {
          eventType?: string;
          entityType?: string;
          severity?: string;
          limit?: number;
        };
      }
    ).validatedQuery;
    const items = await notificationHookService.listNotifications(q);
    sendSuccess(res, items);
  })
);

router.post(
  '/notifications/test',
  requireRoles(...ADMIN_ROLES),
  validate({ body: webhookTestSchema }),
  asyncHandler(async (req, res) => {
    const result = await notificationHookService.dispatchNotification({
      eventType: 'SYSTEM_TEST_NOTIFICATION',
      entityType: 'SYSTEM',
      entityId: `test-${Date.now()}`,
      entityRef: '5S-WEBHOOK-TEST',
      severity: 'info',
      title: '5S Notification Hook Verification',
      message:
        req.body.message ||
        'Test notification emitted by 5S administrator for webhook/delivery verification.',
      recipientRole: req.user!.role,
      recipientUserId: req.user!.isServiceAccount ? null : req.user!.id,
      triggeredBy: `manual:${req.user!.username}`,
      webhookUrlOverride: req.body.webhookUrlOverride,
    });
    sendCreated(res, result.notification);
  })
);

router.get(
  '/scheduler/status',
  requireRoles(...ALL_ROLES),
  asyncHandler(async (_req, res) => {
    sendSuccess(res, fivesSchedulerService.getSchedulerStatus());
  })
);

router.post(
  '/scheduler/run',
  requireRoles(...ADMIN_ROLES),
  validate({ body: schedulerRunSchema }),
  asyncHandler(async (req, res) => {
    const summary = await fivesSchedulerService.runOverdueSweepOnce({
      autoEscalateOverdueSoc: req.body.autoEscalateOverdueSoc,
      autoEscalateOverdueCapa: req.body.autoEscalateOverdueCapa,
      triggeredBy: `manual:${req.user!.username}`,
      webhookUrlOverride: req.body.webhookUrlOverride,
    });
    sendSuccess(res, summary);
  })
);

router.get(
  '/admin/backups',
  requireRoles(...ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const files = await fivesBackupService.listBackupSnapshots();
    sendSuccess(res, files);
  })
);

router.post(
  '/admin/backup',
  requireRoles(...ADMIN_ROLES),
  asyncHandler(async (_req, res) => {
    const snapshot = await fivesBackupService.createFiveSBackupSnapshot();
    sendCreated(res, snapshot);
  })
);

export default router;
