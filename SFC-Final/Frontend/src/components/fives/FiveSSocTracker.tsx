import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle,
  CheckSquare,
  Droplets,
  Flame,
  Layers,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import {
  FiveSGembaSignoff,
  FiveSGembaTemplateItem,
  FiveSSocLog,
  MissedGembaReport,
} from '../../types';

interface LookupZone {
  id: string;
  plantId: string;
  code: string;
  name: string;
  minifactory: string;
}

interface LookupPlant {
  id: string;
  code: string;
  name: string;
}

interface FiveSSocTrackerProps {
  socLogs: FiveSSocLog[];
  onAddSocLog: (soc: Partial<FiveSSocLog>) => void;
  onUpdateSocLog: (id: string, soc: Partial<FiveSSocLog>) => void;
  onStartSocLog?: (
    id: string,
    payload?: {
      countermeasurePlanned?: string;
      owner?: string;
      targetDate?: string;
      notes?: string;
    }
  ) => void;
  onEliminateSocLog?: (
    id: string,
    payload: {
      eliminatedDate?: string;
      verificationNotes?: string;
      countermeasurePlanned?: string;
    }
  ) => void;
  onEscalateSocLog?: (
    id: string,
    payload: {
      targetType: 'CAPA' | 'Kaizen';
      priority?: 'Critical' | 'High' | 'Medium' | 'Low';
      title?: string;
      correctiveAction?: string;
      problemBefore?: string;
      counterMeasureAfter?: string;
      costSave?: number;
      notes?: string;
    }
  ) => void;
  onDeleteSocLog: (id: string) => void;
  authUserRole?: string;
  authUserName?: string;
  authUserZoneId?: string | null;
}

const VERIFIER_ROLES = new Set([
  'Auditor',
  'Area Leader',
  '5S Champion',
  'Plant Head',
]);

const ADMIN_ROLES = new Set(['5S Champion', 'Plant Head']);

const SHIFTS: Array<'Shift 1' | 'Shift 2' | 'Shift 3'> = [
  'Shift 1',
  'Shift 2',
  'Shift 3',
];

