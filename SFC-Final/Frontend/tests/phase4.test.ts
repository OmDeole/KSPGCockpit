import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { inArray, sql } from 'drizzle-orm';
import { createApp } from '../app';
import { closeDb, db } from '../db';
import {
  fiveSActionAuditLogs,
  fiveSActions,
  fiveSSocLogs,
  gembaSignoff,
  gembaTemplate,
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

describe('Phase 4 SOC State Machine, Escalation & Daily Gemba (3S)', () => {
  let server: http.Server;
  let baseUrl = '';

  let operatorToken = '';
  let areaLeaderToken = '';
  let championToken = '';

  const createdSocIds: string[] = [];
  const createdActionIds: string[] = [];
  const createdKaizenIds: string[] = [];
  const createdSignoffIds: string[] = [];
  const createdTemplateIds: string[] = [];

  const baselineSequences = new Map<string, number>();

  before(async () => {
    await seedDatabase();

    const seqRows = await db
      .select()
      .from(numberSequences)
      .where(
        inArray(numberSequences.seqKey, ['SOC-2026', 'GMB-2026', 'ACT-2026', 'KZ-2026'])
      );
    for (const s of seqRows) {
      baselineSequences.set(s.seqKey, s.lastValue);
    }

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
    if (createdSocIds.length) {
      await db.delete(fiveSSocLogs).where(inArray(fiveSSocLogs.id, createdSocIds));
    }
    if (createdActionIds.length) {
      await db
        .delete(fiveSActionAuditLogs)
        .where(inArray(fiveSActionAuditLogs.actionId, createdActionIds));
      await db.delete(fiveSActions).where(inArray(fiveSActions.id, createdActionIds));
    }
    if (createdKaizenIds.length) {
      await db.delete(kaizens).where(inArray(kaizens.id, createdKaizenIds));
    }
    if (createdSignoffIds.length) {
      await db.delete(gembaSignoff).where(inArray(gembaSignoff.id, createdSignoffIds));
    }
    if (createdTemplateIds.length) {
      await db.delete(gembaTemplate).where(inArray(gembaTemplate.id, createdTemplateIds));
    }

    for (const [seqKey, lastVal] of baselineSequences.entries()) {
      await db
        .update(numberSequences)
        .set({ lastValue: lastVal })
        .where(sql`${numberSequences.seqKey} = ${seqKey}`);
    }

    if (server.listening) {
      await stopEphemeralServer(server);
    }
    await closeDb();
  });

  it('enforces SOC state machine (Open -> In Progress -> Eliminated) and role gates', async () => {
    const futureDate = new Date(Date.now() + 5 * 86_400_000)
      .toISOString()
      .split('T')[0];

    // Reject creating non-Open initial SOC status (409)
    const badCreate = await apiJson(baseUrl, '/api/fives/soc', {
      method: 'POST',
      token: championToken,
      body: {
        machineOrArea: 'Vacuum Pump Line 1',
        contaminantType: 'Oil Leak / Drip',
        sourceDescription: 'Minor seepage under bearing cover',
        status: 'Eliminated',
      },
    });
    assert.equal(badCreate.status, 409);

    // Operator logs Open SOC
    const createRes = await apiJson(baseUrl, '/api/fives/soc', {
      method: 'POST',
      token: operatorToken,
      body: {
        areaId: 'area-pune-vp1',
        machineOrArea: 'Vacuum Pump Test Bench #2',
        contaminantType: 'Oil Leak / Drip',
        sourceDescription: 'Return hose fitting weeping synthetic oil onto tray',
        countermeasurePlanned: 'Replace compression ferrule and add drip shroud',
        targetDate: futureDate,
      },
    });
    assert.equal(createRes.status, 201);
    const soc = createRes.json.data;
    createdSocIds.push(soc.id);
    assert.match(soc.socNo, /^SOC-\d{4}-\d{3,}$/);
    assert.equal(soc.status, 'Open');
    assert.equal(soc.isOverdue, false);

    // Cannot jump directly Open -> Eliminated even as 5S Champion (409)
    const jumpElim = await apiJson(baseUrl, `/api/fives/soc/${soc.id}/eliminate`, {
      method: 'POST',
      token: championToken,
      body: { verificationNotes: 'Attempted skip' },
    });
    assert.equal(jumpElim.status, 409);

    const jumpPut = await apiJson(baseUrl, `/api/fives/soc/${soc.id}`, {
      method: 'PUT',
      token: championToken,
      body: { status: 'Eliminated', verificationNotes: 'Attempted skip' },
    });
    assert.equal(jumpPut.status, 409);

    // Operator moves Open -> In Progress
    const startRes = await apiJson(baseUrl, `/api/fives/soc/${soc.id}/start`, {
      method: 'POST',
      token: operatorToken,
      body: {
        countermeasurePlanned: 'Installed braided SS return line and drip guard',
      },
    });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.json.data.status, 'In Progress');
    assert.ok(startRes.json.data.inProgressAt);

    // Operator cannot verify elimination (403)
    const opVerify = await apiJson(baseUrl, `/api/fives/soc/${soc.id}/eliminate`, {
      method: 'POST',
      token: operatorToken,
      body: { verificationNotes: 'Operator self-verify attempt' },
    });
    assert.equal(opVerify.status, 403);

    // Area Leader verifies elimination (200)
    const elimRes = await apiJson(baseUrl, `/api/fives/soc/${soc.id}/eliminate`, {
      method: 'POST',
      token: areaLeaderToken,
      body: {
        verificationNotes: 'Verified 0 drops after 4-hour endurance run.',
      },
    });
    assert.equal(elimRes.status, 200);
    assert.equal(elimRes.json.data.status, 'Eliminated');
    assert.ok(elimRes.json.data.eliminatedDate);
    assert.ok(elimRes.json.data.verifiedAt);
    assert.equal(elimRes.json.data.isOverdue, false);

    // Eliminated SOC cannot be modified or deleted (409)
    const editAfter = await apiJson(baseUrl, `/api/fives/soc/${soc.id}`, {
      method: 'PUT',
      token: championToken,
      body: { countermeasurePlanned: 'Post-close tamper' },
    });
    assert.equal(editAfter.status, 409);

    const delAfter = await apiJson(baseUrl, `/api/fives/soc/${soc.id}`, {
      method: 'DELETE',
      token: championToken,
    });
    assert.equal(delAfter.status, 409);
  });

  it('computes overdue SOC in SQL and escalates overdue SOC to real CAPA or Kaizen', async () => {
    const pastDate = new Date(Date.now() - 10 * 86_400_000)
      .toISOString()
      .split('T')[0];
    const futureDate = new Date(Date.now() + 10 * 86_400_000)
      .toISOString()
      .split('T')[0];

    // Create 1 future SOC and 2 overdue SOCs
    const [futRes, od1Res, od2Res] = await Promise.all([
      apiJson(baseUrl, '/api/fives/soc', {
        method: 'POST',
        token: operatorToken,
        body: {
          machineOrArea: 'Assembly Line A (Pune)',
          contaminantType: 'Dust / Powder',
          sourceDescription: 'Cardboard shred near packing table',
          targetDate: futureDate,
        },
      }),
      apiJson(baseUrl, '/api/fives/soc', {
        method: 'POST',
        token: operatorToken,
        body: {
          areaId: 'area-hosur-mc',
          machineOrArea: 'Hosur CNC Grinder #3',
          contaminantType: 'Coolant Mist',
          sourceDescription: 'Missing splash curtain throwing mist into aisle',
          countermeasurePlanned: 'Mount polycarbonate hinged mist enclosure',
          targetDate: pastDate,
        },
      }),
      apiJson(baseUrl, '/api/fives/soc', {
        method: 'POST',
        token: operatorToken,
        body: {
          areaId: 'area-pune-egrb',
          machineOrArea: 'EGR Brazing Conveyor #1',
          contaminantType: 'Metal Chips / Swarf',
          sourceDescription: 'Swarf overflowing hopper onto walkway',
          countermeasurePlanned: 'Design angled magnetic swarf chute',
          targetDate: pastDate,
        },
      }),
    ]);

    assert.equal(futRes.status, 201);
    assert.equal(od1Res.status, 201);
    assert.equal(od2Res.status, 201);

    const futSoc = futRes.json.data;
    const od1Soc = od1Res.json.data;
    const od2Soc = od2Res.json.data;
    createdSocIds.push(futSoc.id, od1Soc.id, od2Soc.id);

    assert.equal(futSoc.isOverdue, false);
    assert.equal(od1Soc.isOverdue, true);
    assert.ok(od1Soc.overdueDays >= 10);

    // SQL query filter ?overdue=true returns overdue items, excludes future SOC
    const overdueList = await apiJson(baseUrl, '/api/fives/soc?overdue=true', {
      token: operatorToken,
    });
    assert.equal(overdueList.status, 200);
    const odIds = overdueList.json.data.map((s: any) => s.id);
    assert.ok(odIds.includes(od1Soc.id));
    assert.ok(odIds.includes(od2Soc.id));
    assert.ok(!odIds.includes(futSoc.id));

    // Cannot escalate non-overdue SOC (409)
    const escFut = await apiJson(baseUrl, `/api/fives/soc/${futSoc.id}/escalate`, {
      method: 'POST',
      token: areaLeaderToken,
      body: { targetType: 'CAPA' },
    });
    assert.equal(escFut.status, 409);

    // Operator cannot escalate overdue SOC (403)
    const escOp = await apiJson(baseUrl, `/api/fives/soc/${od1Soc.id}/escalate`, {
      method: 'POST',
      token: operatorToken,
      body: { targetType: 'CAPA' },
    });
    assert.equal(escOp.status, 403);

    // Area Leader escalates od1 -> real 3S CAPA
    const escCapaRes = await apiJson(baseUrl, `/api/fives/soc/${od1Soc.id}/escalate`, {
      method: 'POST',
      token: areaLeaderToken,
      body: {
        targetType: 'CAPA',
        notes: 'Overdue >10 days; escalating for priority enclosure fabrication',
      },
    });
    assert.equal(escCapaRes.status, 201);
    assert.equal(escCapaRes.json.data.soc.status, 'Escalated');
    assert.equal(escCapaRes.json.data.soc.escalationType, 'CAPA');
    const spawnedCapa = escCapaRes.json.data.createdCapa;
    assert.ok(spawnedCapa?.id);
    createdActionIds.push(spawnedCapa.id);
    assert.equal(spawnedCapa.pillar, '3S');
    assert.equal(spawnedCapa.priority, 'Critical');
    assert.equal(escCapaRes.json.data.soc.linkedCapaId, spawnedCapa.id);
    assert.equal(escCapaRes.json.data.soc.linkedCapaActionNo, spawnedCapa.actionNo);

    // Verify CAPA persisted with CREATED audit trail
    const capaDetail = await apiJson(baseUrl, `/api/fives/actions/${spawnedCapa.id}`, {
      token: operatorToken,
    });
    assert.equal(capaDetail.status, 200);
    assert.ok(
      capaDetail.json.data.auditTrail.some((e: any) => e.eventType === 'CREATED')
    );

    // Prevent duplicate CAPA escalation on same SOC (409)
    const dupCapa = await apiJson(baseUrl, `/api/fives/soc/${od1Soc.id}/escalate`, {
      method: 'POST',
      token: championToken,
      body: { targetType: 'CAPA' },
    });
    assert.equal(dupCapa.status, 409);

    // 5S Champion escalates od2 -> real Kaizen
    const escKzRes = await apiJson(baseUrl, `/api/fives/soc/${od2Soc.id}/escalate`, {
      method: 'POST',
      token: championToken,
      body: {
        targetType: 'Kaizen',
        costSave: 18500,
      },
    });
    assert.equal(escKzRes.status, 201);
    assert.equal(escKzRes.json.data.soc.status, 'Escalated');
    assert.equal(escKzRes.json.data.soc.escalationType, 'Kaizen');
    const spawnedKz = escKzRes.json.data.createdKaizen;
    assert.ok(spawnedKz?.id);
    createdKaizenIds.push(spawnedKz.id);
    assert.match(spawnedKz.srNo, /^KZ-\d{4}-\d{3,}$/);
    assert.equal(spawnedKz.status, 'Approved');
    assert.equal(spawnedKz.costSave, 18500);
    assert.equal(escKzRes.json.data.soc.linkedKaizenId, spawnedKz.id);

    // Prevent duplicate Kaizen escalation on same SOC (409)
    const dupKz = await apiJson(baseUrl, `/api/fives/soc/${od2Soc.id}/escalate`, {
      method: 'POST',
      token: championToken,
      body: { targetType: 'Kaizen' },
    });
    assert.equal(dupKz.status, 409);

    // Escalated SOC can subsequently be verified Eliminated
    const elimAfterEsc = await apiJson(
      baseUrl,
      `/api/fives/soc/${od1Soc.id}/eliminate`,
      {
        method: 'POST',
        token: championToken,
        body: { verificationNotes: 'Polycarbonate curtain installed; mist eliminated' },
      }
    );
    assert.equal(elimAfterEsc.status, 200);
    assert.equal(elimAfterEsc.json.data.status, 'Eliminated');
    assert.equal(elimAfterEsc.json.data.linkedCapaId, spawnedCapa.id);
    assert.equal(elimAfterEsc.json.data.isOverdue, false);
  });

  it('enforces all 6 gemba_template checks before signoff and supervisor co-sign', async () => {
    // 6 active template items returned
    const tplRes = await apiJson(baseUrl, '/api/fives/gemba/template', {
      token: operatorToken,
    });
    assert.equal(tplRes.status, 200);
    const activeTemplates = tplRes.json.data;
    assert.equal(activeTemplates.length, 6);

    // Operator cannot mutate template (403); 5S Champion can create & deactivate
    const opTpl = await apiJson(baseUrl, '/api/fives/gemba/template', {
      method: 'POST',
      token: operatorToken,
      body: { task: 'Unauthorized Item', detail: 'Should fail' },
    });
    assert.equal(opTpl.status, 403);

    const champTpl = await apiJson(baseUrl, '/api/fives/gemba/template', {
      method: 'POST',
      token: championToken,
      body: {
        id: 'g-test-temp',
        task: 'Temporary Test Check',
        detail: 'Verify removable template item',
      },
    });
    assert.equal(champTpl.status, 201);
    createdTemplateIds.push(champTpl.json.data.id);

    const deactTpl = await apiJson(
      baseUrl,
      `/api/fives/gemba/template/${champTpl.json.data.id}`,
      {
        method: 'DELETE',
        token: championToken,
      }
    );
    assert.equal(deactTpl.status, 200);
    assert.equal(deactTpl.json.data.isActive, false);

    // Reject incomplete signoff (only 5 of 6 checked) -> 400 VALIDATION_ERROR
    const incompleteRes = await apiJson(baseUrl, '/api/fives/gemba/signoffs', {
      method: 'POST',
      token: operatorToken,
      body: {
        signoffDate: '2026-08-18',
        shift: 'Shift 1',
        zoneId: 'zn-pune-fa',
        itemsChecked: activeTemplates.map((t: any, idx: number) => ({
          templateId: t.id,
          checked: idx < 5,
        })),
      },
    });
    assert.equal(incompleteRes.status, 400);
    assert.equal(incompleteRes.json.code, 'VALIDATION_ERROR');
    assert.deepEqual(incompleteRes.json.details.uncheckedTemplateIds, [
      activeTemplates[5].id,
    ]);

    // Reject missing template item -> 400
    const missingItemRes = await apiJson(baseUrl, '/api/fives/gemba/signoffs', {
      method: 'POST',
      token: operatorToken,
      body: {
        signoffDate: '2026-08-18',
        shift: 'Shift 1',
        zoneId: 'zn-pune-fa',
        itemsChecked: { g1: true, g2: true, g3: true, g4: true, g5: true },
      },
    });
    assert.equal(missingItemRes.status, 400);
    assert.equal(missingItemRes.json.code, 'VALIDATION_ERROR');
    assert.deepEqual(missingItemRes.json.details.missingTemplateIds, ['g6']);

    // Accept complete signoff (all 6 checked) -> 201 Pending Co-Sign
    const okSignoff = await apiJson(baseUrl, '/api/fives/gemba/signoffs', {
      method: 'POST',
      token: operatorToken,
      body: {
        signoffDate: '2026-08-18',
        shift: 'Shift 1',
        zoneId: 'zn-pune-fa',
        areaId: 'area-pune-vp1',
        itemsChecked: activeTemplates.map((t: any) => ({
          templateId: t.id,
          checked: true,
        })),
        notes: 'Shift 1 line clean at handover',
      },
    });
    assert.equal(okSignoff.status, 201);
    const s1 = okSignoff.json.data;
    createdSignoffIds.push(s1.id);
    assert.match(s1.signoffNo, /^GMB-\d{4}-\d{3,}$/);
    assert.equal(s1.allItemsChecked, true);
    assert.equal(s1.checkedCount, 6);
    assert.equal(s1.status, 'Pending Co-Sign');

    // Operator cannot co-sign (403)
    const opCosign = await apiJson(
      baseUrl,
      `/api/fives/gemba/signoffs/${s1.id}/cosign`,
      {
        method: 'POST',
        token: operatorToken,
        body: { supervisorNotes: 'Self cosign attempt' },
      }
    );
    assert.equal(opCosign.status, 403);

    // Second signoff on zn-pune-egr Shift 2, then Area Leader co-signs it
    const okSignoff2 = await apiJson(baseUrl, '/api/fives/gemba/signoffs', {
      method: 'POST',
      token: operatorToken,
      body: {
        signoffDate: '2026-08-18',
        shift: 'Shift 2',
        zoneId: 'zn-pune-egr',
        itemsChecked: { g1: true, g2: true, g3: true, g4: true, g5: true, g6: true },
      },
    });
    assert.equal(okSignoff2.status, 201);
    const s2 = okSignoff2.json.data;
    createdSignoffIds.push(s2.id);

    const cosignRes = await apiJson(
      baseUrl,
      `/api/fives/gemba/signoffs/${s2.id}/cosign`,
      {
        method: 'POST',
        token: areaLeaderToken,
        body: { supervisorNotes: 'Verified EGR Bay shadow boards & floor.' },
      }
    );
    assert.equal(cosignRes.status, 200);
    assert.equal(cosignRes.json.data.status, 'Co-Signed');
    assert.equal(
      cosignRes.json.data.supervisorName,
      'Vijay Deshmukh (Area Leader)'
    );
    assert.ok(cosignRes.json.data.supervisorCosignedAt);

    // Duplicate co-sign rejected (409)
    const dupCosign = await apiJson(
      baseUrl,
      `/api/fives/gemba/signoffs/${s2.id}/cosign`,
      {
        method: 'POST',
        token: championToken,
        body: {},
      }
    );
    assert.equal(dupCosign.status, 409);
  });

  it('produces accurate missed gemba report aggregated by zone and shift', async () => {
    // Query full plant report for 2026-08-18 (where previous test inserted 2 signoffs:
    // zn-pune-fa Shift 1 [Pending Co-Sign] and zn-pune-egr Shift 2 [Co-Signed])
    const allZonesReport = await apiJson(
      baseUrl,
      '/api/fives/gemba/missed-report?date=2026-08-18',
      { token: operatorToken }
    );
    assert.equal(allZonesReport.status, 200);
    const r = allZonesReport.json.data;

    // 9 active zones x 3 shifts = 27 expected slots
    assert.equal(r.window.zonesCount, 9);
    assert.equal(r.summary.expectedSlots, 27);
    assert.equal(r.summary.submittedSlots, 2);
    assert.equal(r.summary.cosignedSlots, 1);
    assert.equal(r.summary.pendingCosignSlots, 1);
    assert.equal(r.summary.missedCount, 25);
    assert.equal(r.missedSlots.length, 25);

    const faZone = r.byZone.find((z: any) => z.zoneId === 'zn-pune-fa');
    assert.ok(faZone);
    assert.equal(faZone.submittedSlots, 1);
    assert.equal(faZone.pendingCosignSlots, 1);
    assert.equal(faZone.missedSlots, 2);
    assert.deepEqual(faZone.missedShifts, ['Shift 2', 'Shift 3']);

    const egrZone = r.byZone.find((z: any) => z.zoneId === 'zn-pune-egr');
    assert.ok(egrZone);
    assert.equal(egrZone.cosignedSlots, 1);
    assert.deepEqual(egrZone.missedShifts, ['Shift 1', 'Shift 3']);

    const shift1Stat = r.byShift.find((s: any) => s.shift === 'Shift 1');
    const shift3Stat = r.byShift.find((s: any) => s.shift === 'Shift 3');
    assert.equal(shift1Stat.submittedSlots, 1);
    assert.equal(shift1Stat.missedSlots, 8);
    assert.equal(shift3Stat.submittedSlots, 0);
    assert.equal(shift3Stat.missedSlots, 9);

    // Filtered by plant plt-pune (4 active zones x 3 shifts = 12 slots)
    const puneReport = await apiJson(
      baseUrl,
      '/api/fives/gemba/missed-report?date=2026-08-18&plantId=plt-pune',
      { token: operatorToken }
    );
    assert.equal(puneReport.status, 200);
    assert.equal(puneReport.json.data.summary.expectedSlots, 12);
    assert.equal(puneReport.json.data.summary.submittedSlots, 2);
    assert.equal(puneReport.json.data.summary.missedCount, 10);
  });
});
