import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { inArray, sql } from 'drizzle-orm';
import { createApp } from '../app';
import { closeDb, db } from '../db';
import {
  fiveSActionAuditLogs,
  fiveSActions,
  fiveSNotifications,
  fiveSRedTags,
  fiveSSocLogs,
  kaizens,
  numberSequences,
} from '../db/schema';
import { DEFAULT_PILOT_PASSWORD, seedDatabase } from '../db/seed';

async function startEphemeralServer(): Promise<{
  server: http.Server;
  baseUrl: string;
}> {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as { port: number };
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` };
}

async function stopEphemeralServer(server: http.Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
}

async function apiJson(
  baseUrl: string,
  endpoint: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {}
) {
  const headers: Record<string, string> = { ...(options.headers || {}) };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const json = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, json };
}

async function loginAs(baseUrl: string, username: string): Promise<string> {
  const { status, json } = await apiJson(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username, password: DEFAULT_PILOT_PASSWORD },
  });
  assert.equal(status, 200, `Login failed for ${username}`);
  return json.data.token as string;
}

describe('Phase 6 Integration & Hardening (Auto-Suggest, PDF Export, Scheduler, Webhooks, Backups, Health)', () => {
  let server: http.Server;
  let baseUrl = '';

  let operatorToken = '';
  let areaLeaderToken = '';
  let championToken = '';

  const createdActionIds: string[] = [];
  const createdRedTagIds: string[] = [];
  const createdSocIds: string[] = [];
  const createdKaizenIds: string[] = [];
  const createdNotificationIds: string[] = [];
  const createdBackupFiles: string[] = [];

  const baselineSequences = new Map<string, number>();
  let baselineSocRows: Array<typeof fiveSSocLogs.$inferSelect> = [];
  let baselineActionRows: Array<typeof fiveSActions.$inferSelect> = [];
  let baselineActionAuditLogIds: string[] = [];
  let baselineNotificationIds: string[] = [];

  before(async () => {
    await seedDatabase();
    const [seqRows, existingSocs, existingActions, existingLogs, existingNotifs] =
      await Promise.all([
        db
          .select()
          .from(numberSequences)
          .where(
            inArray(numberSequences.seqKey, ['ACT-2026', 'RT-2026', 'SOC-2026', 'KZ-2026'])
          ),
        db.select().from(fiveSSocLogs),
        db.select().from(fiveSActions),
        db.select({ id: fiveSActionAuditLogs.id }).from(fiveSActionAuditLogs),
        db.select({ id: fiveSNotifications.id }).from(fiveSNotifications),
      ]);
    for (const r of seqRows) baselineSequences.set(r.seqKey, r.lastValue);
    baselineSocRows = existingSocs;
    baselineActionRows = existingActions;
    baselineActionAuditLogIds = existingLogs.map((l) => l.id);
    baselineNotificationIds = existingNotifs.map((n) => n.id);

    const started = await startEphemeralServer();
    server = started.server;
    baseUrl = started.baseUrl;

    [operatorToken, areaLeaderToken, championToken] = await Promise.all([
      loginAs(baseUrl, 'rahul.sharma'),
      loginAs(baseUrl, 'vijay.deshmukh'),
      loginAs(baseUrl, 'amit.mehta'),
    ]);
  });

  after(async () => {
    // Restore baseline SOC states (in case scheduler auto-escalated seeded overdue SOCs)
    const baselineSocIds = new Set(baselineSocRows.map((s) => s.id));
    const currentSocs = await db.select({ id: fiveSSocLogs.id }).from(fiveSSocLogs);
    const extraSocIds = currentSocs.map((s) => s.id).filter((id) => !baselineSocIds.has(id));
    if (extraSocIds.length) {
      await db.delete(fiveSSocLogs).where(inArray(fiveSSocLogs.id, extraSocIds));
    }
    for (const origSoc of baselineSocRows) {
      await db
        .update(fiveSSocLogs)
        .set({
          status: origSoc.status,
          escalatedAt: origSoc.escalatedAt,
          escalatedByUserId: origSoc.escalatedByUserId,
          escalationType: origSoc.escalationType,
          linkedCapaId: origSoc.linkedCapaId,
          linkedKaizenId: origSoc.linkedKaizenId,
        })
        .where(sql`${fiveSSocLogs.id} = ${origSoc.id}`);
    }

    // Restore baseline CAPA priorities & remove any extra audit logs / CAPAs spawned during tests
    const baselineActionIds = new Set(baselineActionRows.map((a) => a.id));
    const currentLogs = await db.select({ id: fiveSActionAuditLogs.id }).from(fiveSActionAuditLogs);
    const baselineLogSet = new Set(baselineActionAuditLogIds);
    const extraLogIds = currentLogs.map((l) => l.id).filter((id) => !baselineLogSet.has(id));
    if (extraLogIds.length) {
      await db
        .delete(fiveSActionAuditLogs)
        .where(inArray(fiveSActionAuditLogs.id, extraLogIds));
    }
    const currentActions = await db.select({ id: fiveSActions.id }).from(fiveSActions);
    const extraActionIds = currentActions
      .map((a) => a.id)
      .filter((id) => !baselineActionIds.has(id));
    if (extraActionIds.length) {
      await db
        .delete(fiveSActionAuditLogs)
        .where(inArray(fiveSActionAuditLogs.actionId, extraActionIds));
      await db.delete(fiveSActions).where(inArray(fiveSActions.id, extraActionIds));
    }
    for (const origAct of baselineActionRows) {
      await db
        .update(fiveSActions)
        .set({ priority: origAct.priority, status: origAct.status })
        .where(sql`${fiveSActions.id} = ${origAct.id}`);
    }

    if (createdRedTagIds.length) {
      await db.delete(fiveSRedTags).where(inArray(fiveSRedTags.id, createdRedTagIds));
    }
    if (createdKaizenIds.length) {
      await db.delete(kaizens).where(inArray(kaizens.id, createdKaizenIds));
    }
    const currentNotifs = await db.select({ id: fiveSNotifications.id }).from(fiveSNotifications);
    const baselineNotifSet = new Set(baselineNotificationIds);
    const extraNotifIds = currentNotifs.map((n) => n.id).filter((id) => !baselineNotifSet.has(id));
    if (extraNotifIds.length) {
      await db
        .delete(fiveSNotifications)
        .where(inArray(fiveSNotifications.id, extraNotifIds));
    }
    for (const fp of createdBackupFiles) {
      await fs.rm(fp, { force: true }).catch(() => {});
      await fs.rm(`${fp}.sha256`, { force: true }).catch(() => {});
    }

    for (const [seqKey, lastVal] of baselineSequences.entries()) {
      await db
        .update(numberSequences)
        .set({ lastValue: lastVal })
        .where(sql`${numberSequences.seqKey} = ${seqKey}`);
    }

    if (server.listening) await stopEphemeralServer(server);
    await closeDb();
  });

  it('auto-suggests checkpoint scores for 5s-2 (CAPA closure) and 5s-4 (5S Kaizen culture) from real data', async () => {
    const pastTarget = new Date(Date.now() - 8 * 86_400_000)
      .toISOString()
      .split('T')[0];

    // Create 2 CAPAs for isolated area-blr-ut: 1 overdue Open, 1 Verified Closed
    const [cap1, cap2] = await Promise.all([
      apiJson(baseUrl, '/api/fives/actions', {
        method: 'POST',
        token: championToken,
        body: {
          areaId: 'area-blr-ut',
          area: 'Maintenance & Utilities',
          pillar: '5S',
          findingDescription: 'Utility panel lock tag missing',
          priority: 'High',
          targetDate: pastTarget,
        },
      }),
      apiJson(baseUrl, '/api/fives/actions', {
        method: 'POST',
        token: championToken,
        body: {
          areaId: 'area-blr-ut',
          area: 'Maintenance & Utilities',
          pillar: '4S',
          findingDescription: 'Compressor air header pipe flow arrow faded',
          priority: 'Medium',
          targetDate: pastTarget,
        },
      }),
    ]);
    assert.equal(cap1.status, 201);
    assert.equal(cap2.status, 201);
    createdActionIds.push(cap1.json.data.id, cap2.json.data.id);

    // Move cap2 -> In Progress -> Verified Closed
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await apiJson(baseUrl, `/api/fives/actions/${cap2.json.data.id}/start`, {
      method: 'POST',
      token: operatorToken,
      body: { correctiveAction: 'Repainted air arrow stencils' },
    });
    const closed2 = await apiJson(
      baseUrl,
      `/api/fives/actions/${cap2.json.data.id}/verify`,
      {
        method: 'POST',
        token: areaLeaderToken,
        body: {
          completedDate: new Date().toISOString().split('T')[0],
          photoAfter: tinyPng,
        },
      }
    );
    assert.equal(closed2.status, 200);

    // Query suggestions with 1 closed + 1 overdue (50% closure, 1 overdue) -> <= 3
    const sugBefore = await apiJson(
      baseUrl,
      '/api/fivesaudits/score-suggestions?areaId=area-blr-ut',
      { token: auditorOrOperator(operatorToken) }
    );
    assert.equal(sugBefore.status, 200);
    const s5s2Before = sugBefore.json.data.suggestions['5s-2'];
    assert.equal(s5s2Before.metrics.totalCapas, 2);
    assert.equal(s5s2Before.metrics.closedCapas, 1);
    assert.equal(s5s2Before.metrics.overdueCapas, 1);
    assert.equal(s5s2Before.suggestedScore, 3);
    assert.ok(sugBefore.json.data.suggestions['5s-4'].suggestedScore <= 3);
    assert.equal(sugBefore.json.data.suggestions['5s-4'].metrics.recent30dCount, 0);

    // Now close cap1 and log 1 recent Kaizen for area-blr-ut
    await apiJson(baseUrl, `/api/fives/actions/${cap1.json.data.id}/start`, {
      method: 'POST',
      token: operatorToken,
      body: { correctiveAction: 'Installed electrical lock tag' },
    });
    await apiJson(baseUrl, `/api/fives/actions/${cap1.json.data.id}/verify`, {
      method: 'POST',
      token: areaLeaderToken,
      body: {
        completedDate: new Date().toISOString().split('T')[0],
        photoAfter: tinyPng,
      },
    });

    const kzRes = await apiJson(baseUrl, '/api/kaizens', {
      method: 'POST',
      token: operatorToken,
      body: {
        title: '5S Compressor Manifold Color Labeling',
        problemBefore: 'Operators confused chilled vs exhaust lines',
        counterMeasureAfter: 'Installed ISO flow arrows & shadow board',
        area: 'Maintenance & Utilities',
        location: 'Plant 4 - Maintenance & Utilities',
        costSave: 12000,
      },
    });
    assert.equal(kzRes.status, 201);
    createdKaizenIds.push(kzRes.json.data.id);

    const sugAfter = await apiJson(
      baseUrl,
      '/api/fivesaudits/score-suggestions?areaId=area-blr-ut',
      { token: operatorToken }
    );
    assert.equal(sugAfter.status, 200);
    assert.equal(sugAfter.json.data.suggestions['5s-2'].suggestedScore, 5);
    assert.ok(sugAfter.json.data.suggestions['5s-4'].suggestedScore >= 4);
    assert.ok(
      sugAfter.json.data.suggestions['5s-4'].suggestedScore >
        sugBefore.json.data.suggestions['5s-4'].suggestedScore
    );
    assert.equal(sugAfter.json.data.suggestions['5s-4'].metrics.recent30dCount, 1);
  });

  it('exports a valid binary PDF audit sheet via GET /api/fives/audits/:id/export/pdf', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/fives/audits/fs-1/export/pdf`);
    assert.equal(unauthRes.status, 401);

    const pdfRes = await fetch(`${baseUrl}/api/fives/audits/fs-1/export/pdf`, {
      headers: { Authorization: `Bearer ${operatorToken}` },
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    assert.match(
      pdfRes.headers.get('content-disposition') || '',
      /attachment; filename="5S-Audit-FS-2026-001\.pdf"/
    );
    const bytes = Buffer.from(await pdfRes.arrayBuffer());
    assert.ok(bytes.length > 2000, 'Expected substantial PDF output bytes');
    assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');
  });

  it('runs overdue scheduler reminders/escalation, delivers webhook hook, and avoids daily duplicates', async () => {
    const past10Days = new Date(Date.now() - 10 * 86_400_000)
      .toISOString()
      .split('T')[0];
    const aged20Days = new Date(Date.now() - 20 * 86_400_000)
      .toISOString()
      .split('T')[0];

    // Ephemeral webhook receiver capturing POST events
    const receivedWebhooks: Array<{ headers: http.IncomingHttpHeaders; body: any }> = [];
    const webhookServer = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        receivedWebhooks.push({
          headers: req.headers,
          body: JSON.parse(raw),
        });
        res.statusCode = 202;
        res.end('ok');
      });
    });
    await new Promise<void>((resolve) => {
      webhookServer.listen(0, '127.0.0.1', () => resolve());
    });
    const webhookPort = (webhookServer.address() as { port: number }).port;
    const webhookUrl = `http://127.0.0.1:${webhookPort}/hook`;

    try {
      // Seed overdue Low-priority CAPA (>5d triggers Low -> Medium escalation), >15d Red Tag, and >7d SOC
      const [capaRes, tagRes, socRes] = await Promise.all([
        apiJson(baseUrl, '/api/fives/actions', {
          method: 'POST',
          token: championToken,
          body: {
            area: 'Dispatch Warehouse',
            pillar: '2S',
            findingDescription: 'Floor stencil worn at shipping dock',
            priority: 'Low',
            targetDate: past10Days,
          },
        }),
        apiJson(baseUrl, '/api/fives/redtags', {
          method: 'POST',
          token: operatorToken,
          body: {
            dateTagged: aged20Days,
            itemDescription: 'Obsolete Wooden Crate Frames (Test Aged)',
            category: 'Packaging / Pallet',
            areaFound: 'Dispatch Warehouse',
            reason: 'No longer in use',
          },
        }),
        apiJson(baseUrl, '/api/fives/soc', {
          method: 'POST',
          token: operatorToken,
          body: {
            machineOrArea: 'Paint Booth Fan #2',
            contaminantType: 'Dust / Powder',
            sourceDescription: 'Loose exhaust duct seal blowing powder',
            countermeasurePlanned: 'Clamp silicon gasket ring',
            targetDate: past10Days,
          },
        }),
      ]);

      assert.equal(capaRes.status, 201);
      assert.equal(tagRes.status, 201);
      assert.equal(socRes.status, 201);

      const odCapaId = capaRes.json.data.id;
      const odTagId = tagRes.json.data.id;
      const odSocId = socRes.json.data.id;
      createdActionIds.push(odCapaId);
      createdRedTagIds.push(odTagId);
      createdSocIds.push(odSocId);

      // Operator cannot trigger scheduler run (403)
      const opRun = await apiJson(baseUrl, '/api/fives/scheduler/run', {
        method: 'POST',
        token: operatorToken,
        body: {},
      });
      assert.equal(opRun.status, 403);

      // Clean up any notifications from earlier today so test verifies fresh dispatch cleanly
      await db
        .delete(fiveSNotifications)
        .where(
          inArray(fiveSNotifications.entityId, [odCapaId, odTagId, odSocId])
        );

      // Champion runs scheduler sweep pointing webhookUrlOverride at ephemeral receiver
      const run1 = await apiJson(baseUrl, '/api/fives/scheduler/run', {
        method: 'POST',
        token: championToken,
        body: {
          autoEscalateOverdueCapa: true,
          autoEscalateOverdueSoc: true,
          webhookUrlOverride: webhookUrl,
        },
      });
      assert.equal(run1.status, 200);
      assert.ok(run1.json.data.overdueCapasFound >= 1);
      assert.ok(run1.json.data.overdueRedTagsFound >= 1);
      assert.ok(run1.json.data.overdueSocsFound >= 1);
      assert.ok(run1.json.data.escalatedCapasCount >= 1);
      assert.ok(run1.json.data.autoEscalatedSocsCount >= 1);
      assert.ok(run1.json.data.notificationsDispatched >= 4);

      // Verify CAPA priority was escalated Low -> Medium with ESCALATED audit trail
      const capaCheck = await apiJson(baseUrl, `/api/fives/actions/${odCapaId}`, {
        token: operatorToken,
      });
      assert.equal(capaCheck.json.data.priority, 'Medium');
      assert.ok(
        capaCheck.json.data.auditTrail.some((e: any) => e.eventType === 'ESCALATED')
      );

      // Verify SOC was auto-escalated to a real CAPA
      const socCheck = await apiJson(baseUrl, `/api/fives/soc/${odSocId}`, {
        token: operatorToken,
      });
      assert.equal(socCheck.json.data.status, 'Escalated');
      assert.ok(socCheck.json.data.linkedCapaId);
      createdActionIds.push(socCheck.json.data.linkedCapaId);

      // Verify webhook receiver received signed/typed JSON deliveries
      assert.ok(receivedWebhooks.length >= 4);
      assert.ok(receivedWebhooks.some((w) => w.headers['x-sfc-event'] === 'CAPA_ESCALATED'));
      assert.ok(receivedWebhooks.some((w) => w.headers['x-sfc-event'] === 'SOC_AUTO_ESCALATED'));

      // Fetch stored notifications and track for cleanup
      const notifList = await apiJson(baseUrl, '/api/fives/notifications?limit=100', {
        token: operatorToken,
      });
      assert.equal(notifList.status, 200);
      const ourNotifs = notifList.json.data.filter((n: any) =>
        [odCapaId, odTagId, odSocId].includes(n.entityId)
      );
      for (const n of ourNotifs) createdNotificationIds.push(n.id);
      assert.ok(ourNotifs.some((n: any) => n.deliveryStatus === 'Sent'));

      // Second immediate run on same UTC date must NOT re-fire duplicate reminders
      const prevWebhookCount = receivedWebhooks.length;
      const run2 = await apiJson(baseUrl, '/api/fives/scheduler/run', {
        method: 'POST',
        token: championToken,
        body: { webhookUrlOverride: webhookUrl },
      });
      assert.equal(run2.status, 200);
      assert.equal(run2.json.data.notificationsDispatched, 0);
      assert.equal(receivedWebhooks.length, prevWebhookCount);
    } finally {
      await stopEphemeralServer(webhookServer);
    }
  });

  it('verifies X-Request-Id tracing, /api/health/ready, secure DB backup snapshots, and deployment manifests', async () => {
    // Request ID tracing
    const customReqId = 'req-trace-phase6-check';
    const healthRes = await apiJson(baseUrl, '/api/health', {
      headers: { 'X-Request-Id': customReqId },
    });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get('x-request-id'), customReqId);
    assert.equal(healthRes.json.data.status, 'ok');
    assert.equal(healthRes.json.data.database, 'connected');

    const readyRes = await apiJson(baseUrl, '/api/health/ready');
    assert.equal(readyRes.status, 200);
    assert.equal(readyRes.json.data.ready, true);

    // Backup snapshot creation RBAC & SHA-256 verification (excluding passwordHash)
    const opBackup = await apiJson(baseUrl, '/api/fives/admin/backup', {
      method: 'POST',
      token: operatorToken,
    });
    assert.equal(opBackup.status, 403);

    const champBackup = await apiJson(baseUrl, '/api/fives/admin/backup', {
      method: 'POST',
      token: championToken,
    });
    assert.equal(champBackup.status, 201);
    const snap = champBackup.json.data;
    createdBackupFiles.push(snap.filePath);
    assert.ok(snap.fileName.endsWith('.json'));
    assert.ok(snap.tableCounts.five_s_audits >= 4);
    assert.ok(snap.tableCounts.five_s_standards >= 14);

    const rawBackup = await fs.readFile(snap.filePath, 'utf8');
    const actualSha = crypto.createHash('sha256').update(rawBackup).digest('hex');
    assert.equal(actualSha, snap.sha256);
    const parsedBackup = JSON.parse(rawBackup);
    assert.equal(parsedBackup.tables.users[0].passwordHash, undefined);

    // Deployment files exist cleanly
    const rootDir = path.resolve(process.cwd());
    const [dockerfileStat, composeStat, envExStat] = await Promise.all([
      fs.stat(path.join(rootDir, 'Dockerfile')),
      fs.stat(path.join(rootDir, 'docker-compose.yml')),
      fs.stat(path.join(rootDir, '.env.example')),
    ]);
    assert.ok(dockerfileStat.isFile());
    assert.ok(composeStat.isFile());
    assert.ok(envExStat.isFile());
  });
});

function auditorOrOperator(token: string) {
  return token;
}