export default function FiveSSocTracker({
  socLogs,
  onAddSocLog,
  onUpdateSocLog: _onUpdateSocLog,
  onStartSocLog,
  onEliminateSocLog,
  onEscalateSocLog,
  onDeleteSocLog,
  authUserRole,
  authUserName,
  authUserZoneId,
}: FiveSSocTrackerProps) {
  const canVerify = !authUserRole || VERIFIER_ROLES.has(authUserRole);
  const canDelete = !authUserRole || ADMIN_ROLES.has(authUserRole);

  // Daily Gemba Routine State (DB-backed)
  const [gembaTemplate, setGembaTemplate] = useState<FiveSGembaTemplateItem[]>([]);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const [gembaSignoffs, setGembaSignoffs] = useState<FiveSGembaSignoff[]>([]);
  const [zones, setZones] = useState<LookupZone[]>([]);
  const [plants, setPlants] = useState<LookupPlant[]>([]);

  const todayIso = new Date().toISOString().split('T')[0];
  const [gembaDate, setGembaDate] = useState(todayIso);
  const [gembaShift, setGembaShift] = useState<'Shift 1' | 'Shift 2' | 'Shift 3'>('Shift 1');
  const [gembaZoneId, setGembaZoneId] = useState<string>(authUserZoneId || '');
  const [gembaNotes, setGembaNotes] = useState('');
  const [gembaSubmitting, setGembaSubmitting] = useState(false);
  const [gembaMessage, setGembaMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Missed Gemba Report state
  const [showMissedReport, setShowMissedReport] = useState(true);
  const [reportDate, setReportDate] = useState(todayIso);
  const [reportPlantId, setReportPlantId] = useState('');
  const [missedReport, setMissedReport] = useState<MissedGembaReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // SOC Filter & Modals state
  const [socFilter, setSocFilter] = useState<
    'ALL' | 'Open' | 'In Progress' | 'Escalated' | 'Overdue' | 'Eliminated'
  >('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [machineOrArea, setMachineOrArea] = useState('');
  const [socZoneId, setSocZoneId] = useState(authUserZoneId || '');
  const [contaminantType, setContaminantType] =
    useState<FiveSSocLog['contaminantType']>('Oil Leak / Drip');
  const [sourceDescription, setSourceDescription] = useState('');
  const [countermeasurePlanned, setCountermeasurePlanned] = useState('');
  const [owner, setOwner] = useState(authUserName || 'Maintenance Team');
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );

  // Escalate Overdue SOC Modal state
  const [escalatingSoc, setEscalatingSoc] = useState<FiveSSocLog | null>(null);
  const [escalateType, setEscalateType] = useState<'CAPA' | 'Kaizen'>('CAPA');
  const [escalatePriority, setEscalatePriority] = useState<
    'Critical' | 'High' | 'Medium' | 'Low'
  >('High');
  const [escalateTitle, setEscalateTitle] = useState('');
  const [escalateAction, setEscalateAction] = useState('');
  const [escalateCostSave, setEscalateCostSave] = useState('0');
  const [escalateNotes, setEscalateNotes] = useState('');

  // Eliminate Verification Modal state
  const [eliminatingSoc, setEliminatingSoc] = useState<FiveSSocLog | null>(null);
  const [eliminateDate, setEliminateDate] = useState(todayIso);
  const [eliminateCountermeasure, setEliminateCountermeasure] = useState('');
  const [eliminateNotes, setEliminateNotes] = useState('');

  const loadGembaData = useCallback(async () => {
    try {
      const [templates, signoffs, lookups] = await Promise.all([
        apiRequest<FiveSGembaTemplateItem[]>('/api/fives/gemba/template'),
        apiRequest<FiveSGembaSignoff[]>('/api/fives/gemba/signoffs?limit=15'),
        apiRequest<{ plants: LookupPlant[]; zones: LookupZone[] }>(
          '/api/masters/lookups'
        ),
      ]);
      setGembaTemplate(templates);
      setGembaSignoffs(signoffs);
      setZones(lookups.zones || []);
      setPlants(lookups.plants || []);
      if (!gembaZoneId && lookups.zones?.length) {
        setGembaZoneId(authUserZoneId || lookups.zones[0].id);
      }
    } catch (err) {
      console.error('Failed to load Gemba 3S data:', err);
    }
  }, [authUserZoneId, gembaZoneId]);

  const loadMissedReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const qs = new URLSearchParams();
      if (reportDate) qs.set('date', reportDate);
      if (reportPlantId) qs.set('plantId', reportPlantId);
      const report = await apiRequest<MissedGembaReport>(
        `/api/fives/gemba/missed-report?${qs.toString()}`
      );
      setMissedReport(report);
    } catch (err) {
      console.error('Failed to load missed Gemba report:', err);
    } finally {
      setLoadingReport(false);
    }
  }, [reportDate, reportPlantId]);

  useEffect(() => {
    loadGembaData();
  }, [loadGembaData]);

  useEffect(() => {
    loadMissedReport();
  }, [loadMissedReport]);

  const toggleGembaTask = (id: string) => {
    setCheckedTasks((prev) => ({ ...prev, [id]: !prev[id] }));
    setGembaMessage(null);
  };

  const completedGembaCount = gembaTemplate.filter(
    (item) => checkedTasks[item.id] === true
  ).length;
  const allGembaChecked =
    gembaTemplate.length > 0 && completedGembaCount === gembaTemplate.length;

  const handleSignOffRoutine = async () => {
    if (!allGembaChecked) {
      setGembaMessage({
        type: 'error',
        text: `Check all ${gembaTemplate.length} daily routine items before signing off (${completedGembaCount}/${gembaTemplate.length} completed).`,
      });
      return;
    }

    setGembaSubmitting(true);
    setGembaMessage(null);
    try {
      const selectedZone = zones.find((z) => z.id === gembaZoneId);
      const created = await apiRequest<FiveSGembaSignoff>(
        '/api/fives/gemba/signoffs',
        {
          method: 'POST',
          body: JSON.stringify({
            signoffDate: gembaDate,
            shift: gembaShift,
            zoneId: gembaZoneId || undefined,
            zoneName: selectedZone?.name || undefined,
            plantId: selectedZone?.plantId || undefined,
            itemsChecked: gembaTemplate.map((tpl) => ({
              templateId: tpl.id,
              task: tpl.task,
              checked: checkedTasks[tpl.id] === true,
            })),
            notes: gembaNotes,
          }),
        }
      );
      setGembaSignoffs((prev) => [created, ...prev]);
      setCheckedTasks({});
      setGembaNotes('');
      setGembaMessage({
        type: 'success',
        text: `Signed off ${created.signoffNo} (${created.zoneName || created.shift}) — awaiting supervisor co-sign.`,
      });
      await loadMissedReport();
    } catch (err: any) {
      setGembaMessage({
        type: 'error',
        text: err.message || 'Failed to save Daily Gemba sign-off',
      });
    } finally {
      setGembaSubmitting(false);
    }
  };

  const handleCosignSignoff = async (signoffId: string) => {
    try {
      const updated = await apiRequest<FiveSGembaSignoff>(
        `/api/fives/gemba/signoffs/${signoffId}/cosign`,
        {
          method: 'POST',
          body: JSON.stringify({
            supervisorNotes: 'Verified on 3S Gemba line walk.',
          }),
        }
      );
      setGembaSignoffs((prev) =>
        prev.map((s) => (s.id === signoffId ? updated : s))
      );
      await loadMissedReport();
    } catch (err: any) {
      window.alert(`Error co-signing Gemba check: ${err.message || 'Failed'}`);
    }
  };

  const handleCreateSocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineOrArea || !sourceDescription) return;
    const selectedZone = zones.find((z) => z.id === socZoneId);
    onAddSocLog({
      dateFound: todayIso,
      plantId: selectedZone?.plantId || undefined,
      zoneId: socZoneId || undefined,
      machineOrArea,
      contaminantType,
      sourceDescription,
      countermeasurePlanned,
      owner,
      targetDate,
      status: 'Open',
    });
    setMachineOrArea('');
    setSourceDescription('');
    setCountermeasurePlanned('');
    setShowAddModal(false);
  };

  const openEscalateModal = (soc: FiveSSocLog, targetType: 'CAPA' | 'Kaizen') => {
    setEscalatingSoc(soc);
    setEscalateType(targetType);
    setEscalatePriority((soc.overdueDays ?? 0) > 7 ? 'Critical' : 'High');
    setEscalateTitle(
      targetType === 'CAPA'
        ? `[Overdue SOC ${soc.socNo || soc.id}] ${soc.contaminantType} at ${soc.machineOrArea}`
        : `3S SOC Elimination: ${soc.contaminantType} at ${soc.machineOrArea}`
    );
    setEscalateAction(
      soc.countermeasurePlanned ||
        'Install engineered splash guard / seal retrofit to eliminate source.'
    );
    setEscalateCostSave('0');
    setEscalateNotes('');
  };

  const handleEscalateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalatingSoc || !onEscalateSocLog) return;
    onEscalateSocLog(escalatingSoc.id, {
      targetType: escalateType,
      priority: escalateType === 'CAPA' ? escalatePriority : undefined,
      title: escalateTitle,
      problemBefore: escalatingSoc.sourceDescription,
      correctiveAction: escalateType === 'CAPA' ? escalateAction : undefined,
      counterMeasureAfter:
        escalateType === 'Kaizen' ? escalateAction : undefined,
      costSave:
        escalateType === 'Kaizen'
          ? Math.max(0, Number(escalateCostSave) || 0)
          : undefined,
      notes: escalateNotes || undefined,
    });
    setEscalatingSoc(null);
  };

  const openEliminateModal = (soc: FiveSSocLog) => {
    setEliminatingSoc(soc);
    setEliminateDate(todayIso);
    setEliminateCountermeasure(soc.countermeasurePlanned || '');
    setEliminateNotes(soc.verificationNotes || '');
  };

  const handleEliminateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eliminatingSoc || !onEliminateSocLog) return;
    onEliminateSocLog(eliminatingSoc.id, {
      eliminatedDate: eliminateDate,
      countermeasurePlanned: eliminateCountermeasure,
      verificationNotes: eliminateNotes,
    });
    setEliminatingSoc(null);
  };

  const openSocsCount = socLogs.filter((s) => s.status === 'Open').length;
  const inProgressSocsCount = socLogs.filter(
    (s) => s.status === 'In Progress'
  ).length;
  const escalatedSocsCount = socLogs.filter(
    (s) => s.status === 'Escalated'
  ).length;
  const overdueSocsCount = socLogs.filter((s) => s.isOverdue).length;
  const eliminatedSocsCount = socLogs.filter(
    (s) => s.status === 'Eliminated'
  ).length;

  const filteredSocLogs = socLogs.filter((soc) => {
    if (socFilter === 'ALL') return true;
    if (socFilter === 'Overdue') return Boolean(soc.isOverdue);
    return soc.status === socFilter;
  });

  const socBadgeClass = (status: FiveSSocLog['status']) => {
    switch (status) {
      case 'Eliminated':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Escalated':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'In Progress':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: 3S DAILY GEMBA ROUTINE CHECKLIST + CO-SIGN */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            <div className="bg-slate-900 px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center space-x-2.5 text-white">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider font-mono">
                    3S Daily Gemba Routine
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium">
                    10-Minute End-of-Shift Verification &amp; Supervisor Co-Sign
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-black font-mono px-2.5 py-1 rounded-full border ${
                  allGembaChecked
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {completedGembaCount} / {gembaTemplate.length}
              </span>
            </div>

            <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[9px] font-black uppercase text-slate-500 font-mono mb-1">
                  Zone
                </label>
                <select
                  value={gembaZoneId}
                  onChange={(e) => setGembaZoneId(e.target.value)}
                  className="w-full text-[11px] font-bold bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-slate-800"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-slate-500 font-mono mb-1">
                  Shift
                </label>
                <select
                  value={gembaShift}
                  onChange={(e) =>
                    setGembaShift(
                      e.target.value as 'Shift 1' | 'Shift 2' | 'Shift 3'
                    )
                  }
                  className="w-full text-[11px] font-bold bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-slate-800"
                >
                  {SHIFTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[9px] font-black uppercase text-slate-500 font-mono mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={gembaDate}
                  onChange={(e) => setGembaDate(e.target.value)}
                  className="w-full text-[11px] font-bold bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-slate-800"
                />
              </div>
            </div>

            <div className="p-5 flex-1 space-y-2.5 bg-slate-50/40">
              {gembaTemplate.map((item) => {
                const isDone = checkedTasks[item.id] === true;
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleGembaTask(item.id)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start space-x-3 ${
                      isDone
                        ? 'bg-emerald-50 border-emerald-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-colors border ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          className={`text-xs font-bold leading-snug ${
                            isDone
                              ? 'text-emerald-950 line-through opacity-80'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.task}
                        </h4>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                          {item.pillar}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <input
                  type="text"
                  value={gembaNotes}
                  onChange={(e) => setGembaNotes(e.target.value)}
                  placeholder="Optional handover notes or abnormalities noticed..."
                  className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {gembaMessage && (
                <div
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center space-x-2 ${
                    gembaMessage.type === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-rose-50 border-rose-300 text-rose-800'
                  }`}
                >
                  {gembaMessage.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{gembaMessage.text}</span>
                </div>
              )}

              <button
                type="button"
                disabled={gembaSubmitting || !allGembaChecked}
                onClick={handleSignOffRoutine}
                className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider font-mono shadow-sm transition-all flex items-center justify-center space-x-2 ${
                  allGembaChecked
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckSquare className="w-4 h-4" />
                <span>
                  {gembaSubmitting
                    ? 'Saving Sign-Off...'
                    : allGembaChecked
                    ? 'Submit Daily Gemba Sign-Off'
                    : `Check All ${gembaTemplate.length} Items to Sign Off`}
                </span>
              </button>
            </div>
          </div>

          {/* RECENT GEMBA SIGN-OFFS & SUPERVISOR CO-SIGN */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UserCheck className="w-4 h-4 text-slate-700" />
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 font-mono">
                  Recent Shift Sign-Offs
                </h4>
              </div>
              <span className="text-[10px] font-mono text-slate-500 font-bold">
                {gembaSignoffs.length} records
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {gembaSignoffs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No Gemba sign-offs logged yet.
                </div>
              ) : (
                gembaSignoffs.map((s) => (
                  <div key={s.id} className="p-3.5 text-xs flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="font-mono font-black text-[11px] text-slate-900">
                          {s.signoffNo}
                        </span>
                        <span
                          className={`text-[10px] font-black font-mono px-2 py-0.5 rounded-full border ${
                            s.status === 'Co-Signed'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {s.status}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {s.signoffDate} · {s.shift}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-slate-700 mt-1 truncate">
                        {s.zoneName || 'Plant Zone'} · By {s.operatorName} ({s.checkedCount}/
                        {s.totalItemsCount})
                      </p>
                      {s.supervisorName && (
                        <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                          Co-signed by {s.supervisorName}
                        </p>
                      )}
                    </div>
                    {s.status === 'Pending Co-Sign' && canVerify && (
                      <button
                        type="button"
                        onClick={() => handleCosignSignoff(s.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-[10px] font-black uppercase font-mono shrink-0 transition-colors"
                      >
                        Co-Sign
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 3S SOURCE OF CONTAMINATION (SOC) & LEAK TRACKER */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 bg-gradient-to-r from-slate-50 to-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center shadow-inner">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Source of Contamination (SOC) Register
                </h3>
                <p className="text-xs text-slate-500">
                  Enforced Lifecycle (Open -&gt; In Progress -&gt; Verified Eliminated) &amp; Overdue Escalation
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-wider font-mono shadow-sm transition-colors flex items-center space-x-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Log New SOC</span>
            </button>
          </div>

          {/* SOC Status Filter Bar */}
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['ALL', `All (${socLogs.length})`],
                  ['Open', `Open (${openSocsCount})`],
                  ['In Progress', `In Progress (${inProgressSocsCount})`],
                  ['Escalated', `Escalated (${escalatedSocsCount})`],
                  ['Overdue', `Overdue (${overdueSocsCount})`],
                  ['Eliminated', `Eliminated (${eliminatedSocsCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSocFilter(key)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                    socFilter === key
                      ? key === 'Overdue'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-900 text-white'
                      : key === 'Overdue' && overdueSocsCount > 0
                      ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* SOC Cards List */}
          <div className="p-5 flex-1 space-y-4 overflow-y-auto max-h-[700px]">
            {filteredSocLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Droplets className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold font-mono uppercase">
                  No contamination sources matching filter.
                </p>
              </div>
            ) : (
              filteredSocLogs.map((soc) => {
                const isElim = soc.status === 'Eliminated';
                return (
                  <div
                    key={soc.id}
                    className={`p-4 rounded-xl border transition-all ${
                      soc.isOverdue
                        ? 'bg-rose-50/40 border-rose-300 shadow-sm'
                        : isElim
                        ? 'bg-slate-50 border-slate-200 opacity-85'
                        : 'bg-white border-amber-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center flex-wrap gap-2">
                        {soc.socNo && (
                          <span className="text-[10px] font-black font-mono px-2 py-0.5 rounded bg-slate-900 text-white">
                            {soc.socNo}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-black uppercase font-mono px-2.5 py-0.5 rounded-full border ${socBadgeClass(
                            soc.status
                          )}`}
                        >
                          {soc.status}
                        </span>
                        {soc.isOverdue && (
                          <span className="text-[10px] font-black uppercase font-mono px-2 py-0.5 rounded-full bg-rose-600 text-white inline-flex items-center space-x-1">
                            <Flame className="w-3 h-3" />
                            <span>OVERDUE +{soc.overdueDays ?? 1}d</span>
                          </span>
                        )}
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                          {soc.contaminantType}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1.5 shrink-0">
                        {soc.status === 'Open' && onStartSocLog && (
                          <button
                            type="button"
                            onClick={() => onStartSocLog(soc.id, {})}
                            className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-black uppercase font-mono inline-flex items-center space-x-1"
                          >
                            <Play className="w-3 h-3" />
                            <span>Start Work</span>
                          </button>
                        )}
                        {(soc.status === 'In Progress' ||
                          soc.status === 'Escalated') &&
                          canVerify &&
                          onEliminateSocLog && (
                            <button
                              type="button"
                              onClick={() => openEliminateModal(soc)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase font-mono inline-flex items-center space-x-1"
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>Verify Eliminated</span>
                            </button>
                          )}
                        {canDelete && !isElim && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete SOC entry for ${soc.machineOrArea}?`
                                )
                              ) {
                                onDeleteSocLog(soc.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                            title="Delete SOC Log"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 mt-2.5">
                      {soc.machineOrArea}
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2.5 text-xs">
                      <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-lg">
                        <span className="block text-[9px] font-black uppercase text-rose-500 font-mono mb-0.5">
                          Leak / Contamination Root Cause
                        </span>
                        <p className="text-slate-700 leading-snug">
                          {soc.sourceDescription}
                        </p>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-lg">
                        <span className="block text-[9px] font-black uppercase text-emerald-600 font-mono mb-0.5">
                          Engineering Countermeasure
                        </span>
                        <p className="text-slate-700 leading-snug">
                          {soc.countermeasurePlanned ||
                            'Temporary containment until root fix.'}
                        </p>
                      </div>
                    </div>

                    {/* Linked CAPA / Kaizen + Overdue Escalation Actions */}
                    {(soc.linkedCapaId ||
                      soc.linkedKaizenId ||
                      (soc.isOverdue && canVerify && onEscalateSocLog)) && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          {soc.linkedCapaId && (
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold inline-flex items-center space-x-1">
                              <ArrowUpRight className="w-3 h-3" />
                              <span>
                                CAPA: {soc.linkedCapaActionNo || soc.linkedCapaId}
                              </span>
                            </span>
                          )}
                          {soc.linkedKaizenId && (
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 font-bold inline-flex items-center space-x-1">
                              <ArrowUpRight className="w-3 h-3" />
                              <span>
                                Kaizen:{' '}
                                {soc.linkedKaizenSrNo || soc.linkedKaizenId}
                              </span>
                            </span>
                          )}
                        </div>

                        {soc.isOverdue &&
                          !isElim &&
                          canVerify &&
                          onEscalateSocLog && (
                            <div className="flex items-center space-x-1.5">
                              {!soc.linkedCapaId && (
                                <button
                                  type="button"
                                  onClick={() => openEscalateModal(soc, 'CAPA')}
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase font-mono"
                                >
                                  Escalate -&gt; CAPA
                                </button>
                              )}
                              {!soc.linkedKaizenId && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEscalateModal(soc, 'Kaizen')
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-black uppercase font-mono"
                                >
                                  Escalate -&gt; Kaizen
                                </button>
                              )}
                            </div>
                          )}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-3 pt-2 border-t border-slate-100">
                      <span>
                        Owner:{' '}
                        <strong className="text-slate-700">{soc.owner}</strong>
                      </span>
                      <span>
                        {soc.eliminatedDate
                          ? `Eliminated: ${soc.eliminatedDate}`
                          : `Found: ${soc.dateFound} | Target: ${soc.targetDate}`}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* MISSED GEMBA REPORT BY ZONE & SHIFT */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider font-mono">
                Missed Daily Gemba Compliance Report (Zone x Shift)
              </h3>
              <p className="text-[11px] text-slate-400">
                Audits missing 3S end-of-shift sign-offs and pending supervisor co-signs across active plant zones
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center space-x-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="bg-transparent text-white font-mono text-xs focus:outline-none"
              />
            </div>
            <select
              value={reportPlantId}
              onChange={(e) => setReportPlantId(e.target.value)}
              className="bg-slate-800 text-white border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold"
            >
              <option value="">All Plants</option>
              {plants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadMissedReport}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs font-bold inline-flex items-center space-x-1 border border-slate-700"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingReport ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setShowMissedReport((v) => !v)}
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-mono text-xs font-bold"
            >
              {showMissedReport ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {showMissedReport && missedReport && (
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] font-black uppercase font-mono text-slate-500">
                  Expected Slots
                </div>
                <div className="text-xl font-black text-slate-900 mt-1">
                  {missedReport.summary.expectedSlots}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] font-black uppercase font-mono text-emerald-700">
                  Submitted
                </div>
                <div className="text-xl font-black text-emerald-900 mt-1">
                  {missedReport.summary.submittedSlots}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <div className="text-[10px] font-black uppercase font-mono text-indigo-700">
                  Co-Signed
                </div>
                <div className="text-xl font-black text-indigo-900 mt-1">
                  {missedReport.summary.cosignedSlots}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-[10px] font-black uppercase font-mono text-rose-700">
                  Missed Slots
                </div>
                <div className="text-xl font-black text-rose-900 mt-1">
                  {missedReport.summary.missedCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 text-white">
                <div className="text-[10px] font-black uppercase font-mono text-slate-400">
                  Compliance %
                </div>
                <div className="text-xl font-black text-emerald-400 mt-1">
                  {missedReport.summary.compliancePct}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* By Shift Summary */}
              <div className="lg:col-span-4 space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono">
                  Breakdown By Shift
                </h4>
                {missedReport.byShift.map((sh) => (
                  <div
                    key={sh.shift}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">
                        {sh.shift}
                      </span>
                      <span
                        className={`text-[11px] font-black font-mono px-2 py-0.5 rounded-full ${
                          sh.missedSlots === 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {sh.compliancePct}% · {sh.missedSlots} missed
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 font-mono">
                      Submitted {sh.submittedSlots}/{sh.expectedSlots} · Co-Signed{' '}
                      {sh.cosignedSlots}
                    </p>
                  </div>
                ))}
              </div>

              {/* By Zone Table */}
              <div className="lg:col-span-8">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono mb-2.5">
                  Compliance &amp; Missed Shifts By Zone
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-mono text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Zone</th>
                        <th className="px-3 py-2">Submitted</th>
                        <th className="px-3 py-2">Co-Signed</th>
                        <th className="px-3 py-2">Missed Shifts</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {missedReport.byZone.map((z) => (
                        <tr key={z.zoneId} className="hover:bg-slate-50/60">
                          <td className="px-3 py-2 font-bold text-slate-800">
                            <div className="flex items-center space-x-1.5">
                              <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{z.zoneName}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono">
                            {z.submittedSlots}/{z.expectedSlots}
                          </td>
                          <td className="px-3 py-2 font-mono text-indigo-700 font-bold">
                            {z.cosignedSlots}
                          </td>
                          <td className="px-3 py-2">
                            {z.missedShifts.length === 0 ? (
                              <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                Complete
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {z.missedShifts.map((ms) => (
                                  <span
                                    key={ms}
                                    className="text-[10px] font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded"
                                  >
                                    {ms}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-black">
                            <span
                              className={
                                z.compliancePct === 100
                                  ? 'text-emerald-700'
                                  : 'text-rose-600'
                              }
                            >
                              {z.compliancePct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ADD NEW SOC MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="bg-emerald-900 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center space-x-2">
                <Droplets className="w-5 h-5 text-emerald-300" />
                <h3 className="text-sm font-black uppercase tracking-wider font-mono">
                  Log Source of Contamination (SOC)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-emerald-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSocSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Machine / Station Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={machineOrArea}
                    onChange={(e) => setMachineOrArea(e.target.value)}
                    placeholder="e.g. CNC Milling #4"
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Plant Zone
                  </label>
                  <select
                    value={socZoneId}
                    onChange={(e) => setSocZoneId(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="">Auto-detect / Unassigned</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Contaminant Type
                </label>
                <select
                  value={contaminantType}
                  onChange={(e) => setContaminantType(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Oil Leak / Drip">Oil Leak / Drip</option>
                  <option value="Coolant Mist">Coolant Mist</option>
                  <option value="Metal Chips / Swarf">Metal Chips / Swarf</option>
                  <option value="Dust / Powder">Dust / Powder</option>
                  <option value="Water / Condensate">Water / Condensate</option>
                  <option value="Pneumatic Exhaust">Pneumatic Exhaust</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Root Cause &amp; Leak Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={sourceDescription}
                  onChange={(e) => setSourceDescription(e.target.value)}
                  placeholder="Where is the fluid/chip escaping from?"
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Permanent Countermeasure Planned
                </label>
                <textarea
                  rows={2}
                  value={countermeasurePlanned}
                  onChange={(e) => setCountermeasurePlanned(e.target.value)}
                  placeholder="e.g. Fabricate stainless splash tray..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Responsible Owner
                  </label>
                  <input
                    type="text"
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider font-mono shadow-md shadow-emerald-600/30"
                >
                  Register SOC
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ESCALATE OVERDUE SOC TO CAPA / KAIZEN MODAL */}
      {escalatingSoc && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="bg-rose-900 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center space-x-2">
                <Flame className="w-5 h-5 text-amber-300" />
                <h3 className="text-sm font-black uppercase tracking-wider font-mono">
                  Escalate Overdue SOC ({escalatingSoc.socNo || escalatingSoc.id})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEscalatingSoc(null)}
                className="p-1 rounded-lg text-rose-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEscalateSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Escalation Target
                  </label>
                  <select
                    value={escalateType}
                    onChange={(e) =>
                      setEscalateType(e.target.value as 'CAPA' | 'Kaizen')
                    }
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                  >
                    {!escalatingSoc.linkedCapaId && (
                      <option value="CAPA">Spawn 3S CAPA Action</option>
                    )}
                    {!escalatingSoc.linkedKaizenId && (
                      <option value="Kaizen">Spawn Engineering Kaizen</option>
                    )}
                  </select>
                </div>

                {escalateType === 'CAPA' ? (
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                      CAPA Priority
                    </label>
                    <select
                      value={escalatePriority}
                      onChange={(e) =>
                        setEscalatePriority(
                          e.target.value as 'Critical' | 'High' | 'Medium' | 'Low'
                        )
                      }
                      className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                    >
                      <option value="Critical">Critical (2d SLA)</option>
                      <option value="High">High (7d SLA)</option>
                      <option value="Medium">Medium (14d SLA)</option>
                      <option value="Low">Low (30d SLA)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                      Estimated Annual Saving (INR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={escalateCostSave}
                      onChange={(e) => setEscalateCostSave(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Title / Finding Summary
                </label>
                <input
                  type="text"
                  required
                  value={escalateTitle}
                  onChange={(e) => setEscalateTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  {escalateType === 'CAPA'
                    ? 'Required Corrective Action'
                    : 'Proposed Engineering Countermeasure'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={escalateAction}
                  onChange={(e) => setEscalateAction(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Escalation Notes
                </label>
                <input
                  type="text"
                  value={escalateNotes}
                  onChange={(e) => setEscalateNotes(e.target.value)}
                  placeholder="Optional reason or review comment..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setEscalatingSoc(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider font-mono"
                >
                  Escalate Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERIFY ELIMINATION MODAL */}
      {eliminatingSoc && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in">
            <div className="bg-emerald-900 px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-300" />
                <h3 className="text-sm font-black uppercase tracking-wider font-mono">
                  Verify SOC Elimination ({eliminatingSoc.socNo || eliminatingSoc.id})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEliminatingSoc(null)}
                className="p-1 rounded-lg text-emerald-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEliminateSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Elimination Date
                </label>
                <input
                  type="date"
                  required
                  value={eliminateDate}
                  onChange={(e) => setEliminateDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Implemented Countermeasure *
                </label>
                <textarea
                  rows={2}
                  value={eliminateCountermeasure}
                  onChange={(e) => setEliminateCountermeasure(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Supervisor Verification Notes *
                </label>
                <textarea
                  rows={2}
                  required
                  value={eliminateNotes}
                  onChange={(e) => setEliminateNotes(e.target.value)}
                  placeholder="Confirm zero leak recurrence across run cycle..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setEliminatingSoc(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider font-mono"
                >
                  Confirm Eliminated
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
