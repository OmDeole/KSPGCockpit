import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { eq, inArray, like, sql } from 'drizzle-orm';
import { createApp } from '../app';
import { closeDb, db } from '../db';
import {
  checklistTemplate,
  fiveSActions,
  fiveSAudits,
  fiveSCapaRules,
  mediaAssets,
  numberSequences,
} from '../db/schema';
import { DEFAULT_PILOT_PASSWORD, seedDatabase } from '../db/seed';
import { config } from '../lib/config';
import * as fivesAuditRepo from '../repos/fivesAudit.repo';
import { DEFAULT_25_CHECKPOINTS, generate5SChecklist } from '../services/fivesChecklist';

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

describe('Phase 1 Audit Engine (5S Checklists, Unforgable Scoring, Auto-CAPA, Master Tracker, Lock)', () => {
  let server: http.Server;
  let baseUrl = '';

  let operatorToken = '';
  let auditorToken = '';
  let auditor2Token = '';
  let areaLeaderToken = '';
  let championToken = '';
  let plantHeadToken = '';

  const createdAuditIds: string[] = [];
  const createdActionIds: string[] = [];
  const createdTemplateIds: string[] = [];
  const createdRuleIds: string[] = [];
  const createdUploadPaths: string[] = [];

  before(async () => {
    await seedDatabase();
    const started = await startEphemeralServer();
    server = started.server;
    baseUrl = started.baseUrl;

    [
      operatorToken,
      auditorToken,
      auditor2Token,
      areaLeaderToken,
      championToken,
      plantHeadToken,
    ] = await Promise.all([
      loginAs(baseUrl, 'rahul.sharma'),
      loginAs(baseUrl, 'ketan.patil'),
      loginAs(baseUrl, 'vikram.sen'),
      loginAs(baseUrl, 'vijay.deshmukh'),
      loginAs(baseUrl, 'amit.mehta'),
      loginAs(baseUrl, 'rajesh.patil'),
    ]);
  });

  after(async () => {
    // Restore original seeded weights/metadata on template 1s-1 if touched
    const orig1s1 = DEFAULT_25_CHECKPOINTS[0];
    await db
      .update(checklistTemplate)
      .set({
        checkpoint: orig1s1.checkpoint,
        criteria: orig1s1.criteria,
        standard: orig1s1.standard,
        weight: 1,
        isActive: true,
      })
      .where(eq(checklistTemplate.id, orig1s1.id));

    if (createdActionIds.length) {
      await db.delete(fiveSActions).where(inArray(fiveSActions.id, createdActionIds));
    }
    if (createdAuditIds.length) {
      await db.delete(fiveSActions).where(inArray(fiveSActions.auditId, createdAuditIds));
      await db.delete(fiveSAudits).where(inArray(fiveSAudits.id, createdAuditIds));
    }
    if (createdTemplateIds.length) {
      await db
        .delete(checklistTemplate)
        .where(inArray(checklistTemplate.id, createdTemplateIds));
    }
    if (createdRuleIds.length) {
      await db.delete(fiveSCapaRules).where(inArray(fiveSCapaRules.id, createdRuleIds));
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

    if (server.listening) {
      await stopEphemeralServer(server);
    }
    await closeDb();
  });

  it('manages editable 25-point checklist_template and configurable five_s_capa_rules with RBAC', async () => {
    const listTpl = await apiJson(baseUrl, '/api/fives/checklist-template', {
      token: operatorToken,
    });
    assert.equal(listTpl.status, 200);
    assert.equal(listTpl.json.data.length, 25);

    // Operator & Auditor cannot edit template
    const opUpdate = await apiJson(baseUrl, '/api/fives/checklist-template/1s-1', {
      method: 'PUT',
      token: operatorToken,
      body: { weight: 3 },
    });
    assert.equal(opUpdate.status, 403);

    const audCreate = await apiJson(baseUrl, '/api/fives/checklist-template', {
      method: 'POST',
      token: auditorToken,
      body: {
        pillar: '1S-Sort',
        checkpoint: 'Unauthorized Custom Checkpoint',
        criteria: 'Test criteria',
        standard: 'Test standard',
      },
    });
    assert.equal(audCreate.status, 403);

    // 5S Champion can edit template checkpoint & add + deactivate custom item
    const champEdit = await apiJson(baseUrl, '/api/fives/checklist-template/1s-1', {
      method: 'PUT',
      token: championToken,
      body: {
        checkpoint: 'Workstation Clutter & Gangways (Edited)',
        weight: 2,
      },
    });
    assert.equal(champEdit.status, 200);
    assert.equal(champEdit.json.data.weight, 2);

    const customTpl = await apiJson(baseUrl, '/api/fives/checklist-template', {
      method: 'POST',
      token: championToken,
      body: {
        id: '5s-custom-test',
        pillar: '5S-Sustain',
        checkpoint: 'Temporary Audit Trial Point',
        criteria: 'Check temporary standard compliance',
        standard: '100% pass',
        weight: 1,
      },
    });
    assert.equal(customTpl.status, 201);
    createdTemplateIds.push(customTpl.json.data.id);

    const deactTpl = await apiJson(
      baseUrl,
      `/api/fives/checklist-template/${customTpl.json.data.id}`,
      {
        method: 'DELETE',
        token: championToken,
      }
    );
    assert.equal(deactTpl.status, 200);
    assert.equal(deactTpl.json.data.isActive, false);

    // Configurable CAPA rules CRUD + RBAC
    const rulesRes = await apiJson(baseUrl, '/api/fives/capa-rules', {
      token: auditorToken,
    });
    assert.equal(rulesRes.status, 200);
    assert.ok(rulesRes.json.data.some((r: any) => r.scoreValue === 1 && r.priority === 'Critical'));
    assert.ok(rulesRes.json.data.some((r: any) => r.scoreValue === 2 && r.priority === 'High'));

    const leaderRuleForbidden = await apiJson(baseUrl, '/api/fives/capa-rules', {
      method: 'POST',
      token: areaLeaderToken,
      body: { scoreValue: 2, pillar: '3S', priority: 'Critical', dueDays: 3 },
    });
    assert.equal(leaderRuleForbidden.status, 403);

    const ruleCreate = await apiJson(baseUrl, '/api/fives/capa-rules', {
      method: 'POST',
      token: championToken,
      body: {
        id: 'capa-rule-p1-3s-override',
        scoreValue: 2,
        pillar: '3S',
        priority: 'Critical',
        dueDays: 3,
        defaultAssigneeRole: 'Area Leader',
      },
    });
    assert.equal(ruleCreate.status, 201);
    createdRuleIds.push(ruleCreate.json.data.id);

    // Restore 1s-1 weight before next test
    await apiJson(baseUrl, '/api/fives/checklist-template/1s-1', {
      method: 'PUT',
      token: championToken,
      body: {
        checkpoint: DEFAULT_25_CHECKPOINTS[0].checkpoint,
        weight: 1,
      },
    });
  });

  it('rejects incomplete/duplicate/unknown checkpoints on POST /fivesaudits', async () => {
    const partial = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        area: 'Assembly Line A (Pune)',
        checklist: [{ id: '1s-1', score: 5 }],
      },
    });
    assert.equal(partial.status, 400);
    assert.equal(partial.json.code, 'VALIDATION_ERROR');
    assert.ok(partial.json.details.missingCheckpointIds.length === 24);

    const baseList = generate5SChecklist({
      s1: [4, 4, 4, 4, 4],
      s2: [4, 4, 4, 4, 4],
      s3: [4, 4, 4, 4, 4],
      s4: [4, 4, 4, 4, 4],
      s5: [4, 4, 4, 4, 4],
    });
    baseList[24] = { ...baseList[0] }; // duplicate 1s-1, missing 5s-5
    const dup = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        area: 'Assembly Line A (Pune)',
        checklist: baseList,
      },
    });
    assert.equal(dup.status, 400);
    assert.equal(dup.json.code, 'VALIDATION_ERROR');

    const unknownList = generate5SChecklist({
      s1: [4, 4, 4, 4, 4],
      s2: [4, 4, 4, 4, 4],
      s3: [4, 4, 4, 4, 4],
      s4: [4, 4, 4, 4, 4],
      s5: [4, 4, 4, 4, 4],
    });
    unknownList[0] = { ...unknownList[0], id: 'does-not-exist' };
    const unk = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        area: 'Assembly Line A (Pune)',
        checklist: unknownList,
      },
    });
    assert.equal(unk.status, 400);
    assert.equal(unk.json.code, 'VALIDATION_ERROR');
  });

  it('computes scores & grade server-side (ignores forged client scores) and atomically creates rule-based CAPAs for scores <= 2', async () => {
    const checklist = generate5SChecklist({
      s1: [1, 2, 4, 4, 4], // sum=15 => avg 3.00; 2 low items (1s-1 score=1, 1s-2 score=2)
      s2: [3, 3, 3, 3, 3], // sum=15 => avg 3.00
      s3: [2, 4, 4, 4, 4], // sum=18 => avg 3.60; 1 low item (3s-1 score=2 -> pillar override rule 3S -> Critical, 3d)
      s4: [4, 4, 4, 4, 4], // sum=20 => avg 4.00
      s5: [5, 5, 5, 5, 5], // sum=25 => avg 5.00
    }).map((item) =>
      item.id === '1s-1'
        ? { ...item, findingNotes: 'Scrap pallet blocking fire aisle', photoUrl: TINY_PNG_DATA_URI }
        : item
    );
    // Total = 93 / 125 = 74.4% => 74%, Grade B, Good

    const res = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-08-01',
        area: 'BPV Line 2 - Pune',
        shift: 'Shift 1',
        auditType: 'Weekly Area Audit',
        // Attempted client score/lock forgery (MUST be ignored!)
        sortScore: 5,
        setInOrderScore: 5,
        shineScore: 5,
        standardizeScore: 5,
        sustainScore: 5,
        totalScore: 100,
        grade: 'A+',
        status: 'Excellent',
        reviewStatus: 'Locked',
        isLocked: true,
        checklist,
        remarks: 'Server-computed Phase 1 audit test',
      },
    });

    assert.equal(res.status, 201);
    const audit = res.json.data;
    createdAuditIds.push(audit.id);

    // Server ignored client scores/grade/lock
    assert.equal(audit.sortScore, 3);
    assert.equal(audit.setInOrderScore, 3);
    assert.equal(audit.shineScore, 3.6);
    assert.equal(audit.standardizeScore, 4);
    assert.equal(audit.sustainScore, 5);
    assert.equal(audit.totalScore, 74);
    assert.equal(audit.grade, 'B');
    assert.equal(audit.status, 'Good');
    assert.equal(audit.reviewStatus, 'Submitted');
    assert.equal(audit.isLocked, false);

    // Track photo file for cleanup
    const item1Photo = audit.checklist.find((c: any) => c.id === '1s-1')?.photoUrl;
    if (item1Photo) createdUploadPaths.push(item1Photo);

    // Same transaction created 3 linked CAPAs with audit_id and rule-driven priority + targetDate
    const linked = audit.linkedCapas || audit.actionItems;
    assert.equal(linked.length, 3);

    const capa1s1 = linked.find((c: any) => c.checkpointId === '1s-1');
    const capa1s2 = linked.find((c: any) => c.checkpointId === '1s-2');
    const capa3s1 = linked.find((c: any) => c.checkpointId === '3s-1');

    assert.ok(capa1s1 && capa1s2 && capa3s1);
    for (const capa of linked) {
      createdActionIds.push(capa.id);
      assert.equal(capa.auditId, audit.id);
      assert.ok(capa.auditItemId);
      assert.equal(capa.status, 'Open');
      assert.match(capa.actionNo, /^ACT-2026-\d{3}$/);
    }

    // Score 1 rule: Critical + 2 days (2026-08-03)
    assert.equal(capa1s1.priority, 'Critical');
    assert.equal(capa1s1.targetDate, '2026-08-03');
    assert.equal(capa1s1.assignedToUserId, 'usr-area-leader'); // Area Leader for BPV Line 2

    // Score 2 global rule: High + 7 days (2026-08-08)
    assert.equal(capa1s2.priority, 'High');
    assert.equal(capa1s2.targetDate, '2026-08-08');

    // Score 2 + 3S override rule: Critical + 3 days (2026-08-04)
    assert.equal(capa3s1.priority, 'Critical');
    assert.equal(capa3s1.targetDate, '2026-08-04');

    // Verify weighted calculation using template weight edit
    await apiJson(baseUrl, '/api/fives/checklist-template/1s-1', {
      method: 'PUT',
      token: championToken,
      body: { weight: 5 },
    });

    const weightedChecklist = generate5SChecklist({
      s1: [1, 5, 5, 5, 5], // weighted sum = (1*5 + 20) = 25, weights = 9 => 2.78
      s2: [5, 5, 5, 5, 5],
      s3: [5, 5, 5, 5, 5],
      s4: [5, 5, 5, 5, 5],
      s5: [5, 5, 5, 5, 5],
    });
    const weightedRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-08-02',
        area: 'Assembly Line A (Pune)',
        checklist: weightedChecklist,
      },
    });
    assert.equal(weightedRes.status, 201);
    createdAuditIds.push(weightedRes.json.data.id);
    for (const c of weightedRes.json.data.linkedCapas || []) createdActionIds.push(c.id);
    assert.equal(weightedRes.json.data.sortScore, 2.78);
    // Total weighted: (1*5 + 24*5) = 125? No: 1*5 + 24*5 = 125 out of max (5*5 + 24*5) = 145 => 86%?
    // Wait: (1*5 + 24*5*1) = 5 + 120 = 125; max = 29 * 5 = 145; 125/145 = 86.2% => 86% (Grade A)
    assert.equal(weightedRes.json.data.totalScore, 86);
    assert.equal(weightedRes.json.data.grade, 'A');

    await apiJson(baseUrl, '/api/fives/checklist-template/1s-1', {
      method: 'PUT',
      token: championToken,
      body: { weight: 1 },
    });
  });

  it('rolls back entire audit + checklist items when transaction fails midway', async () => {
    const rollbackAuditId = 'fs-rollback-test-id';
    await assert.rejects(async () => {
      await fivesAuditRepo.withAuditTransaction(async (tx) => {
        await fivesAuditRepo.insertAuditWithItemsAndCapas(
          {
            id: rollbackAuditId,
            auditNo: 'FS-2026-998',
            auditDate: '2026-08-05',
            plantId: 'plt-pune',
            zoneId: 'zn-pune-fa',
            areaId: 'area-pune-ala',
            area: 'Assembly Line A (Pune)',
            plantZone: 'Plant 1 - Final Assembly',
            auditorUserId: 'usr-auditor',
            auditor: 'Ketan Patil (Senior Auditor)',
            shift: 'Shift 1',
            auditType: 'Weekly Area Audit',
            sortScore: 4,
            setInOrderScore: 4,
            shineScore: 4,
            standardizeScore: 4,
            sustainScore: 4,
            totalScore: 80,
            grade: 'A',
            status: 'Excellent',
            remarks: 'Should roll back',
            strengths: [],
            opportunities: [],
          },
          [
            {
              id: `${rollbackAuditId}-1s-1`,
              auditId: rollbackAuditId,
              templateId: '1s-1',
              checkpointId: '1s-1',
              sortOrder: 1,
              pillar: '1S-Sort',
              checkpoint: 'Rollback Check',
              criteria: 'Criteria',
              standard: 'Standard',
              weight: 1,
              score: 1,
              findingNotes: '',
              photoUrl: null,
            },
          ],
          [],
          tx
        );
        throw new Error('Simulated CAPA failure to verify transaction rollback');
      });
    });

    const ghost = await fivesAuditRepo.findAuditById(rollbackAuditId);
    assert.equal(ghost, null);
  });

  it('supports Master Tracker pagination, filters (plant, area, date, grade, auditor), and search', async () => {
    const page1 = await apiJson(baseUrl, '/api/fivesaudits?page=1&pageSize=2', {
      token: operatorToken,
    });
    assert.equal(page1.status, 200);
    assert.equal(page1.json.data.length, 2);
    assert.equal(page1.json.meta.page, 1);
    assert.equal(page1.json.meta.pageSize, 2);
    assert.ok(page1.json.meta.total >= 5);
    assert.equal(page1.json.meta.hasNext, true);
    assert.equal(page1.json.meta.hasPrev, false);

    const page2 = await apiJson(baseUrl, '/api/fivesaudits?page=2&pageSize=2', {
      token: operatorToken,
    });
    assert.equal(page2.status, 200);
    assert.equal(page2.json.meta.hasPrev, true);
    assert.notEqual(page1.json.data[0].id, page2.json.data[0].id);

    const byPlant = await apiJson(baseUrl, '/api/fivesaudits?plant=Chennai', {
      token: operatorToken,
    });
    assert.equal(byPlant.status, 200);
    assert.ok(byPlant.json.data.length >= 1);
    assert.ok(byPlant.json.data.every((a: any) => a.plantId === 'plt-chennai'));

    const byArea = await apiJson(baseUrl, '/api/fivesaudits?area=Hosur', {
      token: operatorToken,
    });
    assert.equal(byArea.status, 200);
    assert.ok(byArea.json.data.some((a: any) => a.id === 'fs-3'));

    const byDate = await apiJson(
      baseUrl,
      '/api/fivesaudits?dateFrom=2026-07-15&dateTo=2026-07-21',
      { token: operatorToken }
    );
    assert.equal(byDate.status, 200);
    const idsByDate = byDate.json.data.map((a: any) => a.id);
    assert.ok(idsByDate.includes('fs-2') && idsByDate.includes('fs-3'));
    assert.ok(!idsByDate.includes('fs-1') && !idsByDate.includes('fs-4'));

    const byGrade = await apiJson(baseUrl, '/api/fivesaudits?grade=C', {
      token: operatorToken,
    });
    assert.equal(byGrade.status, 200);
    assert.ok(byGrade.json.data.length >= 1);
    assert.ok(byGrade.json.data.every((a: any) => a.grade === 'C'));

    const byAuditor = await apiJson(baseUrl, '/api/fivesaudits?auditor=Vikram', {
      token: operatorToken,
    });
    assert.equal(byAuditor.status, 200);
    assert.ok(byAuditor.json.data.every((a: any) => a.auditor.includes('Vikram')));

    const bySearch = await apiJson(baseUrl, '/api/fivesaudits?search=Golden%20Broom', {
      token: operatorToken,
    });
    assert.equal(bySearch.status, 200);
    assert.equal(bySearch.json.data[0].id, 'fs-1');
  });

  it('enforces edit/delete rules, review-and-lock workflow, and post-lock immutability', async () => {
    const draftChecklist = generate5SChecklist({
      s1: [4, 4, 4, 4, 4],
      s2: [4, 4, 4, 4, 4],
      s3: [4, 4, 4, 4, 4],
      s4: [4, 4, 4, 4, 4],
      s5: [2, 4, 4, 4, 4], // 1 open CAPA for 5s-1
    });

    const createdRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken, // created by ketan.patil
      body: {
        auditDate: '2026-08-03',
        area: 'Assembly Line A (Pune)',
        checklist: draftChecklist,
        remarks: 'Initial unlocked draft',
      },
    });
    assert.equal(createdRes.status, 201);
    const auditId = createdRes.json.data.id as string;
    createdAuditIds.push(auditId);

    // Another Auditor CANNOT edit Ketan's unlocked audit (403)
    const otherAuditorEdit = await apiJson(baseUrl, `/api/fivesaudits/${auditId}`, {
      method: 'PUT',
      token: auditor2Token,
      body: { remarks: 'Unauthorized edit by another auditor' },
    });
    assert.equal(otherAuditorEdit.status, 403);

    // Author Auditor CAN edit unlocked audit (and newly low score triggers new CAPA without duplicating 5s-1)
    const updatedChecklist = generate5SChecklist({
      s1: [2, 4, 4, 4, 4], // newly low: 1s-1
      s2: [4, 4, 4, 4, 4],
      s3: [4, 4, 4, 4, 4],
      s4: [4, 4, 4, 4, 4],
      s5: [2, 4, 4, 4, 4], // existing CAPA: 5s-1
    });
    const ownEdit = await apiJson(baseUrl, `/api/fivesaudits/${auditId}`, {
      method: 'PUT',
      token: auditorToken,
      body: {
        remarks: 'Updated while unlocked',
        checklist: updatedChecklist,
      },
    });
    assert.equal(ownEdit.status, 200);
    assert.equal(ownEdit.json.data.remarks, 'Updated while unlocked');
    assert.equal(ownEdit.json.data.actionItems.length, 2); // 5s-1 + 1s-1

    // Auditor CANNOT delete audit (ADMIN_ROLES only)
    const audDel = await apiJson(baseUrl, `/api/fivesaudits/${auditId}`, {
      method: 'DELETE',
      token: auditorToken,
    });
    assert.equal(audDel.status, 403);

    // Auditor CANNOT review/lock audit (MANAGEMENT_ROLES only)
    const audReview = await apiJson(baseUrl, `/api/fivesaudits/${auditId}/review`, {
      method: 'POST',
      token: auditorToken,
      body: { reviewNotes: 'Self-approve attempt' },
    });
    assert.equal(audReview.status, 403);

    // Area Leader reviews and locks the audit
    const lockRes = await apiJson(baseUrl, `/api/fivesaudits/${auditId}/review`, {
      method: 'POST',
      token: areaLeaderToken,
      body: { reviewNotes: 'Verified on Gemba walk', lock: true },
    });
    assert.equal(lockRes.status, 200);
    assert.equal(lockRes.json.data.isLocked, true);
    assert.equal(lockRes.json.data.reviewStatus, 'Locked');
    assert.equal(lockRes.json.data.reviewNotes, 'Verified on Gemba walk');
    assert.ok(lockRes.json.data.reviewedAt);

    // Re-locking returns 409 CONFLICT
    const relockRes = await apiJson(baseUrl, `/api/fivesaudits/${auditId}/review`, {
      method: 'POST',
      token: championToken,
      body: { reviewNotes: 'Duplicate review' },
    });
    assert.equal(relockRes.status, 409);

    // Editing locked audit fails with 409 CONFLICT even for Plant Head
    const editLocked = await apiJson(baseUrl, `/api/fivesaudits/${auditId}`, {
      method: 'PUT',
      token: plantHeadToken,
      body: { remarks: 'Tamper after lock' },
    });
    assert.equal(editLocked.status, 409);
    assert.equal(editLocked.json.code, 'CONFLICT');

    // Deleting locked audit fails with 409 CONFLICT even for Plant Head
    const deleteLocked = await apiJson(baseUrl, `/api/fivesaudits/${auditId}`, {
      method: 'DELETE',
      token: plantHeadToken,
    });
    assert.equal(deleteLocked.status, 409);
    assert.equal(deleteLocked.json.code, 'CONFLICT');

    // Create a second unlocked audit to test delete protection & clean deletion
    const deletableRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-08-04',
        area: 'Assembly Line A (Pune)',
        checklist: draftChecklist,
      },
    });
    assert.equal(deletableRes.status, 201);
    const delAuditId = deletableRes.json.data.id as string;
    createdAuditIds.push(delAuditId);
    const delCapaId = deletableRes.json.data.linkedCapas[0].id as string;

    // Move CAPA to In Progress => deleting audit should block with 409 CONFLICT
    await apiJson(baseUrl, `/api/fives/actions/${delCapaId}/start`, {
      method: 'POST',
      token: areaLeaderToken,
      body: { notes: 'Started work on CAPA' },
    });
    const blockedDelete = await apiJson(baseUrl, `/api/fivesaudits/${delAuditId}`, {
      method: 'DELETE',
      token: plantHeadToken,
    });
    assert.equal(blockedDelete.status, 409);

    // Create a clean draft audit whose CAPAs remain Open => Plant Head CAN delete cleanly
    const okDraftRes = await apiJson(baseUrl, '/api/fivesaudits', {
      method: 'POST',
      token: auditorToken,
      body: {
        auditDate: '2026-08-05',
        area: 'Assembly Line A (Pune)',
        checklist: draftChecklist,
      },
    });
    assert.equal(okDraftRes.status, 201);
    const okDeleteId = okDraftRes.json.data.id as string;

    const okDelete = await apiJson(baseUrl, `/api/fivesaudits/${okDeleteId}`, {
      method: 'DELETE',
      token: plantHeadToken,
    });
    assert.equal(okDelete.status, 200);

    const afterDelete = await apiJson(baseUrl, `/api/fivesaudits/${okDeleteId}`, {
      token: operatorToken,
    });
    assert.equal(afterDelete.status, 404);
  });
});
