import * as analyticsRepo from '../repos/fivesAnalytics.repo';
import { resolveMasterLocation } from './masters.service';

export const MATURITY_LADDER = [
  {
    levelNumber: 1,
    level: 'Level 1: Novice',
    desc: 'Basic clutter removal; items randomly placed.',
    scoreRange: '< 50%',
  },
  {
    levelNumber: 2,
    level: 'Level 2: Organized',
    desc: 'Floor lines and rough tool shadow boards installed.',
    scoreRange: '50% - 64%',
  },
  {
    levelNumber: 3,
    level: 'Level 3: Clean & Proactive',
    desc: 'Daily clean-as-inspection routine active; SOC controlled.',
    scoreRange: '65% - 79%',
  },
  {
    levelNumber: 4,
    level: 'Level 4: Standardized',
    desc: 'Match-marking on bolts; visual operating bands on all gauges.',
    scoreRange: '80% - 89%',
  },
  {
    levelNumber: 5,
    level: 'Level 5: Benchmark (Kaizen)',
    desc: 'Autonomous habit; continuous 5S Kaizens logged weekly.',
    scoreRange: '>= 90%',
  },
] as const;

export function computeMaturityLevel(scorePct: number) {
  if (scorePct >= 90) return MATURITY_LADDER[4];
  if (scorePct >= 80) return MATURITY_LADDER[3];
  if (scorePct >= 65) return MATURITY_LADDER[2];
  if (scorePct >= 50) return MATURITY_LADDER[1];
  return MATURITY_LADDER[0];
}

export function gradeFromPercent(scorePct: number): 'A+' | 'A' | 'B' | 'C' {
  if (scorePct >= 90) return 'A+';
  if (scorePct >= 80) return 'A';
  if (scorePct >= 65) return 'B';
  return 'C';
}

export function statusFromPercent(
  scorePct: number
): 'Excellent' | 'Good' | 'Needs Improvement' {
  if (scorePct >= 80) return 'Excellent';
  if (scorePct >= 65) return 'Good';
  return 'Needs Improvement';
}

function round1(val: number): number {
  return Number(val.toFixed(1));
}

function round2(val: number): number {
  return Number(val.toFixed(2));
}

