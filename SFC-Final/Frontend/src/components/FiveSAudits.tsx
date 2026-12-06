import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Calendar, 
  Plus, 
  User, 
  FileText, 
  CheckCircle, 
  Award, 
  Tag, 
  CheckSquare, 
  Droplets, 
  BookOpen, 
  Trophy, 
  Printer, 
  TrendingUp, 
  AlertTriangle, 
  Search, 
  ChevronRight, 
  ChevronLeft,
  Eye, 
  Trash2, 
  ArrowUpRight,
  Filter,
  Layers,
  Clock,
  Lock,
  ShieldCheck,
  Edit3,
  RotateCcw,
  Bell,
  Zap
} from 'lucide-react';
import {
  FiveSAudit,
  FiveSRedTag,
  FiveSActionItem,
  FiveSSocLog,
  Kaizen,
  UserPersona,
  FiveSDashboardData,
  FiveSRadarData,
  FiveSPresentationData,
  FiveSNotificationItem,
} from '../types';
import { apiRequest, apiRequestWithMeta, type PaginationMeta } from '../api/client';
import FiveSRadarChart from './fives/FiveSRadarChart';
import FiveSChecklistAuditModal from './fives/FiveSChecklistAuditModal';
import FiveSRedTagCenter from './fives/FiveSRedTagCenter';
import FiveSCapaTracker from './fives/FiveSCapaTracker';
import FiveSSocTracker from './fives/FiveSSocTracker';
import FiveSStandardsGuide from './fives/FiveSStandardsGuide';
import FiveSLeaderboard from './fives/FiveSLeaderboard';
import FiveSAuditPrintModal from './fives/FiveSAuditPrintModal';
import PresentationModeView, { SlideItem } from './common/PresentationModeView';
import { SfcModuleStandardDrillBoard, SfcStandardRecord } from './common/SfcPowerBiShared';

interface FiveSAuditsProps {
  audits: FiveSAudit[];
  redTags?: FiveSRedTag[];
  actionItems?: FiveSActionItem[];
  socLogs?: FiveSSocLog[];
  kaizens?: Kaizen[];
  onAddAudit: (data: Partial<FiveSAudit>) => void;
  onUpdateAudit?: (id: string, data: Partial<FiveSAudit>) => void;
  onDeleteAudit?: (id: string) => void;
  onReviewAudit?: (id: string, reviewNotes: string) => void;
  authUserRole?: string;
  authUserName?: string;
  authUserZoneId?: string | null;
  onAddRedTag?: (tag: Partial<FiveSRedTag>) => void;
  onUpdateRedTag?: (id: string, tag: Partial<FiveSRedTag>) => void;
  onMoveRedTagToHolding?: (id: string, payload?: { holdingLocation?: string; dispositionDeadline?: string; dispositionNotes?: string }) => void;
  onApproveRedTagDisposal?: (id: string, payload?: { actionRecommended?: string; dispositionDeadline?: string; dispositionNotes?: string }) => void;
  onDisposeRedTag?: (id: string, payload: { disposedDate: string; dispositionApprovedBy?: string; dispositionNotes?: string }) => void;
  onDeleteRedTag?: (id: string) => void;
  onAddActionItem?: (item: Partial<FiveSActionItem>) => void;
  onUpdateActionItem?: (id: string, item: Partial<FiveSActionItem>) => void;
  onStartActionItem?: (id: string, payload?: { rootCause?: string; correctiveAction?: string; assignedTo?: string; targetDate?: string; notes?: string }) => void;
  onVerifyActionItem?: (id: string, payload: { completedDate: string; photoAfter: string; correctiveAction?: string; verificationNotes?: string }) => void;
  onConvertActionToKaizen?: (id: string, payload: { title?: string; area?: string; costSave?: number }) => void;
  onDeleteActionItem?: (id: string) => void;
  onAddSocLog?: (soc: Partial<FiveSSocLog>) => void;
  onUpdateSocLog?: (id: string, soc: Partial<FiveSSocLog>) => void;
  onStartSocLog?: (id: string, payload?: { countermeasurePlanned?: string; owner?: string; targetDate?: string; notes?: string }) => void;
  onEliminateSocLog?: (id: string, payload: { eliminatedDate?: string; verificationNotes?: string; countermeasurePlanned?: string }) => void;
  onEscalateSocLog?: (id: string, payload: { targetType: 'CAPA' | 'Kaizen'; priority?: 'Critical' | 'High' | 'Medium' | 'Low'; title?: string; correctiveAction?: string; problemBefore?: string; counterMeasureAfter?: string; costSave?: number; notes?: string }) => void;
  onDeleteSocLog?: (id: string) => void;
  onAddKaizen?: (kaizen: Partial<Kaizen>) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  currentPersona?: UserPersona;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
}

