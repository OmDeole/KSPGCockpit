import { config } from '../lib/config';
import { logger } from '../lib/logger';
import type { AuthenticatedUser } from '../middleware/auth';
import * as fivesActionRepo from '../repos/fivesAction.repo';
import * as fivesRedTagRepo from '../repos/fivesRedTag.repo';
import * as fivesSocRepo from '../repos/fivesSoc.repo';
import * as fivesGembaService from './fivesGemba.service';
import * as fivesSocService from './fivesSoc.service';
import { dispatchNotification } from './notificationHook.service';

export interface SchedulerSweepSummary {
  runId: string;
  triggeredBy: string;
  startedAt: string;
  finishedAt: string;
  overdueCapasFound: number;
  overdueRedTagsFound: number;
  overdueSocsFound: number;
  missedGembaYesterdayCount: number;
  escalatedCapasCount: number;
  autoEscalatedSocsCount: number;
  notificationsDispatched: number;
}

const schedulerState: {
  enabled: boolean;
  intervalMs: number;
  running: boolean;
  timer: NodeJS.Timeout | null;
  runCount: number;
  lastRunAt: string | null;
  lastSummary: SchedulerSweepSummary | null;
  lastError: string | null;
} = {
  enabled: config.schedulerEnabled,
  intervalMs: config.FIVES_SCHEDULER_INTERVAL_MS,
  running: false,
  timer: null,
  runCount: 0,
  lastRunAt: null,
  lastSummary: null,
  lastError: null,
};

const SCHEDULER_SYSTEM_USER: AuthenticatedUser = {
  id: 'system-scheduler',
  employeeCode: 'SYS-SCHED',
  username: 'system.scheduler',
  fullName: '5S Automated Scheduler',
  displayLabel: '5S Automated Scheduler',
  email: 'scheduler@local.sfc',
  role: '5S Champion',
  plantId: null,
  zoneId: null,
  areaId: null,
  isServiceAccount: true,
};

function nextEscalatedPriority(current: string): string {
  switch (current) {
    case 'Low':
      return 'Medium';
    case 'Medium':
      return 'High';
    case 'High':
      return 'Critical';
    default:
      return 'Critical';
  }
}

