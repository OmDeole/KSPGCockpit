import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { inArray, sql } from 'drizzle-orm';
import { createApp } from '../app';
import { closeDb, db } from '../db';
import { fiveSRedTags, numberSequences } from '../db/schema';
import { DEFAULT_PILOT_PASSWORD, seedDatabase } from '../db/seed';
import { config } from '../lib/config';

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
    serviceToken?: string;
    body?: unknown;
  } = {}
) {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.serviceToken) headers['X-Service-Token'] = options.serviceToken;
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

describe('Phase 3 Red Tag Lifecycle (1S)', () => {
  let server: http.Server;
  let baseUrl = '';

  let operatorToken = '';
  let auditorToken = '';
  let areaLeaderToken = '';
  let championToken = '';
  let plantHeadToken = '';

  const createdRedTagIds: string[] = [];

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
    if (createdRedTagIds.length) {
      await db.delete(fiveSRedTags).where(inArray(fiveSRedTags.id, createdRedTagIds));
    }

    await db
      .update(numberSequences)
      .set({ lastValue: 6 })
      .where(sql`${numberSequences.seqKey} = 'RT-2026'`);

    if (server.listening) {
      await stopEphemeralServer(server);
    }
    await closeDb();
  });

  it('generates server tagNo, ignores forged tagNo/daysAged, and computes days_aged + overdue (>15d) in SQL query', async () => {
    const todayIso = new Date().toISOString().split('T')[0];

    // Forged tagNo/daysAged must be ignored; non-Tagged initial status rejected (409)
    const badInitial = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: operatorToken,
      body: {
        itemDescription: 'Attempt start directly in Approved status',
        areaFound: 'Assembly Line A (Pune)',
        status: 'Approved for Disposal',
      },
    });
    assert.equal(badInitial.status, 409);

    const freshTagRes = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: auditorToken,
      body: {
        tagNo: 'RT-FORGED-999',
        daysAged: 99,
        dateTagged: todayIso,
        auditId: 'fs-1',
        itemDescription: 'Unused fixture bracket found during 1S audit',
        category: 'Tool / Jig / Fixture',
        quantity: '2 pcs',
        areaFound: 'Assembly Line A (Pune)',
        holdingLocation: 'Bay 4 Holding Area',
        reason: 'No longer in use',
        actionRecommended: 'Relocate to Red Tag Area',
      },
    });
    assert.equal(freshTagRes.status, 201);
    const freshTag = freshTagRes.json.data;
    createdRedTagIds.push(freshTag.id);

    assert.notEqual(freshTag.tagNo, 'RT-FORGED-999');
    assert.match(freshTag.tagNo, /^RT-\d{4}-\d{3}$/);
    assert.equal(freshTag.status, 'Tagged');
    assert.equal(freshTag.daysAged, 0);
    assert.equal(freshTag.isOverdue, false);
    assert.equal(freshTag.holdingLimitDays, 15);
    assert.equal(freshTag.auditId, 'fs-1');

    // Create an old tag (> 15 days ago) in current year so SQL computes days_aged > 15 and isOverdue = true
    const pastDate = new Date(Date.now() - 22 * 86_400_000).toISOString().split('T')[0];
    const oldTagRes = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: operatorToken,
      body: {
        dateTagged: pastDate,
        itemDescription: '22-day aged surplus casting pallet',
        category: 'Raw Material',
        quantity: '15 pcs',
        areaFound: 'BPV Line 2 - Pune',
        reason: 'Surplus / Excess Stock',
        actionRecommended: 'Scrap',
      },
    });
    assert.equal(oldTagRes.status, 201);
    const oldTag = oldTagRes.json.data;
    createdRedTagIds.push(oldTag.id);

    assert.ok(oldTag.daysAged >= 21 && oldTag.daysAged <= 23);
    assert.equal(oldTag.isOverdue, true);

    // SQL query overdue filter (?overdue=true and ?overdue=false)
    const overdueList = await apiJson(baseUrl, '/api/fives/redtags?overdue=true', {
      token: operatorToken,
    });
    assert.equal(overdueList.status, 200);
    assert.ok(overdueList.json.data.some((t: any) => t.id === oldTag.id));
    assert.ok(!overdueList.json.data.some((t: any) => t.id === freshTag.id));
    assert.ok(overdueList.json.data.every((t: any) => t.isOverdue === true && t.daysAged > 15));

    const withinLimitList = await apiJson(baseUrl, '/api/fives/redtags?overdue=false', {
      token: operatorToken,
    });
    assert.equal(withinLimitList.status, 200);
    assert.ok(withinLimitList.json.data.some((t: any) => t.id === freshTag.id));
    assert.ok(!withinLimitList.json.data.some((t: any) => t.id === oldTag.id));
    assert.ok(withinLimitList.json.data.every((t: any) => t.isOverdue === false));
  });

  it('enforces Tagged -> In Holding -> Approved for Disposal -> Disposed transitions, role-gated approval, and approver + disposal date requirements', async () => {
    const createRes = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      token: operatorToken,
      body: {
        itemDescription: 'Cracked chuck guard awaiting Red Tag holding lifecycle',
        category: 'Machine Spare',
        quantity: '1 unit',
        areaFound: 'Hosur Machine Shop',
        reason: 'Defective / Damaged',
        actionRecommended: 'Scrap',
      },
    });
    assert.equal(createRes.status, 201);
    const tagId = createRes.json.data.id as string;
    createdRedTagIds.push(tagId);

    // Cannot skip from Tagged -> Approved for Disposal or Disposed
    const skipToApproved = await apiJson(
      baseUrl,
      `/api/fives/redtags/${tagId}/approve-disposal`,
      {
        method: 'POST',
        token: championToken,
        body: { dispositionNotes: 'Skip holding attempt' },
      }
    );
    assert.equal(skipToApproved.status, 409);

    const skipToDisposed = await apiJson(baseUrl, `/api/fives/redtags/${tagId}/dispose`, {
      method: 'POST',
      token: championToken,
      body: { disposedDate: '2026-12-05' },
    });
    assert.equal(skipToDisposed.status, 409);

    // Move Tagged -> In Holding (via short alias 'In Holding' or /move-to-holding)
    const holdRes = await apiJson(baseUrl, `/api/fives/redtags/${tagId}`, {
      method: 'PUT',
      token: operatorToken,
      body: { status: 'In Holding', holdingLocation: 'Hosur Bay 2 Cage' },
    });
    assert.equal(holdRes.status, 200);
    assert.equal(holdRes.json.data.status, 'In Holding Area');
    assert.equal(holdRes.json.data.holdingLocation, 'Hosur Bay 2 Cage');

    // Cannot skip In Holding Area -> Disposed
    const skipHoldingToDisposed = await apiJson(
      baseUrl,
      `/api/fives/redtags/${tagId}/dispose`,
      {
        method: 'POST',
        token: areaLeaderToken,
        body: { disposedDate: '2026-12-05' },
      }
    );
    assert.equal(skipHoldingToDisposed.status, 409);

    // Approval is strictly role-gated: Operator & Auditor get 403 FORBIDDEN
    const opApprove = await apiJson(
      baseUrl,
      `/api/fives/redtags/${tagId}/approve-disposal`,
      {
        method: 'POST',
        token: operatorToken,
        body: {},
      }
    );
    assert.equal(opApprove.status, 403);

    const audApprove = await apiJson(
      baseUrl,
      `/api/fives/redtags/${tagId}/approve-disposal`,
      {
        method: 'POST',
        token: auditorToken,
        body: {},
      }
    );
    assert.equal(audApprove.status, 403);

    // Area Leader approves disposal -> moves to Approved for Disposal + records approver
    const approveRes = await apiJson(
      baseUrl,
      `/api/fives/redtags/${tagId}/approve-disposal`,
      {
        method: 'POST',
        token: areaLeaderToken,
        body: {
          actionRecommended: 'Scrap',
          dispositionNotes: 'Confirmed non-repairable by CNC Lead',
        },
      }
    );
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.json.data.status, 'Approved for Disposal');
    assert.ok(approveRes.json.data.dispositionApprovedBy.includes('Vijay Deshmukh'));
    assert.equal(approveRes.json.data.dispositionApprovedByUserId, 'usr-area-leader');

    // Operator CANNOT dispose (403 FORBIDDEN)
    const opDispose = await apiJson(baseUrl, `/api/fives/redtags/${tagId}/dispose`, {
      method: 'POST',
      token: operatorToken,
      body: { disposedDate: '2026-12-05' },
    });
    assert.equal(opDispose.status, 403);

    // Disposal WITHOUT disposedDate rejected with 400 VALIDATION_ERROR
    const noDateDispose = await apiJson(baseUrl, `/api/fives/redtags/${tagId}`, {
      method: 'PUT',
      token: plantHeadToken,
      body: { status: 'Disposed' },
    });
    assert.equal(noDateDispose.status, 400);
    assert.equal(noDateDispose.json.code, 'VALIDATION_ERROR');

    // Dispose WITH valid approver + disposedDate succeeds (accepts short alias 'Disposed')
    const disposeRes = await apiJson(baseUrl, `/api/fives/redtags/${tagId}`, {
      method: 'PUT',
      token: plantHeadToken,
      body: {
        status: 'Disposed',
        disposedDate: '2026-12-05',
        dispositionNotes: 'Scrapped cleanly via vendor gate pass #GP-402',
      },
    });
    assert.equal(disposeRes.status, 200);
    assert.equal(disposeRes.json.data.status, 'Disposed / Closed');
    assert.equal(disposeRes.json.data.disposedDate, '2026-12-05');
    assert.ok(disposeRes.json.data.dispositionApprovedBy.includes('Vijay Deshmukh'));
    assert.equal(disposeRes.json.data.isOverdue, false);

    // Disposed Red Tags cannot be mutated or deleted (409 CONFLICT)
    const editDisposed = await apiJson(baseUrl, `/api/fives/redtags/${tagId}`, {
      method: 'PUT',
      token: plantHeadToken,
      body: { itemDescription: 'Attempt post-disposal edit' },
    });
    assert.equal(editDisposed.status, 409);

    const deleteDisposed = await apiJson(baseUrl, `/api/fives/redtags/${tagId}`, {
      method: 'DELETE',
      token: plantHeadToken,
    });
    assert.equal(deleteDisposed.status, 409);
  });

  it('maps Red Flag link-fives payloads identically onto FiveSRedTag schema, maintains two-way link, and enforces identical lifecycle rules', async () => {
    const redFlagUuid = 'rf-11111111-2222-3333-4444-555555555555';
    const redFlagNo = 'RF-PUNE-2026-077';

    // Simulate Django BridgeEscalationAdapter POST /api/fives/redtags call with X-Service-Token
    const bridgeRes = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      serviceToken: config.EXPRESS_SERVICE_TOKEN,
      body: {
        sourceRedFlagId: redFlagUuid,
        sourceRedFlagNo: redFlagNo,
        dateTagged: new Date().toISOString().split('T')[0],
        taggedBy: 'Rahul Sharma (ITI Operator)',
        itemDescription: `[${redFlagNo}] Suspect quarantined material: Coolant contamination in CNC chuck batch`,
        category: 'Tool / Jig / Fixture',
        quantity: '35 pcs',
        areaFound: 'Assembly Line A (Pune)',
        holdingLocation: 'Hold Area C',
        reason: 'Defective / Damaged',
        estimatedValueInr: 0,
        actionRecommended: 'Relocate to Red Tag Area',
        dispositionDeadline: '2026-12-19',
        dispositionNotes: `Red Flag ${redFlagNo} | Hold at Hold Area C`,
        status: 'Tagged',
      },
    });

    assert.equal(bridgeRes.status, 201);
    const linkedTag = bridgeRes.json.data;
    createdRedTagIds.push(linkedTag.id);

    // Verify canonical schema matches audit-created Red Tags & two-way link stored
    assert.match(linkedTag.tagNo, /^RT-\d{4}-\d{3}$/);
    assert.equal(linkedTag.sourceRedFlagId, redFlagUuid);
    assert.equal(linkedTag.sourceRedFlagNo, redFlagNo);
    assert.equal(linkedTag.status, 'Tagged');
    assert.equal(linkedTag.category, 'Tool / Jig / Fixture');
    assert.equal(linkedTag.quantity, '35 pcs');
    assert.equal(linkedTag.areaId, 'area-pune-ala');
    assert.equal(linkedTag.plantId, 'plt-pune');
    assert.equal(linkedTag.holdingLocation, 'Hold Area C');
    assert.equal(linkedTag.daysAged, 0);
    assert.equal(linkedTag.isOverdue, false);

    // Repeat call for same sourceRedFlagId is idempotent (returns same tag without duplicate)
    const idempRes = await apiJson(baseUrl, '/api/fives/redtags', {
      method: 'POST',
      serviceToken: config.EXPRESS_SERVICE_TOKEN,
      body: {
        sourceRedFlagId: redFlagUuid,
        sourceRedFlagNo: redFlagNo,
        itemDescription: `[${redFlagNo}] Repeat call`,
        areaFound: 'Assembly Line A (Pune)',
        status: 'Tagged',
      },
    });
    assert.equal(idempRes.status, 201);
    assert.equal(idempRes.json.data.id, linkedTag.id);
    assert.equal(idempRes.json.data.tagNo, linkedTag.tagNo);

    // Query two-way link via ?sourceRedFlagId=
    const lookupRes = await apiJson(
      baseUrl,
      `/api/fives/redtags?sourceRedFlagId=${redFlagUuid}`,
      { token: operatorToken }
    );
    assert.equal(lookupRes.status, 200);
    assert.equal(lookupRes.json.data.length, 1);
    assert.equal(lookupRes.json.data[0].tagNo, linkedTag.tagNo);

    // Red-Flag-linked tag follows the EXACT same lifecycle rules (cannot skip directly to Approved)
    const skipFromRfTag = await apiJson(
      baseUrl,
      `/api/fives/redtags/${linkedTag.id}/approve-disposal`,
      {
        method: 'POST',
        token: championToken,
        body: {},
      }
    );
    assert.equal(skipFromRfTag.status, 409);

    // Direct /from-redflag endpoint creates identical canonical shape
    const rf2Uuid = 'rf-22222222-3333-4444-5555-666666666666';
    const fromRfRes = await apiJson(baseUrl, '/api/fives/redtags/from-redflag', {
      method: 'POST',
      token: auditorToken,
      body: {
        redFlagId: rf2Uuid,
        redFlagNo: 'RF-HOSUR-2026-088',
        description: 'Burr defect on intake housing casting lot',
        category5M: 'Material',
        lineName: 'Hosur Machine Shop',
        suspectQtyQuarantined: 18,
        quarantineLocation: 'Hosur Red Tag Cage',
        targetDate: '2026-12-20',
      },
    });
    assert.equal(fromRfRes.status, 201);
    const rf2Tag = fromRfRes.json.data;
    createdRedTagIds.push(rf2Tag.id);
    assert.equal(rf2Tag.category, 'Raw Material');
    assert.equal(rf2Tag.quantity, '18 pcs');
    assert.equal(rf2Tag.sourceRedFlagId, rf2Uuid);
    assert.equal(rf2Tag.sourceRedFlagNo, 'RF-HOSUR-2026-088');
    assert.equal(rf2Tag.status, 'Tagged');
  });
});