function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return yearMonth;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function previousYearMonth(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return '';
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

function computePillarAverages(
  auditRows: Awaited<ReturnType<typeof analyticsRepo.fetchAuditsForAnalytics>>
) {
  if (auditRows.length === 0) {
    return {
      sort: 0,
      setInOrder: 0,
      shine: 0,
      standardize: 0,
      sustain: 0,
      totalScore: 0,
      grade: 'N/A',
      status: 'No Audits Yet',
      strongestPillar: null as null | { key: string; label: string; score: number },
      focusPillar: null as null | { key: string; label: string; score: number },
    };
  }

  const n = auditRows.length;
  const sort = round2(auditRows.reduce((s, a) => s + Number(a.sortScore || 0), 0) / n);
  const setInOrder = round2(
    auditRows.reduce((s, a) => s + Number(a.setInOrderScore || 0), 0) / n
  );
  const shine = round2(auditRows.reduce((s, a) => s + Number(a.shineScore || 0), 0) / n);
  const standardize = round2(
    auditRows.reduce((s, a) => s + Number(a.standardizeScore || 0), 0) / n
  );
  const sustain = round2(
    auditRows.reduce((s, a) => s + Number(a.sustainScore || 0), 0) / n
  );
  const totalScore = Math.round(
    auditRows.reduce((s, a) => s + Number(a.totalScore || 0), 0) / n
  );

  const pillars = [
    { key: '1S-Sort', label: '1S Sort (Seiri)', score: sort },
    { key: '2S-SetInOrder', label: '2S Set In Order (Seiton)', score: setInOrder },
    { key: '3S-Shine', label: '3S Shine (Seiso)', score: shine },
    { key: '4S-Standardize', label: '4S Standardize (Seiketsu)', score: standardize },
    { key: '5S-Sustain', label: '5S Sustain (Shitsuke)', score: sustain },
  ];

  const sortedDesc = [...pillars].sort((a, b) => b.score - a.score);
  const sortedAsc = [...pillars].sort((a, b) => a.score - b.score);

  return {
    sort: round1(sort),
    setInOrder: round1(setInOrder),
    shine: round1(shine),
    standardize: round1(standardize),
    sustain: round1(sustain),
    totalScore,
    grade: gradeFromPercent(totalScore),
    status: statusFromPercent(totalScore),
    strongestPillar: sortedDesc[0],
    focusPillar: sortedAsc[0],
  };
}

// ===================== 1. Dashboard Read Endpoint =====================

export async function getDashboardAnalytics(filters?: {
  plantId?: string;
  zoneId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const todayIso = new Date().toISOString().split('T')[0];
  const [auditRows, actionRows, redTagRows, socRows, signoffRows, kaizenRows, master] =
    await Promise.all([
      analyticsRepo.fetchAuditsForAnalytics(filters),
      analyticsRepo.fetchAllActionsRaw(filters?.plantId),
      analyticsRepo.fetchAllRedTagsRaw(filters?.plantId),
      analyticsRepo.fetchAllSocLogsRaw(filters?.plantId),
      analyticsRepo.fetchAllGembaSignoffsRaw(filters?.plantId),
      analyticsRepo.fetchAllKaizensRaw(filters?.plantId),
      analyticsRepo.fetchMasterHierarchy(),
    ]);

  const pillarStats = computePillarAverages(auditRows);
  const lockedAudits = auditRows.filter((a) => a.isLocked).length;

  // Monthly trend grouped cleanly from DB audit records
  const monthBuckets = new Map<string, typeof auditRows>();
  for (const a of auditRows) {
    const ym = (a.auditDate || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) continue;
    const list = monthBuckets.get(ym);
    if (list) list.push(a);
    else monthBuckets.set(ym, [a]);
  }

  const trend = Array.from(monthBuckets.keys())
    .sort((a, b) => a.localeCompare(b))
    .map((ym) => {
      const items = monthBuckets.get(ym)!;
      const stats = computePillarAverages(items);
      return {
        month: ym,
        monthLabel: formatMonthLabel(ym),
        auditCount: items.length,
        avgScore: stats.totalScore,
        grade: stats.grade,
        sortScore: stats.sort,
        setInOrderScore: stats.setInOrder,
        shineScore: stats.shine,
        standardizeScore: stats.standardize,
        sustainScore: stats.sustain,
      };
    });

  // Live operational counts computed from DB rows
  const openRedTags = redTagRows.filter(
    (t) => t.status !== 'Disposed / Closed'
  );
  const overdueRedTags = openRedTags.filter((t) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.dateTagged)) return false;
    const diffDays = Math.floor(
      (Date.parse(`${todayIso}T00:00:00Z`) - Date.parse(`${t.dateTagged}T00:00:00Z`)) /
        86_400_000
    );
    return diffDays > 15;
  });

  const openActions = actionRows.filter((a) => a.status !== 'Verified Closed');
  const closedActions = actionRows.filter((a) => a.status === 'Verified Closed');
  const overdueActions = openActions.filter(
    (a) => /^\d{4}-\d{2}-\d{2}$/.test(a.targetDate) && a.targetDate < todayIso
  );

  const activeSocs = socRows.filter((s) => s.status !== 'Eliminated');
  const overdueSocs = activeSocs.filter(
    (s) => /^\d{4}-\d{2}-\d{2}$/.test(s.targetDate) && s.targetDate < todayIso
  );
  const escalatedSocs = socRows.filter((s) => s.status === 'Escalated');

  const pendingGembaCosigns = signoffRows.filter(
    (g) => g.status === 'Pending Co-Sign'
  );

  const fiveSKaizensCount = kaizenRows.filter(
    (k) =>
      k.remark.includes('5S') ||
      k.title.includes('5S') ||
      k.title.includes('3S') ||
      k.classification === 'Kaizen'
  ).length;

  // Per-zone adherence snapshot from DB
  const zoneScoreMap = new Map<string, typeof auditRows>();
  for (const a of auditRows) {
    const key = a.zoneId || a.plantZone || a.area;
    const arr = zoneScoreMap.get(key);
    if (arr) arr.push(a);
    else zoneScoreMap.set(key, [a]);
  }
  const zoneMetaById = new Map(master.zones.map((z) => [z.id, z]));
  const zoneScorecards = Array.from(zoneScoreMap.entries()).map(([key, rows]) => {
    const zInfo = zoneMetaById.get(key);
    const stats = computePillarAverages(rows);
    const latest = rows[0];
    return {
      zoneKey: key,
      zoneId: zInfo?.id ?? latest.zoneId ?? null,
      zoneName: zInfo?.name || latest.plantZone || latest.area,
      areaName: latest.area,
      plantId: latest.plantId,
      auditCount: rows.length,
      avgScore: stats.totalScore,
      latestScore: latest.totalScore,
      grade: gradeFromPercent(stats.totalScore),
      status: statusFromPercent(stats.totalScore),
      latestAuditDate: latest.auditDate,
      latestAuditId: latest.id,
      latestAuditNo: latest.auditNo,
      auditor: latest.auditor,
    };
  });

  return {
    filter: filters ?? {},
    hasAuditData: auditRows.length > 0,
    plantIndex: pillarStats.totalScore,
    grade: pillarStats.grade,
    status: pillarStats.status,
    maturity: auditRows.length > 0 ? computeMaturityLevel(pillarStats.totalScore) : null,
    totalAudits: auditRows.length,
    lockedAudits,
    benchmarkScore: 4.0,
    pillarAverages: {
      sort: pillarStats.sort,
      setInOrder: pillarStats.setInOrder,
      shine: pillarStats.shine,
      standardize: pillarStats.standardize,
      sustain: pillarStats.sustain,
    },
    strongestPillar: pillarStats.strongestPillar,
    focusPillar: pillarStats.focusPillar,
    counts: {
      totalAudits: auditRows.length,
      lockedAudits,
      totalRedTags: redTagRows.length,
      openRedTags: openRedTags.length,
      overdueRedTags: overdueRedTags.length,
      totalActions: actionRows.length,
      openActions: openActions.length,
      closedActions: closedActions.length,
      overdueActions: overdueActions.length,
      totalSocs: socRows.length,
      activeSocs: activeSocs.length,
      overdueSocs: overdueSocs.length,
      escalatedSocs: escalatedSocs.length,
      totalGembaSignoffs: signoffRows.length,
      pendingGembaCosigns: pendingGembaCosigns.length,
      totalKaizens: kaizenRows.length,
      fiveSKaizensCount,
    },
    trend,
    zoneScorecards: zoneScorecards.sort((a, b) => b.avgScore - a.avgScore),
  };
}

