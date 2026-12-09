import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { PpsrReport } from '../types';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  ReferenceLine,
  LabelList
} from 'recharts';
import {
  Trophy,
  RotateCcw,
  FileSpreadsheet,
  Award,
  CheckCircle2,
  Clock,
  IndianRupee,
  Eye,
  Sun,
  Moon,
  Crown,
  Upload,
  Download,
  Database,
  Radio,
  X,
  Plus,
  Trash2,
  Save,
  Compass,
  TrendingDown,
  RefreshCw,
  Calendar
} from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../utils';
import { PowerBiVisualCard, DrillBreadcrumbItem, SFC_PALETTE } from '../dashboard/common/SfcPowerBiShared';
import { authFetch } from '../shared/utils/auth';
import { ANALYTICS_INVALIDATE_EVENT } from '../api/analytics';

interface PpsrDashboardProps {
  reports: PpsrReport[];
  selectedReport: PpsrReport | null;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
  onPresentReport?: (report: PpsrReport) => void;
  onNavigateToTab?: (tab: 'dashboard' | 'initiate' | 'drafts' | 'meeting' | 'cft-awards' | 'register') => void;
}

// ============================================================================
// PRE-2026 HISTORICAL STATIC BASELINE DATA STRUCTURE FOR PPSR 8D SOLVER
// Pre-2026 (2021-2025) = Static Baseline loaded from Template / LocalStorage
// 2026 Onwards = Live Operational Data calculated dynamically from PostgreSQL
// ============================================================================
export interface Pre2026PpsrHistoricalRow {
  year: string;
  totalClosed: number;
  activeLeaders: number;
  avgResidualDefectPct: number;
  costSavedINR: number;
  chassisCount: number;
  weldingCount: number;
  paintAssemblyCount: number;
  machiningCount: number;
  repeatCasesEliminated: number;
  topProblemSolver: string;
}

const STORAGE_KEY_PPSR_PRE2026 = 'sfc_ppsr_pre2026_baseline_v1';

const DEFAULT_PPSR_PRE2026_BASELINE: Pre2026PpsrHistoricalRow[] = [
  {
    year: '2021',
    totalClosed: 28,
    activeLeaders: 14,
    avgResidualDefectPct: 1.45,
    costSavedINR: 3250000,
    chassisCount: 10,
    weldingCount: 8,
    paintAssemblyCount: 6,
    machiningCount: 4,
    repeatCasesEliminated: 9,
    topProblemSolver: 'Sunita Rao'
  },
  {
    year: '2022',
    totalClosed: 39,
    activeLeaders: 18,
    avgResidualDefectPct: 1.12,
    costSavedINR: 4680000,
    chassisCount: 14,
    weldingCount: 11,
    paintAssemblyCount: 9,
    machiningCount: 5,
    repeatCasesEliminated: 14,
    topProblemSolver: 'Arjun Mehra'
  },
  {
    year: '2023',
    totalClosed: 52,
    activeLeaders: 22,
    avgResidualDefectPct: 0.84,
    costSavedINR: 6420000,
    chassisCount: 18,
    weldingCount: 15,
    paintAssemblyCount: 12,
    machiningCount: 7,
    repeatCasesEliminated: 21,
    topProblemSolver: 'Sunita Rao'
  },
  {
    year: '2024',
    totalClosed: 68,
    activeLeaders: 26,
    avgResidualDefectPct: 0.58,
    costSavedINR: 8350000,
    chassisCount: 24,
    weldingCount: 19,
    paintAssemblyCount: 16,
    machiningCount: 9,
    repeatCasesEliminated: 29,
    topProblemSolver: 'Rajesh Patil'
  },
  {
    year: '2025',
    totalClosed: 84,
    activeLeaders: 30,
    avgResidualDefectPct: 0.42,
    costSavedINR: 10850000,
    chassisCount: 30,
    weldingCount: 24,
    paintAssemblyCount: 19,
    machiningCount: 11,
    repeatCasesEliminated: 38,
    topProblemSolver: 'Sunita Rao'
  }
];

function parseOptionalNumber(val: unknown): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

function normalizePpsrRecord(p: any): PpsrReport {
  return {
    ...p,
    id: String(p.id || ''),
    ppsrNo: p.ppsrNo || p.ppsr_no || '',
    title: p.title || '',
    problemStatement: p.problemStatement || p.problem_statement || '',
    rootCauseAnalysis: p.rootCauseAnalysis || p.root_cause_analysis || '',
    containmentAction:
      p.containmentAction ||
      (p.containment_actions && p.containment_actions[0]?.action) ||
      (p.containmentActionsList && p.containmentActionsList[0]?.action) ||
      '',
    permanentCorrectiveAction:
      p.permanentCorrectiveAction ||
      (p.corrective_actions && p.corrective_actions[0]?.measure) ||
      (p.correctiveActionsList && p.correctiveActionsList[0]?.measure) ||
      '',
    validationCheck: p.validationCheck || p.effectiveness_evidence || p.effectivenessEvidence || '',
    status: p.status || 'Open',
    targetDate: p.targetDate || p.target_date || '',
    openingDate: p.openingDate || p.opening_date || '',
    closingDate: p.closingDate || p.closing_date || '',
    leadOwner: p.leadOwner || p.lead_owner || '',
    createdAt: p.createdAt || p.created_at || new Date().toISOString(),
    updatedAt: p.updatedAt || p.updated_at || '',
    projectLeader: p.projectLeader || p.project_leader || p.leadOwner || p.lead_owner || '',
    teamMembers: p.teamMembers || p.team_members || '',
    plant: p.plant || '',
    lineStation: p.lineStation || p.line_station || '',
    productComponent: p.productComponent || p.product_component || '',
    amountDefects: p.amountDefects || p.amount_defects || '',
    discoveredOn: p.discoveredOn || p.discovered_on || '',
    discoveredBy: p.discoveredBy || p.discovered_by || '',
    repeatCase: p.repeatCase || p.repeat_case || 'no',
    ishikawa: p.ishikawa || p.fishbone || {},
    ishikawaRootCauses: p.ishikawaRootCauses || p.ishikawa_root_causes || [],
    containmentActionsList: p.containmentActionsList || p.containment_actions || [],
    correctiveActionsList: p.correctiveActionsList || p.corrective_actions || [],
    standardizationList: p.standardizationList || p.standardization_items || [],
    readAcrossList: p.readAcrossList || p.read_across_items || [],
    readAcrossExplanation: p.readAcrossExplanation || p.read_across_explanation || '',
    completionSignatures: p.completionSignatures || p.completion_signatures || {},
    jiraNumber: p.jiraNumber || p.jira_number || '',
    week: p.week || '',
    coach: p.coach || '',
    cft: p.cft || '',
    stdStatusMF: p.stdStatusMF || p.std_status_mf || 'Pending',
    stdDate: p.stdDate || p.std_date || '',
    effDaysStd: p.effDaysStd ?? p.eff_days_std ?? undefined,
    responsibility: p.responsibility || '',
    ppsrEndDate: p.ppsrEndDate || p.ppsr_end_date || '',
    effDaysClosePpsr: p.effDaysClosePpsr ?? p.eff_days_close_ppsr ?? undefined,
    prodQtyBefore: parseOptionalNumber(p.prodQtyBefore ?? p.prod_qty_before),
    rejectedQtyBefore: parseOptionalNumber(p.rejectedQtyBefore ?? p.rejected_qty_before),
    pctBefore: parseOptionalNumber(p.pctBefore ?? p.pct_before),
    prodQtyAfter: parseOptionalNumber(p.prodQtyAfter ?? p.prod_qty_after),
    rejectedQtyAfter: parseOptionalNumber(p.rejectedQtyAfter ?? p.rejected_qty_after),
    pctAfter: parseOptionalNumber(p.pctAfter ?? p.pct_after),
    effectivityText: p.effectivityText || p.effectivity_text || '',
    custDemandQtyMonth: parseOptionalNumber(p.custDemandQtyMonth ?? p.cust_demand_qty_month),
    custDemandQtyAnnum: parseOptionalNumber(p.custDemandQtyAnnum ?? p.cust_demand_qty_annum),
    perSetRejectionCost: parseOptionalNumber(p.perSetRejectionCost ?? p.per_set_rejection_cost),
    costSavePerMonth: parseOptionalNumber(p.costSavePerMonth ?? p.cost_save_per_month),
    costSavePerAnnum: parseOptionalNumber(p.costSavePerAnnum ?? p.cost_save_per_annum),
    remarks: p.remarks || '',
    committeeDecision: p.committeeDecision || p.committee_decision || 'In Review',
    committeeDecisionDate: p.committeeDecisionDate || p.committee_decision_date || '',
    steeringCommitteeSign: p.steeringCommitteeSign || p.steering_committee_sign || '',
  };
}

function cleanLeaderName(rawName?: string): string {
  if (!rawName || typeof rawName !== 'string') return 'Unassigned';
  const cleaned = rawName.split('(')[0].split('/')[0].replace(/\s+/g, ' ').trim();
  return cleaned || 'Unassigned';
}

function shortPlantName(rawPlant?: string): string {
  if (!rawPlant || !rawPlant.trim()) return 'Unassigned';
  const clean = rawPlant.replace(/\s+/g, ' ').trim();
  const lower = clean.toLowerCase();
  if (lower.includes('chassis')) return 'Pune Chassis';
  if (lower.includes('welding')) return 'Pune Welding';
  if (lower.includes('pune assembly') || lower.includes('paint')) return 'Pune Assembly';
  if (lower.includes('takwe')) return 'Takwe Pune';
  if (lower.includes('hosur')) return 'Hosur Plant';
  if (lower.includes('chennai')) return 'Chennai Plant';
  return clean;
}

function getReportYear(r: PpsrReport): number {
  const candidates = [r.discoveredOn, r.createdAt];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const yr = parseInt(raw.substring(0, 4), 10);
    if (!isNaN(yr) && yr >= 2000 && yr <= 2100) return yr;
    const d = new Date(raw);
    if (!isNaN(d.getFullYear()) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100) {
      return d.getFullYear();
    }
  }
  return new Date().getFullYear();
}

const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function parseDateYearMonth(raw?: string): { year: number; month: number } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const year = parseInt(trimmed.slice(0, 4), 10);
    const month = parseInt(trimmed.slice(5, 7), 10) - 1;
    if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) {
      return { year, month };
    }
    return null;
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = parsed.getMonth();
    if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) {
      return { year, month };
    }
  }
  return null;
}

function getEffectiveOpeningDateStr(r: PpsrReport): string {
  return r.openingDate || r.createdAt || r.discoveredOn || '';
}

function getEffectiveClosingDateStr(r: PpsrReport): string {
  if (r.status !== 'Closed') return '';
  return r.closingDate || r.committeeDecisionDate || r.ppsrEndDate || r.updatedAt || '';
}

