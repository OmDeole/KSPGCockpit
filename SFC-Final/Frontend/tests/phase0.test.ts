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
  fiveSRedTags,
  fiveSSocLogs,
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
  route: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {}
) {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${route}`, {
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
  assert.equal(status, 200, `Login failed for ${username}: ${JSON.stringify(json)}`);
  assert.equal(json.success, true);
  assert.ok(json.data.token);
  return json.data.token as string;
}

describe('Phase 0: 5S Backend Foundation', () => {
  let server: http.Server;
  let baseUrl: string;

  const createdAuditIds: string[] = [];
  const createdRedTagIds: string[] = [];
  const createdActionIds: string[] = [];
  const createdSocIds: string[] = [];
  const createdKaizenIds: string[] = [];
  const createdUploadPaths: string[] = [];

  let operatorToken = '';
  let auditorToken = '';
  let areaLeaderToken = '';
  let championToken = '';
  let plantHeadToken = '';

  before(async () => {
    await seedDatabase();
    const started = await startEphemeralServer();
    server = started.server;
    baseUrl = started.baseUrl;

    [
      operatorToken,
      auditorToken,
      areaLeaderToken,
      championToken,
      plantHeadToken,
    ] = await Promise.all([
      loginAs(baseUrl, 'rahul.sharma'),
      loginAs(baseUrl, 'ketan.patil'),
      loginAs(baseUrl, 'vijay.deshmukh'),
      loginAs(baseUrl, 'amit.mehta'),
      loginAs(baseUrl, 'rajesh.patil'),
    ]);
  });

  after(async () => {
    // Restore clean seeded state
    if (createdActionIds.length) {
      await db.delete(fiveSActions).where(inArray(fiveSActions.id, createdActionIds));
    }
    if (createdAuditIds.length) {
      await db.delete(fiveSAudits).where(inArray(fiveSAudits.id, createdAuditIds));
    }
    if (createdRedTagIds.length) {
      await db.delete(fiveSRedTags).where(inArray(fiveSRedTags.id, createdRedTagIds));
    }
    if (createdSocIds.length) {
      await db.delete(fiveSSocLogs).where(inArray(fiveSSocLogs.id, createdSocIds));
    }
    if (createdKaizenIds.length) {
      await db.delete(kaizens).where(inArray(kaizens.id, createdKaizenIds));
    }
    for (const relPath of createdUploadPaths) {
      const diskFile = path.join(config.uploadDirAbs, relPath.replace(/^\/uploads\//, ''));
      await fs.unlink(diskFile).catch(() => {});
      await db.delete(mediaAssets).where(like(mediaAssets.url, relPath));
    }
    // Reset test sequence increments back to seeded baseline
    await db
      .update(numberSequences)
      .set({ lastValue: 4 })
      .where(sql`${numberSequences.seqKey} = 'FS-2026'`);
    await db
      .update(numberSequences)
      .set({ lastValue: 6 })
      .where(sql`${numberSequences.seqKey} = 'RT-2026'`);
    await db
      .update(numberSequences)
      .set({ lastValue: 5 })
      .where(sql`${numberSequences.seqKey} = 'ACT-2026'`);
    await db
      .update(numberSequences)
      .set({ lastValue: 4 })
      .where(sql`${numberSequences.seqKey} = 'SOC-2026'`);
    await db
      .update(numberSequences)
      .set({ lastValue: 20 })
      .where(sql`${numberSequences.seqKey} = 'KZ-2026'`);

    if (server.listening) {
      await stopEphemeralServer(server);
    }
    await closeDb();
  });

  it('returns 401 UNAUTHORIZED when accessing any protected endpoint without token', async () => {
    const routes: Array<[string, string]> = [
      ['GET', '/api/auth/me'],
      ['GET', '/api/masters/lookups'],
      ['GET', '/api/masters/plants'],
      ['GET', '/api/fivesaudits'],
      ['POST', '/api/fivesaudits'],
      ['GET', '/api/fives/redtags'],
      ['POST', '/api/fives/redtags'],
      ['GET', '/api/fives/actions'],
      ['GET', '/api/fives/soc'],
      ['POST', '/api/uploads/photos'],
      ['GET', '/api/kaizens'],
      ['GET', '/api/impactactions'],
      ['GET', '/api/safetyincidents'],
      ['GET', '/api/ppsrreports'],
      ['GET', '/api/ppsrmeetings'],
    ];

    for (const [method, route] of routes) {
      const { status, json } = await apiJson(baseUrl, route, { method });
      assert.equal(status, 401, `${method} ${route} should return 401, got ${status}`);
      assert.equal(json.success, false);
      assert.equal(json.code, 'UNAUTHORIZED');
    }
  });

  it('rejects invalid credentials and returns valid roles on /api/auth/me', async () => {
    const bad = await apiJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'amit.mehta', password: 'WrongPassword!' },
    });
    assert.equal(bad.status, 401);
    assert.equal(bad.json.code, 'UNAUTHORIZED');

    const me = await apiJson(baseUrl, '/api/auth/me', { token: championToken });
    assert.equal(me.status, 200);
    assert.equal(me.json.data.role, '5S Champion');
    assert.equal(me.json.data.plant.code, 'PUNE');
  });

  it('validates requests with Zod and returns 400 VALIDATION_ERROR details', async () => {
    const badAudit = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        area: '',
        sortScore: 9, // > 5 invalid
        auditDate: '25-07-2026', // invalid date format
      },
    });
    assert.equal(badAudit.status, 400);
    assert.equal(badAudit.json.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(badAudit.json.details));
    assert.ok(badAudit.json.details.length >= 2);

    const badRedTag = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: operatorToken,
      body: {
        itemDescription: 'X',
        photoUrl: 'data:text/plain;base64,SGVsbG8=', // non-image rejected
      },
    });
    assert.equal(badRedTag.status, 400);
    assert.equal(badRedTag.json.code, 'VALIDATION_ERROR');

    const badAction = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '9S',
        findingDescription: '',
      },
    });
    assert.equal(badAction.status, 400);
    assert.equal(badAction.json.code, 'VALIDATION_ERROR');
  });

  it('enforces RBAC across Operator, Auditor, Area Leader, 5S Champion, and Plant Head', async () => {
    // Operator CANNOT create official 5S audit
    const opAudit = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: operatorToken,
      body: { area: 'Assembly Line A (Pune)', sortScore: 4 },
    });
    assert.equal(opAudit.status, 403);
    assert.equal(opAudit.json.code, 'FORBIDDEN');

    // Area Leader CANNOT create official 5S audit (only Auditor, 5S Champion, Plant Head)
    const leaderAudit = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: areaLeaderToken,
      body: { area: 'Assembly Line A (Pune)', sortScore: 4 },
    });
    assert.equal(leaderAudit.status, 403);

    // Operator CANNOT view /api/masters/users
    const opUsers = await apiJson(baseUrl, '/api/masters/users', {
      token: operatorToken,
    });
    assert.equal(opUsers.status, 403);

    // Operator CAN create a Red Tag, CANNOT approve disposal or delete
    const opTag = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: operatorToken,
      body: {
        itemDescription: 'Unused Torque Fixture Arm',
        category: 'Tool / Jig / Fixture',
        quantity: '2 pcs',
        areaFound: 'Assembly Line A (Pune)',
        reason: 'No longer in use',
        actionRecommended: 'Relocate to Red Tag Area',
      },
    });
    assert.equal(opTag.status, 201);
    createdRedTagIds.push(opTag.json.data.id);

    const opApprove = await apiJson(
      baseUrl,
      `/api/fives/redtags/${opTag.json.data.id}`,
      {
        method: 'PUT',
        token: operatorToken,
        body: { status: 'Approved for Disposal' },
      }
    );
    assert.equal(opApprove.status, 403);

    const auditorApprove = await apiJson(
      baseUrl,
      `/api/fives/redtags/${opTag.json.data.id}`,
      {
        method: 'PUT',
        token: auditorToken,
        body: { status: 'Approved for Disposal' },
      }
    );
    assert.equal(auditorApprove.status, 403);

    // Move Red Tag from Tagged -> In Holding Area first
    const moveHolding = await apiJson(
      baseUrl,
      `/api/fives/redtags/${opTag.json.data.id}/move-to-holding`,
      {
        method: 'POST',
        token: operatorToken,
        body: { holdingLocation: 'Bay 4 Holding Area' },
      }
    );
    assert.equal(moveHolding.status, 200);
    assert.equal(moveHolding.json.data.status, 'In Holding Area');

    // Area Leader CAN approve disposal (only from In Holding Area)
    const leaderApprove = await apiJson(
      baseUrl,
      `/api/fives/redtags/${opTag.json.data.id}`,
      {
        method: 'PUT',
        token: areaLeaderToken,
        body: { status: 'Approved for Disposal' },
      }
    );
    assert.equal(leaderApprove.status, 200);
    assert.equal(leaderApprove.json.data.status, 'Approved for Disposal');

    // Auditor CANNOT delete Red Tag, Plant Head CAN
    const auditorDelete = await apiJson(
      baseUrl,
      `/api/fives/redtags/${opTag.json.data.id}`,
      { method: 'DELETE', token: auditorToken }
    );
    assert.equal(auditorDelete.status, 403);

    // Operator CANNOT verify CAPA closed or SOC eliminated
    const capCreate = await apiJson(baseUrl, '/api/fives/actions', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '2S',
        findingDescription: 'Missing torque driver silhouette on shadow board',
        area: 'Assembly Line A (Pune)',
      },
    });
    assert.equal(capCreate.status, 201);
    createdActionIds.push(capCreate.json.data.id);

    // Move CAPA from Open -> In Progress first
    const capStart = await apiJson(
      baseUrl,
      `/api/fives/actions/${capCreate.json.data.id}/start`,
      {
        method: 'POST',
        token: operatorToken,
        body: { notes: 'Shadow board fabrication started' },
      }
    );
    assert.equal(capStart.status, 200);
    assert.equal(capStart.json.data.status, 'In Progress');

    const opVerifyCapa = await apiJson(
      baseUrl,
      `/api/fives/actions/${capCreate.json.data.id}`,
      {
        method: 'PUT',
        token: operatorToken,
        body: {
          status: 'Verified Closed',
          completedDate: '2026-08-10',
          photoAfter: TINY_PNG_DATA_URI,
        },
      }
    );
    assert.equal(opVerifyCapa.status, 403);

    const champVerifyCapa = await apiJson(
      baseUrl,
      `/api/fives/actions/${capCreate.json.data.id}`,
      {
        method: 'PUT',
        token: championToken,
        body: {
          status: 'Verified Closed',
          completedDate: '2026-08-10',
          photoAfter: TINY_PNG_DATA_URI,
        },
      }
    );
    assert.equal(champVerifyCapa.status, 200);
    assert.equal(champVerifyCapa.json.data.status, 'Verified Closed');
    if (champVerifyCapa.json.data.photoAfter) {
      createdUploadPaths.push(champVerifyCapa.json.data.photoAfter);
    }

    // Operator CAN log SOC, CANNOT mark Eliminated
    const socCreate = await apiJson(baseUrl, '/api/fives/soc', {
      method: 'POST',
      token: operatorToken,
      body: {
        machineOrArea: 'Hosur Machine Shop',
        contaminantType: 'Oil Leak / Drip',
        sourceDescription: 'Minor oil weep near spindle housing',
      },
    });
    assert.equal(socCreate.status, 201);
    createdSocIds.push(socCreate.json.data.id);

    const opElimSoc = await apiJson(
      baseUrl,
      `/api/fives/soc/${socCreate.json.data.id}`,
      {
        method: 'PUT',
        token: operatorToken,
        body: { status: 'Eliminated' },
      }
    );
    assert.equal(opElimSoc.status, 403);

    // Only 5S Champion / Plant Head can create master data
    const auditorCreateArea = await apiJson(baseUrl, '/api/masters/plants', {
      method: 'POST',
      token: auditorToken,
      body: { code: 'TEST', name: 'Test Plant' },
    });
    assert.equal(auditorCreateArea.status, 403);

    // Plant Head CAN delete the test Red Tag
    const headDelete = await apiJson(
      baseUrl,
      `/api/fives/redtags/${opTag.json.data.id}`,
      { method: 'DELETE', token: plantHeadToken }
    );
    assert.equal(headDelete.status, 200);
  });

  it('stores uploaded photos on disk with URLs and guarantees zero base64 in DB rows', async () => {
    // 1. Multipart upload via /api/uploads/photos
    const pngBuffer = Buffer.from(TINY_PNG_BASE64, 'base64');
    const form = new FormData();
    form.append('file', new Blob([pngBuffer], { type: 'image/png' }), 'test-evidence.png');

    const uploadRes = await fetch(
      `${baseUrl}/api/uploads/photos?module=fives-redtag`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${auditorToken}` },
        body: form,
      }
    );
    const uploadJson = await uploadRes.json();
    assert.equal(uploadRes.status, 201);
    assert.equal(uploadJson.success, true);
    assert.match(uploadJson.data.url, /^\/uploads\/fives-redtag\/med-.*\.png$/);
    createdUploadPaths.push(uploadJson.data.url);

    // Verify uploaded file is served cleanly over HTTP
    const imgRes = await fetch(`${baseUrl}${uploadJson.data.url}`);
    assert.equal(imgRes.status, 200);
    assert.equal(imgRes.headers.get('x-content-type-options'), 'nosniff');

    // 2. Data URI submitted inline is converted to disk URL automatically
    const tagWithDataUri = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: auditorToken,
      body: {
        itemDescription: 'Broken Calibration Gauge Block',
        areaFound: 'Hosur Machine Shop',
        photoUrl: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(tagWithDataUri.status, 201);
    createdRedTagIds.push(tagWithDataUri.json.data.id);
    assert.match(
      tagWithDataUri.json.data.photoUrl,
      /^\/uploads\/fives-redtag\/med-.*\.png$/
    );
    createdUploadPaths.push(tagWithDataUri.json.data.photoUrl);

    // 3. Verify PostgreSQL contains zero data:/base64 values across 5S & Kaizen tables
    const checkCounts = await db.execute(sql`
      SELECT
        (SELECT count(*) FROM fives.five_s_audits WHERE photo_before LIKE 'data:%' OR photo_after LIKE 'data:%' OR photo_before LIKE '%base64,%' OR photo_after LIKE '%base64,%')::int AS bad_audits,
        (SELECT count(*) FROM fives.five_s_red_tags WHERE photo_url LIKE 'data:%' OR photo_url LIKE '%base64,%')::int AS bad_redtags,
        (SELECT count(*) FROM fives.five_s_actions WHERE photo_before LIKE 'data:%' OR photo_after LIKE 'data:%')::int AS bad_actions,
        (SELECT count(*) FROM fives.five_s_soc_logs WHERE photo_url LIKE 'data:%')::int AS bad_soc,
        (SELECT count(*) FROM fives.kaizens WHERE photo_before LIKE 'data:%' OR photo_after LIKE 'data:%')::int AS bad_kaizens
    `);
    const counts = checkCounts.rows[0] as Record<string, number>;
    assert.equal(counts.bad_audits, 0);
    assert.equal(counts.bad_redtags, 0);
    assert.equal(counts.bad_actions, 0);
    assert.equal(counts.bad_soc, 0);
    assert.equal(counts.bad_kaizens, 0);

    // 4. Verify PostgreSQL CHECK constraint itself blocks raw data:/base64 writes
    await assert.rejects(
      async () => {
        await db.execute(sql`
          INSERT INTO fives.five_s_red_tags (
            id, tag_no, date_tagged, tagged_by, item_description,
            category, quantity, area_found, reason, action_recommended,
            disposition_deadline, status, photo_url
          ) VALUES (
            'rt-bad-check', 'RT-2026-999', '2026-08-01', 'Test', 'Test',
            'WIP', '1', 'Area', 'Scrap', 'Scrap',
            '2026-08-15', 'Tagged', 'data:image/png;base64,AAAA'
          )
        `);
      },
      (err: unknown) => {
        const cause = (err as { cause?: { code?: string; constraint?: string } })?.cause;
        return (
          cause?.code === '23514' &&
          cause?.constraint === 'five_s_red_tags_photo_no_base64'
        );
      }
    );

    // 5. Verify duplicate master plant returns clean 409 CONFLICT (unwrapped Drizzle/pg error)
    const dupPlant = await apiJson(baseUrl, '/api/masters/plants', {
      method: 'POST',
      token: championToken,
      body: { code: 'PUNE', name: 'Duplicate Pune Plant' },
    });
    assert.equal(dupPlant.status, 409);
    assert.equal(dupPlant.json.code, 'CONFLICT');
  });

  it('generates atomic sequential numbers (RT-YYYY-NNN, KZ-YYYY-NNN, FS-YYYY-NNN)', async () => {
    const [rtA, rtB, kzA] = await Promise.all([
      apiJson(baseUrl, '/api/fives/redtags', {
        method: 'POST',
        token: operatorToken,
        body: {
          itemDescription: 'Concurrent Red Tag Item A',
          areaFound: 'Assembly Line A (Pune)',
        },
      }),
      apiJson(baseUrl, '/api/fives/redtags', {
        method: 'POST',
        token: operatorToken,
        body: {
          itemDescription: 'Concurrent Red Tag Item B',
          areaFound: 'BPV Line 2 - Pune',
        },
      }),
      apiJson(baseUrl, '/api/kaizens', {
        method: 'POST',
        token: operatorToken,
        body: {
          title: 'Quick Release Guard Pin',
          area: 'Assembly Line A (Pune)',
        },
      }),
    ]);

    assert.equal(rtA.status, 201);
    assert.equal(rtB.status, 201);
    assert.equal(kzA.status, 201);
    createdRedTagIds.push(rtA.json.data.id, rtB.json.data.id);
    createdKaizenIds.push(kzA.json.data.id);

    assert.notEqual(rtA.json.data.tagNo, rtB.json.data.tagNo);
    assert.match(rtA.json.data.tagNo, /^RT-\d{4}-\d{3}$/);
    assert.match(rtB.json.data.tagNo, /^RT-\d{4}-\d{3}$/);
    assert.match(kzA.json.data.srNo, /^KZ-\d{4}-\d{3}$/);
  });

  it('persists all 5S records across a full server restart', async () => {
    const createAudit = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        area: 'Assembly Line A (Pune)',
        shift: 'Shift 1',
        auditType: 'Weekly Area Audit',
        checklist: generate5SChecklist({
          s1: [5, 5, 5, 5, 5],
          s2: [4, 4, 4, 4, 4],
          s3: [5, 5, 5, 5, 5],
          s4: [4, 4, 4, 4, 4],
          s5: [5, 5, 5, 5, 5],
        }),
        remarks: 'Persistence test audit across server restart',
        photoBefore: TINY_PNG_DATA_URI,
      },
    });
    assert.equal(createAudit.status, 201);
    assert.equal(createAudit.json.data.totalScore, 92);
    assert.equal(createAudit.json.data.grade, 'A+');
    const createdId = createAudit.json.data.id as string;
    const createdNo = createAudit.json.data.auditNo as string;
    createdAuditIds.push(createdId);
    createdUploadPaths.push(createAudit.json.data.photoBefore);

    assert.equal(createAudit.json.data.areaId, 'area-pune-ala');
    assert.equal(createAudit.json.data.plantId, 'plt-pune');
    assert.equal(createAudit.json.data.checklist.length, 25);

    // Stop server #1 completely and boot a brand new server #2
    await stopEphemeralServer(server);
    const restarted = await startEphemeralServer();
    server = restarted.server;
    baseUrl = restarted.baseUrl;

    // Existing JWT must remain valid and persisted record must be returned
    const fetched = await apiJson(baseUrl, `/api/fivesaudits/${createdId}`, {
      token: operatorToken,
    });
    assert.equal(fetched.status, 200);
    assert.equal(fetched.json.data.auditNo, createdNo);
    assert.equal(fetched.json.data.remarks, 'Persistence test audit across server restart');
    assert.equal(fetched.json.data.checklist.length, 25);
    assert.match(fetched.json.data.photoBefore, /^\/uploads\/fives-audit\//);
  });
});
