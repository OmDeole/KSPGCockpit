import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { inArray, like, sql } from 'drizzle-orm';
import { createApp } from '../app';
import { closeDb, db } from '../db';
import {
  fiveSActions,
  fiveSAudits,
  kaizens,
  mediaAssets,
  numberSequences,
} from '../db/schema';
import { DEFAULT_PILOT_PASSWORD, seedDatabase } from '../db/seed';
import { config } from '../lib/config';
import { generate5SChecklist } from '../services/fivesChecklist';

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const TINY_PNG_DATA_URI = `data:image/png;base64,${TINY_PNG_BASE64}`;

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
  } = {}
) {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

async function loginAs(baseUrl: string, username: string): Promise<string> {
  const { status, json } = await apiJson(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username, password: DEFAULT_PILOT_PASSWORD },
  });
  assert.equal(status, 200, `Login failed for ${username}: ${JSON.stringify(json)}`);
  return json.data.token as string;
}

describe('Phase 2 CAPA Workflow (State Machine, Closure Evidence, SLA/Overdue, Audit Trail, Real Kaizen Link)', () => {
  let server: http.Server;
  let baseUrl = '';

  let operatorToken = '';
  let auditorToken = '';
  let areaLeaderToken = '';
  let championToken = '';
  let plantHeadToken = '';

  const createdActionIds: string[] = [];
  const createdAuditIds: string[] = [];
  const createdKaizenIds: string[] = [];
  const createdUploadPaths: string[] = [];

  before(async () => {
    await seedDatabase();
    const started = await startEphemeralServer();
    server = started.server;
    baseUrl = started.baseUrl;

    [operatorToken, auditorToken, areaLeaderToken, championToken, plantHeadToken] =
      await Promise.all([
        loginAs(baseUrl, 'rahul.sharma'),
        loginAs(baseUrl, 'ketan.patil'),
        loginAs(baseUrl, 'vijay.deshmukh'),
        loginAs(baseUrl, 'amit.mehta'),
        loginAs(baseUrl, 'rajesh.patil'),
      ]);
  });

  after(async () => {
    // Restore Priority SLAs back to seeded defaults
    await apiJson(baseUrl, '/api/fives/actions/slas/Critical', {
      method: 'PUT',
      token: championToken,
      body: { slaDays: 2, escalationDays: 1 },
    });

    if (createdActionIds.length) {
      await db.delete(fiveSActions).where(inArray(fiveSActions.id, createdActionIds));
    }
    if (createdAuditIds.length) {
      await db.delete(fiveSActions).where(inArray(fiveSActions.auditId, createdAuditIds));
      await db.delete(fiveSAudits).where(inArray(fiveSAudits.id, createdAuditIds));
    }
    if (createdKaizenIds.length) {
      await db.delete(kaizens).where(inArray(kaizens.id, createdKaizenIds));
    }
    for (const relPath of createdUploadPaths) {
      const diskFile = path.join(config.uploadDirAbs, relPath.replace(/^\/uploads\//, ''));
      await fs.unlink(diskFile).catch(() => {});
      await db.delete(mediaAssets).where(like(mediaAssets.url, relPath));
    }

    await db
      .update(numberSequences)
      .set({ lastValue: 4 })
      .where(sql`${numberSequences.seqKey} = 'FS-2026'`);
    await db
      .update(numberSequences)
      .set({ lastValue: 5 })
      .where(sql`${numberSequences.seqKey} = 'ACT-2026'`);
    await db
      .update(numberSequences)
      .set({ lastValue: 20 })
      .where(sql`${numberSequences.seqKey} = 'KZ-2026'`);

    if (server.listening) {
      await stopEphemeralServer(server);
    }
    await closeDb();
  });

  it('enforces Open -> In Progress -> Verified Closed state machine, role-restricted verification, completedDate + photoAfter requirements', async () => {
    // Cannot create CAPA directly in In Progress or Verified Closed
    const badCreateInProgress = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '2S',
        findingDescription: 'Attempt skip Open status on create',
        area: 'Assembly Line A (Pune)',
        status: 'In Progress',
      },
    });
    assert.equal(badCreateInProgress.status, 409);

    const createRes = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '2S',
        priority: 'High',
        findingDescription: 'Missing caliper foam inlay slot on inspection bench',
        area: 'Assembly Line A (Pune)',
        photoBefore: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(createRes.status, 201);
    const capaId = createRes.json.data.id as string;
    createdActionIds.push(capaId);
    if (createRes.json.data.photoBefore) {
      createdUploadPaths.push(createRes.json.data.photoBefore);
    }
    assert.equal(createRes.json.data.status, 'Open');

    // CANNOT skip In Progress (Open -> Verified Closed rejected with 409 CONFLICT)
    const skipVerify = await apiJson(baseUrl, `/api/fives/actions/${capaId}/verify`, {
      method: 'POST',
      token: championToken,
      body: {
        completedDate: '2026-12-05',
        photoAfter: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(skipVerify.status, 409);
    assert.equal(skipVerify.json.code, 'CONFLICT');

    const skipPut = await apiJson(baseUrl, `/api/fives/actions/${capaId}`, {
      method: 'PUT',
      token: championToken,
      body: {
        status: 'Verified Closed',
        completedDate: '2026-12-05',
        photoAfter: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(skipPut.status, 409);
    assert.equal(skipPut.json.code, 'CONFLICT');

    // Move Open -> In Progress cleanly
    const startRes = await apiJson(baseUrl, `/api/fives/actions/${capaId}/start`, {
      method: 'POST',
      token: operatorToken,
      body: {
        rootCause: 'Caliper added after shadow board cut',
        correctiveAction: 'Routed new 2-color EVA foam inlay for caliper',
        notes: 'Shopfloor team started rework',
      },
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.json.data.status, 'In Progress');
    assert.ok(startRes.json.data.inProgressAt);

    // Cannot move backwards In Progress -> Open (409 CONFLICT)
    const backwardRes = await apiJson(baseUrl, `/api/fives/actions/${capaId}`, {
      method: 'PUT',
      token: championToken,
      body: { status: 'Open' },
    });
    assert.equal(backwardRes.status, 409);

    // Role restriction: Operator CANNOT verify closure (403 FORBIDDEN)
    const opVerify = await apiJson(baseUrl, `/api/fives/actions/${capaId}/verify`, {
      method: 'POST',
      token: operatorToken,
      body: {
        completedDate: '2026-12-05',
        photoAfter: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(opVerify.status, 403);
    assert.equal(opVerify.json.code, 'FORBIDDEN');

    // Closing WITHOUT completedDate fails (400 VALIDATION_ERROR)
    const noDateVerify = await apiJson(baseUrl, `/api/fives/actions/${capaId}/verify`, {
      method: 'POST',
      token: areaLeaderToken,
      body: {
        photoAfter: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(noDateVerify.status, 400);
    assert.equal(noDateVerify.json.code, 'VALIDATION_ERROR');

    // Closing WITHOUT after photo fails (400 VALIDATION_ERROR)
    const noPhotoVerify = await apiJson(baseUrl, `/api/fives/actions/${capaId}/verify`, {
      method: 'POST',
      token: areaLeaderToken,
      body: {
        completedDate: '2026-12-05',
      },
    });
    assert.equal(noPhotoVerify.status, 400);
    assert.equal(noPhotoVerify.json.code, 'VALIDATION_ERROR');

    // Area Leader verifies closure WITH completedDate + after photo -> 200 OK
    const verifyRes = await apiJson(baseUrl, `/api/fives/actions/${capaId}/verify`, {
      method: 'POST',
      token: areaLeaderToken,
      body: {
        completedDate: '2026-12-05',
        photoAfter: TINY_PNG_DATA_URI,
        verificationNotes: 'Inspected caliper slot and torque seal',
      },
    });
    assert.equal(verifyRes.status, 200);
    const closed = verifyRes.json.data;
    assert.equal(closed.status, 'Verified Closed');
    assert.equal(closed.completedDate, '2026-12-05');
    assert.equal(closed.verifiedByUserId, 'usr-area-leader');
    assert.ok(closed.verifiedAt);
    assert.match(closed.photoAfter, /^\/uploads\/fives-action\//);
    createdUploadPaths.push(closed.photoAfter);

    // Verified Closed CAPAs cannot be modified via PUT
    const mutateClosed = await apiJson(baseUrl, `/api/fives/actions/${capaId}`, {
      method: 'PUT',
      token: plantHeadToken,
      body: { correctiveAction: 'Post-closure edit attempt' },
    });
    assert.equal(mutateClosed.status, 409);
  });

  it('tracks priority-based SLA, computes overdue detection, and filters overdue CAPAs', async () => {
    const slasRes = await apiJson(baseUrl, '/api/fives/actions/slas', {
      token: operatorToken,
    });
    assert.equal(slasRes.status, 200);
    assert.equal(slasRes.json.data.length, 4);
    assert.equal(slasRes.json.data.find((s: any) => s.priority === 'Critical').slaDays, 2);

    // Operator cannot change SLA config
    const opSlaUpdate = await apiJson(baseUrl, '/api/fives/actions/slas/Critical', {
      method: 'PUT',
      token: operatorToken,
      body: { slaDays: 5 },
    });
    assert.equal(opSlaUpdate.status, 403);

    // Champion updates Critical SLA -> 3 days and verifies auto-targetDate uses SLA
    const champSlaUpdate = await apiJson(baseUrl, '/api/fives/actions/slas/Critical', {
      method: 'PUT',
      token: championToken,
      body: { slaDays: 3, escalationDays: 1 },
    });
    assert.equal(champSlaUpdate.status, 200);
    assert.equal(champSlaUpdate.json.data.slaDays, 3);

    const critRes = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '1S',
        priority: 'Critical',
        findingDescription: 'SLA auto-due test finding',
        area: 'Hosur Machine Shop',
      },
    });
    assert.equal(critRes.status, 201);
    createdActionIds.push(critRes.json.data.id);
    assert.equal(critRes.json.data.slaDueDays, 3);
    assert.equal(critRes.json.data.isOverdue, false);
    assert.ok(critRes.json.data.daysUntilDue >= 2);

    // Create an explicitly past-due CAPA and verify overdue detection & filters
    const overdueRes = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '3S',
        priority: 'Medium',
        findingDescription: 'Past-due oil leak guard installation',
        area: 'Hosur Machine Shop',
        targetDate: '2026-06-01',
      },
    });
    assert.equal(overdueRes.status, 201);
    const overdueId = overdueRes.json.data.id as string;
    createdActionIds.push(overdueId);
    assert.equal(overdueRes.json.data.isOverdue, true);
    assert.ok(overdueRes.json.data.overdueDays > 0);
    assert.equal(overdueRes.json.data.slaStatus, 'Overdue');

    const onlyOverdue = await apiJson(baseUrl, '/api/fives/actions?overdue=true', {
      token: operatorToken,
    });
    assert.equal(onlyOverdue.status, 200);
    assert.ok(onlyOverdue.json.data.some((a: any) => a.id === overdueId));
    assert.ok(onlyOverdue.json.data.every((a: any) => a.isOverdue === true));
    assert.ok(onlyOverdue.json.meta.overdueCount >= 1);

    const notOverdue = await apiJson(baseUrl, '/api/fives/actions?overdue=false', {
      token: operatorToken,
    });
    assert.equal(notOverdue.status, 200);
    assert.ok(notOverdue.json.data.every((a: any) => a.isOverdue === false));
    assert.ok(!notOverdue.json.data.some((a: any) => a.id === overdueId));
  });

  it('converts CAPA into a real Kaizen via POST /convert-to-kaizen, blocks fake Kaizen IDs, and writes complete audit trail', async () => {
    const createRes = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '4S',
        priority: 'High',
        findingDescription: 'Torque match-marking faded across BPV assembly line',
        rootCause: 'Oil solvent wiping off standard paint marker',
        correctiveAction: 'Adopt baked acrylic torque witness paste',
        area: 'BPV Line 2 - Pune',
        photoBefore: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(createRes.status, 201);
    const actionId = createRes.json.data.id as string;
    createdActionIds.push(actionId);
    if (createRes.json.data.photoBefore) {
      createdUploadPaths.push(createRes.json.data.photoBefore);
    }

    // Attempt to write a fake linkedKaizenId directly via PUT must be rejected
    const fakeIdPut = await apiJson(baseUrl, `/api/fives/actions/${actionId}`, {
      method: 'PUT',
      token: championToken,
      body: { linkedKaizenId: 'KZ-5S-9999' },
    });
    assert.equal(fakeIdPut.status, 400);
    assert.equal(fakeIdPut.json.code, 'VALIDATION_ERROR');

    // Progress through workflow & make an edit for rich audit trail
    const editRes = await apiJson(baseUrl, `/api/fives/actions/${actionId}`, {
      method: 'PATCH',
      token: areaLeaderToken,
      body: {
        priority: 'Critical',
        notes: 'Escalated due to customer quality audit',
      },
    });
    assert.equal(editRes.status, 200);

    await apiJson(baseUrl, `/api/fives/actions/${actionId}/start`, {
      method: 'POST',
      token: operatorToken,
      body: { notes: 'Acrylic witness paste procured' },
    });

    const verifyRes = await apiJson(baseUrl, `/api/fives/actions/${actionId}/verify`, {
      method: 'POST',
      token: championToken,
      body: {
        completedDate: '2026-12-05',
        photoAfter: TINY_PNG_DATA_URI,
        verificationNotes: 'Match-marking verified on all 14 stations',
      },
    });
    assert.equal(verifyRes.status, 200);
    if (verifyRes.json.data.photoAfter) {
      createdUploadPaths.push(verifyRes.json.data.photoAfter);
    }

    // Convert CAPA -> real Kaizen using POST /convert-to-kaizen
    const convertRes = await apiJson(
      baseUrl,
      `/api/fives/actions/${actionId}/convert-to-kaizen`,
      {
        method: 'POST',
        token: operatorToken,
        body: {
          title: '5S Kaizen: Solvent-Resistant Torque Witness Mark on BPV Line',
          costSave: 75000,
        },
      }
    );
    assert.equal(convertRes.status, 201);
    const { action: convertedAction, kaizen: createdKaizen } = convertRes.json.data;
    assert.ok(createdKaizen && createdKaizen.id);
    assert.match(createdKaizen.srNo, /^KZ-2026-\d{3}$/);
    createdKaizenIds.push(createdKaizen.id);

    // Server stored REAL kaizen.id (not a fake client string)
    assert.equal(convertedAction.linkedKaizenId, createdKaizen.id);
    assert.equal(convertedAction.linkedKaizenSrNo, createdKaizen.srNo);

    // Fetch created Kaizen directly from DB API to prove link points to real persisted record
    const fetchedKaizen = await apiJson(baseUrl, `/api/kaizens/${createdKaizen.id}`, {
      token: operatorToken,
    });
    assert.equal(fetchedKaizen.status, 200);
    assert.equal(
      fetchedKaizen.json.data.title,
      '5S Kaizen: Solvent-Resistant Torque Witness Mark on BPV Line'
    );
    assert.equal(fetchedKaizen.json.data.status, 'Pending'); // Operator creates Pending Kaizen

    // Duplicate conversion attempt rejected with 409 CONFLICT
    const dupConvert = await apiJson(
      baseUrl,
      `/api/fives/actions/${actionId}/convert-to-kaizen`,
      {
        method: 'POST',
        token: championToken,
        body: {},
      }
    );
    assert.equal(dupConvert.status, 409);

    // Inspect complete chronological audit trail (who changed what, when)
    const trailRes = await apiJson(
      baseUrl,
      `/api/fives/actions/${actionId}/audit-trail`,
      { token: operatorToken }
    );
    assert.equal(trailRes.status, 200);
    const events = trailRes.json.data;
    assert.equal(events.length, 5);
    assert.deepEqual(
      events.map((e: any) => e.eventType),
      ['CREATED', 'UPDATED', 'STATUS_CHANGED', 'VERIFIED_CLOSED', 'CONVERTED_TO_KAIZEN']
    );
    assert.equal(events[0].changedByRole, 'Auditor');
    assert.equal(events[1].changedByRole, 'Area Leader');
    assert.equal(events[1].changes.priority.to, 'Critical');
    assert.equal(events[2].changedByRole, 'Operator');
    assert.equal(events[2].toStatus, 'In Progress');
    assert.equal(events[3].changedByRole, '5S Champion');
    assert.equal(events[3].toStatus, 'Verified Closed');
    assert.equal(events[4].changedByRole, 'Operator');
    assert.equal(events[4].changes.linkedKaizenId.to, createdKaizen.id);

    // Also verify Phase 1 auto-generated CAPAs create an initial CREATED audit trail entry
    const auditChecklist = generate5SChecklist({
      s1: [2, 5, 5, 5, 5], // 1 low item
      s2: [5, 5, 5, 5, 5],
      s3: [5, 5, 5, 5, 5],
      s4: [5, 5, 5, 5, 5],
      s5: [5, 5, 5, 5, 5],
    });
    const auditRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-08-06',
        area: 'Assembly Line A (Pune)',
        checklist: auditChecklist,
      },
    });
    assert.equal(auditRes.status, 201);
    createdAuditIds.push(auditRes.json.data.id);
    const autoCapaId = auditRes.json.data.linkedCapas[0].id as string;
    const autoTrail = await apiJson(
      baseUrl,
      `/api/fives/actions/${autoCapaId}/audit-trail`,
      { token: operatorToken }
    );
    assert.equal(autoTrail.status, 200);
    assert.equal(autoTrail.json.data.length, 1);
    assert.equal(autoTrail.json.data[0].eventType, 'CREATED');
  });
});
