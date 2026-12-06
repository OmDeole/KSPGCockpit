import crypto from 'crypto';
import { config } from '../lib/config';
import { logger } from '../lib/logger';
import * as notificationRepo from '../repos/notification.repo';

export interface NotificationDispatchInput {
  eventType: string;
  entityType: 'CAPA' | 'RED_TAG' | 'SOC' | 'GEMBA' | 'SYSTEM';
  entityId: string;
  entityRef: string;
  severity?: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  recipientRole?: string;
  recipientUserId?: string | null;
  dedupeKey?: string;
  payload?: Record<string, unknown>;
  triggeredBy?: string;
  webhookUrlOverride?: string;
}

function buildHmacSignature(bodyText: string, secret: string): string {
  return `sha256=${crypto
    .createHmac('sha256', secret)
    .update(bodyText, 'utf8')
    .digest('hex')}`;
}

export async function dispatchNotification(
  input: NotificationDispatchInput
): Promise<{
  created: boolean;
  notification: notificationRepo.FiveSNotificationDto | null;
}> {
  const dedupeKey =
    input.dedupeKey?.trim() ||
    `${input.eventType}:${input.entityId}:${crypto.randomUUID().slice(0, 8)}`;

  const targetWebhookUrl = (
    input.webhookUrlOverride ?? config.FIVES_NOTIFICATION_WEBHOOK_URL
  ).trim();

  const initialRecord = await notificationRepo.insertNotificationIfNew({
    id: `notif-${crypto.randomUUID().slice(0, 12)}`,
    eventType: input.eventType,
    entityType: input.entityType,
    entityId: input.entityId,
    entityRef: input.entityRef,
    severity: input.severity || 'warning',
    title: input.title,
    message: input.message,
    recipientRole: input.recipientRole || 'Area Leader',
    recipientUserId: input.recipientUserId ?? null,
    deliveryChannel: targetWebhookUrl ? 'webhook' : 'internal',
    deliveryStatus: 'Logged',
    webhookUrl: targetWebhookUrl,
    responseStatus: null,
    errorMessage: '',
    dedupeKey,
    payload: input.payload || {},
    triggeredBy: input.triggeredBy || 'scheduler',
  });

  if (!initialRecord) {
    // Already dispatched with same dedupeKey today
    return { created: false, notification: null };
  }

  logger.info('fives.notification', {
    notificationId: initialRecord.id,
    eventType: initialRecord.eventType,
    entityRef: initialRecord.entityRef,
    severity: initialRecord.severity,
    channel: initialRecord.deliveryChannel,
  });

  if (!targetWebhookUrl) {
    return { created: true, notification: initialRecord };
  }

  const webhookBody = JSON.stringify({
    id: initialRecord.id,
    eventType: initialRecord.eventType,
    entityType: initialRecord.entityType,
    entityId: initialRecord.entityId,
    entityRef: initialRecord.entityRef,
    severity: initialRecord.severity,
    title: initialRecord.title,
    message: initialRecord.message,
    recipientRole: initialRecord.recipientRole,
    triggeredBy: initialRecord.triggeredBy,
    timestamp: initialRecord.createdAt,
    payload: initialRecord.payload,
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'SFC-5S-Notification-Hook/1.0',
    'X-SFC-Event': initialRecord.eventType,
  };

  if (config.FIVES_NOTIFICATION_WEBHOOK_SECRET) {
    headers['X-SFC-Signature'] = buildHmacSignature(
      webhookBody,
      config.FIVES_NOTIFICATION_WEBHOOK_SECRET
    );
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(targetWebhookUrl, {
      method: 'POST',
      headers,
      body: webhookBody,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const updated = await notificationRepo.updateNotificationDelivery(
      initialRecord.id,
      {
        deliveryStatus: resp.ok ? 'Sent' : 'Failed',
        responseStatus: resp.status,
        errorMessage: resp.ok ? '' : `Webhook responded with HTTP ${resp.status}`,
      }
    );

    return { created: true, notification: updated ?? initialRecord };
  } catch (err: any) {
    logger.warn('fives.notification.webhook_failed', {
      notificationId: initialRecord.id,
      webhookUrl: targetWebhookUrl,
      error: err?.message || 'Webhook delivery failed',
    });

    const updated = await notificationRepo.updateNotificationDelivery(
      initialRecord.id,
      {
        deliveryStatus: 'Failed',
        responseStatus: null,
        errorMessage: err?.message || 'Webhook delivery failed',
      }
    );

    return { created: true, notification: updated ?? initialRecord };
  }
}

export async function listNotifications(filters?: {
  eventType?: string;
  entityType?: string;
  severity?: string;
  limit?: number;
}) {
  return notificationRepo.listNotifications(filters);
}