export async function runOverdueSweepOnce(options?: {
  autoEscalateOverdueSoc?: boolean;
  autoEscalateOverdueCapa?: boolean;
  triggeredBy?: string;
  webhookUrlOverride?: string;
}): Promise<SchedulerSweepSummary> {
  if (schedulerState.running) {
    return (
      schedulerState.lastSummary ?? {
        runId: 'sweep-skipped',
        triggeredBy: options?.triggeredBy || 'scheduler',
        startedAt: new Date().toISOString(),
        finishedAt: new Date().toISOString(),
        overdueCapasFound: 0,
        overdueRedTagsFound: 0,
        overdueSocsFound: 0,
        missedGembaYesterdayCount: 0,
        escalatedCapasCount: 0,
        autoEscalatedSocsCount: 0,
        notificationsDispatched: 0,
      }
    );
  }

  schedulerState.running = true;
  const startedAt = new Date().toISOString();
  const todayIso = startedAt.split('T')[0];
  const yesterdayIso = new Date(Date.now() - 86_400_000).toISOString().split('T')[0];
  const triggeredBy = options?.triggeredBy || 'scheduler';
  const runId = `sweep-${Date.now()}`;

  let notificationsDispatched = 0;
  let escalatedCapasCount = 0;
  let autoEscalatedSocsCount = 0;

  try {
    const [overdueActionsRes, overdueRedTagsRes, overdueSocsRes, missedGembaReport] =
      await Promise.all([
        fivesActionRepo.listActionsWithMeta({ overdue: true }),
        fivesRedTagRepo.listRedTagsWithMeta({ overdue: true }),
        fivesSocRepo.listSocLogsWithMeta({ overdue: true }),
        fivesGembaService.getMissedGembaReport({ date: yesterdayIso }),
      ]);

    const overdueCapas = overdueActionsRes.items;
    const overdueTags = overdueRedTagsRes.items;
    const overdueSocs = overdueSocsRes.items;

    // 1. Overdue CAPA reminders & SLA escalation
    for (const capa of overdueCapas) {
      const rem = await dispatchNotification({
        eventType: 'OVERDUE_CAPA_REMINDER',
        entityType: 'CAPA',
        entityId: capa.id,
        entityRef: capa.actionNo || capa.id,
        severity: capa.priority === 'Critical' ? 'critical' : 'warning',
        title: `Overdue 5S CAPA ${capa.actionNo} (+${capa.overdueDays}d)`,
        message: `CAPA "${capa.findingDescription}" in ${capa.area} is ${capa.overdueDays} day(s) past due date ${capa.targetDate}. Assigned: ${capa.assignedTo}.`,
        recipientRole: 'Area Leader',
        recipientUserId: capa.assignedToUserId,
        dedupeKey: `OVERDUE_CAPA_REMINDER:${capa.id}:${todayIso}`,
        payload: {
          actionNo: capa.actionNo,
          area: capa.area,
          pillar: capa.pillar,
          priority: capa.priority,
          overdueDays: capa.overdueDays,
          targetDate: capa.targetDate,
        },
        triggeredBy,
        webhookUrlOverride: options?.webhookUrlOverride,
      });
      if (rem.created) notificationsDispatched++;

      if (options?.autoEscalateOverdueCapa !== false && capa.priority !== 'Critical') {
        const sla = await fivesActionRepo.findPrioritySla(capa.priority);
        if (capa.overdueDays >= sla.escalationDays) {
          const escalatedPriority = nextEscalatedPriority(capa.priority);
          await fivesActionRepo.updateAction(capa.id, {
            priority: escalatedPriority,
          });
          await fivesActionRepo.insertAuditLog({
            id: `audlog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
            actionId: capa.id,
            eventType: 'ESCALATED',
            fromStatus: capa.status,
            toStatus: capa.status,
            changedByUserId: null,
            changedBy: SCHEDULER_SYSTEM_USER.displayLabel,
            changedByRole: SCHEDULER_SYSTEM_USER.role,
            changes: {
              priority: { from: capa.priority, to: escalatedPriority },
              overdueDays: { from: capa.overdueDays, to: capa.overdueDays },
            },
            notes: `Auto-escalated priority after ${capa.overdueDays} overdue days (escalation threshold: ${sla.escalationDays}d).`,
          });
          escalatedCapasCount++;

          const escNotif = await dispatchNotification({
            eventType: 'CAPA_ESCALATED',
            entityType: 'CAPA',
            entityId: capa.id,
            entityRef: capa.actionNo || capa.id,
            severity: 'critical',
            title: `CAPA ${capa.actionNo} Escalated to ${escalatedPriority}`,
            message: `5S CAPA ${capa.actionNo} in ${capa.area} exceeded escalation threshold (${capa.overdueDays}d overdue) and was promoted from ${capa.priority} to ${escalatedPriority}.`,
            recipientRole: '5S Champion',
            recipientUserId: capa.assignedToUserId,
            dedupeKey: `CAPA_ESCALATED:${capa.id}:${todayIso}`,
            payload: {
              actionNo: capa.actionNo,
              previousPriority: capa.priority,
              newPriority: escalatedPriority,
              overdueDays: capa.overdueDays,
            },
            triggeredBy,
            webhookUrlOverride: options?.webhookUrlOverride,
          });
          if (escNotif.created) notificationsDispatched++;
        }
      }
    }

    // 2. Overdue Red Tags (> 15 days in holding)
    for (const tag of overdueTags) {
      const tagNotif = await dispatchNotification({
        eventType: 'OVERDUE_RED_TAG_REMINDER',
        entityType: 'RED_TAG',
        entityId: tag.id,
        entityRef: tag.tagNo,
        severity: 'warning',
        title: `Aged 1S Red Tag ${tag.tagNo} (${tag.daysAged}d > 15d limit)`,
        message: `Red Tag item "${tag.itemDescription}" in ${tag.areaFound} has aged ${tag.daysAged} days (limit ${tag.holdingLimitDays}d). Current status: ${tag.status}.`,
        recipientRole: 'Area Leader',
        recipientUserId: tag.taggedByUserId,
        dedupeKey: `OVERDUE_RED_TAG_REMINDER:${tag.id}:${todayIso}`,
        payload: {
          tagNo: tag.tagNo,
          daysAged: tag.daysAged,
          status: tag.status,
          areaFound: tag.areaFound,
        },
        triggeredBy,
        webhookUrlOverride: options?.webhookUrlOverride,
      });
      if (tagNotif.created) notificationsDispatched++;
    }

    // 3. Overdue SOCs + Auto-Escalation to CAPA past configured threshold
    for (const soc of overdueSocs) {
      const socRem = await dispatchNotification({
        eventType: 'OVERDUE_SOC_REMINDER',
        entityType: 'SOC',
        entityId: soc.id,
        entityRef: soc.socNo || soc.id,
        severity: 'warning',
        title: `Overdue 3S SOC ${soc.socNo} (+${soc.overdueDays}d)`,
        message: `Contamination source "${soc.contaminantType}" at ${soc.machineOrArea} is ${soc.overdueDays} day(s) past target ${soc.targetDate}.`,
        recipientRole: 'Area Leader',
        recipientUserId: soc.ownerUserId,
        dedupeKey: `OVERDUE_SOC_REMINDER:${soc.id}:${todayIso}`,
        payload: {
          socNo: soc.socNo,
          machineOrArea: soc.machineOrArea,
          overdueDays: soc.overdueDays,
          status: soc.status,
        },
        triggeredBy,
        webhookUrlOverride: options?.webhookUrlOverride,
      });
      if (socRem.created) notificationsDispatched++;

      if (
        options?.autoEscalateOverdueSoc !== false &&
        !soc.linkedCapaId &&
        soc.overdueDays >= config.FIVES_SOC_AUTO_ESCALATE_DAYS
      ) {
        try {
          const escRes = await fivesSocService.escalateOverdueSoc(
            soc.id,
            {
              targetType: 'CAPA',
              notes: `Auto-escalated by 5S overdue scheduler (${soc.overdueDays} days past target ${soc.targetDate})`,
            },
            SCHEDULER_SYSTEM_USER
          );
          autoEscalatedSocsCount++;

          const autoNotif = await dispatchNotification({
            eventType: 'SOC_AUTO_ESCALATED',
            entityType: 'SOC',
            entityId: soc.id,
            entityRef: soc.socNo || soc.id,
            severity: 'critical',
            title: `Overdue SOC ${soc.socNo} Auto-Escalated -> CAPA ${escRes.createdCapa?.actionNo || ''}`,
            message: `SOC ${soc.socNo} (${soc.machineOrArea}) exceeded ${config.FIVES_SOC_AUTO_ESCALATE_DAYS}-day threshold (${soc.overdueDays}d overdue) and spawned 3S CAPA ${escRes.createdCapa?.actionNo || ''}.`,
            recipientRole: '5S Champion',
            dedupeKey: `SOC_AUTO_ESCALATED:${soc.id}:${todayIso}`,
            payload: {
              socNo: soc.socNo,
              createdCapaId: escRes.createdCapa?.id ?? null,
              createdCapaActionNo: escRes.createdCapa?.actionNo ?? null,
              overdueDays: soc.overdueDays,
            },
            triggeredBy,
            webhookUrlOverride: options?.webhookUrlOverride,
          });
          if (autoNotif.created) notificationsDispatched++;
        } catch (err: any) {
          logger.warn('fives.scheduler.soc_escalate_skipped', {
            socId: soc.id,
            reason: err?.message || 'Skipped escalation',
          });
        }
      }
    }

    // 4. Missed Gemba Alert for yesterday's completed shifts
    const missedYesterday = missedGembaReport.summary.missedCount;
    if (missedYesterday > 0) {
      const gembaAlert = await dispatchNotification({
        eventType: 'MISSED_GEMBA_ALERT',
        entityType: 'GEMBA',
        entityId: yesterdayIso,
        entityRef: yesterdayIso,
        severity: 'warning',
        title: `Missed 3S Daily Gemba Shifts for ${yesterdayIso} (${missedYesterday} slots)`,
        message: `${missedYesterday} of ${missedGembaReport.summary.expectedSlots} zone-shift Daily Gemba sign-offs were missed on ${yesterdayIso}. Compliance: ${missedGembaReport.summary.compliancePct}%.`,
        recipientRole: 'Area Leader',
        dedupeKey: `MISSED_GEMBA_ALERT:${yesterdayIso}`,
        payload: {
          date: yesterdayIso,
          missedCount: missedYesterday,
          expectedSlots: missedGembaReport.summary.expectedSlots,
          compliancePct: missedGembaReport.summary.compliancePct,
        },
        triggeredBy,
        webhookUrlOverride: options?.webhookUrlOverride,
      });
      if (gembaAlert.created) notificationsDispatched++;
    }

    const finishedAt = new Date().toISOString();
    const summary: SchedulerSweepSummary = {
      runId,
      triggeredBy,
      startedAt,
      finishedAt,
      overdueCapasFound: overdueCapas.length,
      overdueRedTagsFound: overdueTags.length,
      overdueSocsFound: overdueSocs.length,
      missedGembaYesterdayCount: missedYesterday,
      escalatedCapasCount,
      autoEscalatedSocsCount,
      notificationsDispatched,
    };

    schedulerState.runCount++;
    schedulerState.lastRunAt = finishedAt;
    schedulerState.lastSummary = summary;
    schedulerState.lastError = null;

    logger.info('fives.scheduler.sweep_complete', summary as unknown as Record<string, unknown>);
    return summary;
  } catch (err: any) {
    schedulerState.lastError = err?.message || 'Scheduler sweep error';
    logger.error('fives.scheduler.sweep_error', {
      runId,
      error: schedulerState.lastError,
    });
    throw err;
  } finally {
    schedulerState.running = false;
  }
}

export function startFiveSScheduler() {
  if (!config.schedulerEnabled || schedulerState.timer) return;

  schedulerState.enabled = true;
  // Run initial sweep 15s after server boot, then on configured interval
  const initialTimer = setTimeout(() => {
    runOverdueSweepOnce({ triggeredBy: 'scheduler-boot' }).catch(() => {});
  }, 15_000);
  initialTimer.unref?.();

  schedulerState.timer = setInterval(() => {
    runOverdueSweepOnce({ triggeredBy: 'scheduler-interval' }).catch(() => {});
  }, schedulerState.intervalMs);
  schedulerState.timer.unref?.();

  logger.info('fives.scheduler.started', {
    intervalMs: schedulerState.intervalMs,
    socAutoEscalateDays: config.FIVES_SOC_AUTO_ESCALATE_DAYS,
  });
}

export function stopFiveSScheduler() {
  if (schedulerState.timer) {
    clearInterval(schedulerState.timer);
    schedulerState.timer = null;
    logger.info('fives.scheduler.stopped');
  }
}

export function getSchedulerStatus() {
  return {
    enabled: schedulerState.enabled,
    activeTimer: Boolean(schedulerState.timer),
    intervalMs: schedulerState.intervalMs,
    socAutoEscalateDays: config.FIVES_SOC_AUTO_ESCALATE_DAYS,
    running: schedulerState.running,
    runCount: schedulerState.runCount,
    lastRunAt: schedulerState.lastRunAt,
    lastSummary: schedulerState.lastSummary,
    lastError: schedulerState.lastError,
  };
}