function formatShortDateLabel(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '—';
  const trimmed = raw.trim();
  if (!trimmed) return '—';
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return '—';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getReportSavings(r: PpsrReport): number {
  const annum = Number(r.costSavePerAnnum);
  if (Number.isFinite(annum) && annum > 0) return annum;
  const month = Number(r.costSavePerMonth);
  if (Number.isFinite(month) && month > 0) return month * 12;
  return 0;
}

function has6MCategory(r: PpsrReport, catKey: string): boolean {
  const ish = ((r.ishikawa || (r as any).fishbone || {}) as Record<string, unknown>);
  const aliasMap: Record<string, string[]> = {
    Man: ['man'],
    Machine: ['machine'],
    Material: ['material'],
    Method: ['methods', 'method'],
    Milieu: ['milieu', 'environment'],
    Measure: ['measurement', 'measurements'],
  };
  const keys = aliasMap[catKey] || [];

  for (const k of keys) {
    const arr = ish[k];
    if (Array.isArray(arr) && arr.some(item => typeof item === 'string' && item.trim().length > 0)) {
      return true;
    }
  }

  if (Array.isArray(r.ishikawaRootCauses)) {
    return r.ishikawaRootCauses.some(rc => {
      if (!rc || typeof rc !== 'object') return false;
      const cat = String(rc.category || '').toLowerCase().trim();
      const text = String(rc.text || '').trim();
      return keys.includes(cat) && text.length > 0;
    });
  }

  return false;
}

export default function PpsrDashboard({
  reports,
  selectedReport,
  onSelectReport,
  onInspectReport,
  onPresentReport,
  onNavigateToTab
}: PpsrDashboardProps) {
  // Default to Light Mode (Executive Deep Navy & Royal Cobalt Theme — identical to Kaizen)
  const [darkTheme, setDarkTheme] = useState<boolean>(false);

  // Pre-2026 Static Historical Baseline State
  const [pre2026Data, setPre2026Data] = useState<Pre2026PpsrHistoricalRow[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PPSR_PRE2026);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to read PPSR pre-2026 baseline from storage:', e);
    }
    return DEFAULT_PPSR_PRE2026_BASELINE;
  });

  // Real-time PostgreSQL database state
  const [liveReports, setLiveReports] = useState<PpsrReport[]>(() =>
    reports.filter(r => r.status !== 'Draft' && (r.status as string) !== 'Archived').map(normalizePpsrRecord)
  );
  const [isLiveLoading, setIsLiveLoading] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<Date>(new Date());
  const [syncError, setSyncError] = useState<string | null>(null);

  const fetchRealTimeReports = useCallback(async () => {
    setIsLiveLoading(true);
    setSyncError(null);
    try {
      const res = await authFetch('/api/v1/ppsr/reports/?all=true');
      if (res.ok) {
        const data = await res.json();
        let rawList: any[] = [];
        if (Array.isArray(data)) {
          rawList = data;
        } else if (data.data && Array.isArray(data.data)) {
          rawList = data.data;
        } else if (data.results && Array.isArray(data.results)) {
          rawList = [...data.results];
          let nextUrl = data.next;
          while (nextUrl) {
            try {
              const nextRes = await authFetch(nextUrl);
              if (!nextRes.ok) break;
              const nextJson = await nextRes.json();
              if (nextJson?.results && Array.isArray(nextJson.results)) {
                rawList.push(...nextJson.results);
                nextUrl = nextJson.next;
              } else {
                break;
              }
            } catch {
              break;
            }
          }
        }
        const normalized = rawList
          .map(normalizePpsrRecord)
          .filter(r => r.status !== 'Draft' && (r.status as string) !== 'Archived');
        setLiveReports(normalized);
        setLastSynced(new Date());
      } else {
        setSyncError(`Backend returned ${res.status}`);
      }
    } catch (err: any) {
      console.warn('Real-time PPSR fetch error:', err);
      setSyncError(err?.message || 'Sync error');
    } finally {
      setIsLiveLoading(false);
    }
  }, []);

  // Keep synced when parent reports prop changes
  useEffect(() => {
    if (reports) {
      setLiveReports(
        reports.filter(r => r.status !== 'Draft' && (r.status as string) !== 'Archived').map(normalizePpsrRecord)
      );
    }
  }, [reports]);

  // Real-time lifecycle listeners: Mount, Invalidation Event, 60s Freshness, Window Visibility
  useEffect(() => {
    fetchRealTimeReports();

    const handleInvalidate = () => {
      fetchRealTimeReports();
    };
    window.addEventListener(ANALYTICS_INVALIDATE_EVENT, handleInvalidate);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchRealTimeReports();
      }
    }, 60000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchRealTimeReports();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener(ANALYTICS_INVALIDATE_EVENT, handleInvalidate);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(interval);
    };
  }, [fetchRealTimeReports]);

  // Almost Full-Screen Popup Modal States (96vw x 94vh)
  const [showTemplateModal, setShowTemplateModal] = useState<boolean>(false);
  const [draftPre2026, setDraftPre2026] = useState<Pre2026PpsrHistoricalRow[]>(pre2026Data);
  const [templateToast, setTemplateToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Problem Solver Full-Screen Dossier Popup Modal
  const [inspectLeaderModal, setInspectLeaderModal] = useState<string | null>(null);

  useEffect(() => {
    setDraftPre2026(pre2026Data);
  }, [pre2026Data]);

  // Global Cross-Filtering Slicers
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedPlant, setSelectedPlant] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selected6MPillar, setSelected6MPillar] = useState<string>('ALL');
  const [selectedLeader, setSelectedLeader] = useState<string>('ALL');
  const [selectedVelocityYear, setSelectedVelocityYear] = useState<number>(() => Math.max(2026, new Date().getFullYear()));

  // 4-Level Hierarchical Drill-Down State
  // Level 0: Manufacturing Plant -> Level 1: Line / Station -> Level 2: Product / Component -> Level 3: Project Leader
  const [drillLevel, setDrillLevel] = useState<number>(0);
  const [drillPlant, setDrillPlant] = useState<string | null>(null);
  const [drillStation, setDrillStation] = useState<string | null>(null);
  const [drillComponent, setDrillComponent] = useState<string | null>(null);
  const [drillModeActive, setDrillModeActive] = useState<boolean>(true);

  // Decomposition Tree Active Path
  const [decompPlant, setDecompPlant] = useState<string | null>(null);
  const [decompStation, setDecompStation] = useState<string | null>(null);

  // Selected Year Classification: Pre-2026 Static Baseline vs 2026+ Live DB
  const isPre2026YearSelected = useMemo(() => {
    if (selectedYear === 'ALL') return false;
    const y = parseInt(selectedYear, 10);
    return !isNaN(y) && y < 2026;
  }, [selectedYear]);

  const selectedStaticRow = useMemo(() => {
    if (!isPre2026YearSelected) return null;
    return pre2026Data.find(r => r.year === selectedYear) || null;
  }, [isPre2026YearSelected, selectedYear, pre2026Data]);

  // ============================================================================
  // LIVE 2026+ DATA AGGREGATION COMBINED WITH PRE-2026 STATIC BASELINE
  // Zero hardcoded multipliers — 100% genuine aggregations from PostgreSQL
  // ============================================================================
  const liveYearStatsMap = useMemo(() => {
    const currentCalendarYear = Math.max(2026, new Date().getFullYear());
    const yearsSet = new Set<number>([2026, currentCalendarYear]);
    liveReports.forEach(r => {
      const y = getReportYear(r);
      if (y >= 2026) yearsSet.add(y);
    });

    const sortedYears = Array.from(yearsSet).sort((a, b) => a - b);
    const result: Record<number, {
      year: string;
      rawYear: string;
      isLive: boolean;
      closedCount: number;
      totalLogged: number;
      activeLeaders: number;
      avgResidualDefectPct: number | null;
      auditedDefectCount: number;
      costSavedINR: number;
      chassisCount: number;
      weldingCount: number;
      paintAssemblyCount: number;
      machiningCount: number;
      otherPlantCount: number;
      topProblemSolver: string;
    }> = {};

    sortedYears.forEach(yr => {
      const yrReports = liveReports.filter(r => getReportYear(r) === yr);
      const totalLogged = yrReports.length;
      const closedCount = yrReports.filter(r => r.status === 'Closed').length;
      const costSavedINR = yrReports.reduce((s, r) => s + getReportSavings(r), 0);

      const namedLeaders = new Set(
        yrReports
          .map(r => cleanLeaderName(r.projectLeader || r.leadOwner))
          .filter(n => n !== 'Unassigned')
      );
      const activeLeaders = namedLeaders.size;

      const auditedAfter = yrReports.filter(r => typeof r.pctAfter === 'number' && Number.isFinite(r.pctAfter));
      const avgResidualDefectPct =
        auditedAfter.length > 0
          ? Number((auditedAfter.reduce((s, r) => s + (r.pctAfter as number), 0) / auditedAfter.length).toFixed(2))
          : null;

      // Top leader for this year (ranked by closed -> total -> savings)
      const leaderScores: Record<string, { name: string; closed: number; total: number; savings: number }> = {};
      yrReports.forEach(r => {
        const name = cleanLeaderName(r.projectLeader || r.leadOwner);
        if (name === 'Unassigned') return;
        if (!leaderScores[name]) leaderScores[name] = { name, closed: 0, total: 0, savings: 0 };
        leaderScores[name].total += 1;
        if (r.status === 'Closed') leaderScores[name].closed += 1;
        leaderScores[name].savings += getReportSavings(r);
      });
      const rankedLeaders = Object.values(leaderScores).sort(
        (a, b) => b.closed - a.closed || b.total - a.total || b.savings - a.savings
      );

      let chassisCount = 0;
      let weldingCount = 0;
      let paintAssemblyCount = 0;
      let machiningCount = 0;
      let otherPlantCount = 0;
      yrReports.forEach(r => {
        const sp = shortPlantName(r.plant);
        if (sp === 'Pune Chassis') chassisCount++;
        else if (sp === 'Pune Welding') weldingCount++;
        else if (sp === 'Pune Assembly') paintAssemblyCount++;
        else if (sp.toLowerCase().includes('machin')) machiningCount++;
        else otherPlantCount++;
      });

      result[yr] = {
        year: yr === currentCalendarYear ? `${yr} YTD (Live)` : `${yr} (Live)`,
        rawYear: String(yr),
        isLive: true,
        closedCount,
        totalLogged,
        activeLeaders,
        avgResidualDefectPct,
        auditedDefectCount: auditedAfter.length,
        costSavedINR,
        chassisCount,
        weldingCount,
        paintAssemblyCount,
        machiningCount,
        otherPlantCount,
        topProblemSolver: rankedLeaders[0]?.name || (totalLogged > 0 ? 'Pending Assignment' : 'No Logs Yet')
      };
    });

    return { sortedYears, byYear: result };
  }, [liveReports]);

  // Primary 2026 Live summary (for Pre-2026 modal reference row & 2026 YTD callouts)
  const live2026Stats = liveYearStatsMap.byYear[2026] || {
    year: '2026 YTD (Live)',
    rawYear: '2026',
    isLive: true,
    closedCount: 0,
    totalLogged: 0,
    activeLeaders: 0,
    avgResidualDefectPct: null,
    auditedDefectCount: 0,
    costSavedINR: 0,
    chassisCount: 0,
    weldingCount: 0,
    paintAssemblyCount: 0,
    machiningCount: 0,
    otherPlantCount: 0,
    topProblemSolver: 'No Logs Yet'
  };

  // Combined Multi-Year Series: Pre-2026 Static Baseline + 2026+ Live Operational Data
  const combinedYearlySeries = useMemo(() => {
    const staticRows = pre2026Data.map((row, idx, arr) => {
      const prev = idx > 0 ? arr[idx - 1].totalClosed : row.totalClosed;
      const yoyNum = idx > 0 && prev > 0 ? Math.round(((row.totalClosed - prev) / prev) * 100) : 0;
      return {
        year: row.year,
        rawYear: row.year,
        dataSource: 'Static Baseline (Pre-2026)',
        isLive: false,
        closedCount: row.totalClosed,
        totalLogged: row.totalClosed,
        avgResidualDefectPct: Number(row.avgResidualDefectPct),
        auditedDefectCount: row.totalClosed,
        costSavedLakh: Number((row.costSavedINR / 100000).toFixed(2)),
        costSavedINR: row.costSavedINR,
        yoyGrowth: `${yoyNum >= 0 ? '+' : ''}${yoyNum}%`,
        yoyNum,
        topProblemSolver: row.topProblemSolver
      };
    });

    const liveRows = liveYearStatsMap.sortedYears.map((yr, idx) => {
      const st = liveYearStatsMap.byYear[yr];
      const prevClosed =
        idx === 0
          ? (staticRows[staticRows.length - 1]?.closedCount || 0)
          : (liveYearStatsMap.byYear[liveYearStatsMap.sortedYears[idx - 1]]?.closedCount || 0);
      const liveYoy = prevClosed > 0 ? Math.round(((st.closedCount - prevClosed) / prevClosed) * 100) : 0;

      return {
        year: st.year,
        rawYear: st.rawYear,
        dataSource: `Live Shopfloor Data (${st.rawYear})`,
        isLive: true,
        closedCount: st.closedCount,
        totalLogged: st.totalLogged,
        avgResidualDefectPct: st.avgResidualDefectPct,
        auditedDefectCount: st.auditedDefectCount,
        costSavedLakh: Number((st.costSavedINR / 100000).toFixed(2)),
        costSavedINR: st.costSavedINR,
        yoyGrowth: `${liveYoy >= 0 ? '+' : ''}${liveYoy}%`,
        yoyNum: liveYoy,
        topProblemSolver: st.topProblemSolver
      };
    });

    return [...staticRows, ...liveRows];
  }, [pre2026Data, liveYearStatsMap]);

  // CSV Template Download Handler
  const handleDownloadPre2026Template = () => {
    const headers = [
      'Year',
      'Total_8D_PPSRs_Closed',
      'Active_Problem_Solvers',
      'Avg_Residual_Defect_Pct',
      'Annualized_Cost_Saved_INR',
      'Pune_Chassis_Count',
      'Pune_Welding_Count',
      'Pune_Assembly_Count',
      'Machining_Count',
      'Repeat_Cases_Eliminated',
      'Top_Problem_Solver'
    ];
    const rows = pre2026Data.map(r => [
      r.year,
      r.totalClosed,
      r.activeLeaders,
      r.avgResidualDefectPct,
      r.costSavedINR,
      r.chassisCount,
      r.weldingCount,
      r.paintAssemblyCount,
      r.machiningCount,
      r.repeatCasesEliminated,
      `"${r.topProblemSolver}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'SFC_PPSR_Pre2026_Historical_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setTemplateToast('Downloaded SFC_PPSR_Pre2026_Historical_Template.csv');
    setTimeout(() => setTemplateToast(null), 4000);
  };

  // CSV Template Upload Handler
  const handleUploadPre2026Csv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = String(evt.target?.result || '');
        const lines = text
          .split(/\r?\n/)
          .map(l => l.trim())
          .filter(Boolean);

        if (lines.length < 2) {
          setTemplateToast('Uploaded CSV file must contain a header row and at least one pre-2026 historical year row.');
          setTimeout(() => setTemplateToast(null), 4000);
          return;
        }

        const parsedRows: Pre2026PpsrHistoricalRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim());
          if (!cols[0]) continue;
          parsedRows.push({
            year: cols[0],
            totalClosed: Number(cols[1]) || 0,
            activeLeaders: Number(cols[2]) || 0,
            avgResidualDefectPct: Number(cols[3]) || 0,
            costSavedINR: Number(cols[4]) || 0,
            chassisCount: Number(cols[5]) || 0,
            weldingCount: Number(cols[6]) || 0,
            paintAssemblyCount: Number(cols[7]) || 0,
            machiningCount: Number(cols[8]) || 0,
            repeatCasesEliminated: Number(cols[9]) || 0,
            topProblemSolver: cols[10] || ''
          });
        }

        if (parsedRows.length > 0) {
          setDraftPre2026(parsedRows);
          setPre2026Data(parsedRows);
          localStorage.setItem(STORAGE_KEY_PPSR_PRE2026, JSON.stringify(parsedRows));
          setTemplateToast(`Successfully imported ${parsedRows.length} pre-2026 PPSR baseline years from ${file.name}!`);
          setTimeout(() => setTemplateToast(null), 4500);
        }
      } catch (err) {
        console.error('Error parsing uploaded PPSR CSV:', err);
        setTemplateToast('Could not parse CSV file. Please use the downloadable CSV template.');
        setTimeout(() => setTemplateToast(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveDraftBaseline = () => {
    setPre2026Data(draftPre2026);
    localStorage.setItem(STORAGE_KEY_PPSR_PRE2026, JSON.stringify(draftPre2026));
    setTemplateToast('Pre-2026 PPSR Historical Baseline saved & applied to all dashboard charts!');
    setTimeout(() => setTemplateToast(null), 3500);
  };

  const handleResetDefaultBaseline = () => {
    setDraftPre2026(DEFAULT_PPSR_PRE2026_BASELINE);
    setPre2026Data(DEFAULT_PPSR_PRE2026_BASELINE);
    localStorage.removeItem(STORAGE_KEY_PPSR_PRE2026);
    setTemplateToast('Restored default 2021–2025 PPSR historical baseline template.');
    setTimeout(() => setTemplateToast(null), 3500);
  };

  // Dynamic Plant options strictly from actual reports
  const plantOptions = useMemo(() => {
    const set = new Set<string>();
    liveReports.forEach(r => set.add(shortPlantName(r.plant)));
    return ['ALL', ...Array.from(set).sort()];
  }, [liveReports]);

  // ============================================================================
  // CROSS-FILTERED PPSR REPORTS FROM POSTGRESQL
  // ============================================================================
  const baseScopedReports = useMemo(() => {
    if (isPre2026YearSelected) return [];
    return liveReports.filter(r => {
      if (selectedYear !== 'ALL' && String(getReportYear(r)) !== String(selectedYear)) return false;
      const pName = shortPlantName(r.plant);
      if (selectedPlant !== 'ALL' && pName !== selectedPlant) return false;
      if (selectedStatus !== 'ALL') {
        if (selectedStatus === 'Closed' && r.status !== 'Closed') return false;
        if (selectedStatus === 'Open' && r.status !== 'Open') return false;
        if (selectedStatus === 'In-Progress' && r.status !== 'In-Progress') return false;
        if (selectedStatus === 'Active' && r.status === 'Closed') return false;
      }
      if (selected6MPillar !== 'ALL' && !has6MCategory(r, selected6MPillar)) return false;
      return true;
    });
  }, [liveReports, isPre2026YearSelected, selectedYear, selectedPlant, selectedStatus, selected6MPillar]);

  const filteredReports = useMemo(() => {
    return baseScopedReports.filter(r => {
      const pName = shortPlantName(r.plant);
      if (selectedLeader !== 'ALL' && cleanLeaderName(r.projectLeader || r.leadOwner) !== selectedLeader) {
        return false;
      }
      if (drillPlant && pName !== drillPlant) return false;
      if (drillStation && (r.lineStation || 'Unassigned Line') !== drillStation) return false;
      if (drillComponent && (r.productComponent || 'General Component') !== drillComponent) return false;
      return true;
    });
  }, [
    baseScopedReports,
    selectedLeader,
    drillPlant,
    drillStation,
    drillComponent
  ]);

  // ============================================================================
  // MONTHLY PPSR OPENING VS CLOSING VELOCITY (ACTUAL SUBMISSION & CLOSING DATES)
  // ============================================================================
  const monthlyOpenCloseStats = useMemo(() => {
    const now = new Date();
    const currentCalYear = now.getFullYear();
    const currentCalMonth = now.getMonth();

    // Apply all scope slicers except status so Opened vs Closed stays apples-to-apples
    const scopedReports = liveReports.filter(r => {
      const pName = shortPlantName(r.plant);
      if (selectedPlant !== 'ALL' && pName !== selectedPlant) return false;
      if (selected6MPillar !== 'ALL' && !has6MCategory(r, selected6MPillar)) return false;
      if (selectedLeader !== 'ALL' && cleanLeaderName(r.projectLeader || r.leadOwner) !== selectedLeader) {
        return false;
      }
      if (drillPlant && pName !== drillPlant) return false;
      if (drillStation && (r.lineStation || 'Unassigned Line') !== drillStation) return false;
      if (drillComponent && (r.productComponent || 'General Component') !== drillComponent) return false;
      return true;
    });

    const yearsSet = new Set<number>([Math.max(2026, currentCalYear)]);
    scopedReports.forEach(r => {
      const openYm = parseDateYearMonth(getEffectiveOpeningDateStr(r));
      if (openYm && openYm.year >= 2026) yearsSet.add(openYm.year);
      const closeYm = parseDateYearMonth(getEffectiveClosingDateStr(r));
      if (closeYm && closeYm.year >= 2026) yearsSet.add(closeYm.year);
    });
    const availableYears = Array.from(yearsSet).sort((a, b) => a - b);

    const parsedGlobalYear =
      selectedYear !== 'ALL' && !isPre2026YearSelected ? parseInt(selectedYear, 10) : NaN;
    const activeYear = !isNaN(parsedGlobalYear)
      ? parsedGlobalYear
      : availableYears.includes(selectedVelocityYear)
        ? selectedVelocityYear
        : availableYears[availableYears.length - 1];

    let thisMonthOpened = 0;
    let thisMonthClosed = 0;

    const monthlySeries = SHORT_MONTH_NAMES.map((shortName, mIdx) => {
      const isCurrentMonth = activeYear === currentCalYear && mIdx === currentCalMonth;
      return {
        monthIndex: mIdx,
        monthShort: shortName,
        monthAxisLabel: isCurrentMonth ? `${shortName} ★` : shortName,
        monthFull: `${shortName} ${activeYear}`,
        isCurrentMonth,
        openedCount: 0,
        closedCount: 0,
        netFlow: 0,
      };
    });

    scopedReports.forEach(r => {
      const openYm = parseDateYearMonth(getEffectiveOpeningDateStr(r));
      if (openYm) {
        if (openYm.year === currentCalYear && openYm.month === currentCalMonth) {
          thisMonthOpened += 1;
        }
        if (openYm.year === activeYear) {
          monthlySeries[openYm.month].openedCount += 1;
        }
      }

      const closeYm = parseDateYearMonth(getEffectiveClosingDateStr(r));
      if (closeYm) {
        if (closeYm.year === currentCalYear && closeYm.month === currentCalMonth) {
          thisMonthClosed += 1;
        }
        if (closeYm.year === activeYear) {
          monthlySeries[closeYm.month].closedCount += 1;
        }
      }
    });

    let yearTotalOpened = 0;
    let yearTotalClosed = 0;
    let currentMonthAxisLabel: string | null = null;
    monthlySeries.forEach(entry => {
      entry.netFlow = entry.openedCount - entry.closedCount;
      yearTotalOpened += entry.openedCount;
      yearTotalClosed += entry.closedCount;
      if (entry.isCurrentMonth) currentMonthAxisLabel = entry.monthAxisLabel;
    });

    const thisMonthLabel = `${SHORT_MONTH_NAMES[currentCalMonth]} ${currentCalYear}`;

    return {
      availableYears,
      activeYear,
      thisMonthLabel,
      thisMonthOpened,
      thisMonthClosed,
      yearTotalOpened,
      yearTotalClosed,
      currentMonthAxisLabel,
      monthlySeries,
    };
  }, [
    liveReports,
    selectedYear,
    isPre2026YearSelected,
    selectedVelocityYear,
    selectedPlant,
    selected6MPillar,
    selectedLeader,
    drillPlant,
    drillStation,
    drillComponent
  ]);

  // ============================================================================
  // TOPPERS & HALL OF FAME ANALYTICS (PROJECT LEADERS, PLANT ZONES & ROI 8Ds)
  // ============================================================================
  const leaderLeaderboard = useMemo(() => {
    const map: Record<string, {
      name: string;
      rawName: string;
      plant: string;
      cft: string;
      total: number;
      closed: number;
      active: number;
      savings: number;
      beforeSum: number;
      beforeCount: number;
      afterSum: number;
      afterCount: number;
      reportList: PpsrReport[];
    }> = {};

    baseScopedReports.forEach(r => {
      const name = cleanLeaderName(r.projectLeader || r.leadOwner);
      if (!map[name]) {
        map[name] = {
          name,
          rawName: r.leadOwner || name,
          plant: shortPlantName(r.plant),
          cft: r.cft || 'Unassigned CFT',
          total: 0,
          closed: 0,
          active: 0,
          savings: 0,
          beforeSum: 0,
          beforeCount: 0,
          afterSum: 0,
          afterCount: 0,
          reportList: []
        };
      }
      if (map[name].cft === 'Unassigned CFT' && r.cft) {
        map[name].cft = r.cft;
      }
      map[name].total += 1;
      if (r.status === 'Closed') {
        map[name].closed += 1;
      } else {
        map[name].active += 1;
      }
      map[name].savings += getReportSavings(r);
      if (typeof r.pctBefore === 'number' && Number.isFinite(r.pctBefore)) {
        map[name].beforeSum += r.pctBefore;
        map[name].beforeCount += 1;
      }
      if (typeof r.pctAfter === 'number' && Number.isFinite(r.pctAfter)) {
        map[name].afterSum += r.pctAfter;
        map[name].afterCount += 1;
      }
      map[name].reportList.push(r);
    });

    return Object.values(map)
      .map(ldr => ({
        name: ldr.name,
        rawName: ldr.rawName,
        plant: ldr.plant,
        cft: ldr.cft,
        total: ldr.total,
        closed: ldr.closed,
        active: ldr.active,
        savings: ldr.savings,
        reportList: ldr.reportList,
        closureRate: ldr.total > 0 ? Math.round((ldr.closed / ldr.total) * 100) : 0,
        savingsLakh: Number((ldr.savings / 100000).toFixed(2)),
        beforePct: ldr.beforeCount > 0 ? Number((ldr.beforeSum / ldr.beforeCount).toFixed(2)) : null,
        afterPct: ldr.afterCount > 0 ? Number((ldr.afterSum / ldr.afterCount).toFixed(2)) : null
      }))
      .sort((a, b) => b.closed - a.closed || b.total - a.total || b.savings - a.savings)
      .map((ldr, idx) => ({ ...ldr, rank: idx + 1 }));
  }, [baseScopedReports]);

  const top3LeaderToppers = useMemo(
    () => leaderLeaderboard.filter(l => l.name !== 'Unassigned').slice(0, 3),
    [leaderLeaderboard]
  );

  const top3RoiReports = useMemo(() => {
    return [...filteredReports]
      .filter(r => getReportSavings(r) > 0)
      .sort((a, b) => getReportSavings(b) - getReportSavings(a))
      .slice(0, 3);
  }, [filteredReports]);

  const plantZoneToppers = useMemo(() => {
    const map: Record<string, { plant: string; total: number; closed: number; savings: number }> = {};
    if (selectedStaticRow) {
      map['Pune Chassis'] = {
        plant: 'Pune Chassis',
        total: selectedStaticRow.chassisCount,
        closed: selectedStaticRow.chassisCount,
        savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.chassisCount / Math.max(1, selectedStaticRow.totalClosed)))
      };
      map['Pune Welding'] = {
        plant: 'Pune Welding',
        total: selectedStaticRow.weldingCount,
        closed: selectedStaticRow.weldingCount,
        savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.weldingCount / Math.max(1, selectedStaticRow.totalClosed)))
      };
      map['Pune Assembly'] = {
        plant: 'Pune Assembly',
        total: selectedStaticRow.paintAssemblyCount,
        closed: selectedStaticRow.paintAssemblyCount,
        savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.paintAssemblyCount / Math.max(1, selectedStaticRow.totalClosed)))
      };
      map['Machining'] = {
        plant: 'Machining',
        total: selectedStaticRow.machiningCount,
        closed: selectedStaticRow.machiningCount,
        savings: Math.round(selectedStaticRow.costSavedINR * (selectedStaticRow.machiningCount / Math.max(1, selectedStaticRow.totalClosed)))
      };
    } else {
      filteredReports.forEach(r => {
        const p = shortPlantName(r.plant);
        if (!map[p]) map[p] = { plant: p, total: 0, closed: 0, savings: 0 };
        map[p].total += 1;
        if (r.status === 'Closed') map[p].closed += 1;
        map[p].savings += getReportSavings(r);
      });
    }
    return Object.values(map).sort((a, b) => b.total - a.total || b.savings - a.savings);
  }, [filteredReports, selectedStaticRow]);

  // ============================================================================
  // KPI METRICS (100% REAL DATA OR SELECTED PRE-2026 BASELINE)
  // ============================================================================
  const totalCount = selectedStaticRow ? selectedStaticRow.totalClosed : filteredReports.length;
  const closedCount = selectedStaticRow
    ? selectedStaticRow.totalClosed
    : filteredReports.filter(r => r.status === 'Closed').length;
  const openCount = selectedStaticRow
    ? 0
    : filteredReports.filter(r => r.status === 'Open').length;
  const inProgressCount = selectedStaticRow
    ? 0
    : filteredReports.filter(r => r.status === 'In-Progress').length;
  const activeCount = selectedStaticRow ? 0 : totalCount - closedCount;
  const closureRatePct = totalCount > 0 ? Math.round((closedCount / totalCount) * 100) : 0;

  const costedReports = selectedStaticRow
    ? []
    : filteredReports.filter(r => getReportSavings(r) > 0);
  const totalSavings = selectedStaticRow
    ? selectedStaticRow.costSavedINR
    : filteredReports.reduce((sum, r) => sum + getReportSavings(r), 0);
  const avgSavingsPerReport = selectedStaticRow
    ? (selectedStaticRow.totalClosed > 0 ? Math.round(totalSavings / selectedStaticRow.totalClosed) : 0)
    : (costedReports.length > 0 ? Math.round(totalSavings / costedReports.length) : 0);

  const auditedBeforeList = selectedStaticRow
    ? []
    : filteredReports.filter(r => typeof r.pctBefore === 'number' && Number.isFinite(r.pctBefore));
  const auditedAfterList = selectedStaticRow
    ? []
    : filteredReports.filter(r => typeof r.pctAfter === 'number' && Number.isFinite(r.pctAfter));

  const avgBeforeDefectPct: number | null = selectedStaticRow
    ? null
    : auditedBeforeList.length > 0
      ? Number((auditedBeforeList.reduce((s, r) => s + (r.pctBefore as number), 0) / auditedBeforeList.length).toFixed(2))
      : null;

  const avgAfterDefectPct: number | null = selectedStaticRow
    ? Number(selectedStaticRow.avgResidualDefectPct)
    : auditedAfterList.length > 0
      ? Number((auditedAfterList.reduce((s, r) => s + (r.pctAfter as number), 0) / auditedAfterList.length).toFixed(2))
      : null;

  const defectReductionPct = useMemo(() => {
    if (avgBeforeDefectPct !== null && avgAfterDefectPct !== null && avgBeforeDefectPct > 0) {
      return Math.max(0, Math.min(100, Math.round(((avgBeforeDefectPct - avgAfterDefectPct) / avgBeforeDefectPct) * 100)));
    }
    return 0;
  }, [avgBeforeDefectPct, avgAfterDefectPct]);

  const stdVerifiedCount = selectedStaticRow
    ? selectedStaticRow.totalClosed
    : filteredReports.filter(r => r.stdStatusMF === 'Completed').length;
  const stdLoggedCount = selectedStaticRow
    ? selectedStaticRow.totalClosed
    : filteredReports.filter(r => r.stdStatusMF === 'Completed' || (r.standardizationList && r.standardizationList.length > 0)).length;
  const readAcrossCount = selectedStaticRow
    ? selectedStaticRow.repeatCasesEliminated
    : filteredReports.filter(r => (r.readAcrossList && r.readAcrossList.length > 0) || Boolean(r.readAcrossExplanation?.trim())).length;
  const stdCompliancePct = totalCount > 0 ? Math.round((stdVerifiedCount / totalCount) * 100) : 0;

  // ============================================================================
  // HIERARCHICAL DRILL-DOWN DATA (4 LEVELS)
  // ============================================================================
  const drillChartData = useMemo(() => {
    const groups: Record<string, {
      name: string;
      total: number;
      closed: number;
      active: number;
      savings: number;
    }> = {};

    filteredReports.forEach(r => {
      const key =
        drillLevel === 0 ? shortPlantName(r.plant) :
        drillLevel === 1 ? (r.lineStation || 'Unassigned Line') :
        drillLevel === 2 ? (r.productComponent || 'General Component') :
        cleanLeaderName(r.projectLeader || r.leadOwner);

      if (!groups[key]) {
        groups[key] = { name: key, total: 0, closed: 0, active: 0, savings: 0 };
      }
      groups[key].total += 1;
      if (r.status === 'Closed') {
        groups[key].closed += 1;
      } else {
        groups[key].active += 1;
      }
      groups[key].savings += getReportSavings(r);
    });

    const sorted = Object.values(groups).sort((a, b) => b.total - a.total || b.savings - a.savings);
    const grandTotal = sorted.reduce((s, i) => s + i.total, 0);
    let cum = 0;

    return sorted.map(g => {
      cum += g.total;
      return {
        ...g,
        savingsLakh: Number((g.savings / 100000).toFixed(2)),
        cumulativePct: grandTotal > 0 ? Math.round((cum / grandTotal) * 100) : 0
      };
    });
  }, [filteredReports, drillLevel]);

  const handleDrillBarClick = (entry: any) => {
    if (!entry || !entry.name) return;
    const clicked = entry.name;

    if (!drillModeActive) {
      if (drillLevel === 0) setSelectedPlant(prev => (prev === clicked ? 'ALL' : clicked));
      return;
    }

    if (drillLevel === 0) {
      setDrillPlant(clicked);
      setDrillLevel(1);
    } else if (drillLevel === 1) {
      setDrillStation(clicked);
      setDrillLevel(2);
    } else if (drillLevel === 2) {
      setDrillComponent(clicked);
      setDrillLevel(3);
    } else if (drillLevel === 3) {
      setSelectedLeader(prev => (prev === clicked ? 'ALL' : clicked));
    }
  };

  const handleDrillUp = () => {
    if (drillLevel === 3) {
      setDrillComponent(null);
      setDrillLevel(2);
    } else if (drillLevel === 2) {
      setDrillStation(null);
      setDrillLevel(1);
    } else if (drillLevel === 1) {
      setDrillPlant(null);
      setDrillLevel(0);
    }
  };

  const handleDrillToLevel = (lvl: number) => {
    if (lvl <= 0) {
      setDrillPlant(null);
      setDrillStation(null);
      setDrillComponent(null);
      setDrillLevel(0);
    } else if (lvl === 1) {
      setDrillStation(null);
      setDrillComponent(null);
      setDrillLevel(1);
    } else if (lvl === 2) {
      setDrillComponent(null);
      setDrillLevel(2);
    }
  };

  const drillBreadcrumbs: DrillBreadcrumbItem[] = [
    { label: 'All Plants', value: drillPlant || undefined, level: 0 },
    ...(drillLevel >= 1 ? [{ label: 'Line / Station', value: drillStation || undefined, level: 1 }] : []),
    ...(drillLevel >= 2 ? [{ label: 'Product / Component', value: drillComponent || undefined, level: 2 }] : []),
    ...(drillLevel >= 3 ? [{ label: 'Project Leader', level: 3 }] : [])
  ];

  // ============================================================================
  // 3-DONUT ANALYTICS (PLANT SHARE, 6M ISHIKAWA SHARE, 8D STATUS SHARE)
  // ============================================================================
  const plantDonutData = useMemo(() => {
    const counts: Record<string, { name: string; value: number; savings: number }> = {};
    filteredReports.forEach(r => {
      const p = shortPlantName(r.plant);
      if (!counts[p]) counts[p] = { name: p, value: 0, savings: 0 };
      counts[p].value += 1;
      counts[p].savings += getReportSavings(r);
    });
    const tot = filteredReports.length || 1;
    return Object.values(counts)
      .sort((a, b) => b.value - a.value)
      .map((item, idx) => ({
        ...item,
        pct: Math.round((item.value / tot) * 100),
        color: SFC_PALETTE.categorical[idx % SFC_PALETTE.categorical.length]
      }));
  }, [filteredReports]);

  const sixMDonutData = useMemo(() => {
    const pillars = [
      { key: 'Man', label: 'Manpower', color: '#051C2C' },
      { key: 'Machine', label: 'Machine / Jig', color: '#005EB8' },
      { key: 'Material', label: 'Material', color: '#0D9488' },
      { key: 'Method', label: 'Method / SOP', color: '#0284C7' },
      { key: 'Milieu', label: 'Environment', color: '#D97706' },
      { key: 'Measure', label: 'Measurement', color: '#475569' }
    ];
    return pillars.map(pil => ({
      ...pil,
      value: filteredReports.filter(r => has6MCategory(r, pil.key)).length
    }));
  }, [filteredReports]);

  const statusDonutData = useMemo(() => {
    return [
      { name: 'Closed', statusKey: 'Closed', value: closedCount, color: '#0D9488' },
      { name: 'In-Progress', statusKey: 'In-Progress', value: inProgressCount, color: '#0284C7' },
      { name: 'Open', statusKey: 'Open', value: openCount, color: '#D97706' }
    ].filter(s => s.value > 0);
  }, [closedCount, inProgressCount, openCount]);

  // ============================================================================
  // PLANT × 6M ISHIKAWA HEATMAP MATRIX WITH IN-CELL DATA BARS
  // ============================================================================
  const plantMatrixRows = useMemo(() => {
    const uniquePlants = Array.from(new Set(liveReports.map(r => shortPlantName(r.plant)))).sort();
    return uniquePlants
      .map(p => {
        const items = filteredReports.filter(r => shortPlantName(r.plant) === p);
        const closed = items.filter(r => r.status === 'Closed').length;
        const sav = items.reduce((s, r) => s + getReportSavings(r), 0);
        return {
          plant: p,
          total: items.length,
          closed,
          savings: sav,
          Man: items.filter(r => has6MCategory(r, 'Man')).length,
          Machine: items.filter(r => has6MCategory(r, 'Machine')).length,
          Material: items.filter(r => has6MCategory(r, 'Material')).length,
          Method: items.filter(r => has6MCategory(r, 'Method')).length,
          Milieu: items.filter(r => has6MCategory(r, 'Milieu')).length,
          Measure: items.filter(r => has6MCategory(r, 'Measure')).length
        };
      })
      .filter(r => r.total > 0 || selectedPlant === 'ALL');
  }, [liveReports, filteredReports, selectedPlant]);

  const maxPlantSavings = Math.max(...plantMatrixRows.map(r => r.savings), 1);

  const hasActiveFilters =
    selectedYear !== 'ALL' ||
    selectedPlant !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    selected6MPillar !== 'ALL' ||
    selectedLeader !== 'ALL' ||
    drillLevel > 0;

  const handleResetAll = () => {
    setSelectedYear('ALL');
    setSelectedPlant('ALL');
    setSelectedStatus('ALL');
    setSelected6MPillar('ALL');
    setSelectedLeader('ALL');
    setDrillPlant(null);
    setDrillStation(null);
    setDrillComponent(null);
    setDrillLevel(0);
    setDecompPlant(null);
    setDecompStation(null);
  };

  // Active decomposition tree nodes
  const activeDecompPlant =
    decompPlant && plantDonutData.some(p => p.name === decompPlant)
      ? decompPlant
      : (plantDonutData[0]?.name || '');

  const decompStations = useMemo(() => {
    if (!activeDecompPlant) return [];
    const map: Record<string, { name: string; count: number; savings: number }> = {};
    filteredReports
      .filter(r => shortPlantName(r.plant) === activeDecompPlant)
      .forEach(r => {
        const st = r.lineStation || 'Unassigned Line';
        if (!map[st]) map[st] = { name: st, count: 0, savings: 0 };
        map[st].count += 1;
        map[st].savings += getReportSavings(r);
      });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [filteredReports, activeDecompPlant]);

  const activeDecompStation =
    decompStation && decompStations.some(s => s.name === decompStation)
      ? decompStation
      : (decompStations[0]?.name || '');

  const decompReports = useMemo(() => {
    if (!activeDecompPlant || !activeDecompStation) return [];
    return filteredReports.filter(
      r => shortPlantName(r.plant) === activeDecompPlant && (r.lineStation || 'Unassigned Line') === activeDecompStation
    );
  }, [filteredReports, activeDecompPlant, activeDecompStation]);

  // Inspected Problem Solver Dossier Object
  const inspectedLeaderObj = useMemo(() => {
    if (!inspectLeaderModal) return null;
    return leaderLeaderboard.find(l => l.name === inspectLeaderModal) || null;
  }, [inspectLeaderModal, leaderLeaderboard]);

  return (
    <div className={`rounded-2xl transition-colors duration-200 font-sans ${
      darkTheme ? 'bg-[#060E1A] text-white p-3 sm:p-5' : 'bg-[#F4F6F9] text-[#051C2C] p-3 sm:p-5'
    }`}>
      <div className="max-w-[1600px] mx-auto space-y-4">

        {/* Toast Notification for CSV Download / Import */}
        {templateToast && (
          <div className="fixed top-4 right-4 z-[10000] bg-[#051C2C] text-white border-l-4 border-l-[#0D9488] px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-mono font-bold">
            <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
            <span>{templateToast}</span>
          </div>
        )}

        {/* ====================================================================
            1. EXECUTIVE COMMAND RIBBON & GLOBAL SLICER BAR
           ==================================================================== */}
        <div className={`rounded-2xl border p-4 shadow-xs space-y-3.5 ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] border-t-4 border-t-[#051C2C]'
        }`}>
          {/* Top Title Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b pb-3 border-slate-200">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#051C2C] text-white flex items-center justify-center font-black font-mono text-sm shrink-0 shadow-xs">
                8D
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-xs bg-[#051C2C] text-white tracking-wider">
                    EXECUTIVE PPSR 8D ANALYTICS &amp; INSIGHTS
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs border bg-[#EFF6FF] text-[#005EB8] border-[#BFDBFE] flex items-center gap-1">
                    <Database className="w-3 h-3" />
                    <span>Pre-2026: Static Baseline ({pre2026Data.length} Yrs)</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs border bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4] flex items-center gap-1">
                    <Radio className="w-3 h-3 animate-pulse text-[#0D9488]" />
                    <span>2026+: Live DB ({liveReports.length} 8D Reports)</span>
                  </span>
                  {lastSynced && (
                    <span className="text-[10px] font-mono font-medium text-slate-500 hidden sm:inline">
                      Synced {lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  )}
                  {syncError && (
                    <span className="text-[10px] font-mono font-bold text-rose-600">
                      ({syncError})
                    </span>
                  )}
                </div>
                <h1 className={`text-base sm:text-xl font-black tracking-tight uppercase mt-0.5 ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                  PPSR 8D Problem Solving — Plant Toppers, YoY Baseline &amp; Root-Cause Drill-Down Suite
                </h1>
              </div>
            </div>

            {/* Right Command Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono font-black bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
              )}

              {/* Live PostgreSQL Sync Button */}
              <button
                type="button"
                onClick={fetchRealTimeReports}
                disabled={isLiveLoading}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer transition shadow-2xs ${
                  darkTheme
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
                title="Fetch latest live PPSR records from PostgreSQL database"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#0D9488] ${isLiveLoading ? 'animate-spin' : ''}`} />
                <span>{isLiveLoading ? 'Syncing...' : 'Live Sync'}</span>
              </button>

              {/* Pre-2026 Historical Data Template & Upload Button */}
              <button
                type="button"
                onClick={() => setShowTemplateModal(true)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-black bg-[#005EB8] hover:bg-[#004C97] text-white flex items-center gap-1.5 cursor-pointer transition shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Pre-2026 Historical Data Template</span>
              </button>

              {/* Quick 1-Click CSV Download */}
              <button
                type="button"
                onClick={handleDownloadPre2026Template}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer transition ${
                  darkTheme
                    ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                    : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#051C2C] hover:bg-slate-100'
                }`}
                title="Download CSV Template for Pre-2026 Static PPSR Data"
              >
                <Download className="w-3.5 h-3.5 text-[#005EB8]" />
                <span>Download CSV Template</span>
              </button>

              {/* Light / Dark Theme Switcher */}
              <button
                type="button"
                onClick={() => setDarkTheme(!darkTheme)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer transition ${
                  darkTheme
                    ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                    : 'bg-white border-[#CBD5E1] text-[#051C2C] hover:bg-slate-100'
                }`}
              >
                {darkTheme ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#051C2C]" />}
                <span>{darkTheme ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Global Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-[11px] font-mono">
            {/* Year Slicer (Pre-2026 Static vs 2026+ Live) */}
            <div className="md:col-span-4 flex items-center gap-1 flex-wrap">
              <span className={`text-[10px] font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                Year:
              </span>
              <button
                type="button"
                onClick={() => setSelectedYear('ALL')}
                className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                  selectedYear === 'ALL'
                    ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                    : darkTheme
                    ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                }`}
              >
                ALL
              </button>
              {combinedYearlySeries.map(yr => (
                <button
                  key={yr.rawYear}
                  type="button"
                  onClick={() => setSelectedYear(yr.rawYear === selectedYear ? 'ALL' : yr.rawYear)}
                  className={`px-2 py-1 rounded-md border transition cursor-pointer flex items-center gap-1 ${
                    selectedYear === yr.rawYear
                      ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                      : yr.isLive
                      ? darkTheme
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                        : 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4] font-bold'
                      : darkTheme
                      ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                  }`}
                >
                  <span>{yr.isLive ? `${yr.rawYear} Live` : yr.rawYear}</span>
                </button>
              ))}
            </div>

            {/* Plant Zone Slicer */}
            <div className="md:col-span-4 flex items-center gap-1 flex-wrap">
              <span className={`text-[10px] font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                Plant:
              </span>
              {plantOptions.map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPlant(p === selectedPlant && p !== 'ALL' ? 'ALL' : p)}
                  className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                    selectedPlant === p
                      ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                      : darkTheme
                      ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* 6M Ishikawa Pillar Slicer */}
            <div className="md:col-span-4 flex items-center gap-1 flex-wrap md:justify-end">
              <span className={`text-[10px] font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                6M Cause:
              </span>
              {['ALL', 'Man', 'Machine', 'Material', 'Method', 'Milieu', 'Measure'].map(pil => (
                <button
                  key={pil}
                  type="button"
                  onClick={() => setSelected6MPillar(pil === selected6MPillar && pil !== 'ALL' ? 'ALL' : pil)}
                  className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                    selected6MPillar === pil
                      ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                      : darkTheme
                      ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                  }`}
                >
                  {pil}
                </button>
              ))}
            </div>
          </div>

          {isPre2026YearSelected && selectedStaticRow && (
            <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-[#005EB8]">
              <span>
                Showing <strong>Pre-2026 Historical Static Baseline ({selectedStaticRow.year})</strong> — {selectedStaticRow.totalClosed} closed 8Ds · Top Solver: <strong>{selectedStaticRow.topProblemSolver}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedYear('ALL')}
                className="px-3 py-1 rounded-lg bg-[#051C2C] text-white text-[10px] font-black uppercase cursor-pointer self-start sm:self-auto"
              >
                Switch to All / 2026 Live DB
              </button>
            </div>
          )}
        </div>

        {/* ====================================================================
            2. PLANT PPSR TOPPERS & HALL OF FAME PODIUM (LEADERS, ZONES & ROI)
           ==================================================================== */}
        <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${
          darkTheme
            ? 'bg-[#0B192C] border-slate-800'
            : 'bg-white border-[#CBD5E1] border-t-4 border-t-[#005EB8]'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5 border-slate-200">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#D97706]" />
              <h2 className={`text-sm font-black uppercase tracking-wider font-mono ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                Plant 8D Problem-Solver Toppers Podium &amp; Hall of Fame (Click Any Topper to Filter or Inspect Full-Screen Dossier)
              </h2>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {selectedLeader !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedLeader('ALL')}
                  className="text-[10px] font-mono font-black px-2.5 py-1 rounded bg-[#005EB8] text-white cursor-pointer"
                >
                  Filtering by Topper: {selectedLeader} ✕
                </button>
              )}
              {selectedStatus !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedStatus('ALL')}
                  className="text-[10px] font-mono font-black px-2.5 py-1 rounded bg-[#0D9488] text-white cursor-pointer"
                >
                  Status: {selectedStatus} ✕
                </button>
              )}
              <span className={`text-[10px] font-mono font-bold ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                Ranked by Closed 8Ds, Active Leads &amp; Verified Annual Savings (₹)
              </span>
            </div>
          </div>

          {/* 5-Card Topper Podium Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Top 3 Problem Solver Toppers (#1 Gold, #2 Silver, #3 Bronze) */}
            {top3LeaderToppers.map((ldr, idx) => {
              const isSelected = selectedLeader === ldr.name;
              const rankTitle =
                idx === 0 ? '🥇 #1 GOLD 8D TOPPER' :
                idx === 1 ? '🥈 #2 SILVER 8D TOPPER' :
                '🥉 #3 BRONZE 8D TOPPER';

              const cardStyle = darkTheme
                ? idx === 0
                  ? 'bg-[#0F243C] border-amber-500/60'
                  : 'bg-[#0F243C] border-slate-700'
                : idx === 0
                ? 'bg-[#F8FAFC] border-[#051C2C] border-l-4 border-l-[#D97706]'
                : idx === 1
                ? 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#005EB8]'
                : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#0D9488]';

              const rejSummary =
                ldr.beforePct !== null && ldr.afterPct !== null
                  ? `${ldr.beforePct}% → ${ldr.afterPct}% Rej`
                  : 'Defect % Pending';

              return (
                <div
                  key={ldr.name}
                  className={`p-3.5 rounded-xl border transition flex flex-col justify-between ${cardStyle} ${
                    isSelected ? 'ring-2 ring-[#005EB8]' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-xs ${
                        idx === 0
                          ? 'bg-[#051C2C] text-[#FBBF24]'
                          : idx === 1
                          ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                          : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                      }`}>
                        {rankTitle}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#005EB8] truncate max-w-[90px]" title={ldr.cft}>
                        {ldr.cft}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 mt-2.5">
                      <div className={`w-10 h-10 rounded-xl font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-[#051C2C] text-[#FBBF24]'
                          : idx === 1
                          ? 'bg-[#005EB8] text-white'
                          : 'bg-[#0D9488] text-white'
                      }`}>
                        {ldr.name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className={`text-sm font-black truncate ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                          {ldr.name}
                        </h3>
                        <p className={`text-[10px] font-mono truncate ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                          {ldr.plant} · {rejSummary}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-2">
                    <div className="flex items-end justify-between font-mono">
                      <div>
                        <span className="text-[9px] uppercase text-slate-400 block font-bold">8D Reports</span>
                        <span className={`text-base font-black tabular-nums ${darkTheme ? 'text-sky-400' : 'text-[#005EB8]'}`}>
                          {ldr.total} ({ldr.closed} Closed)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] uppercase text-slate-400 block font-bold">Annual Saved</span>
                        <span className={`text-xs font-black tabular-nums ${darkTheme ? 'text-emerald-400' : 'text-[#0D9488]'}`}>
                          {formatIndianRupeesCompact(ldr.savings)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedLeader(prev => (prev === ldr.name ? 'ALL' : ldr.name))}
                        className={`flex-1 py-1 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#005EB8] text-white border-[#005EB8]'
                            : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        {isSelected ? 'Filtered ✓' : 'Filter Board'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectLeaderModal(ldr.name)}
                        className="px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-[#051C2C] hover:bg-slate-800 text-white transition cursor-pointer"
                        title="Open Full-Screen Problem Solver Dossier"
                      >
                        Full Dossier
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {top3LeaderToppers.length === 0 && (
              <div className={`lg:col-span-3 p-4 rounded-xl border flex items-center justify-center text-xs font-mono ${
                darkTheme ? 'bg-[#0F243C] border-slate-700 text-slate-400' : 'bg-[#F8FAFC] border-[#CBD5E1] text-slate-500'
              }`}>
                {isPre2026YearSelected && selectedStaticRow
                  ? `Pre-2026 Top Solver (${selectedStaticRow.year}): ${selectedStaticRow.topProblemSolver} (${selectedStaticRow.activeLeaders} active leaders)`
                  : 'No named project leaders match the active filters.'}
              </div>
            )}

            {/* Card 4: #1 Plant Zone Champion */}
            {plantZoneToppers[0] ? (
              <div
                onClick={() => !selectedStaticRow && setSelectedPlant(prev => (prev === plantZoneToppers[0].plant ? 'ALL' : plantZoneToppers[0].plant))}
                className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                  darkTheme
                    ? 'bg-[#0F243C] border-sky-500/40'
                    : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#051C2C]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-xs bg-[#051C2C] text-white">
                      🏆 #1 PLANT TOPPER
                    </span>
                    <Crown className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <h3 className={`text-base font-black font-mono mt-2 truncate ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`} title={plantZoneToppers[0].plant}>
                    {plantZoneToppers[0].plant}
                  </h3>
                  <p className={`text-[10px] font-medium ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                    Highest 8D resolution volume ({plantZoneToppers[0].closed} closed) &amp; cost avoidance
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-end justify-between font-mono">
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block font-bold">Zone 8Ds</span>
                    <span className="text-base font-black text-[#005EB8] tabular-nums">
                      {plantZoneToppers[0].total} Reports
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] uppercase text-slate-400 block font-bold">Annual Savings</span>
                    <span className="text-xs font-black text-[#0D9488] tabular-nums">
                      {formatIndianRupeesCompact(plantZoneToppers[0].savings)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className={`p-3.5 rounded-xl border flex items-center justify-center text-xs font-mono ${
                darkTheme ? 'bg-[#0F243C] border-slate-700 text-slate-400' : 'bg-[#F8FAFC] border-[#CBD5E1] text-slate-500'
              }`}>
                No plant data in scope
              </div>
            )}

            {/* Card 5: Top 3 Highest Cost-Saving ROI 8D Reports */}
            <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              darkTheme ? 'bg-[#0F243C] border-slate-700' : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#0284C7]'
            }`}>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-xs bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]">
                    💎 TOP 3 ROI 8D REPORTS
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">Audited Savings</span>
                </div>
                {top3RoiReports.length > 0 ? (
                  <div className="space-y-1.5">
                    {top3RoiReports.map((r, idx) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          onSelectReport(r);
                          if (onInspectReport) onInspectReport(r);
                        }}
                        className={`w-full text-left px-2 py-1 rounded border text-[10px] font-mono flex items-center justify-between gap-2 transition cursor-pointer ${
                          darkTheme
                            ? 'bg-[#081221] hover:bg-slate-800 border-slate-800 text-slate-200'
                            : 'bg-white hover:bg-slate-100 border-[#E2E8F0] text-[#051C2C]'
                        }`}
                      >
                        <span className="truncate font-bold">
                          #{idx + 1} {r.ppsrNo} · {cleanLeaderName(r.projectLeader || r.leadOwner)}
                        </span>
                        <span className="font-black text-[#0D9488] shrink-0 tabular-nums">
                          {formatIndianRupeesCompact(getReportSavings(r))}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] font-mono text-slate-400 py-3 leading-relaxed">
                    No audited cost savings logged in active scope yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ====================================================================
            3. 6 EXECUTIVE KPI SCORECARDS (100% REAL POSTGRESQL VALUES)
           ==================================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* KPI 1 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#051C2C] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-[#005EB8]">
                {selectedStaticRow ? `${selectedStaticRow.year} 8D PPSRs` : 'Live 8D PPSRs'}
              </span>
              <FileSpreadsheet className="w-4 h-4 text-[#051C2C] dark:text-sky-400" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono tabular-nums">{totalCount}</span>
              <span className="text-[10px] font-mono font-bold text-[#0D9488] bg-[#F0FDFA] border border-[#99F6E4] px-1.5 py-0.5 rounded-xs">
                {selectedStaticRow ? 'Static Yoy' : (selectedYear === 'ALL' ? 'Live DB' : selectedYear)}
              </span>
            </div>
            <div className="mt-2 text-[10px] font-mono text-[#475569] flex justify-between">
              <span>Pre-2026 Static:</span>
              <span className="font-bold text-[#051C2C] dark:text-slate-200">
                {pre2026Data.reduce((s, r) => s + r.totalClosed, 0)}
              </span>
            </div>
          </div>

          {/* KPI 2 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#005EB8] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-[#005EB8]">Closed &amp; Proven</span>
              <CheckCircle2 className="w-4 h-4 text-[#005EB8]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#005EB8] tabular-nums">{closedCount}</span>
              <span className="text-[10px] font-mono font-bold text-[#051C2C] dark:text-slate-200">{closureRatePct}% Rate</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-[#005EB8] rounded-full transition-all" style={{ width: `${closureRatePct}%` }} />
            </div>
          </div>

          {/* KPI 3 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#0D9488] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-[#0D9488]">Annualized Savings</span>
              <IndianRupee className="w-4 h-4 text-[#0D9488]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-xl font-black font-mono text-[#0D9488] tabular-nums">
                {formatIndianRupeesCompact(totalSavings)}
              </span>
              <span className="text-[10px] font-mono font-bold text-[#475569]">
                {selectedStaticRow ? 'Per Annum' : `${costedReports.length} Costed`}
              </span>
            </div>
            <div className="mt-2 text-[10px] font-mono text-[#475569] flex justify-between">
              <span>Avg / Saved 8D:</span>
              <span className="font-bold text-[#051C2C] dark:text-slate-200">{formatIndianRupeesCompact(avgSavingsPerReport)}</span>
            </div>
          </div>

          {/* KPI 4 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#0284C7] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-[#0284C7]">Defect Reduction</span>
              <TrendingDown className="w-4 h-4 text-[#0284C7]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-base sm:text-lg font-black font-mono text-[#051C2C] dark:text-white tabular-nums">
                {avgBeforeDefectPct !== null && avgAfterDefectPct !== null
                  ? `${avgBeforeDefectPct}% → ${avgAfterDefectPct}%`
                  : avgAfterDefectPct !== null
                    ? `${avgAfterDefectPct}% Rej`
                    : 'Awaiting Audit'}
              </span>
              <span className="text-[10px] font-mono font-bold text-[#0D9488]">
                {defectReductionPct > 0 ? `-${defectReductionPct}%` : 'Target ≤0.5%'}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-[#0284C7] rounded-full transition-all" style={{ width: `${defectReductionPct}%` }} />
            </div>
          </div>

          {/* KPI 5 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#D97706] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-[#D97706]">Active Investigations</span>
              <Clock className="w-4 h-4 text-[#D97706]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#D97706] tabular-nums">{activeCount}</span>
              <span className="text-[10px] font-mono font-bold text-[#475569]">
                {openCount} Open · {inProgressCount} In-Prog
              </span>
            </div>
            <div className="mt-2 text-[10px] font-mono text-[#475569] flex justify-between">
              <span>Active Share:</span>
              <span className="font-bold text-[#051C2C] dark:text-slate-200">{totalCount > 0 ? 100 - closureRatePct : 0}%</span>
            </div>
          </div>

          {/* KPI 6 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#1E40AF] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-[#1E40AF]">MF Std &amp; Read-Across</span>
              <Award className="w-4 h-4 text-[#1E40AF]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#1E40AF] tabular-nums">{stdCompliancePct}%</span>
              <span className="text-[10px] font-mono font-bold text-[#475569]">
                Std {stdVerifiedCount}/{totalCount}
              </span>
            </div>
            <div className="mt-2 text-[10px] font-mono text-[#475569] flex justify-between">
              <span>Logged {stdLoggedCount} · Yokoten:</span>
              <span className="font-bold text-[#051C2C] dark:text-slate-200">{readAcrossCount}</span>
            </div>
          </div>
        </div>

        {/* ====================================================================
            4. ROW 1 CHARTS: PRE-2026 STATIC + 2026+ LIVE YoY TRENDS
           ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 6 Cols: YoY 8D Projects Closed & Annualized Savings (Pre-2026 Static vs 2026 Live) */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="1. Year-on-Year 8D PPSRs Closed (Pre-2026 Static Baseline + Live DB)"
            subtitle="Navy bars = Pre-2026 Static Template · Teal bar = Live Shopfloor Data from PostgreSQL"
            badge="HISTORICAL + LIVE YoY"
            accentColor="indigo"
            headerRight={
              <button
                type="button"
                onClick={() => setShowTemplateModal(true)}
                className="px-2 py-1 rounded text-[10px] font-mono font-bold bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE] hover:bg-blue-100 cursor-pointer"
              >
                Edit Pre-2026 Data
              </button>
            }
            insightText={`2021–2025 bars reflect Historical Baseline; 2026+ updates live (${live2026Stats.closedCount} Closed of ${live2026Stats.totalLogged} Logged).`}
            insightHighlight={`${live2026Stats.closedCount} Closed in 2026`}
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-64 w-full'}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={combinedYearlySeries}
                    margin={{
                      top: isExpanded ? 32 : 22,
                      right: isExpanded ? 28 : 16,
                      left: isExpanded ? 4 : -10,
                      bottom: isExpanded ? 20 : 5
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                    <XAxis
                      dataKey="rawYear"
                      tick={{
                        fontSize: isExpanded ? 14 : 10,
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fill: darkTheme ? '#cbd5e1' : '#051C2C'
                      }}
                    />
                    <YAxis
                      yAxisId="left"
                      allowDecimals={false}
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fill: darkTheme ? '#94a3b8' : '#475569'
                      }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tickFormatter={(v) => `₹${v}L`}
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fill: '#D97706'
                      }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                            <div className="font-black text-sky-300 border-b border-slate-700 pb-1 flex items-center justify-between gap-3">
                              <span>Year {d.year}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded ${d.isLive ? 'bg-teal-500 text-slate-950' : 'bg-slate-700 text-slate-200'}`}>
                                {d.isLive ? 'LIVE DB' : 'STATIC PRE-2026'}
                              </span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-300">Closed 8D Reports:</span>
                              <span className="font-black text-white">{d.closedCount}</span>
                            </div>
                            {d.isLive && (
                              <div className="flex justify-between gap-4">
                                <span className="text-slate-300">Total 8Ds Logged:</span>
                                <span className="font-bold text-sky-300">{d.totalLogged}</span>
                              </div>
                            )}
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-300">YoY Change:</span>
                              <span className="font-bold text-emerald-400">{d.yoyGrowth}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-amber-300">Annualized Saved:</span>
                              <span className="font-bold text-amber-300">₹{d.costSavedLakh} Lakh</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="closedCount"
                      name="Closed 8D Reports"
                      maxBarSize={isExpanded ? 110 : 54}
                      radius={[5, 5, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => setSelectedYear(prev => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                    >
                      {combinedYearlySeries.map((entry) => (
                        <Cell
                          key={entry.rawYear}
                          fill={
                            selectedYear !== 'ALL' && selectedYear !== entry.rawYear
                              ? '#CBD5E1'
                              : entry.isLive
                              ? '#0D9488'
                              : '#051C2C'
                          }
                        />
                      ))}
                      <LabelList
                        dataKey="closedCount"
                        position="top"
                        style={{
                          fill: darkTheme ? '#ffffff' : '#051C2C',
                          fontSize: isExpanded ? 15 : 11,
                          fontWeight: 900,
                          fontFamily: 'monospace'
                        }}
                      />
                    </Bar>
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="costSavedLakh"
                      name="Annual Savings (₹ Lakh)"
                      stroke="#D97706"
                      strokeWidth={isExpanded ? 3.5 : 2.5}
                      dot={{ r: isExpanded ? 6 : 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 6 Cols: YoY Post-8D Residual Defect % Benchmark */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="2. Year-on-Year Post-8D Residual Defect Rejection % Benchmark"
            subtitle="Comparing audited post-countermeasure defect % against the ≤ 0.50% World-Class Target"
            badge="DEFECT ELIMINATION"
            accentColor="sky"
            insightText={
              live2026Stats.avgResidualDefectPct !== null
                ? `2026 live audited residual defect average is ${live2026Stats.avgResidualDefectPct}% across ${live2026Stats.auditedDefectCount} audited 8D(s) vs 0.50% target.`
                : 'Awaiting post-countermeasure defect % audits in 2026 PPSR reports.'
            }
            insightHighlight="Target ≤ 0.50% Rej"
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-64 w-full'}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={combinedYearlySeries}
                    margin={{
                      top: isExpanded ? 32 : 22,
                      right: isExpanded ? 28 : 16,
                      left: isExpanded ? 4 : -10,
                      bottom: isExpanded ? 20 : 5
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                    <XAxis
                      dataKey="rawYear"
                      tick={{
                        fontSize: isExpanded ? 14 : 10,
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fill: darkTheme ? '#cbd5e1' : '#051C2C'
                      }}
                    />
                    <YAxis
                      domain={[0, 'auto']}
                      tickFormatter={(v) => `${v}%`}
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fill: darkTheme ? '#94a3b8' : '#475569'
                      }}
                    />
                    <Tooltip
                      formatter={(val: any, name: any) => [
                        val !== null && val !== undefined ? `${val}%` : 'Pending Audit',
                        name
                      ]}
                      contentStyle={{
                        backgroundColor: '#051C2C',
                        color: '#fff',
                        borderRadius: '10px',
                        border: '1px solid #334155',
                        fontSize: isExpanded ? '13px' : '11px',
                        fontFamily: 'monospace'
                      }}
                    />
                    <ReferenceLine
                      y={0.5}
                      stroke="#D97706"
                      strokeDasharray="5 5"
                      strokeWidth={isExpanded ? 3 : 2}
                      label={{
                        value: 'Target: ≤ 0.50% Defect Rate',
                        position: 'insideTopRight',
                        fill: '#D97706',
                        fontSize: isExpanded ? 13 : 10,
                        fontWeight: 900,
                        fontFamily: 'monospace'
                      }}
                    />
                    <Bar
                      dataKey="avgResidualDefectPct"
                      name="Residual Rejection %"
                      maxBarSize={isExpanded ? 110 : 54}
                      radius={[5, 5, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => setSelectedYear(prev => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                    >
                      {combinedYearlySeries.map((entry) => (
                        <Cell
                          key={entry.rawYear}
                          fill={entry.isLive ? '#0D9488' : '#005EB8'}
                        />
                      ))}
                      <LabelList
                        dataKey="avgResidualDefectPct"
                        formatter={(v: any) => (v !== null && v !== undefined ? `${v}%` : '')}
                        position="top"
                        style={{
                          fill: darkTheme ? '#ffffff' : '#051C2C',
                          fontSize: isExpanded ? 15 : 11,
                          fontWeight: 900,
                          fontFamily: 'monospace'
                        }}
                      />
                    </Bar>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </PowerBiVisualCard>
        </div>

        {/* ====================================================================
            4B. MONTHLY PPSR OPENING VS CLOSING VELOCITY (THIS MONTH & FULL YEAR)
           ==================================================================== */}
        <div>
          <PowerBiVisualCard
            darkTheme={darkTheme}
            title={`3. Monthly PPSR Opened vs Closed (${monthlyOpenCloseStats.activeYear})`}
            subtitle="Blue = PPSR Opened (Final Submission Date) · Teal = PPSR Closed (Committee Sign-Off Date) · Scoped by Plant, 6M & Leader"
            badge="OPENED VS CLOSED"
            accentColor="emerald"
            headerRight={
              <div className="flex flex-wrap items-center gap-2">
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono font-bold ${
                  darkTheme
                    ? 'bg-slate-900 border-slate-700 text-slate-200'
                    : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#051C2C]'
                }`}>
                  <Calendar className="w-3.5 h-3.5 text-[#005EB8]" />
                  <span>This Month ({monthlyOpenCloseStats.thisMonthLabel}):</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE] font-black">
                    {monthlyOpenCloseStats.thisMonthOpened} Opened
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] font-black">
                    {monthlyOpenCloseStats.thisMonthClosed} Closed
                  </span>
                </div>
                {selectedYear === 'ALL' && monthlyOpenCloseStats.availableYears.length > 0 && (
                  <select
                    aria-label="Select year for Monthly Opened vs Closed chart"
                    value={monthlyOpenCloseStats.activeYear}
                    onChange={(e) => setSelectedVelocityYear(Number(e.target.value))}
                    className={`px-2 py-1 rounded text-[10px] font-mono font-bold border outline-none cursor-pointer ${
                      darkTheme
                        ? 'bg-slate-900 border-slate-700 text-white'
                        : 'bg-white border-[#CBD5E1] text-[#051C2C]'
                    }`}
                  >
                    {monthlyOpenCloseStats.availableYears.map(yr => (
                      <option key={yr} value={yr}>
                        {yr} Monthly
                      </option>
                    ))}
                  </select>
                )}
              </div>
            }
            insightText={`This Month (${monthlyOpenCloseStats.thisMonthLabel}): ${monthlyOpenCloseStats.thisMonthOpened} PPSR(s) opened & ${monthlyOpenCloseStats.thisMonthClosed} closed by Steering Committee. Full-year ${monthlyOpenCloseStats.activeYear}: ${monthlyOpenCloseStats.yearTotalOpened} Opened · ${monthlyOpenCloseStats.yearTotalClosed} Closed.`}
            insightHighlight={`This Month: ${monthlyOpenCloseStats.thisMonthOpened} Open · ${monthlyOpenCloseStats.thisMonthClosed} Closed`}
          >
            {(isExpanded) => isPre2026YearSelected ? (
              <div className={`${isExpanded ? 'h-96' : 'h-60'} flex flex-col items-center justify-center text-center p-4`}>
                <p className="text-xs font-mono text-[#475569] max-w-md">
                  Pre-2026 baseline ({selectedYear}) holds yearly summary totals only. Monthly submission opening &amp; committee closing date logs begin with Live 2026+ PPSR records.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedYear('ALL')}
                  className="mt-3 px-3 py-1.5 rounded-lg bg-[#051C2C] text-white text-xs font-mono font-bold cursor-pointer hover:bg-[#005EB8]"
                >
                  View Live {monthlyOpenCloseStats.thisMonthLabel} Monthly Chart
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* Inline Legend + Quick Counts */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-xs bg-[#005EB8] inline-block" />
                      <span>PPSR Opened (Final Submit Date): {monthlyOpenCloseStats.yearTotalOpened}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-xs bg-[#0D9488] inline-block" />
                      <span>PPSR Closed (Committee Approval Date): {monthlyOpenCloseStats.yearTotalClosed}</span>
                    </span>
                  </div>
                  {monthlyOpenCloseStats.currentMonthAxisLabel && (
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                      ★ Current Month Spotlight: {monthlyOpenCloseStats.thisMonthLabel}
                    </span>
                  )}
                </div>

                <div className={isExpanded ? 'flex-1 min-h-[500px] h-full w-full' : 'h-64 w-full'}>
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={monthlyOpenCloseStats.monthlySeries}
                      margin={{
                        top: isExpanded ? 30 : 22,
                        right: isExpanded ? 24 : 16,
                        left: isExpanded ? 4 : -10,
                        bottom: isExpanded ? 20 : 5
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                      <XAxis
                        dataKey="monthAxisLabel"
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fill: darkTheme ? '#cbd5e1' : '#051C2C'
                        }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fill: darkTheme ? '#94a3b8' : '#475569'
                        }}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1.5">
                              <div className="font-black text-sky-300 border-b border-slate-700 pb-1 flex items-center justify-between gap-3">
                                <span>{d.monthFull}</span>
                                {d.isCurrentMonth && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                                    THIS MONTH
                                  </span>
                                )}
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-sky-200">PPSRs Opened:</span>
                                <span className="font-black text-white">{d.openedCount}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-teal-300">PPSRs Closed:</span>
                                <span className="font-black text-teal-300">{d.closedCount}</span>
                              </div>
                              <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
                                <span className="text-slate-400">Net Open Change:</span>
                                <span className={`font-black ${d.netFlow > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                                  {d.netFlow > 0 ? `+${d.netFlow}` : d.netFlow}
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      {monthlyOpenCloseStats.currentMonthAxisLabel && (
                        <ReferenceLine
                          x={monthlyOpenCloseStats.currentMonthAxisLabel}
                          stroke="#D97706"
                          strokeDasharray="4 4"
                          strokeWidth={2}
                        />
                      )}
                      <Bar
                        dataKey="openedCount"
                        name="PPSRs Opened"
                        maxBarSize={isExpanded ? 42 : 24}
                        radius={[4, 4, 0, 0]}
                      >
                        {monthlyOpenCloseStats.monthlySeries.map((entry) => (
                          <Cell
                            key={`open-${entry.monthShort}`}
                            fill={entry.isCurrentMonth ? '#0284C7' : '#005EB8'}
                          />
                        ))}
                        <LabelList
                          dataKey="openedCount"
                          formatter={(v: any) => (Number(v) > 0 ? v : '')}
                          position="top"
                          style={{
                            fill: '#005EB8',
                            fontSize: isExpanded ? 13 : 10,
                            fontWeight: 900,
                            fontFamily: 'monospace'
                          }}
                        />
                      </Bar>
                      <Bar
                        dataKey="closedCount"
                        name="PPSRs Closed"
                        maxBarSize={isExpanded ? 42 : 24}
                        radius={[4, 4, 0, 0]}
                      >
                        {monthlyOpenCloseStats.monthlySeries.map((entry) => (
                          <Cell
                            key={`close-${entry.monthShort}`}
                            fill={entry.isCurrentMonth ? '#14B8A6' : '#0D9488'}
                          />
                        ))}
                        <LabelList
                          dataKey="closedCount"
                          formatter={(v: any) => (Number(v) > 0 ? v : '')}
                          position="top"
                          style={{
                            fill: '#0D9488',
                            fontSize: isExpanded ? 13 : 10,
                            fontWeight: 900,
                            fontFamily: 'monospace'
                          }}
                        />
                      </Bar>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </PowerBiVisualCard>
        </div>

        {/* ====================================================================
            5. ROW 2 CHARTS: 4-LEVEL HIERARCHICAL DRILL-DOWN + 3-DONUT PANEL
           ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: 4-Level Interactive Drill-Down */}
          <PowerBiVisualCard
            className="lg:col-span-7"
            darkTheme={darkTheme}
            title={`3. 4-Level Hierarchical Drill-Down (${
              drillLevel === 0 ? 'By Manufacturing Plant' :
              drillLevel === 1 ? `Lines / Stations in ${drillPlant}` :
              drillLevel === 2 ? `Components at ${drillStation}` :
              `Project Leaders on ${drillComponent}`
            })`}
            subtitle="Click any bar to drill down: Plant → Line / Station → Product / Component → Project Leader"
            badge={`DRILL LEVEL ${drillLevel + 1}/4`}
            accentColor="sky"
            drillLevel={drillLevel}
            maxDrillLevel={3}
            drillBreadcrumbs={drillBreadcrumbs}
            onDrillUp={handleDrillUp}
            onDrillToLevel={handleDrillToLevel}
            onExpandNextLevel={() => setDrillLevel(prev => Math.min(3, prev + 1))}
            drillModeActive={drillModeActive}
            onToggleDrillMode={() => setDrillModeActive(prev => !prev)}
            insightText={
              drillChartData[0]
                ? `Leading segment "${drillChartData[0].name}" accounts for ${drillChartData[0].total} 8D Reports (₹${drillChartData[0].savingsLakh}L annualized savings).`
                : 'No live 8D records match active filters — click Reset Filters to restore full hierarchy.'
            }
            insightHighlight={`${filteredReports.length} Matching 8Ds`}
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
                {drillChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs font-mono text-slate-400">
                    No 8D reports available at this drill level for the active filters.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={drillChartData}
                      margin={{
                        top: isExpanded ? 32 : 20,
                        right: isExpanded ? 28 : 16,
                        left: isExpanded ? 4 : -12,
                        bottom: isExpanded ? 36 : 20
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fill: darkTheme ? '#cbd5e1' : '#051C2C'
                        }}
                        interval={0}
                        angle={drillChartData.length > 3 ? -15 : 0}
                        textAnchor={drillChartData.length > 3 ? 'end' : 'middle'}
                        height={isExpanded ? 64 : 48}
                      />
                      <YAxis
                        yAxisId="left"
                        allowDecimals={false}
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fill: darkTheme ? '#94a3b8' : '#475569'
                        }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fill: '#D97706'
                        }}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                              <div className="font-black text-sky-300 border-b border-slate-700 pb-1">{d.name}</div>
                              <div className="flex justify-between gap-4">
                                <span className="text-slate-300">Total 8D Reports:</span>
                                <span className="font-bold">{d.total}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-emerald-400">Closed 8Ds:</span>
                                <span className="font-bold">{d.closed}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-amber-300">Annualized Saved:</span>
                                <span className="font-bold">₹{d.savingsLakh}L</span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <ReferenceLine yAxisId="right" y={80} stroke="#D97706" strokeDasharray="4 4" />
                      <Bar
                        yAxisId="left"
                        dataKey="total"
                        name="Total 8D Reports"
                        maxBarSize={isExpanded ? 100 : 54}
                        radius={[5, 5, 0, 0]}
                        cursor="pointer"
                        onClick={(d) => handleDrillBarClick(d)}
                      >
                        {drillChartData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={SFC_PALETTE.categorical[index % SFC_PALETTE.categorical.length]}
                          />
                        ))}
                        <LabelList
                          dataKey="total"
                          position="top"
                          style={{
                            fill: darkTheme ? '#ffffff' : '#051C2C',
                            fontSize: isExpanded ? 15 : 11,
                            fontWeight: 900,
                            fontFamily: 'monospace'
                          }}
                        />
                      </Bar>
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="cumulativePct"
                        name="Cumulative Pareto %"
                        stroke="#D97706"
                        strokeWidth={isExpanded ? 3.5 : 2.5}
                        dot={{ r: isExpanded ? 6 : 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 5 Cols: 3-Donut Cross-Filter Visual Suite */}
          <PowerBiVisualCard
            className="lg:col-span-5"
            darkTheme={darkTheme}
            title="4. Multi-Dimensional Share (Plant · 6M Root Cause · 8D Status)"
            subtitle="Click any slice or pill below to cross-filter the entire dashboard"
            badge="3-DONUT SUITE"
            accentColor="emerald"
            insightText="6M Ishikawa distribution reflects real non-empty causes logged across Machine, Method, Material, Man, Milieu & Measure."
            insightHighlight={`${plantDonutData.length} Active Plants`}
          >
            {(isExpanded) => (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-4 h-full">
                {/* 3-Donut Responsive Grid */}
                <div
                  className={
                    isExpanded
                      ? 'flex-1 min-h-[420px] grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch h-full'
                      : 'grid grid-cols-3 gap-2 items-center h-48'
                  }
                >
                  {/* Donut 1: Plant */}
                  <div
                    className={`h-full flex flex-col items-center justify-between ${
                      isExpanded
                        ? darkTheme
                          ? 'p-4 rounded-xl border border-slate-800 bg-[#081221]'
                          : 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]'
                        : ''
                    }`}
                  >
                    <div className="w-full flex items-center justify-between px-1">
                      <span className={`${isExpanded ? 'text-sm' : 'text-[10px]'} font-mono font-black uppercase text-[#051C2C] dark:text-slate-200 mx-auto`}>
                        1. By Plant
                      </span>
                    </div>
                    <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={plantDonutData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={isExpanded ? '42%' : '45%'}
                            outerRadius={isExpanded ? '72%' : '82%'}
                            paddingAngle={2}
                            label={
                              isExpanded
                                ? ({ name, value, pct }: any) => `${name}: ${value} (${pct}%)`
                                : false
                            }
                            labelLine={isExpanded}
                            onClick={(d) => d?.name && setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                            className="cursor-pointer"
                          >
                            {plantDonutData.map(entry => (
                              <Cell
                                key={entry.name}
                                fill={entry.color}
                                opacity={selectedPlant !== 'ALL' && selectedPlant !== entry.name ? 0.3 : 1}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: any, name: any) => [`${val} 8D Reports`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {isExpanded && (
                      <div className="w-full grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                        {plantDonutData.map(d => (
                          <button
                            key={d.name}
                            type="button"
                            onClick={() => setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                            className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                              selectedPlant === d.name
                                ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                                : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate font-bold">
                              <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: d.color }} />
                              <span>{d.name}</span>
                            </span>
                            <span className="font-black">{d.value} ({d.pct}%)</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Donut 2: 6M Ishikawa */}
                  <div
                    className={`h-full flex flex-col items-center justify-between ${
                      isExpanded
                        ? darkTheme
                          ? 'p-4 rounded-xl border border-slate-800 bg-[#081221]'
                          : 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]'
                        : ''
                    }`}
                  >
                    <div className="w-full flex items-center justify-between px-1">
                      <span className={`${isExpanded ? 'text-sm' : 'text-[10px]'} font-mono font-black uppercase text-[#005EB8] dark:text-sky-300 mx-auto`}>
                        2. By 6M Cause
                      </span>
                    </div>
                    <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={sixMDonutData}
                            dataKey="value"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius={isExpanded ? '42%' : '45%'}
                            outerRadius={isExpanded ? '72%' : '82%'}
                            paddingAngle={2}
                            label={
                              isExpanded
                                ? ({ key, value }: any) => (value > 0 ? `${key}: ${value}` : '')
                                : false
                            }
                            labelLine={isExpanded}
                            onClick={(d: any) => d?.key && setSelected6MPillar(prev => (prev === d.key ? 'ALL' : d.key))}
                            className="cursor-pointer"
                          >
                            {sixMDonutData.map(entry => (
                              <Cell
                                key={entry.key}
                                fill={entry.color}
                                opacity={selected6MPillar !== 'ALL' && selected6MPillar !== entry.key ? 0.3 : 1}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: any, name: any) => [`${val} Reports`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {isExpanded && (
                      <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                        {sixMDonutData.map(pil => (
                          <button
                            key={pil.key}
                            type="button"
                            onClick={() => setSelected6MPillar(prev => (prev === pil.key ? 'ALL' : pil.key))}
                            className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                              selected6MPillar === pil.key
                                ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                                : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate font-bold">
                              <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: pil.color }} />
                              <span>{pil.key}</span>
                            </span>
                            <span className="font-black">{pil.value}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Donut 3: 8D Status */}
                  <div
                    className={`h-full flex flex-col items-center justify-between ${
                      isExpanded
                        ? darkTheme
                          ? 'p-4 rounded-xl border border-slate-800 bg-[#081221]'
                          : 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]'
                        : ''
                    }`}
                  >
                    <div className="w-full flex items-center justify-between px-1">
                      <span className={`${isExpanded ? 'text-sm' : 'text-[10px]'} font-mono font-black uppercase text-[#0D9488] dark:text-emerald-300 mx-auto`}>
                        3. By 8D Status
                      </span>
                    </div>
                    <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={statusDonutData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={isExpanded ? '42%' : '45%'}
                            outerRadius={isExpanded ? '72%' : '82%'}
                            paddingAngle={2}
                            label={
                              isExpanded
                                ? ({ name, value }: any) => `${name}: ${value}`
                                : false
                            }
                            labelLine={isExpanded}
                            onClick={(d: any) => {
                              const target = d?.statusKey;
                              if (!target) return;
                              setSelectedStatus(prev => (prev === target ? 'ALL' : target));
                            }}
                            className="cursor-pointer"
                          >
                            {statusDonutData.map(entry => (
                              <Cell
                                key={entry.name}
                                fill={entry.color}
                                opacity={selectedStatus !== 'ALL' && selectedStatus !== entry.statusKey ? 0.3 : 1}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: any, name: any) => [`${val} Reports`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {isExpanded && (
                      <div className="w-full grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                        {statusDonutData.map(st => (
                          <button
                            key={st.name}
                            type="button"
                            onClick={() => setSelectedStatus(prev => (prev === st.statusKey ? 'ALL' : st.statusKey))}
                            className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                              selectedStatus === st.statusKey
                                ? 'bg-[#0D9488] text-white border-[#0D9488] font-black'
                                : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate font-bold">
                              <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: st.color }} />
                              <span>{st.name}</span>
                            </span>
                            <span className="font-black">{st.value}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Interactive Legend Matrix */}
                <div className={`grid grid-cols-2 sm:grid-cols-3 ${isExpanded ? 'gap-2.5 pt-3 text-xs' : 'gap-1.5 pt-2 text-[10px]'} border-t border-slate-200 font-mono shrink-0`}>
                  {plantDonutData.map(d => (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                      className={`${isExpanded ? 'px-3.5 py-2.5 rounded-lg' : 'px-2 py-1 rounded'} border flex items-center justify-between cursor-pointer transition ${
                        selectedPlant === d.name
                          ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                          : darkTheme
                          ? 'bg-[#081221] text-slate-200 border-slate-800 hover:bg-slate-800'
                          : 'bg-[#F8FAFC] text-[#051C2C] border-[#E2E8F0] hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate font-bold">
                        <span className={`${isExpanded ? 'w-3 h-3' : 'w-2 h-2'} rounded-xs shrink-0`} style={{ backgroundColor: d.color }} />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <span className="font-black shrink-0">{d.value} ({d.pct}%)</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </PowerBiVisualCard>
        </div>

        {/* ====================================================================
            6. ROW 3: PROJECT LEADER TOPPERS RANKED CHART & MATRIX
           ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Leader-wise Stacked Bar + Annualized Cost Savings Line */}
          <PowerBiVisualCard
            className="lg:col-span-7"
            darkTheme={darkTheme}
            title="5. Project Leader 8D Toppers & Annualized Cost Savings Leaderboard"
            subtitle="Click any leader bar to cross-filter the dashboard or inspect their full-screen dossier"
            badge="PROBLEM-SOLVER TOPPERS"
            accentColor="indigo"
            insightText={
              leaderLeaderboard[0]
                ? `#1 Problem Solver ${leaderLeaderboard[0].name} leads with ${leaderLeaderboard[0].total} 8D(s) (${leaderLeaderboard[0].closed} closed) and ${formatIndianRupeesCompact(leaderLeaderboard[0].savings)} annual savings.`
                : 'No leader activity recorded in active filter.'
            }
            insightHighlight={`${leaderLeaderboard.length} Project Leaders`}
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
                {leaderLeaderboard.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs font-mono text-slate-400">
                    No leader records in active filter scope.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={leaderLeaderboard.slice(0, isExpanded ? 15 : 10)}
                      margin={{
                        top: isExpanded ? 32 : 20,
                        right: isExpanded ? 28 : 16,
                        left: isExpanded ? 4 : -12,
                        bottom: isExpanded ? 45 : 30
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fill: darkTheme ? '#cbd5e1' : '#051C2C'
                        }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={isExpanded ? 68 : 52}
                      />
                      <YAxis
                        yAxisId="left"
                        allowDecimals={false}
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fill: darkTheme ? '#94a3b8' : '#475569'
                        }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tickFormatter={(v) => `₹${v}L`}
                        tick={{
                          fontSize: isExpanded ? 13 : 10,
                          fontFamily: 'monospace',
                          fill: '#0D9488'
                        }}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const d = payload[0].payload;
                          return (
                            <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                              <div className="font-black text-amber-300 border-b border-slate-700 pb-1">
                                Rank #{d.rank} · {d.name} ({d.cft})
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-slate-300">Total 8D Reports:</span>
                                <span className="font-bold">{d.total}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-sky-300">Closed 8Ds:</span>
                                <span className="font-bold">{d.closed}</span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-emerald-400">Annualized Savings:</span>
                                <span className="font-bold">{formatIndianRupees(d.savings)}</span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="closed"
                        stackId="ldr"
                        name="Closed 8D"
                        fill="#051C2C"
                        maxBarSize={isExpanded ? 90 : 48}
                        radius={[0, 0, 0, 0]}
                        cursor="pointer"
                        onClick={(d) => d?.name && setSelectedLeader(prev => (prev === d.name ? 'ALL' : d.name))}
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="active"
                        stackId="ldr"
                        name="Active / In-Progress"
                        fill="#0284C7"
                        maxBarSize={isExpanded ? 90 : 48}
                        radius={[4, 4, 0, 0]}
                        cursor="pointer"
                        onClick={(d) => d?.name && setSelectedLeader(prev => (prev === d.name ? 'ALL' : d.name))}
                      >
                        <LabelList
                          dataKey="total"
                          position="top"
                          style={{
                            fill: darkTheme ? '#ffffff' : '#051C2C',
                            fontSize: isExpanded ? 15 : 11,
                            fontWeight: 900,
                            fontFamily: 'monospace'
                          }}
                        />
                      </Bar>
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="savingsLakh"
                        name="Annual Savings (₹ Lakh)"
                        stroke="#0D9488"
                        strokeWidth={isExpanded ? 3.5 : 2.5}
                        dot={{ r: isExpanded ? 6 : 4, fill: '#0D9488', stroke: '#ffffff', strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 5 Cols: Problem Solver Toppers Matrix Table with Full-Screen Dossier Trigger */}
          <PowerBiVisualCard
            className="lg:col-span-5"
            darkTheme={darkTheme}
            title="6. Problem-Solver Toppers Ranking Register"
            subtitle="Click any row to filter or click 'Dossier' for full-screen portfolio"
            badge="RANKED REGISTER"
            accentColor="amber"
            insightText="Click 'Dossier' on any project leader row to inspect all their 8D reports in full screen."
            insightHighlight={`${leaderLeaderboard.length} Ranked`}
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
                <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-[11px]'}`}>
                  <thead>
                    <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-[9px]'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Rank</th>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Project Leader</th>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>CFT / Zone</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>8D Reports</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Annual Saved</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-center`}>Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {leaderLeaderboard.map((ldr) => {
                      const isSelected = selectedLeader === ldr.name;
                      return (
                        <tr
                          key={ldr.name}
                          className={`transition ${
                            isSelected
                              ? 'bg-[#EFF6FF] dark:bg-sky-950/60 font-black'
                              : darkTheme
                              ? 'hover:bg-slate-800/60'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} font-black`}>
                            {ldr.rank === 1 ? '🥇 #1' : ldr.rank === 2 ? '🥈 #2' : ldr.rank === 3 ? '🥉 #3' : `#${ldr.rank}`}
                          </td>
                          <td
                            onClick={() => setSelectedLeader(prev => (prev === ldr.name ? 'ALL' : ldr.name))}
                            className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} font-bold cursor-pointer hover:underline text-[#051C2C] dark:text-white`}
                          >
                            {ldr.name}
                          </td>
                          <td className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>
                            <span className={`${isExpanded ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-[9px]'} rounded-xs font-bold bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]`}>
                              {ldr.cft}
                            </span>
                          </td>
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right font-black text-[#005EB8] tabular-nums`}>
                            {ldr.total} <span className={`${isExpanded ? 'text-xs' : 'text-[9px]'} text-slate-400`}>({ldr.closed}✓)</span>
                          </td>
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right font-black text-[#0D9488] tabular-nums`}>
                            {formatIndianRupeesCompact(ldr.savings)}
                          </td>
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-center`}>
                            <button
                              type="button"
                              onClick={() => setInspectLeaderModal(ldr.name)}
                              className={`${isExpanded ? 'px-3.5 py-1.5 text-xs' : 'px-2 py-0.5 text-[9px]'} rounded bg-[#051C2C] hover:bg-[#005EB8] text-white font-bold cursor-pointer transition`}
                            >
                              Dossier
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {leaderLeaderboard.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          No project leaders match active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </PowerBiVisualCard>
        </div>

        {/* ====================================================================
            7. ROW 4: ROOT-CAUSE DECOMPOSITION TREE + PLANT × 6M MATRIX
           ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 6 Cols: Interactive Decomposition Tree */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="7. Interactive 8D Value & Root-Cause Decomposition Tree"
            subtitle="Click any Plant Zone → Line / Station → 8D Sheet to trace Red-X root cause & savings"
            badge="DECOMPOSITION TREE"
            accentColor="indigo"
            insightText={
              activeDecompPlant
                ? `Tracing ${activeDecompPlant} → ${activeDecompStation || 'All Stations'} (${decompReports.length} 8D sheets).`
                : 'No 8D sheets in active filter.'
            }
            insightHighlight={formatIndianRupeesCompact(totalSavings)}
          >
            {(isExpanded) => (
              <div className={`grid grid-cols-1 sm:grid-cols-3 ${isExpanded ? 'gap-6 text-sm flex-1 min-h-0 h-full' : 'gap-3 text-[11px]'} font-mono`}>
                {/* Column 1: Plants */}
                <div className="space-y-2 flex flex-col min-h-0">
                  <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-[9px] pb-1'} font-black uppercase text-[#005EB8] border-b border-slate-200`}>
                    1. Manufacturing Plant
                  </div>
                  <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                    {plantDonutData.map(p => {
                      const active = activeDecompPlant === p.name;
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => {
                            setDecompPlant(p.name);
                            setDecompStation(null);
                          }}
                          className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                            active
                              ? 'bg-[#051C2C] text-white border-[#051C2C] font-black shadow-2xs'
                              : darkTheme
                              ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                              : 'bg-[#F8FAFC] text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <span className="truncate">{p.name}</span>
                            <span className={active ? 'text-sky-300 shrink-0' : 'text-[#005EB8] shrink-0'}>{p.value}</span>
                          </div>
                          <div className={`${isExpanded ? 'text-xs mt-1' : 'text-[9px] mt-0.5'} opacity-80`}>
                            {formatIndianRupeesCompact(p.savings)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Column 2: Stations inside Selected Plant */}
                <div className="space-y-2 flex flex-col min-h-0">
                  <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-[9px] pb-1'} font-black uppercase text-[#0284C7] border-b border-slate-200 truncate`}>
                    2. Line / Station ({activeDecompPlant || '—'})
                  </div>
                  <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                    {decompStations.map(st => {
                      const active = activeDecompStation === st.name;
                      return (
                        <button
                          key={st.name}
                          type="button"
                          onClick={() => setDecompStation(st.name)}
                          className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                            active
                              ? 'bg-[#005EB8] text-white border-[#005EB8] font-black shadow-2xs'
                              : darkTheme
                              ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                              : 'bg-[#F8FAFC] text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <span className="truncate">{st.name}</span>
                            <span className="shrink-0">{st.count}</span>
                          </div>
                          <div className={`${isExpanded ? 'text-xs mt-1' : 'text-[9px] mt-0.5'} opacity-80`}>
                            {formatIndianRupeesCompact(st.savings)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Column 3: Component 8D Sheets */}
                <div className="space-y-2 flex flex-col min-h-0">
                  <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-[9px] pb-1'} font-black uppercase text-[#0D9488] border-b border-slate-200`}>
                    3. 8D Reports (Click to Open)
                  </div>
                  <div className={`space-y-2 ${isExpanded ? 'flex-1 overflow-y-auto' : 'max-h-56 overflow-y-auto'} pr-1`}>
                    {decompReports.map(r => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          onSelectReport(r);
                          if (onInspectReport) onInspectReport(r);
                        }}
                        className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                          darkTheme
                            ? 'bg-[#081221] hover:bg-slate-800 border-slate-800 text-slate-200'
                            : 'bg-white hover:bg-[#EFF6FF] border-[#CBD5E1] text-[#051C2C]'
                        }`}
                      >
                        <div className={`flex items-center justify-between ${isExpanded ? 'text-xs' : 'text-[10px]'} font-black`}>
                          <span className="text-[#005EB8] truncate">{r.ppsrNo}</span>
                          <span className="text-[#0D9488] shrink-0">{formatIndianRupeesCompact(getReportSavings(r))}</span>
                        </div>
                        <div className={`${isExpanded ? 'text-sm mt-1' : 'text-[10px] mt-0.5'} font-bold truncate`}>{r.productComponent || r.title}</div>
                        <div className={`${isExpanded ? 'text-xs' : 'text-[9px]'} text-slate-500 truncate`}>
                          Lead: {cleanLeaderName(r.projectLeader || r.leadOwner)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 6 Cols: Plant × 6M Ishikawa Cross-Tab Matrix */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="8. Plant × 6M Root-Cause Matrix & Annualized Savings Data Bars"
            subtitle="Click any Plant row to cross-filter the dashboard"
            badge="6M CROSS-TAB MATRIX"
            accentColor="emerald"
            insightText="Conditional heatmap reflects actual verified 6M Ishikawa root-cause distributions across each manufacturing unit."
            insightHighlight="6M Cause Pillars"
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto'}>
                <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-[11px]'}`}>
                  <thead>
                    <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-[9px]'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Plant</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>8Ds</th>
                      <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Man</th>
                      <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mac</th>
                      <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mat</th>
                      <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mtd</th>
                      <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mil</th>
                      <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Msr</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Annual Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {plantMatrixRows.map(row => {
                      const isSelected = selectedPlant === row.plant;
                      const barWidth = row.savings > 0 ? Math.max(8, Math.round((row.savings / maxPlantSavings) * 100)) : 0;
                      return (
                        <tr
                          key={row.plant}
                          onClick={() => setSelectedPlant(prev => (prev === row.plant ? 'ALL' : row.plant))}
                          className={`cursor-pointer transition ${
                            isSelected
                              ? 'bg-[#EFF6FF] dark:bg-sky-950/60 font-black'
                              : darkTheme
                              ? 'hover:bg-slate-800/60'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className={`${isExpanded ? 'py-4 px-4' : 'py-2 px-2'} font-black text-[#051C2C] dark:text-white`}>{row.plant}</td>
                          <td className={`${isExpanded ? 'py-4 px-4' : 'py-2 px-2'} text-right font-black text-[#005EB8]`}>{row.total}</td>
                          {(['Man', 'Machine', 'Material', 'Method', 'Milieu', 'Measure'] as const).map(k => (
                            <td key={k} className={`${isExpanded ? 'py-4 px-2.5' : 'py-2 px-1'} text-center`}>
                              <span className={`inline-block ${isExpanded ? 'w-9 py-1.5 text-xs' : 'w-6 py-0.5 text-[10px]'} rounded-xs font-bold ${
                                row[k] >= 2
                                  ? 'bg-[#051C2C] text-white'
                                  : row[k] >= 1
                                  ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                                  : 'text-slate-300'
                              }`}>
                                {row[k]}
                              </span>
                            </td>
                          ))}
                          <td className={`${isExpanded ? 'py-4 px-4 min-w-[200px]' : 'py-2 px-2 min-w-[130px]'} text-right`}>
                            <div className="flex items-center justify-end gap-3">
                              <div className={`${isExpanded ? 'w-32 h-3' : 'w-16 h-2'} bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden`}>
                                <div className="h-full bg-[#0D9488]" style={{ width: `${barWidth}%` }} />
                              </div>
                              <span className="font-black text-[#0D9488] tabular-nums">
                                {formatIndianRupeesCompact(row.savings)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {plantMatrixRows.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-400">
                          No plant breakdown data available for active filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </PowerBiVisualCard>
        </div>

        {/* ====================================================================
            8. BOTTOM LIVE DRILL-THROUGH PPSR 8D REGISTER (OPENS FULL-SCREEN SHEET)
           ==================================================================== */}
        <PowerBiVisualCard
          darkTheme={darkTheme}
          title="9. Live PPSR 8D Drill-Through Register (Click Any Row to Select or Inspect Full-Screen 8D Sheet)"
          subtitle="Synchronized with all active filters, Toppers podium selections, and hierarchy drill paths"
          badge={`${filteredReports.length} LIVE 8D REPORTS`}
          accentColor="indigo"
          headerRight={
            onNavigateToTab && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigateToTab('initiate')}
                  className="px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-[#0D9488] hover:bg-[#0F766E] text-white cursor-pointer transition"
                >
                  + Initiate 8D
                </button>
              </div>
            )
          }
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
              <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
                <thead>
                  <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-[10px]'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>PPSR ID</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Problem Title &amp; Component</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Project Leader</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Plant / Station</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Defect % (Before → After)</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-right`}>Annualized Saved</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Status</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Opened / Closed</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {filteredReports.map(r => {
                    const isCurrent = selectedReport?.id === r.id;
                    const rowSavings = getReportSavings(r);
                    const hasDefect = typeof r.pctBefore === 'number' || typeof r.pctAfter === 'number';
                    return (
                      <tr
                        key={r.id}
                        onClick={() => onSelectReport(r)}
                        className={`cursor-pointer transition ${
                          isCurrent
                            ? darkTheme
                              ? 'bg-sky-950/50'
                              : 'bg-[#EFF6FF]'
                            : darkTheme
                            ? 'hover:bg-slate-800/60'
                            : 'hover:bg-[#EFF6FF]/60'
                        }`}
                      >
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} font-black text-[#005EB8] whitespace-nowrap`}>{r.ppsrNo}</td>
                        <td className={`${isExpanded ? 'py-3.5 px-4 max-w-2xl' : 'py-2.5 px-3 max-w-md'} font-sans font-semibold truncate`}>
                          {r.title || 'Untitled PPSR'}
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} font-bold whitespace-nowrap`}>
                          {cleanLeaderName(r.projectLeader || r.leadOwner)}
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} whitespace-nowrap`}>
                          <span className="font-bold">{shortPlantName(r.plant)}</span>
                          {r.lineStation && <span className="text-slate-400"> · {r.lineStation}</span>}
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                          {hasDefect ? (
                            <>
                              <span className="text-rose-600 font-bold">
                                {r.pctBefore !== undefined ? `${r.pctBefore}%` : '—'}
                              </span>
                              <span className="mx-1 text-slate-400">→</span>
                              <span className="text-[#0D9488] font-black">
                                {r.pctAfter !== undefined ? `${r.pctAfter}%` : '—'}
                              </span>
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium">Pending Audit</span>
                          )}
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-right font-black tabular-nums whitespace-nowrap ${
                          rowSavings > 0 ? 'text-[#0D9488]' : 'text-slate-400'
                        }`}>
                          {rowSavings > 0 ? formatIndianRupees(rowSavings) : '₹0'}
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                          <span className={`px-2 py-0.5 rounded-xs ${isExpanded ? 'text-xs' : 'text-[10px]'} font-black uppercase ${
                            r.status === 'Closed'
                              ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                              : r.status === 'In-Progress'
                                ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                                : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap text-[10px] font-mono`}>
                          <div className="font-bold text-[#005EB8]">
                            O: {formatShortDateLabel(getEffectiveOpeningDateStr(r))}
                          </div>
                          <div className={r.status === 'Closed' ? 'font-bold text-[#0F766E]' : 'text-slate-400'}>
                            {r.status === 'Closed'
                              ? `C: ${formatShortDateLabel(getEffectiveClosingDateStr(r))}`
                              : 'C: Pending'}
                          </div>
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                          <div className="inline-flex items-center gap-1.5">
                            {onInspectReport && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onInspectReport(r);
                                }}
                                className={`${isExpanded ? 'px-3 py-1.5 text-xs' : 'px-2 py-1 text-[10px]'} rounded bg-[#051C2C] hover:bg-[#005EB8] text-white font-bold inline-flex items-center gap-1 cursor-pointer`}
                              >
                                <Eye className="w-3 h-3" />
                                <span>8D Sheet</span>
                              </button>
                            )}
                            {onPresentReport && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onPresentReport(r);
                                }}
                                className={`${isExpanded ? 'px-3 py-1.5 text-xs' : 'px-2 py-1 text-[10px]'} rounded bg-[#005EB8] hover:bg-[#004C97] text-white font-bold inline-flex items-center gap-1 cursor-pointer`}
                              >
                                <Compass className="w-3 h-3" />
                                <span>Present</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredReports.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        {isPre2026YearSelected
                          ? `Pre-2026 static year (${selectedYear}) selected. Switch to ALL or 2026 Live to inspect live PostgreSQL 8D reports.`
                          : 'No live 8D reports match the active filter combination.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </PowerBiVisualCard>

      </div>

      {/* ======================================================================
          ALMOST FULL-SCREEN POPUP MODAL 1:
          PRE-2026 HISTORICAL STATIC DATA TEMPLATE & UPLOAD MANAGER (PPSR)
          (w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh])
         ====================================================================== */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-[9999] bg-[#051C2C]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-2xl border border-[#CBD5E1] flex flex-col overflow-hidden text-[#051C2C]">
            {/* Modal Top Header */}
            <div className="bg-[#051C2C] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#005EB8] text-white">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-[#0D9488] text-white">
                      2026 GO-LIVE DATA ARCHITECTURE
                    </span>
                    <span className="text-xs font-mono text-sky-300">
                      Pre-2026 Static Historical Baseline vs. 2026+ Live Operational Stream
                    </span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-tight mt-0.5">
                    PPSR 8D Pre-2026 Historical Baseline Template &amp; Upload Manager
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F4F6F9]">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Step 1: Download Template */}
                <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#051C2C] flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8]">
                      STEP 1 · OFFICIAL CSV TEMPLATE
                    </span>
                    <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                      Download Pre-2026 PPSR Historical Template (.CSV)
                    </h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      Since this application goes live in <strong>2026</strong>, all 8D problem-solving data prior to 2026 (2021–2025) is maintained as a static historical baseline. Download the pre-formatted CSV template to populate your plant&apos;s pre-2026 yearly figures in Excel.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadPre2026Template}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#051C2C] hover:bg-slate-800 text-white font-mono text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    <span>Download Pre-2026 CSV Template</span>
                  </button>
                </div>

                {/* Step 2: Upload Filled Template */}
                <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#005EB8] flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8]">
                      STEP 2 · UPLOAD STATIC PRE-2026 DATA
                    </span>
                    <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                      Upload Completed Pre-2026 CSV File
                    </h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      Upload your edited CSV file here. All Year-on-Year 8D closure charts, residual defect rate benchmarks, and historical savings comparisons will update immediately.
                    </p>
                  </div>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleUploadPre2026Csv}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#005EB8] hover:bg-[#004C97] text-white font-mono text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Select &amp; Upload Pre-2026 CSV File</span>
                    </button>
                  </div>
                </div>

                {/* Step 3: 2026+ Live Stream Status */}
                <div className="bg-white p-5 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#0D9488] flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]">
                      STEP 3 · 2026 ONWARDS LIVE STREAM
                    </span>
                    <h3 className="text-sm font-black mt-2 text-[#051C2C]">
                      2026+ Live Shopfloor Data Integration
                    </h3>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                      From <strong>2026 onwards</strong>, no manual upload is required. Every 8D PPSR report initiated or closed in PostgreSQL automatically feeds the <strong>2026 YTD (Live)</strong> series.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] font-mono text-xs flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[#0F766E] font-bold block uppercase">2026 Live 8Ds</span>
                      <span className="text-base font-black text-[#051C2C]">
                        {live2026Stats.totalLogged} Logged ({live2026Stats.closedCount} Closed)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#0F766E] font-bold block uppercase">2026 Live Savings</span>
                      <span className="text-base font-black text-[#0D9488]">{formatIndianRupeesCompact(live2026Stats.costSavedINR)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive In-Browser Pre-2026 Template Table Editor */}
              <div className="bg-white rounded-xl border border-[#CBD5E1] overflow-hidden shadow-2xs">
                <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#CBD5E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-black uppercase font-mono text-[#051C2C]">
                      Interactive Pre-2026 PPSR Baseline Editor (Edit Cells Directly or Upload CSV Above)
                    </h3>
                    <p className="text-[11px] text-[#475569]">
                      Modify any pre-2026 historical year below and click &ldquo;Save &amp; Apply Baseline&rdquo; to update the dashboard immediately.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPre2026(prev => [
                          ...prev,
                          {
                            year: '2020',
                            totalClosed: 22,
                            activeLeaders: 12,
                            avgResidualDefectPct: 1.65,
                            costSavedINR: 2400000,
                            chassisCount: 8,
                            weldingCount: 6,
                            paintAssemblyCount: 5,
                            machiningCount: 3,
                            repeatCasesEliminated: 6,
                            topProblemSolver: 'Sunita Rao'
                          }
                        ]);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#005EB8]" />
                      <span>Add Pre-2026 Year</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDefaultBaseline}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr className="bg-[#051C2C] text-white text-[10px] uppercase">
                        <th className="py-2.5 px-3">Year</th>
                        <th className="py-2.5 px-3">Data Mode</th>
                        <th className="py-2.5 px-3">Closed 8Ds</th>
                        <th className="py-2.5 px-3">Active Leaders</th>
                        <th className="py-2.5 px-3">Residual Defect %</th>
                        <th className="py-2.5 px-3">Cost Saved (₹ INR)</th>
                        <th className="py-2.5 px-3">Chassis</th>
                        <th className="py-2.5 px-3">Welding</th>
                        <th className="py-2.5 px-3">Assembly</th>
                        <th className="py-2.5 px-3">Top Problem Solver</th>
                        <th className="py-2.5 px-3 text-center">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {draftPre2026.map((row, idx) => (
                        <tr key={`${row.year}-${idx}`} className="hover:bg-slate-50">
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.year}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, year: val } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded font-black text-[#051C2C]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded-xs text-[9px] font-bold bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]">
                              STATIC TEMPLATE
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.totalClosed}
                              onChange={(e) => {
                                const totalClosed = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, totalClosed } : r));
                              }}
                              className="w-20 px-2 py-1 border border-[#CBD5E1] rounded font-bold text-[#005EB8]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.activeLeaders}
                              onChange={(e) => {
                                const activeLeaders = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, activeLeaders } : r));
                              }}
                              className="w-20 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              step="0.01"
                              value={row.avgResidualDefectPct}
                              onChange={(e) => {
                                const avgResidualDefectPct = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, avgResidualDefectPct } : r));
                              }}
                              className="w-20 px-2 py-1 border border-[#CBD5E1] rounded font-bold"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.costSavedINR}
                              onChange={(e) => {
                                const costSavedINR = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, costSavedINR } : r));
                              }}
                              className="w-28 px-2 py-1 border border-[#CBD5E1] rounded font-bold text-[#0D9488]"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.chassisCount}
                              onChange={(e) => {
                                const chassisCount = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, chassisCount } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.weldingCount}
                              onChange={(e) => {
                                const weldingCount = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, weldingCount } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              value={row.paintAssemblyCount}
                              onChange={(e) => {
                                const paintAssemblyCount = Number(e.target.value) || 0;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, paintAssemblyCount } : r));
                              }}
                              className="w-16 px-2 py-1 border border-[#CBD5E1] rounded"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.topProblemSolver}
                              onChange={(e) => {
                                const topProblemSolver = e.target.value;
                                setDraftPre2026(prev => prev.map((r, i) => i === idx ? { ...r, topProblemSolver } : r));
                              }}
                              className="w-36 px-2 py-1 border border-[#CBD5E1] rounded font-bold"
                            />
                          </td>
                          <td className="py-2 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setDraftPre2026(prev => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}

                      {/* Live 2026 Row (Auto-Calculated Read-Only Reference) */}
                      <tr className="bg-[#F0FDFA] border-t-2 border-[#0D9488] font-bold">
                        <td className="py-2.5 px-3 font-black text-[#0F766E]">2026 YTD</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-xs text-[9px] font-black bg-[#0D9488] text-white">
                            LIVE DATA (AUTO)
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[#0F766E]">
                          {live2026Stats.closedCount} Closed ({live2026Stats.totalLogged} Total)
                        </td>
                        <td className="py-2.5 px-3">{live2026Stats.activeLeaders} Active</td>
                        <td className="py-2.5 px-3">
                          {live2026Stats.avgResidualDefectPct !== null ? `${live2026Stats.avgResidualDefectPct}%` : 'Pending Audit'}
                        </td>
                        <td className="py-2.5 px-3 text-[#0D9488]">{formatIndianRupees(live2026Stats.costSavedINR)}</td>
                        <td className="py-2.5 px-3">{live2026Stats.chassisCount}</td>
                        <td className="py-2.5 px-3">{live2026Stats.weldingCount}</td>
                        <td className="py-2.5 px-3">{live2026Stats.paintAssemblyCount}</td>
                        <td className="py-2.5 px-3">{live2026Stats.topProblemSolver}</td>
                        <td className="py-2.5 px-3 text-center text-[10px] text-[#0F766E]">Live Stream</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-white border-t border-[#CBD5E1] flex items-center justify-between shrink-0">
              <span className="text-xs font-mono text-[#475569]">
                Template Format: <strong className="text-[#051C2C]">CSV (Excel Compatible)</strong> · Persisted to Browser Storage
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowTemplateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-mono font-bold text-[#334155] hover:bg-slate-100 cursor-pointer"
                >
                  Close Window
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleSaveDraftBaseline();
                    setShowTemplateModal(false);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#051C2C] hover:bg-[#005EB8] text-white text-xs font-mono font-black flex items-center gap-2 cursor-pointer transition shadow-md"
                >
                  <Save className="w-4 h-4 text-sky-400" />
                  <span>Save &amp; Apply Pre-2026 Baseline</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          ALMOST FULL-SCREEN POPUP MODAL 2:
          PROJECT LEADER / PROBLEM SOLVER 8D PORTFOLIO DOSSIER
          (w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh])
         ====================================================================== */}
      {inspectedLeaderObj && (
        <div className="fixed inset-0 z-[9999] bg-[#051C2C]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-2xl border border-[#CBD5E1] flex flex-col overflow-hidden text-[#051C2C]">
            {/* Top Bar */}
            <div className="bg-[#051C2C] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#005EB8] text-white font-mono font-black text-base flex items-center justify-center">
                  {inspectedLeaderObj.name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                      PLANT RANK #{inspectedLeaderObj.rank} 8D TOPPER
                    </span>
                    <span className="text-xs font-mono text-sky-300">
                      Plant: {inspectedLeaderObj.plant} · {inspectedLeaderObj.cft}
                    </span>
                  </div>
                  <h2 className="text-lg font-black uppercase tracking-tight mt-0.5">
                    {inspectedLeaderObj.name} — 8D Problem-Solving Portfolio
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectLeaderModal(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F4F6F9]">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#051C2C]">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#475569] block">Plant Rank</span>
                  <span className="text-3xl font-black font-mono text-[#051C2C] mt-1 block">#{inspectedLeaderObj.rank}</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#005EB8]">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#475569] block">Total 8D Reports Led</span>
                  <span className="text-3xl font-black font-mono text-[#005EB8] mt-1 block">
                    {inspectedLeaderObj.total} <span className="text-sm text-slate-400">({inspectedLeaderObj.closed} Closed)</span>
                  </span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#0D9488]">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#475569] block">Avg Defect Reduction</span>
                  <span className="text-2xl font-black font-mono text-[#0D9488] mt-1 block">
                    {inspectedLeaderObj.beforePct !== null && inspectedLeaderObj.afterPct !== null
                      ? `${inspectedLeaderObj.beforePct}% → ${inspectedLeaderObj.afterPct}%`
                      : 'Pending Audit'}
                  </span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#D97706]">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#475569] block">Total Annualized Savings</span>
                  <span className="text-2xl font-black font-mono text-[#0D9488] mt-1 block">
                    {formatIndianRupees(inspectedLeaderObj.savings)}
                  </span>
                </div>
              </div>

              {/* Submitted 8D Cards */}
              <div className="bg-white rounded-xl border border-[#CBD5E1] p-5 space-y-4">
                <h3 className="text-xs font-black uppercase font-mono text-[#051C2C] border-b border-slate-200 pb-2">
                  8D Problem-Solving Reports Led by {inspectedLeaderObj.name} (Click Any Card to Open Full 8D Sheet)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inspectedLeaderObj.reportList.map(r => (
                    <div
                      key={r.id}
                      onClick={() => {
                        setInspectLeaderModal(null);
                        onSelectReport(r);
                        if (onInspectReport) onInspectReport(r);
                      }}
                      className="p-4 rounded-xl border border-[#CBD5E1] hover:border-[#005EB8] bg-[#F8FAFC] hover:bg-white transition cursor-pointer flex flex-col justify-between space-y-3 shadow-2xs"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-black text-[#005EB8]">{r.ppsrNo}</span>
                          <span className="text-xs font-mono font-black text-[#0D9488]">
                            {formatIndianRupees(getReportSavings(r))} / yr
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-[#051C2C] mt-1">{r.title}</h4>
                        <p className="text-xs text-[#475569] mt-1 line-clamp-2">{r.problemStatement}</p>
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] font-mono">
                        <span>{shortPlantName(r.plant)}{r.lineStation ? ` · ${r.lineStation}` : ''}</span>
                        <span className="font-bold text-[#051C2C] underline">Inspect 8D Sheet →</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-white border-t border-[#CBD5E1] flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedLeader(inspectedLeaderObj.name);
                  setInspectLeaderModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#005EB8] text-white text-xs font-mono font-black cursor-pointer"
              >
                Filter Dashboard by {inspectedLeaderObj.name}
              </button>
              <button
                type="button"
                onClick={() => setInspectLeaderModal(null)}
                className="px-4 py-2 rounded-xl bg-[#051C2C] text-white text-xs font-mono font-bold cursor-pointer"
              >
                Close Full-Screen Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

