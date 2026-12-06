import { Router } from 'express';
import { checkDbHealth } from '../db';
import { config } from '../lib/config';
import { asyncHandler } from '../lib/asyncHandler';
import { sendSuccess } from '../lib/response';
import { getSchedulerStatus } from '../services/fivesScheduler.service';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    await checkDbHealth();
    sendSuccess(res, {
      status: 'ok',
      database: 'connected',
      schema: 'fives',
      environment: config.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      photoStorageDriver: config.PHOTO_STORAGE_DRIVER,
      scheduler: {
        enabled: getSchedulerStatus().enabled,
        runCount: getSchedulerStatus().runCount,
        lastRunAt: getSchedulerStatus().lastRunAt,
      },
      timestamp: new Date().toISOString(),
    });
  })
);

router.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    await checkDbHealth();
    sendSuccess(res, {
      ready: true,
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;