// ===================== 2. Radar Read Endpoint =====================

export async function getRadarAnalytics(query?: {
  area?: string;
  areaId?: string;
  zoneId?: string;
  plantId?: string;
}) {
  const allAudits = await analyticsRepo.fetchAuditsForAnalytics({
    plantId: query?.plantId,
  });
  const plantStats = computePillarAverages(allAudits);

  const areaNeedle = query?.area?.trim().toLowerCase() || '';
  const matched = allAudits.filter((a) => {
    if (query?.areaId && a.areaId !== query.areaId) return false;
    if (query?.zoneId && a.zoneId !== query.zoneId) return false;
    if (areaNeedle) {
      const areaMatch =
        a.area.toLowerCase().includes(areaNeedle) ||
        a.plantZone.toLowerCase().includes(areaNeedle);
      if (!areaMatch) return false;
    }
    return true;
  });

  const areaStats = computePillarAverages(matched);
  const latest = matched[0] ?? null;

  return {
    query: {
      area: query?.area?.trim() || '',
      areaId: query?.areaId || null,
      zoneId: query?.zoneId || null,
      plantId: query?.plantId || null,
    },
    hasData: matched.length > 0,
    auditCount: matched.length,
    matchedAreas: Array.from(new Set(matched.map((m) => m.area))),
    latestAuditId: latest?.id ?? null,
    latestAuditNo: latest?.auditNo ?? null,
    latestAuditDate: latest?.auditDate ?? null,
    benchmarkScore: 4.0,
    areaScores: {
      sort: areaStats.sort,
      setInOrder: areaStats.setInOrder,
      shine: areaStats.shine,
      standardize: areaStats.standardize,
      sustain: areaStats.sustain,
      totalScore: areaStats.totalScore,
      grade: areaStats.grade,
    },
    plantAverage: {
      sort: plantStats.sort,
      setInOrder: plantStats.setInOrder,
      shine: plantStats.shine,
      standardize: plantStats.standardize,
      sustain: plantStats.sustain,
      totalScore: plantStats.totalScore,
      grade: plantStats.grade,
    },
    strongestPillar: areaStats.strongestPillar,
    focusPillar: areaStats.focusPillar,
  };
}

