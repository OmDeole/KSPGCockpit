import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { inArray, sql } from 'drizzle-orm';
import { createApp } from '../app';
import { closeDb, db } from '../db';
import {
  fiveSActions,
  fiveSActionAuditLogs,
  fiveSAuditChecklistItems,
  fiveSAudits,
  numberSequences,
} from '../db/schema';
import { DEFAULT_PILOT_PASSWORD, seedDatabase } from '../db/seed';
import { generate5SChecklist } from '../services/fivesChecklist';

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
  assert.equal(status, 200, `Login failed for ${username}`);
  return json.data.token as string;
}

describe('Phase 5 Analytics (Dashboard, Radar, Leaderboard, Presentation & DB Standards)', () => {
  let server: http.Server;
  let baseUrl = '';

  let operatorToken = '';
  let auditorToken = '';

  const createdAuditIds: string[] = [];
  const baselineSequences = new Map<string, number>();

  before(async () => {
    await seedDatabase();
    const seqRows = await db
      .select()
      .from(numberSequences)
      .where(inArray(numberSequences.seqKey, ['FS-2026', 'ACT-2026']));
    for (const r of seqRows) baselineSequences.set(r.seqKey, r.lastValue);

    const started = await startEphemeralServer();
    server = started.server;
    baseUrl = started.baseUrl;

    [operatorToken, auditorToken] = await Promise.all([
      loginAs(baseUrl, 'rahul.sharma'),
      loginAs(baseUrl, 'ketan.patil'),
    ]);
  });

  after(async () => {
    if (createdAuditIds.length) {
      const linkedCapas = await db
        .select({ id: fiveSActions.id })
        .from(fiveSActions)
        .where(inArray(fiveSActions.auditId, createdAuditIds));
      const capaIds = linkedCapas.map((c) => c.id);
      if (capaIds.length) {
        await db
          .delete(fiveSActionAuditLogs)
          .where(inArray(fiveSActionAuditLogs.actionId, capaIds));
        await db.delete(fiveSActions).where(inArray(fiveSActions.id, capaIds));
      }
      await db
        .delete(fiveSAuditChecklistItems)
        .where(inArray(fiveSAuditChecklistItems.auditId, createdAuditIds));
      await db.delete(fiveSAudits).where(inArray(fiveSAudits.id, createdAuditIds));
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

  it('computes dashboard index, pillar averages, trend, counts, and area-specific radar strictly from PostgreSQL', async () => {
    const beforeDash = await apiJson(baseUrl, '/api/fives/dashboard', {
      token: operatorToken,
    });
    assert.equal(beforeDash.status, 200);
    assert.equal(beforeDash.json.data.hasAuditData, true);
    const baselineCount = beforeDash.json.data.totalAudits;
    assert.ok(baselineCount >= 6);
    assert.ok(beforeDash.json.data.trend.some((t: any) => t.month === '2026-05'));
    assert.ok(beforeDash.json.data.trend.some((t: any) => t.month === '2026-06'));
    assert.ok(beforeDash.json.data.trend.some((t: any) => t.month === '2026-07'));

    // Create a new DB audit in an isolated future month (2026-10) for Vacuum Pump Line 1
    const checklist = generate5SChecklist({
      s1: [5, 5, 5, 5, 5],
      s2: [4, 4, 4, 4, 4],
      s3: [3, 3, 3, 3, 3],
      s4: [4, 4, 4, 4, 4],
      s5: [5, 5, 5, 5, 5],
    });
    const createRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-10-12',
        areaId: 'area-pune-vp1',
        area: 'Vacuum Pump Line 1',
        remarks: 'Phase 5 DB radar test audit',
        checklist,
      },
    });
    assert.equal(createRes.status, 201);
    const createdAudit = createRes.json.data;
    createdAuditIds.push(createdAudit.id);

    const afterDash = await apiJson(baseUrl, '/api/fives/dashboard', {
      token: operatorToken,
    });
    assert.equal(afterDash.status, 200);
    assert.equal(afterDash.json.data.totalAudits, baselineCount + 1);
    assert.ok(afterDash.json.data.trend.some((t: any) => t.month === '2026-10'));

    // Radar filtered to Vacuum Pump Line 1 returns exact pillar profile from DB
    const areaRadar = await apiJson(
      baseUrl,
      '/api/fives/radar?area=Vacuum%20Pump%20Line%201',
      { token: operatorToken }
    );
    assert.equal(areaRadar.status, 200);
    assert.equal(areaRadar.json.data.hasData, true);
    assert.equal(areaRadar.json.data.areaScores.sort, 5);
    assert.equal(areaRadar.json.data.areaScores.setInOrder, 4);
    assert.equal(areaRadar.json.data.areaScores.shine, 3);
    assert.equal(areaRadar.json.data.areaScores.standardize, 4);
    assert.equal(areaRadar.json.data.areaScores.sustain, 5);
    assert.equal(areaRadar.json.data.benchmarkScore, 4);

    // Non-existent area returns empty DB state cleanly without fake fallback numbers
    const emptyRadar = await apiJson(
      baseUrl,
      '/api/fives/radar?area=NonExistentCell999',
      { token: operatorToken }
    );
    assert.equal(emptyRadar.status, 200);
    assert.equal(emptyRadar.json.data.hasData, false);
    assert.equal(emptyRadar.json.data.auditCount, 0);
    assert.equal(emptyRadar.json.data.areaScores.totalScore, 0);
  });

  it('ranks zones by month, computes winning streaks, maturity levels, champion, and presentation slides from DB', async () => {
    // 2026-07: zn-pune-fa (92%) won May (88%), June (90%), and July (92%) -> 3-month streak!
    const julyRes = await apiJson(baseUrl, '/api/fives/leaderboard?month=2026-07', {
      token: operatorToken,
    });
    assert.equal(julyRes.status, 200);
    const july = julyRes.json.data;
    assert.equal(july.selectedMonth, '2026-07');
    assert.equal(july.champion.zoneId, 'zn-pune-fa');
    assert.equal(july.champion.score, 92);
    assert.equal(july.champion.streakMonths, 3);
    assert.equal(july.champion.maturity.levelNumber, 5);
    assert.equal(july.champion.maturity.level, 'Level 5: Benchmark (Kaizen)');
    assert.ok(july.rankings.length >= 4);
    for (let i = 1; i < july.rankings.length; i++) {
      assert.ok(july.rankings[i - 1].score >= july.rankings[i].score);
    }

    // 2026-06: streak for zn-pune-fa at June was 2 months (May + June)
    const juneRes = await apiJson(baseUrl, '/api/fives/leaderboard?month=2026-06', {
      token: operatorToken,
    });
    assert.equal(juneRes.status, 200);
    assert.equal(juneRes.json.data.champion.zoneId, 'zn-pune-fa');
    assert.equal(juneRes.json.data.champion.streakMonths, 2);

    // 2026-09: Add an audit in zn-hosur-mc scoring 72% (Level 3: Clean & Proactive)
    const sepAuditRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-09-15',
        areaId: 'area-hosur-mc',
        area: 'Hosur Machine Shop',
        remarks: 'September Hosur audit',
        checklist: generate5SChecklist({
          s1: [4, 4, 4, 3, 4],
          s2: [4, 4, 3, 4, 3],
          s3: [4, 3, 4, 3, 4],
          s4: [4, 4, 3, 4, 3],
          s5: [4, 3, 4, 3, 3],
        }),
      },
    });
    assert.equal(sepAuditRes.status, 201);
    createdAuditIds.push(sepAuditRes.json.data.id);

    const sepRes = await apiJson(baseUrl, '/api/fives/leaderboard?month=2026-09', {
      token: operatorToken,
    });
    assert.equal(sepRes.status, 200);
    assert.equal(sepRes.json.data.champion.zoneId, 'zn-hosur-mc');
    assert.equal(sepRes.json.data.champion.streakMonths, 1);
    assert.equal(sepRes.json.data.champion.maturity.levelNumber, 3);

    // Presentation endpoint serves consistent DB scorecard + championship data
    const presRes = await apiJson(baseUrl, '/api/fives/presentation?month=2026-07', {
      token: operatorToken,
    });
    assert.equal(presRes.status, 200);
    assert.equal(presRes.json.data.championship.champion.zoneId, 'zn-pune-fa');
    assert.ok(presRes.json.data.scorecard.totalAudits >= 6);
    assert.ok(presRes.json.data.trend.length >= 4);
  });

  it('serves visual 5S standards guide and OPLs from five_s_standards database table', async () => {
    const allRes = await apiJson(baseUrl, '/api/fives/standards', {
      token: operatorToken,
    });
    assert.equal(allRes.status, 200);
    assert.ok(allRes.json.data.length >= 14);
    assert.equal(allRes.json.meta.grouped.colors.length, 6);
    assert.equal(allRes.json.meta.grouped.shadowboards.length, 1);
    assert.equal(allRes.json.meta.grouped.visualcontrols.length, 3);
    assert.equal(allRes.json.meta.grouped.opl.length, 4);

    const oplRes = await apiJson(baseUrl, '/api/fives/standards?category=opl', {
      token: operatorToken,
    });
    assert.equal(oplRes.status, 200);
    assert.equal(oplRes.json.data.length, 4);
    assert.ok(oplRes.json.data.some((o: any) => o.code === 'OPL-5S-01'));
  });
});