export default function FiveSAudits({
  audits,
  redTags = [],
  actionItems = [],
  socLogs = [],
  kaizens = [],
  onAddAudit,
  onUpdateAudit = () => {},
  onDeleteAudit = () => {},
  onReviewAudit = () => {},
  authUserRole,
  authUserName,
  authUserZoneId,
  onAddRedTag = () => {},
  onUpdateRedTag = () => {},
  onMoveRedTagToHolding = () => {},
  onApproveRedTagDisposal = () => {},
  onDisposeRedTag = () => {},
  onDeleteRedTag = () => {},
  onAddActionItem = () => {},
  onUpdateActionItem = () => {},
  onStartActionItem = () => {},
  onVerifyActionItem = () => {},
  onConvertActionToKaizen = () => {},
  onDeleteActionItem = () => {},
  onAddSocLog = () => {},
  onUpdateSocLog = () => {},
  onStartSocLog = () => {},
  onEliminateSocLog = () => {},
  onEscalateSocLog = () => {},
  onDeleteSocLog = () => {},
  onAddKaizen = () => {},
  initialAction,
  onClearInitialAction,
  currentPersona = 'manager',
  isSidebarHidden,
  onToggleSidebar
}: FiveSAuditsProps) {
  // Navigation tabs in exact standard sequence:
  // 1. Dashboard -> 2. Raise the Form -> 3. Master Tracker -> 4. Presentation Mode -> 5. Other
  const [activeTab, setActiveTab] = useState<'dashboard' | 'form' | 'audits-list' | 'presentation' | 'other' | 'redtags' | 'actions' | 'soc' | 'standards' | 'leaderboard'>('dashboard');
  const [otherSubmenu, setOtherSubmenu] = useState<'redtags' | 'actions' | 'soc' | 'standards' | 'leaderboard'>('redtags');

  // Modals state
  const [showChecklistModal, setShowChecklistModal] = useState(false);
  const [editingAudit, setEditingAudit] = useState<FiveSAudit | null>(null);
  const [selectedAuditForPrint, setSelectedAuditForPrint] = useState<FiveSAudit | null>(null);
  const [selectedAuditDetails, setSelectedAuditDetails] = useState<FiveSAudit | null>(null);

  // Filters
  const [plantFilter, setPlantFilter] = useState('ALL');
  const [radarAreaFilter, setRadarAreaFilter] = useState('');
  const [auditSearchTerm, setAuditSearchTerm] = useState('');

  // Phase 5 & 6 DB-backed analytics state
  const [dashboardData, setDashboardData] = useState<FiveSDashboardData | null>(null);
  const [radarData, setRadarData] = useState<FiveSRadarData | null>(null);
  const [presentationData, setPresentationData] = useState<FiveSPresentationData | null>(null);
  const [notifications, setNotifications] = useState<FiveSNotificationItem[]>([]);
  const [sweepBusy, setSweepBusy] = useState(false);

  const loadAnalytics = React.useCallback(async () => {
    try {
      const plantMap: Record<string, string> = {
        Pune: 'plt-pune',
        Hosur: 'plt-hosur',
        Chennai: 'plt-chennai',
        Bengaluru: 'plt-blr',
      };
      const plantIdParam = plantFilter !== 'ALL' ? plantMap[plantFilter] || '' : '';
      const dashQs = plantIdParam ? `?plantId=${encodeURIComponent(plantIdParam)}` : '';
      const radarQs = new URLSearchParams();
      if (plantIdParam) radarQs.set('plantId', plantIdParam);
      if (radarAreaFilter.trim()) radarQs.set('area', radarAreaFilter.trim());
      const radarQueryStr = radarQs.toString() ? `?${radarQs.toString()}` : '';

      const [dash, radar, pres, notifs] = await Promise.all([
        apiRequest<FiveSDashboardData>(`/api/fives/dashboard${dashQs}`),
        apiRequest<FiveSRadarData>(`/api/fives/radar${radarQueryStr}`),
        apiRequest<FiveSPresentationData>(`/api/fives/presentation${dashQs}`),
        apiRequest<FiveSNotificationItem[]>('/api/fives/notifications?limit=8'),
      ]);
      setDashboardData(dash);
      setRadarData(radar);
      setPresentationData(pres);
      setNotifications(Array.isArray(notifs) ? notifs : []);
    } catch (err) {
      console.error('Error loading Phase 5 analytics:', err);
    }
  }, [plantFilter, radarAreaFilter]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, audits, redTags, actionItems, socLogs, kaizens]);

  const handleRunOverdueSweep = async () => {
    setSweepBusy(true);
    try {
      const summary = await apiRequest<{
        overdueCapasFound: number;
        overdueRedTagsFound: number;
        overdueSocsFound: number;
        notificationsDispatched: number;
      }>('/api/fives/scheduler/run', {
        method: 'POST',
        body: JSON.stringify({ autoEscalateOverdueSoc: true, autoEscalateOverdueCapa: true }),
      });
      await loadAnalytics();
      window.alert(
        `Overdue sweep complete: ${summary.overdueCapasFound} CAPA(s), ${summary.overdueRedTagsFound} Red Tag(s), ${summary.overdueSocsFound} SOC(s) checked (${summary.notificationsDispatched} new alert(s)).`
      );
    } catch (err: any) {
      window.alert(`Scheduler run failed: ${err?.message || 'Permission denied'}`);
    } finally {
      setSweepBusy(false);
    }
  };

  // Server-backed Master Tracker filters & pagination (Phase 1)
  const [trackerPlantFilter, setTrackerPlantFilter] = useState('');
  const [trackerAreaFilter, setTrackerAreaFilter] = useState('');
  const [trackerDateFrom, setTrackerDateFrom] = useState('');
  const [trackerDateTo, setTrackerDateTo] = useState('');
  const [trackerGradeFilter, setTrackerGradeFilter] = useState('');
  const [trackerAuditorFilter, setTrackerAuditorFilter] = useState('');
  const [trackerPage, setTrackerPage] = useState(1);
  const [trackerPageSize, setTrackerPageSize] = useState(10);
  const [trackerAudits, setTrackerAudits] = useState<FiveSAudit[] | null>(null);
  const [trackerMeta, setTrackerMeta] = useState<PaginationMeta | null>(null);
  const [trackerLoading, setTrackerLoading] = useState(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab !== 'audits-list') return;
    let cancelled = false;
    setTrackerLoading(true);
    setTrackerError(null);

    const params = new URLSearchParams();
    params.set('page', String(trackerPage));
    params.set('pageSize', String(trackerPageSize));
    if (trackerPlantFilter.trim()) params.set('plant', trackerPlantFilter.trim());
    if (trackerAreaFilter.trim()) params.set('area', trackerAreaFilter.trim());
    if (trackerDateFrom.trim()) params.set('dateFrom', trackerDateFrom.trim());
    if (trackerDateTo.trim()) params.set('dateTo', trackerDateTo.trim());
    if (trackerGradeFilter.trim()) params.set('grade', trackerGradeFilter.trim());
    if (trackerAuditorFilter.trim()) params.set('auditor', trackerAuditorFilter.trim());
    if (auditSearchTerm.trim()) params.set('search', auditSearchTerm.trim());

    apiRequestWithMeta<FiveSAudit[], PaginationMeta>(`/api/fivesaudits?${params.toString()}`)
      .then(({ data, meta }) => {
        if (cancelled) return;
        setTrackerAudits(data);
        setTrackerMeta(meta);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setTrackerError(err?.message || 'Failed to load Master Tracker');
      })
      .finally(() => {
        if (!cancelled) setTrackerLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    audits,
    trackerPage,
    trackerPageSize,
    trackerPlantFilter,
    trackerAreaFilter,
    trackerDateFrom,
    trackerDateTo,
    trackerGradeFilter,
    trackerAuditorFilter,
    auditSearchTerm,
  ]);

  // Handle initial quick actions triggered from sidebar or global shortcuts
  useEffect(() => {
    if (!initialAction) return;

    if (initialAction === 'log-audit' || initialAction === 'audit-new' || initialAction === 'form') {
      setShowChecklistModal(true);
    } else if (initialAction === 'tracker' || initialAction === 'audits-list') {
      setActiveTab('audits-list');
    } else if (initialAction === 'presentation') {
      setActiveTab('presentation');
    } else if (initialAction === 'redtags') {
      setActiveTab('other');
      setOtherSubmenu('redtags');
    } else if (initialAction === 'actions') {
      setActiveTab('other');
      setOtherSubmenu('actions');
    } else if (initialAction === 'soc') {
      setActiveTab('other');
      setOtherSubmenu('soc');
    } else if (initialAction === 'standards') {
      setActiveTab('other');
      setOtherSubmenu('standards');
    } else if (initialAction === 'leaderboard') {
      setActiveTab('other');
      setOtherSubmenu('leaderboard');
    } else if (initialAction === 'dashboard') {
      setActiveTab('dashboard');
    }

    if (onClearInitialAction) onClearInitialAction();
  }, [initialAction, onClearInitialAction]);

  // DB-backed Plant Metrics (Zero hardcoded fallbacks)
  const totalAuditsCount = dashboardData?.totalAudits ?? audits.length;
  const avgPlantScore = dashboardData?.plantIndex ?? 0;
  const plantGradeLabel = dashboardData?.grade ?? 'N/A';

  const avgSort = dashboardData?.pillarAverages.sort ?? 0;
  const avgOrder = dashboardData?.pillarAverages.setInOrder ?? 0;
  const avgShine = dashboardData?.pillarAverages.shine ?? 0;
  const avgStandardize = dashboardData?.pillarAverages.standardize ?? 0;
  const avgSustain = dashboardData?.pillarAverages.sustain ?? 0;

  const openRedTagsCount = dashboardData?.counts.openRedTags ?? redTags.filter((t) => t.status === 'In Holding Area' || t.status === 'Tagged').length;
  const openActionsCount = dashboardData?.counts.openActions ?? actionItems.filter((a) => a.status !== 'Verified Closed').length;
  const activeSocCount = dashboardData?.counts.activeSocs ?? socLogs.filter((s) => s.status !== 'Eliminated').length;
  const overdueTotalCount =
    (dashboardData?.counts.overdueActions ?? 0) +
    (dashboardData?.counts.overdueRedTags ?? 0) +
    (dashboardData?.counts.overdueSocs ?? 0);

  // Filtered audits
  const filteredAudits = audits.filter((a) => {
    const matchesPlant = plantFilter === 'ALL' || a.area.toLowerCase().includes(plantFilter.toLowerCase());
    const matchesSearch =
      a.area.toLowerCase().includes(auditSearchTerm.toLowerCase()) ||
      a.auditor.toLowerCase().includes(auditSearchTerm.toLowerCase()) ||
      a.remarks.toLowerCase().includes(auditSearchTerm.toLowerCase());
    return matchesPlant && matchesSearch;
  });

  // Handle audit submission: CAPAs are created atomically in the POST /fivesaudits transaction
  const handleAuditSubmit = (
    auditData: Partial<FiveSAudit>,
    _generatedActions: Partial<FiveSActionItem>[],
    editingAuditId?: string
  ) => {
    if (editingAuditId) {
      onUpdateAudit(editingAuditId, auditData);
    } else {
      onAddAudit(auditData);
    }
    setEditingAudit(null);
  };

  const canReviewAndLock =
    authUserRole === 'Area Leader' ||
    authUserRole === '5S Champion' ||
    authUserRole === 'Plant Head' ||
    (!authUserRole && currentPersona === 'manager');

  const canDeleteAudit =
    authUserRole === '5S Champion' ||
    authUserRole === 'Plant Head' ||
    (!authUserRole && currentPersona === 'manager');

  const canEditAudit =
    authUserRole === 'Auditor' ||
    authUserRole === '5S Champion' ||
    authUserRole === 'Plant Head' ||
    (!authUserRole && currentPersona === 'manager');

  const displayedTrackerAudits = trackerAudits ?? filteredAudits;

  // Presentation Slides for 5S (100% DB-backed via GET /api/fives/presentation)
  const presentationSlides: SlideItem[] = React.useMemo(() => {
    const sc = presentationData?.scorecard;
    const ops = presentationData?.operationalCounts;
    const ch = presentationData?.championship;
    const pIndex = sc?.plantIndex ?? avgPlantScore;
    const pGrade = sc?.grade ?? plantGradeLabel;
    const pPillars = sc?.pillarAverages ?? {
      sort: avgSort,
      setInOrder: avgOrder,
      shine: avgShine,
      standardize: avgStandardize,
      sustain: avgSustain,
    };

    return [
      {
        id: '5s-slide-scorecard',
        title: 'Plantwide 5S Index & Radar Overview',
        subtitle: sc?.maturity
          ? `${sc.maturity.level} (${sc.maturity.scoreRange}) · Live PostgreSQL Analytics`
          : 'Live PostgreSQL Analytics',
        badge: '5S Live Index',
        content: (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3.5">
              <div className="bg-slate-900 border border-blue-900/50 rounded-2xl p-4 text-center">
                <span className="text-[10px] font-mono text-blue-400 font-bold block uppercase">Plant Index</span>
                <span className="text-4xl font-black text-white font-mono mt-1 block">{pIndex}%</span>
                <span className="text-[10px] text-emerald-400 font-mono mt-1 block">Grade {pGrade}</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] font-mono text-rose-400 font-bold block uppercase">1S Sort</span>
                <span className="text-3xl font-black text-rose-400 font-mono mt-1 block">{pPillars.sort}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">/ 5.0</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] font-mono text-amber-400 font-bold block uppercase">2S Order</span>
                <span className="text-3xl font-black text-amber-400 font-mono mt-1 block">{pPillars.setInOrder}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">/ 5.0</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase">3S Shine</span>
                <span className="text-3xl font-black text-emerald-400 font-mono mt-1 block">{pPillars.shine}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">/ 5.0</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] font-mono text-blue-400 font-bold block uppercase">4S Standardize</span>
                <span className="text-3xl font-black text-blue-400 font-mono mt-1 block">{pPillars.standardize}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">/ 5.0</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] font-mono text-purple-400 font-bold block uppercase">5S Sustain</span>
                <span className="text-3xl font-black text-purple-400 font-mono mt-1 block">{pPillars.sustain}</span>
                <span className="text-[10px] text-slate-500 font-mono mt-1 block">/ 5.0</span>
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Sparkles className="w-6 h-6 text-blue-400" />
                <div>
                  <h4 className="text-xs font-bold text-white uppercase font-mono">Continuous 5S Shopfloor Auditing</h4>
                  <p className="text-[11px] text-slate-400">
                    {sc?.totalAudits ?? totalAuditsCount} audits ({sc?.lockedAudits ?? 0} locked) ·{' '}
                    {ops?.openRedTags ?? openRedTagsCount} open Red Tags ({ops?.overdueRedTags ?? 0} overdue) ·{' '}
                    {ops?.openActions ?? openActionsCount} open CAPAs ({ops?.overdueActions ?? 0} overdue) ·{' '}
                    {ops?.activeSocs ?? activeSocCount} active SOCs
                  </p>
                </div>
              </div>
            </div>
          </div>
        )
      },
      {
        id: '5s-slide-zones',
        title: `5S Zone Championship (${ch?.selectedMonthLabel || 'Latest'})`,
        subtitle: ch?.champion
          ? `Golden Broom Champion: ${ch.champion.zoneName} (${ch.champion.streakMonths}-Month Streak)`
          : 'Shop Floor Departmental Leaderboard',
        badge: 'Zone Rankings',
        content: (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(ch?.topZones ?? []).map((z) => (
              <div key={z.zoneKey} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold font-mono text-blue-400">
                    #{z.rank} {z.zoneName}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-1">
                    {z.areaName} · Streak: {z.streakMonths}mo · {z.maturity.level}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-white font-mono">{z.score}%</span>
                  <span className="text-[10px] text-emerald-400 font-bold block">Grade {z.grade}</span>
                </div>
              </div>
            ))}
          </div>
        )
      }
    ];
  }, [presentationData, avgPlantScore, plantGradeLabel, avgSort, avgOrder, avgShine, avgStandardize, avgSustain, totalAuditsCount, openRedTagsCount, openActionsCount, activeSocCount]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6" id="fives-master-module">
      {/* Executive Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-start space-x-4">
          <div className="p-3.5 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-600/30 shrink-0">
            <Sparkles className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-[10px] font-black uppercase font-mono tracking-widest text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                LEAN SHOPFLOOR CONTROL
              </span>
              <span className="text-xs text-slate-400 font-mono font-bold">
                · JAPANESE 5S ARCHITECTURE
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">
              🧼 5S Workplace Organization &amp; Audit System
            </h1>
            <p className="text-xs text-slate-500 font-medium max-w-2xl">
              Sort (Seiri) · Set In Order (Seiton) · Shine (Seiso) · Standardize (Seiketsu) · Sustain (Shitsuke). Full digital Red Tag holding area, daily Gemba routines, 25-point audits, and Kaizen bridge.
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => {
              if (audits.length > 0) setSelectedAuditForPrint(audits[0]);
              else alert('No audits available to print.');
            }}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-black uppercase tracking-wider font-mono flex items-center space-x-1.5 transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Audit Report</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('other');
              setOtherSubmenu('redtags');
            }}
            className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black uppercase tracking-wider font-mono flex items-center space-x-1.5 transition cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>1S Red Tag ({openRedTagsCount})</span>
          </button>

          <button
            onClick={() => setShowChecklistModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider font-mono flex items-center space-x-2 shadow-lg shadow-blue-600/30 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Execute 25-Pt Audit</span>
          </button>
        </div>
      </div>

      {/* Standardized Navigation Sub-Tabs Bar:
          1. Dashboard -> 2. Raise the Form -> 3. Master Tracker -> 4. Presentation Mode -> 5. Other */}
      <div className="flex border-b border-slate-200 bg-white px-4 sm:px-6 pt-2 gap-2 overflow-x-auto rounded-2xl shadow-sm">
        
        {/* 1. Dashboard */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`pb-3 px-3.5 font-mono text-xs font-bold border-b-2 flex items-center space-x-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'dashboard'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>1. Dashboard (Radar &amp; KPIs)</span>
        </button>

        {/* 2. Raise the Form */}
        <button
          onClick={() => setShowChecklistModal(true)}
          className={`pb-3 px-3.5 font-mono text-xs font-bold border-b-2 flex items-center space-x-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'form'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Plus className="w-3.5 h-3.5 text-blue-600" />
          <span>2. Raise 25-Pt Audit Form</span>
        </button>

        {/* 3. Master Tracker */}
        <button
          onClick={() => setActiveTab('audits-list')}
          className={`pb-3 px-3.5 font-mono text-xs font-bold border-b-2 flex items-center space-x-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'audits-list'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>3. Master Tracker ({audits.length})</span>
        </button>

        {/* 4. Presentation Mode */}
        <button
          onClick={() => setActiveTab('presentation')}
          className={`pb-3 px-3.5 font-mono text-xs font-bold border-b-2 flex items-center space-x-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'presentation'
              ? 'border-indigo-600 text-indigo-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-indigo-500" />
          <span>4. Presentation Mode</span>
        </button>

        {/* 5. Other / Submenus */}
        <button
          onClick={() => setActiveTab('other')}
          className={`pb-3 px-3.5 font-mono text-xs font-bold border-b-2 flex items-center space-x-2 transition whitespace-nowrap cursor-pointer ${
            activeTab === 'other' || activeTab === 'redtags' || activeTab === 'actions' || activeTab === 'soc' || activeTab === 'standards' || activeTab === 'leaderboard'
              ? 'border-purple-600 text-purple-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-purple-600" />
          <span>5. Other / Submenus</span>
        </button>
      </div>

      {/* Submenu bar when on Other */}
      {(activeTab === 'other' || activeTab === 'redtags' || activeTab === 'actions' || activeTab === 'soc' || activeTab === 'standards' || activeTab === 'leaderboard') && (
        <div className="bg-slate-100 border border-slate-200 px-4 py-2 rounded-2xl flex flex-wrap gap-2 text-xs font-mono font-semibold">
          {[
            { id: 'redtags', label: `🔴 1S: Red Tag Holding (${openRedTagsCount})` },
            { id: 'actions', label: `🛠️ CAPA Actions (${openActionsCount})` },
            { id: 'soc', label: `🧽 3S: SOC & Daily Gemba (${activeSocCount})` },
            { id: 'standards', label: '📐 Visual 5S Standards' },
            { id: 'leaderboard', label: '🏆 Zone Championship' }
          ].map(sub => (
            <button
              key={sub.id}
              onClick={() => {
                setActiveTab(sub.id as any);
                setOtherSubmenu(sub.id as any);
              }}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                activeTab === sub.id || (activeTab === 'other' && otherSubmenu === sub.id)
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-200'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      )}

      {/* TAB 1: 5S OVERVIEW DASHBOARD & RADAR */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6 animate-fade-in">
          {/* KPI Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="block text-[9px] font-black uppercase text-blue-600 font-mono tracking-wider">
                PLANT 5S INDEX
              </span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-3xl font-black text-slate-800 font-mono">{avgPlantScore}%</span>
                <span className="text-[10px] text-emerald-600 font-black font-mono">
                  Grade {plantGradeLabel}
                </span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="block text-[9px] font-black uppercase text-rose-600 font-mono tracking-wider">
                1S SORT (SEIRI)
              </span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl font-black text-rose-700 font-mono">{avgSort}</span>
                <span className="text-xs text-slate-400 font-mono">/ 5.0</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{openRedTagsCount} Red Tags active</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="block text-[9px] font-black uppercase text-amber-600 font-mono tracking-wider">
                2S ORDER (SEITON)
              </span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl font-black text-amber-600 font-mono">{avgOrder}</span>
                <span className="text-xs text-slate-400 font-mono">/ 5.0</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">Shadow boards intact</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="block text-[9px] font-black uppercase text-emerald-600 font-mono tracking-wider">
                3S SHINE (SEISO)
              </span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl font-black text-emerald-600 font-mono">{avgShine}</span>
                <span className="text-xs text-slate-400 font-mono">/ 5.0</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{activeSocCount} active SOC leaks</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="block text-[9px] font-black uppercase text-blue-600 font-mono tracking-wider">
                4S STANDARDIZE
              </span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl font-black text-blue-600 font-mono">{avgStandardize}</span>
                <span className="text-xs text-slate-400 font-mono">/ 5.0</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">Match-marking active</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200">
              <span className="block text-[9px] font-black uppercase text-violet-600 font-mono tracking-wider">
                5S SUSTAIN
              </span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-2xl font-black text-violet-600 font-mono">{avgSustain}</span>
                <span className="text-xs text-slate-400 font-mono">/ 5.0</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{openActionsCount} open CAPA</span>
            </div>
          </div>

          {/* Standard SFC Hierarchical Drill-Down & Pareto Engine */}
          <SfcModuleStandardDrillBoard
            moduleTitle="5S Audit Hierarchical Drill-Down & Score Index"
            moduleSubtitle="Drill down from Plant Zone → Audited Area → Audit Type / Shift → Lead Auditor"
            moduleBadge="5S WORKPLACE ANALYTICS"
            accentColor="sky"
            level1Label="Plant Zone"
            level2Label="Audited Area"
            level3Label="Audit Type / Grade"
            metricLabel="Avg 5S Score"
            metricFormatter={(v) => `${v}%`}
            metricIsAverage={true}
            records={audits.map((a): SfcStandardRecord => ({
              id: a.id,
              code: `5S-${a.id}`,
              title: a.remarks,
              level1: a.plantZone || 'Pune Main Plant',
              level2: a.area,
              level3: a.auditType || `Grade ${a.grade || 'A'}`,
              owner: a.auditor,
              status: a.totalScore >= 80 ? 'Completed' : a.totalScore >= 65 ? 'In-Progress' : 'Open',
              rawStatus: a.status,
              period: a.auditDate,
              metricValue: a.totalScore
            }))}
          />

          {/* Radar Chart & Zone Scorecard Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 5 Cols: Spider Web Radar Chart */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 flex flex-col items-center justify-between shadow-sm">
              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    5S Multi-Axis Spider / Radar Evaluation
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {radarAreaFilter
                      ? `${radarData?.auditCount ?? 0} audit(s) matched for "${radarAreaFilter}"`
                      : `Plant-wide DB average across ${totalAuditsCount} audit(s)`}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <select
                    value={radarAreaFilter}
                    onChange={(e) => setRadarAreaFilter(e.target.value)}
                    aria-label="Filter Radar by Area"
                    className="text-[10px] font-mono font-bold bg-slate-50 text-slate-700 px-2 py-1 rounded-lg border border-slate-200 max-w-[170px]"
                  >
                    <option value="">Plant Average</option>
                    {Array.from(new Set(audits.map((a) => a.area))).map((areaName) => (
                      <option key={areaName} value={areaName}>
                        {areaName}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] font-mono font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded shrink-0">
                    Target: {radarData?.benchmarkScore?.toFixed(1) ?? '4.0'}/5.0
                  </span>
                </div>
              </div>

              <div className="py-4">
                <FiveSRadarChart
                  scores={
                    radarAreaFilter && radarData?.hasData
                      ? radarData.areaScores
                      : {
                          sort: avgSort,
                          setInOrder: avgOrder,
                          shine: avgShine,
                          standardize: avgStandardize,
                          sustain: avgSustain,
                        }
                  }
                  benchmarkScore={radarData?.benchmarkScore ?? 4.0}
                  size={300}
                  showLabels={true}
                />
              </div>

              <div className="w-full grid grid-cols-2 gap-2 text-[11px] font-mono pt-3 border-t border-slate-100">
                <div className="bg-slate-50 p-2 rounded-xl text-center">
                  <span className="text-slate-400 block text-[9px]">STRONGEST PILLAR</span>
                  <span className="font-black text-emerald-600">
                    {(radarAreaFilter ? radarData?.strongestPillar : dashboardData?.strongestPillar)?.label ?? 'No Data Yet'}
                  </span>
                </div>
                <div className="bg-slate-50 p-2 rounded-xl text-center">
                  <span className="text-slate-400 block text-[9px]">FOCUS AREA</span>
                  <span className="font-black text-amber-600">
                    {(radarAreaFilter ? radarData?.focusPillar : dashboardData?.focusPillar)?.label ?? 'No Data Yet'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right 7 Cols: Zone Performance Scorecards */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
                    📍 Shopfloor Zone Performance &amp; Adherence
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    Real-time compliance status of active manufacturing cells.
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">Plant:</span>
                  <select
                    value={plantFilter}
                    onChange={(e) => setPlantFilter(e.target.value)}
                    className="text-xs font-bold font-mono px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none"
                  >
                    <option value="ALL">All Plants</option>
                    <option value="Pune">Pune Plant</option>
                    <option value="Hosur">Hosur Plant</option>
                    <option value="Chennai">Chennai Plant</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                {filteredAudits.map((a) => (
                  <div
                    key={a.id}
                    className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-xs text-slate-800">{a.area}</h4>
                          <span className="text-[9px] font-mono bg-slate-200/80 text-slate-700 px-1.5 py-0.2 rounded">
                            {a.shift || 'Shift 1'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          📅 {a.auditDate} · Auditor: {a.auditor}
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-black font-mono ${
                          a.status === 'Excellent' ? 'bg-emerald-100 text-emerald-800' :
                          a.status === 'Good' ? 'bg-blue-100 text-blue-800' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {a.totalScore}% · Grade {a.grade || (a.totalScore >= 85 ? 'A' : 'B')}
                        </span>
                        <button
                          onClick={() => setSelectedAuditForPrint(a)}
                          className="p-1.5 bg-white hover:bg-slate-200 rounded-lg border border-slate-200 text-slate-600 transition"
                          title="Print Official Certificate"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Mini 5S Score Bar Grid */}
                    <div className="grid grid-cols-5 gap-1 pt-1 text-center font-mono text-[9px]">
                      <div className="bg-white p-1 rounded border border-slate-100">
                        <span className="text-slate-400 block font-bold">1S</span>
                        <span className="font-black text-rose-600">{a.sortScore.toFixed(1)}</span>
                      </div>
                      <div className="bg-white p-1 rounded border border-slate-100">
                        <span className="text-slate-400 block font-bold">2S</span>
                        <span className="font-black text-amber-600">{a.setInOrderScore.toFixed(1)}</span>
                      </div>
                      <div className="bg-white p-1 rounded border border-slate-100">
                        <span className="text-slate-400 block font-bold">3S</span>
                        <span className="font-black text-emerald-600">{a.shineScore.toFixed(1)}</span>
                      </div>
                      <div className="bg-white p-1 rounded border border-slate-100">
                        <span className="text-slate-400 block font-bold">4S</span>
                        <span className="font-black text-blue-600">{a.standardizeScore.toFixed(1)}</span>
                      </div>
                      <div className="bg-white p-1 rounded border border-slate-100">
                        <span className="text-slate-400 block font-bold">5S</span>
                        <span className="font-black text-violet-600">{a.sustainScore.toFixed(1)}</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 italic">
                      "{a.remarks}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Monthly DB Trend & Overdue Automation Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
                  Monthly 5S Audit Index Trend (DB)
                </h3>
                <span className="text-[10px] font-mono text-slate-400">
                  {(dashboardData?.trend ?? []).length} month(s)
                </span>
              </div>
              <div className="space-y-2.5">
                {(dashboardData?.trend ?? []).length === 0 ? (
                  <p className="text-xs text-slate-400 font-mono py-4 text-center">
                    No monthly trend data yet.
                  </p>
                ) : (
                  (dashboardData?.trend ?? []).map((pt) => (
                    <div key={pt.month} className="flex items-center gap-3 text-xs font-mono">
                      <span className="w-20 font-bold text-slate-700 shrink-0">{pt.monthLabel}</span>
                      <div className="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pt.avgScore >= 85 ? 'bg-emerald-500' : pt.avgScore >= 65 ? 'bg-blue-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${pt.avgScore}%` }}
                        />
                      </div>
                      <span className="w-24 text-right font-black text-slate-800 shrink-0">
                        {pt.avgScore}% ({pt.auditCount})
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
                    Overdue Reminders &amp; Alerts ({overdueTotalCount} active)
                  </h3>
                </div>
                {canDeleteAudit && (
                  <button
                    type="button"
                    disabled={sweepBusy}
                    onClick={handleRunOverdueSweep}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-700 disabled:opacity-50 text-white text-[10px] font-black font-mono uppercase inline-flex items-center space-x-1"
                  >
                    <Zap className="w-3 h-3 text-amber-400" />
                    <span>{sweepBusy ? 'Sweeping...' : 'Run Overdue Sweep'}</span>
                  </button>
                )}
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-400 font-mono py-4 text-center">
                    No scheduler notifications logged yet.
                  </p>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-800 block truncate">{n.title}</span>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                          {n.eventType} · {n.deliveryChannel}/{n.deliveryStatus}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] font-mono font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          n.severity === 'critical'
                            ? 'bg-rose-100 text-rose-700'
                            : n.severity === 'warning'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {n.severity}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUDIT LOGS MASTER REGISTER */}
      {activeTab === 'audits-list' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-50/50">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Master 5S Audit Register
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete historical record of 25-point workplace inspections, radar metrics, and auditor sign-offs.
                </p>
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowChecklistModal(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider font-mono flex items-center space-x-1.5 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Audit</span>
                </button>
              </div>
            </div>

            {/* Master Tracker Filters (Plant, Area, Date Range, Grade, Auditor, Search) */}
            <div className="p-4 bg-white border-b border-slate-100 space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={auditSearchTerm}
                    onChange={(e) => {
                      setAuditSearchTerm(e.target.value);
                      setTrackerPage(1);
                    }}
                    placeholder="Search audit no, area, auditor, remarks..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <select
                  value={trackerPlantFilter}
                  onChange={(e) => {
                    setTrackerPlantFilter(e.target.value);
                    setTrackerPage(1);
                  }}
                  aria-label="Filter by Plant"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">All Plants</option>
                  <option value="PUNE">Pune Main Plant</option>
                  <option value="HOSUR">Hosur Division</option>
                  <option value="CHENNAI">Chennai Weld Plant</option>
                  <option value="BLR">Bengaluru Hub</option>
                </select>

                <input
                  type="text"
                  value={trackerAreaFilter}
                  onChange={(e) => {
                    setTrackerAreaFilter(e.target.value);
                    setTrackerPage(1);
                  }}
                  placeholder="Area / Line..."
                  className="w-36 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />

                <input
                  type="text"
                  value={trackerAuditorFilter}
                  onChange={(e) => {
                    setTrackerAuditorFilter(e.target.value);
                    setTrackerPage(1);
                  }}
                  placeholder="Auditor..."
                  className="w-36 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />

                <select
                  value={trackerGradeFilter}
                  onChange={(e) => {
                    setTrackerGradeFilter(e.target.value);
                    setTrackerPage(1);
                  }}
                  aria-label="Filter by Grade"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="">All Grades</option>
                  <option value="A+">Grade A+</option>
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                  <option value="C">Grade C</option>
                </select>

                <input
                  type="date"
                  value={trackerDateFrom}
                  onChange={(e) => {
                    setTrackerDateFrom(e.target.value);
                    setTrackerPage(1);
                  }}
                  title="Audit Date From"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <input
                  type="date"
                  value={trackerDateTo}
                  onChange={(e) => {
                    setTrackerDateTo(e.target.value);
                    setTrackerPage(1);
                  }}
                  title="Audit Date To"
                  className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-mono text-slate-700 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />

                {(trackerPlantFilter ||
                  trackerAreaFilter ||
                  trackerDateFrom ||
                  trackerDateTo ||
                  trackerGradeFilter ||
                  trackerAuditorFilter ||
                  auditSearchTerm) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrackerPlantFilter('');
                      setTrackerAreaFilter('');
                      setTrackerDateFrom('');
                      setTrackerDateTo('');
                      setTrackerGradeFilter('');
                      setTrackerAuditorFilter('');
                      setAuditSearchTerm('');
                      setTrackerPage(1);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center space-x-1 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {trackerError && (
                <div className="text-[11px] font-mono text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">
                  {trackerError}
                </div>
              )}
            </div>

            {/* List */}
            <div className="divide-y divide-slate-100">
              {trackerLoading && displayedTrackerAudits.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-slate-400">
                  Loading paginated 5S Master Tracker...
                </div>
              ) : displayedTrackerAudits.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-slate-400">
                  No 5S audits match the selected filters.
                </div>
              ) : (
                displayedTrackerAudits.map((audit) => {
                  const isLocked = Boolean(
                    audit.isLocked || audit.reviewStatus === 'Locked' || audit.reviewStatus === 'Reviewed'
                  );
                  const linkedCount = audit.actionItems?.length ?? 0;

                  return (
                    <div key={audit.id} className="p-5 hover:bg-slate-50/80 transition flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {audit.auditNo || audit.id}
                          </span>
                          <h4 className="font-black text-xs text-slate-800">{audit.area}</h4>
                          <span className="text-[10px] font-mono text-slate-400">
                            📅 {audit.auditDate}
                          </span>
                          {isLocked ? (
                            <span
                              title={audit.reviewedBy ? `Reviewed by ${audit.reviewedBy}` : 'Locked after review'}
                              className="inline-flex items-center space-x-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200"
                            >
                              <Lock className="w-3 h-3" />
                              <span>Locked{audit.reviewedBy ? ` · ${audit.reviewedBy.split('(')[0].trim()}` : ''}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                              Submitted · Editable
                            </span>
                          )}
                          {linkedCount > 0 && (
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                              {linkedCount} CAPA{linkedCount === 1 ? '' : 's'}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 leading-snug">
                          {audit.remarks}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-400 pt-1">
                          <span>Zone: <strong className="text-slate-700">{audit.plantZone || 'Shopfloor'}</strong></span>
                          <span>·</span>
                          <span>Auditor: <strong className="text-slate-700">{audit.auditor}</strong></span>
                          <span>·</span>
                          <span>Shift: <strong className="text-slate-700">{audit.shift || 'Shift 1'}</strong></span>
                          <span>·</span>
                          <span>Type: <strong className="text-slate-700">{audit.auditType || 'Weekly'}</strong></span>
                        </div>
                      </div>

                      {/* 5S Score breakdown */}
                      <div className="shrink-0 flex items-center space-x-5">
                        <div className="hidden sm:grid grid-cols-5 gap-1.5 text-center font-mono text-[10px]">
                          <div className="p-1 bg-slate-50 rounded border">
                            <span className="text-slate-400 block text-[8px]">1S</span>
                            <span className="font-black text-rose-600">{audit.sortScore.toFixed(1)}</span>
                          </div>
                          <div className="p-1 bg-slate-50 rounded border">
                            <span className="text-slate-400 block text-[8px]">2S</span>
                            <span className="font-black text-amber-600">{audit.setInOrderScore.toFixed(1)}</span>
                          </div>
                          <div className="p-1 bg-slate-50 rounded border">
                            <span className="text-slate-400 block text-[8px]">3S</span>
                            <span className="font-black text-emerald-600">{audit.shineScore.toFixed(1)}</span>
                          </div>
                          <div className="p-1 bg-slate-50 rounded border">
                            <span className="text-slate-400 block text-[8px]">4S</span>
                            <span className="font-black text-blue-600">{audit.standardizeScore.toFixed(1)}</span>
                          </div>
                          <div className="p-1 bg-slate-50 rounded border">
                            <span className="text-slate-400 block text-[8px]">5S</span>
                            <span className="font-black text-violet-600">{audit.sustainScore.toFixed(1)}</span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-2xl font-black font-mono text-slate-800 block">
                            {audit.totalScore}%
                          </span>
                          <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                            audit.status === 'Excellent' ? 'bg-emerald-100 text-emerald-800' :
                            audit.status === 'Good' ? 'bg-blue-100 text-blue-800' :
                            'bg-rose-100 text-rose-800'
                          }`}>
                            Grade {audit.grade || 'A'} · {audit.status}
                          </span>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => setSelectedAuditForPrint(audit)}
                            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
                            title="Print / Save Official Certificate"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {canReviewAndLock && !isLocked && (
                            <button
                              onClick={() => {
                                const notes = window.prompt(
                                  `Review and lock audit ${audit.auditNo || audit.id}? Enter optional review notes:`,
                                  'Reviewed and verified on shopfloor'
                                );
                                if (notes !== null) {
                                  onReviewAudit(audit.id, notes);
                                }
                              }}
                              className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl transition border border-amber-200"
                              title="Review & Lock Audit"
                            >
                              <ShieldCheck className="w-4 h-4" />
                            </button>
                          )}

                          {canEditAudit && (
                            <button
                              disabled={isLocked}
                              onClick={() => {
                                if (isLocked) return;
                                setEditingAudit(audit);
                                setShowChecklistModal(true);
                              }}
                              className={`p-2 rounded-xl transition ${
                                isLocked
                                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                  : 'bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700'
                              }`}
                              title={isLocked ? 'Audit is locked after review' : 'Edit Unlocked Audit'}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}

                          {canDeleteAudit && (
                            <button
                              disabled={isLocked}
                              onClick={() => {
                                if (isLocked) return;
                                if (confirm(`Delete unlocked audit ${audit.auditNo || audit.id}?`)) {
                                  onDeleteAudit(audit.id);
                                }
                              }}
                              className={`p-2 rounded-xl transition ${
                                isLocked
                                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                  : 'bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600'
                              }`}
                              title={isLocked ? 'Locked audits cannot be deleted' : 'Delete Audit'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs font-mono text-slate-600">
              <div>
                {trackerMeta ? (
                  <span>
                    Showing page <strong>{trackerMeta.page}</strong> of <strong>{trackerMeta.totalPages}</strong> ({trackerMeta.total} total audits)
                  </span>
                ) : (
                  <span>Showing {displayedTrackerAudits.length} audits</span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <select
                  value={trackerPageSize}
                  onChange={(e) => {
                    setTrackerPageSize(Number(e.target.value));
                    setTrackerPage(1);
                  }}
                  aria-label="Rows per page"
                  className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-mono"
                >
                  <option value={5}>5 / page</option>
                  <option value={10}>10 / page</option>
                  <option value={20}>20 / page</option>
                </select>
                <button
                  type="button"
                  disabled={!trackerMeta?.hasPrev}
                  onClick={() => setTrackerPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={!trackerMeta?.hasNext}
                  onClick={() => setTrackerPage((p) => p + 1)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 1S RED TAG HOLDING AREA */}
      {activeTab === 'redtags' && (
        <div className="animate-fade-in">
          <FiveSRedTagCenter
            redTags={redTags}
            onAddRedTag={onAddRedTag}
            onUpdateRedTag={onUpdateRedTag}
            onMoveRedTagToHolding={onMoveRedTagToHolding}
            onApproveRedTagDisposal={onApproveRedTagDisposal}
            onDisposeRedTag={onDisposeRedTag}
            onDeleteRedTag={onDeleteRedTag}
            authUserRole={authUserRole}
          />
        </div>
      )}

      {/* TAB 4: 5S CAPA ACTION TRACKER */}
      {activeTab === 'actions' && (
        <div className="animate-fade-in">
          <FiveSCapaTracker
            actionItems={actionItems}
            onAddActionItem={onAddActionItem}
            onUpdateActionItem={onUpdateActionItem}
            onStartActionItem={onStartActionItem}
            onVerifyActionItem={onVerifyActionItem}
            onConvertActionToKaizen={onConvertActionToKaizen}
            onDeleteActionItem={onDeleteActionItem}
            onAddKaizen={onAddKaizen}
            authUserRole={authUserRole}
          />
        </div>
      )}

      {/* TAB 5: 3S SOURCE OF CONTAMINATION & DAILY GEMBA */}
      {activeTab === 'soc' && (
        <div className="animate-fade-in">
          <FiveSSocTracker
            socLogs={socLogs}
            onAddSocLog={onAddSocLog}
            onUpdateSocLog={onUpdateSocLog}
            onStartSocLog={onStartSocLog}
            onEliminateSocLog={onEliminateSocLog}
            onEscalateSocLog={onEscalateSocLog}
            onDeleteSocLog={onDeleteSocLog}
            authUserRole={authUserRole}
            authUserName={authUserName}
            authUserZoneId={authUserZoneId}
          />
        </div>
      )}

      {/* TAB 6: VISUAL STANDARDS & OPL */}
      {activeTab === 'standards' && (
        <div className="animate-fade-in">
          <FiveSStandardsGuide />
        </div>
      )}

      {/* TAB 7: ZONE CHAMPIONSHIP LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <div className="animate-fade-in">
          <FiveSLeaderboard
            audits={audits}
            onSelectAudit={(a) => setSelectedAuditForPrint(a)}
          />
        </div>
      )}

      {/* TAB 4: PRESENTATION MODE (WITH HIDE LEFT WINDOW PROVISION) */}
      {activeTab === 'presentation' && (
        <PresentationModeView
          moduleName="5S Lean Workplace & Audit Council"
          moduleIcon={<Sparkles className="w-5 h-5 text-blue-500" />}
          slides={presentationSlides}
          onExit={() => setActiveTab('audits-list')}
          isSidebarHidden={isSidebarHidden}
          onToggleSidebar={onToggleSidebar}
        />
      )}

      {/* 25-Point Checklist Audit Modal */}
      <FiveSChecklistAuditModal
        isOpen={showChecklistModal}
        onClose={() => {
          setShowChecklistModal(false);
          setEditingAudit(null);
        }}
        onSubmit={handleAuditSubmit}
        initialAudit={editingAudit}
      />

      {/* Official Audit Report & Certificate Print Modal */}
      <FiveSAuditPrintModal
        audit={selectedAuditForPrint}
        onClose={() => setSelectedAuditForPrint(null)}
      />
    </div>
  );
}