// ===================== 3. Monthly Zone Leaderboard & Streaks =====================

function rankZoneGroupForMonth(
  rows: Awaited<ReturnType<typeof analyticsRepo.fetchAuditsForAnalytics>>,
  zoneMetaById: Map<string, { id: string; code: string; name: string; plantId: string; minifactory: string }>
) {
  const byZone = new Map<string, typeof rows>();
  for (const r of rows) {
    const zKey = r.zoneId || r.plantZone || r.area;
    const arr = byZone.get(zKey);
    if (arr) arr.push(r);
    else byZone.set(zKey, [r]);
  }

  const scored = Array.from(byZone.entries()).map(([zoneKey, zoneAudits]) => {
    const stats = computePillarAverages(zoneAudits);
    const latest = [...zoneAudits].sort((a, b) =>
      b.auditDate.localeCompare(a.auditDate)
    )[0];
    const zMeta = zoneMetaById.get(zoneKey);
    return {
      zoneKey,
      zoneId: zMeta?.id ?? latest.zoneId ?? null,
      zoneCode: zMeta?.code ?? '',
      zoneName: zMeta?.name || latest.plantZone || latest.area,
      areaName: latest.area,
      plantId: zMeta?.plantId ?? latest.plantId ?? null,
      minifactory: zMeta?.minifactory ?? '',
      score: stats.totalScore,
      grade: gradeFromPercent(stats.totalScore),
      status: statusFromPercent(stats.totalScore),
      maturity: computeMaturityLevel(stats.totalScore),
      pillarAverages: {
        sort: stats.sort,
        setInOrder: stats.setInOrder,
        shine: stats.shine,
        standardize: stats.standardize,
        sustain: stats.sustain,
      },
      auditsCount: zoneAudits.length,
      leadAuditor: latest.auditor,
      latestAuditDate: latest.auditDate,
      latestAuditId: latest.id,
      latestAuditNo: latest.auditNo,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.pillarAverages.sustain !== a.pillarAverages.sustain) {
      return b.pillarAverages.sustain - a.pillarAverages.sustain;
    }
    if (b.latestAuditDate !== a.latestAuditDate) {
      return b.latestAuditDate.localeCompare(a.latestAuditDate);
    }
    return b.auditsCount - a.auditsCount;
  });

  return scored.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export async function getLeaderboard(query?: {
  month?: string;
  plantId?: string;
}) {
  const [allAudits, actionRows, redTagRows, master] = await Promise.all([
    analyticsRepo.fetchAuditsForAnalytics({ plantId: query?.plantId }),
    analyticsRepo.fetchAllActionsRaw(query?.plantId),
    analyticsRepo.fetchAllRedTagsRaw(query?.plantId),
    analyticsRepo.fetchMasterHierarchy(),
  ]);

  const zoneMetaById = new Map(master.zones.map((z) => [z.id, z]));
  const monthGroups = new Map<string, typeof allAudits>();

  for (const a of allAudits) {
    const ym = (a.auditDate || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) continue;
    const arr = monthGroups.get(ym);
    if (arr) arr.push(a);
    else monthGroups.set(ym, [a]);
  }

  const availableMonths = Array.from(monthGroups.keys()).sort((a, b) =>
    b.localeCompare(a)
  );
  const selectedMonth =
    query?.month ||
    availableMonths[0] ||
    new Date().toISOString().slice(0, 7);

  // Rank every month cleanly so consecutive championship streaks are computed strictly from DB history
  const winnersByMonth = new Map<string, string>();
  for (const [ym, rows] of monthGroups.entries()) {
    const ranked = rankZoneGroupForMonth(rows, zoneMetaById);
    if (ranked.length > 0) {
      winnersByMonth.set(ym, ranked[0].zoneKey);
    }
  }

  const computeWinningStreak = (zoneKey: string, fromMonth: string): number => {
    let streak = 0;
    let cursor = fromMonth;
    while (cursor && winnersByMonth.get(cursor) === zoneKey) {
      streak++;
      cursor = previousYearMonth(cursor);
    }
    return streak;
  };

  const selectedRows = monthGroups.get(selectedMonth) ?? [];
  const rawRankings = rankZoneGroupForMonth(selectedRows, zoneMetaById);

  const openActionsByZone = new Map<string, number>();
  for (const act of actionRows) {
    if (act.status === 'Verified Closed') continue;
    const key = act.zoneId || act.area;
    openActionsByZone.set(key, (openActionsByZone.get(key) ?? 0) + 1);
  }

  const openTagsByZone = new Map<string, number>();
  for (const tag of redTagRows) {
    if (tag.status === 'Disposed / Closed') continue;
    const key = tag.zoneId || tag.areaFound;
    openTagsByZone.set(key, (openTagsByZone.get(key) ?? 0) + 1);
  }

  const rankings = rawRankings.map((entry) => {
    const streakMonths = computeWinningStreak(entry.zoneKey, selectedMonth);
    return {
      ...entry,
      streakMonths,
      isChampion: entry.rank === 1,
      openCapasCount: openActionsByZone.get(entry.zoneKey) ?? 0,
      openRedTagsCount: openTagsByZone.get(entry.zoneKey) ?? 0,
    };
  });

  const champion = rankings[0] ?? null;

  return {
    selectedMonth,
    selectedMonthLabel: formatMonthLabel(selectedMonth),
    availableMonths: availableMonths.map((ym) => ({
      month: ym,
      label: formatMonthLabel(ym),
    })),
    totalZonesRanked: rankings.length,
    champion,
    rankings,
    maturityLadder: MATURITY_LADDER,
  };
}

// ===================== 4. Presentation Deck Endpoint =====================

export async function getPresentationData(query?: {
  month?: string;
  plantId?: string;
}) {
  const [dashboard, leaderboard] = await Promise.all([
    getDashboardAnalytics({ plantId: query?.plantId }),
    getLeaderboard({ month: query?.month, plantId: query?.plantId }),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    filter: {
      plantId: query?.plantId ?? null,
      month: leaderboard.selectedMonth,
      monthLabel: leaderboard.selectedMonthLabel,
    },
    scorecard: {
      plantIndex: dashboard.plantIndex,
      grade: dashboard.grade,
      status: dashboard.status,
      maturity: dashboard.maturity,
      hasAuditData: dashboard.hasAuditData,
      totalAudits: dashboard.totalAudits,
      lockedAudits: dashboard.lockedAudits,
      pillarAverages: dashboard.pillarAverages,
      strongestPillar: dashboard.strongestPillar,
      focusPillar: dashboard.focusPillar,
    },
    operationalCounts: dashboard.counts,
    championship: {
      selectedMonth: leaderboard.selectedMonth,
      selectedMonthLabel: leaderboard.selectedMonthLabel,
      champion: leaderboard.champion,
      topZones: leaderboard.rankings.slice(0, 5),
    },
    trend: dashboard.trend,
  };
}

// ===================== 5. Phase 6 Checkpoint Score Auto-Suggestions =====================

export async function getChecklistScoreSuggestions(query?: {
  area?: string;
  areaId?: string;
  zoneId?: string;
  plantId?: string;
}) {
  const location = await resolveMasterLocation({
    plantId: query?.plantId,
    zoneId: query?.zoneId,
    areaId: query?.areaId,
    area: query?.area,
  });

  const [allActions, allKaizens] = await Promise.all([
    analyticsRepo.fetchAllActionsRaw(),
    analyticsRepo.fetchAllKaizensRaw(),
  ]);

  const todayIso = new Date().toISOString().split('T')[0];
  const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86_400_000)
    .toISOString()
    .split('T')[0];
  const areaNeedle = (location.areaName || query?.area || '').trim().toLowerCase();
  const zoneNeedle = (location.zoneName || '').trim().toLowerCase();

  // Scope CAPA matching: areaId/areaName first, falling back to zoneId/plantId only when empty
  const areaActions = allActions.filter((a) => {
    if (location.areaId && a.areaId === location.areaId) return true;
    if (areaNeedle && a.area.toLowerCase() === areaNeedle) return true;
    return false;
  });

  const zoneActions =
    areaActions.length > 0
      ? areaActions
      : allActions.filter((a) => {
          if (location.zoneId && a.zoneId === location.zoneId) return true;
          if (location.plantId && a.plantId === location.plantId) return true;
          return false;
        });

  const capaScope =
    areaActions.length > 0
      ? 'area'
      : location.zoneId || location.plantId
      ? 'zone_or_plant'
      : 'plant_all';

  const scopedActions = zoneActions.length > 0 ? zoneActions : allActions;
  const totalCapas = scopedActions.length;
  const closedCapas = scopedActions.filter((a) => a.status === 'Verified Closed').length;
  const overdueCapas = scopedActions.filter(
    (a) =>
      a.status !== 'Verified Closed' &&
      /^\d{4}-\d{2}-\d{2}$/.test(a.targetDate) &&
      a.targetDate < todayIso
  ).length;
  const closureRatePct =
    totalCapas > 0 ? Math.round((closedCapas / totalCapas) * 100) : 100;

  let capaSuggestedScore = 5;
  if (totalCapas === 0) {
    capaSuggestedScore = 5;
  } else if (overdueCapas === 0 && closureRatePct >= 95) {
    capaSuggestedScore = 5;
  } else if (overdueCapas === 0 && closureRatePct >= 75) {
    capaSuggestedScore = 4;
  } else if (overdueCapas <= 1 && closureRatePct >= 50) {
    capaSuggestedScore = 3;
  } else if (overdueCapas <= 2 || closureRatePct >= 25) {
    capaSuggestedScore = 2;
  } else {
    capaSuggestedScore = 1;
  }

  const capaRationale =
    totalCapas === 0
      ? 'Zero prior CAPA findings recorded for this scope.'
      : `${closedCapas}/${totalCapas} CAPAs verified closed (${closureRatePct}%), ${overdueCapas} overdue (${capaScope} scope).`;

  // Scope Kaizens matching for 5s-4 (5S Kaizen Engagement)
  const areaKaizens = allKaizens.filter((k) => {
    if (location.areaId && k.areaId === location.areaId) return true;
    if (areaNeedle && k.area.toLowerCase() === areaNeedle) return true;
    if (zoneNeedle && k.location.toLowerCase().includes(zoneNeedle)) return true;
    return false;
  });

  const kaizenScope =
    areaKaizens.length > 0
      ? 'area_or_zone'
      : location.plantId
      ? 'plant'
      : 'none';

  const scopedKaizens =
    areaKaizens.length > 0
      ? areaKaizens
      : location.plantId
      ? allKaizens.filter((k) => k.plantId === location.plantId)
      : [];

  const recentKaizens = scopedKaizens.filter(
    (k) => k.suggestionDate >= thirtyDaysAgoIso || k.createdAt.toISOString().slice(0, 10) >= thirtyDaysAgoIso
  );
  const approvedKaizens = scopedKaizens.filter(
    (k) => k.status === 'Approved' || k.status === 'Good Point'
  );

  let kaizenSuggestedScore = 1;
  if (recentKaizens.length >= 2 || (recentKaizens.length >= 1 && approvedKaizens.length >= 2)) {
    kaizenSuggestedScore = 5;
  } else if (recentKaizens.length >= 1) {
    kaizenSuggestedScore = 4;
  } else if (scopedKaizens.length >= 2) {
    kaizenSuggestedScore = 3;
  } else if (scopedKaizens.length === 1) {
    kaizenSuggestedScore = 2;
  } else {
    kaizenSuggestedScore = 1;
  }

  const kaizenRationale =
    scopedKaizens.length === 0
      ? '0 Kaizens logged for this area/zone; standard expects >= 1 Kaizen per month.'
      : `${recentKaizens.length} Kaizen(s) logged in last 30 days (${scopedKaizens.length} total, ${approvedKaizens.length} approved).`;

  return {
    resolvedLocation: {
      plantId: location.plantId,
      zoneId: location.zoneId,
      areaId: location.areaId,
      areaName: location.areaName,
      zoneName: location.zoneName,
    },
    suggestions: {
      '5s-2': {
        checkpointId: '5s-2',
        suggestedScore: capaSuggestedScore,
        scope: capaScope,
        rationale: capaRationale,
        metrics: {
          totalCapas,
          closedCapas,
          openCapas: totalCapas - closedCapas,
          overdueCapas,
          closureRatePct,
        },
      },
      '5s-4': {
        checkpointId: '5s-4',
        suggestedScore: kaizenSuggestedScore,
        scope: kaizenScope,
        rationale: kaizenRationale,
        metrics: {
          recent30dCount: recentKaizens.length,
          totalCount: scopedKaizens.length,
          approvedCount: approvedKaizens.length,
        },
      },
    },
  };
}
