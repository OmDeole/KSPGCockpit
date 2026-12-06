import React, { useState } from 'react';
import {
  CheckSquare,
  Plus,
  CheckCircle,
  Clock,
  AlertTriangle,
  Play,
  Lightbulb,
  Trash2,
  Camera,
  X,
  History,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { FiveSActionAuditLog, FiveSActionItem, Kaizen } from '../../types';
import { apiRequest } from '../../api/client';

interface FiveSCapaTrackerProps {
  actionItems: FiveSActionItem[];
  onAddActionItem: (item: Partial<FiveSActionItem>) => void;
  onUpdateActionItem: (id: string, item: Partial<FiveSActionItem>) => void;
  onStartActionItem?: (
    id: string,
    payload?: {
      rootCause?: string;
      correctiveAction?: string;
      assignedTo?: string;
      targetDate?: string;
      notes?: string;
    }
  ) => void;
  onVerifyActionItem?: (
    id: string,
    payload: {
      completedDate: string;
      photoAfter: string;
      correctiveAction?: string;
      verificationNotes?: string;
    }
  ) => void;
  onConvertActionToKaizen?: (
    id: string,
    payload: { title?: string; area?: string; costSave?: number }
  ) => void;
  onDeleteActionItem: (id: string) => void;
  onAddKaizen?: (kaizen: Partial<Kaizen>) => void;
  authUserRole?: string;
}

const VERIFIER_ROLE_SET = new Set([
  'Auditor',
  'Area Leader',
  '5S Champion',
  'Plant Head',
]);

export default function FiveSCapaTracker({
  actionItems,
  onAddActionItem,
  onUpdateActionItem,
  onStartActionItem,
  onVerifyActionItem,
  onConvertActionToKaizen,
  onDeleteActionItem,
  onAddKaizen,
  authUserRole,
}: FiveSCapaTrackerProps) {
  const [pillarFilter, setPillarFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [overdueFilter, setOverdueFilter] = useState<'ALL' | 'OVERDUE' | 'ON_TRACK'>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [convertModalItem, setConvertModalItem] = useState<FiveSActionItem | null>(null);

  // Start Work modal state (Open -> In Progress)
  const [startModalItem, setStartModalItem] = useState<FiveSActionItem | null>(null);
  const [startRootCause, setStartRootCause] = useState('');
  const [startCorrectiveAction, setStartCorrectiveAction] = useState('');
  const [startNotes, setStartNotes] = useState('');

  // Verify & Close modal state (In Progress -> Verified Closed)
  const [verifyModalItem, setVerifyModalItem] = useState<FiveSActionItem | null>(null);
  const [verifyCompletedDate, setVerifyCompletedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [verifyPhotoAfter, setVerifyPhotoAfter] = useState('');
  const [verifyCorrectiveAction, setVerifyCorrectiveAction] = useState('');
  const [verifyNotes, setVerifyNotes] = useState('');

  // Audit Trail Drawer / Modal state
  const [historyModalItem, setHistoryModalItem] = useState<FiveSActionItem | null>(null);
  const [historyLogs, setHistoryLogs] = useState<FiveSActionAuditLog[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Create form states
  const [pillar, setPillar] = useState<'1S' | '2S' | '3S' | '4S' | '5S'>('1S');
  const [findingDescription, setFindingDescription] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [area, setArea] = useState('Assembly Line A (Pune)');
  const [assignedTo, setAssignedTo] = useState('Amit Mehta (Kaizen Lead)');
  const [priority, setPriority] = useState<'Critical' | 'High' | 'Medium' | 'Low'>('High');
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );

  // Kaizen conversion form state
  const [kaizenTitle, setKaizenTitle] = useState('');
  const [kaizenArea, setKaizenArea] = useState('');
  const [costSaveEst, setCostSaveEst] = useState('50000');

  const todayIso = new Date().toISOString().split('T')[0];
  const computeIsOverdue = (a: FiveSActionItem) => {
    if (typeof a.isOverdue === 'boolean') return a.isOverdue;
    return a.status !== 'Verified Closed' && Boolean(a.targetDate) && a.targetDate < todayIso;
  };

  const openCount = actionItems.filter((a) => a.status === 'Open').length;
  const inProgressCount = actionItems.filter((a) => a.status === 'In Progress').length;
  const closedCount = actionItems.filter((a) => a.status === 'Verified Closed').length;
  const overdueCount = actionItems.filter((a) => computeIsOverdue(a)).length;

  const canVerify = !authUserRole || VERIFIER_ROLE_SET.has(authUserRole);
  const canDelete = !authUserRole || authUserRole === '5S Champion' || authUserRole === 'Plant Head';

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!findingDescription.trim()) return;

    onAddActionItem({
      pillar,
      findingDescription,
      rootCause,
      correctiveAction,
      area,
      assignedTo,
      priority,
      targetDate,
      status: 'Open',
    });

    setShowAddModal(false);
    setFindingDescription('');
    setRootCause('');
    setCorrectiveAction('');
  };

  const handleOpenStartModal = (item: FiveSActionItem) => {
    setStartModalItem(item);
    setStartRootCause(item.rootCause || '');
    setStartCorrectiveAction(item.correctiveAction || '');
    setStartNotes('');
  };

  const handleConfirmStartWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startModalItem) return;
    if (onStartActionItem) {
      onStartActionItem(startModalItem.id, {
        rootCause: startRootCause,
        correctiveAction: startCorrectiveAction,
        notes: startNotes || 'Countermeasure execution started',
      });
    } else {
      onUpdateActionItem(startModalItem.id, {
        status: 'In Progress',
        rootCause: startRootCause,
        correctiveAction: startCorrectiveAction,
      });
    }
    setStartModalItem(null);
  };

  const handleOpenVerifyModal = (item: FiveSActionItem) => {
    setVerifyModalItem(item);
    setVerifyCompletedDate(new Date().toISOString().split('T')[0]);
    setVerifyPhotoAfter(item.photoAfter || '');
    setVerifyCorrectiveAction(item.correctiveAction || '');
    setVerifyNotes('');
  };

  const handleAfterPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setVerifyPhotoAfter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmVerifyClose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyModalItem) return;
    if (!verifyCompletedDate.trim() || !verifyPhotoAfter.trim()) {
      window.alert('Both a completion date and an "After" photo are required to verify & close a CAPA.');
      return;
    }

    if (onVerifyActionItem) {
      onVerifyActionItem(verifyModalItem.id, {
        completedDate: verifyCompletedDate,
        photoAfter: verifyPhotoAfter,
        correctiveAction: verifyCorrectiveAction,
        verificationNotes: verifyNotes || 'Verified closed after Gemba inspection',
      });
    } else {
      onUpdateActionItem(verifyModalItem.id, {
        status: 'Verified Closed',
        completedDate: verifyCompletedDate,
        photoAfter: verifyPhotoAfter,
        correctiveAction: verifyCorrectiveAction,
      });
    }
    setVerifyModalItem(null);
  };

  const handleOpenHistoryModal = async (item: FiveSActionItem) => {
    setHistoryModalItem(item);
    setHistoryLoading(true);
    setHistoryError(null);
    setHistoryLogs([]);
    try {
      const logs = await apiRequest<FiveSActionAuditLog[]>(
        `/api/fives/actions/${item.id}/audit-trail`
      );
      setHistoryLogs(logs);
    } catch (err: any) {
      setHistoryError(err?.message || 'Failed to load CAPA audit trail');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenKaizenModal = (item: FiveSActionItem) => {
    setConvertModalItem(item);
    setKaizenTitle(`5S Kaizen: Fix ${item.pillar} Abnormality at ${item.area}`);
    setKaizenArea(item.area);
  };

  const handleConfirmKaizenConversion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertModalItem) return;

    if (onConvertActionToKaizen) {
      onConvertActionToKaizen(convertModalItem.id, {
        title: kaizenTitle,
        area: kaizenArea,
        costSave: Number(costSaveEst) || 0,
      });
    } else if (onAddKaizen) {
      onAddKaizen({
        title: kaizenTitle,
        problemBefore: convertModalItem.findingDescription,
        counterMeasureAfter: convertModalItem.correctiveAction,
        area: kaizenArea,
        costSave: Number(costSaveEst) || 0,
      });
    }
    setConvertModalItem(null);
  };

  const filteredItems = actionItems.filter((a) => {
    const matchesPillar = pillarFilter === 'ALL' || a.pillar === pillarFilter;
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
    const isOver = computeIsOverdue(a);
    const matchesOverdue =
      overdueFilter === 'ALL' ||
      (overdueFilter === 'OVERDUE' && isOver) ||
      (overdueFilter === 'ON_TRACK' && !isOver);
    return matchesPillar && matchesStatus && matchesOverdue;
  });

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="block text-[10px] font-black uppercase text-rose-600 font-mono tracking-wider">
            OPEN ABNORMALITIES
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-rose-700 font-mono">{openCount}</span>
            <span className="text-xs text-slate-400">pending start</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="block text-[10px] font-black uppercase text-amber-600 font-mono tracking-wider">
            IN PROGRESS (WIP)
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-amber-600 font-mono">{inProgressCount}</span>
            <span className="text-xs text-slate-400">awaiting verification</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <span className="block text-[10px] font-black uppercase text-emerald-600 font-mono tracking-wider">
            VERIFIED CLOSED (CAPA)
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-emerald-600 font-mono">{closedCount}</span>
            <span className="text-xs text-emerald-500 font-bold">photo-verified</span>
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border ${
            overdueCount > 0 ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'
          }`}
        >
          <span className="block text-[10px] font-black uppercase text-rose-600 font-mono tracking-wider">
            OVERDUE SLA BREACHES
          </span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-black text-rose-800 font-mono">{overdueCount}</span>
            <span className="text-xs text-rose-500 font-bold">past due date</span>
          </div>
        </div>
      </div>

      {/* Main Actions Register */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        {/* Header Toolbar */}
        <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-50/50">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              🛠️ 5S Non-Conformity &amp; Corrective Action (CAPA) Workflow
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enforced Open → In Progress → Verified Closed lifecycle with priority SLA tracking, after-photo closure proof, and full audit trail.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider font-mono flex items-center space-x-2 shadow-lg shadow-blue-600/30 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Log 5S Finding / CAPA</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 bg-white border-b border-slate-100 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center space-x-2">
            <span className="text-slate-400 font-mono text-[10px] uppercase font-bold">Pillar:</span>
            <select
              value={pillarFilter}
              onChange={(e) => setPillarFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Pillars (1S to 5S)</option>
              <option value="1S">1S - Sort (Seiri)</option>
              <option value="2S">2S - Set In Order (Seiton)</option>
              <option value="3S">3S - Shine (Seiso)</option>
              <option value="4S">4S - Standardize (Seiketsu)</option>
              <option value="5S">5S - Sustain (Shitsuke)</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-400 font-mono text-[10px] uppercase font-bold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Verified Closed">Verified Closed</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-400 font-mono text-[10px] uppercase font-bold">SLA:</span>
            <select
              value={overdueFilter}
              onChange={(e) => setOverdueFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="ALL">All SLA States</option>
              <option value="OVERDUE">Overdue Only</option>
              <option value="ON_TRACK">On Track / Closed</option>
            </select>
          </div>
        </div>

        {/* Action Items List */}
        <div className="divide-y divide-slate-100">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-mono text-xs">
              No 5S CAPA action items match the selected filter.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isOver = computeIsOverdue(item);
              const pillarBadgeColor =
                item.pillar === '1S'
                  ? 'bg-rose-100 text-rose-700 border-rose-200'
                  : item.pillar === '2S'
                  ? 'bg-amber-100 text-amber-700 border-amber-200'
                  : item.pillar === '3S'
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  : item.pillar === '4S'
                  ? 'bg-blue-100 text-blue-700 border-blue-200'
                  : 'bg-violet-100 text-violet-700 border-violet-200';

              return (
                <div key={item.id} className="p-5 hover:bg-slate-50/60 transition space-y-3">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.actionNo && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black font-mono bg-slate-100 text-slate-700 border border-slate-200">
                            {item.actionNo}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono border ${pillarBadgeColor}`}
                        >
                          {item.pillar}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono uppercase ${
                            item.priority === 'Critical'
                              ? 'bg-rose-100 text-rose-700'
                              : item.priority === 'High'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.priority} ({item.slaDueDays ?? (item.priority === 'Critical' ? 2 : item.priority === 'High' ? 7 : item.priority === 'Medium' ? 14 : 30)}d SLA)
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          📅 Target: {item.targetDate}
                        </span>

                        {isOver && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-black font-mono bg-rose-600 text-white">
                            <AlertTriangle className="w-3 h-3" />
                            <span>
                              OVERDUE{item.overdueDays ? ` (${item.overdueDays}d)` : ''}
                            </span>
                          </span>
                        )}

                        {!isOver && item.slaStatus === 'Due Soon' && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-black font-mono bg-amber-100 text-amber-800 border border-amber-300">
                            <Clock className="w-3 h-3" />
                            <span>Due Soon</span>
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs font-black text-slate-800 leading-snug">
                        {item.findingDescription}
                      </h4>

                      {item.rootCause && (
                        <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-200/60 font-sans">
                          <strong className="text-slate-700 font-mono text-[10px] uppercase">
                            Root Cause:{' '}
                          </strong>
                          {item.rootCause}
                        </p>
                      )}

                      <div className="text-xs text-blue-900 bg-blue-50/70 p-2 rounded-xl border border-blue-200/60 font-sans">
                        <strong className="text-blue-800 font-mono text-[10px] uppercase">
                          Corrective Action:{' '}
                        </strong>
                        {item.correctiveAction || 'Pending execution'}
                      </div>

                      {item.status === 'Verified Closed' && (
                        <div className="flex flex-wrap items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-2 text-[11px] text-emerald-900">
                          <span>
                            <strong className="font-mono uppercase text-[10px]">
                              Closed:
                            </strong>{' '}
                            {item.completedDate}
                          </span>
                          {item.verifiedBy && (
                            <span>
                              <strong className="font-mono uppercase text-[10px]">
                                Verified By:
                              </strong>{' '}
                              {item.verifiedBy}
                            </span>
                          )}
                          {item.verificationNotes && (
                            <span className="text-emerald-700">· {item.verificationNotes}</span>
                          )}
                          {item.photoAfter && (
                            <a
                              href={item.photoAfter}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center space-x-1 text-emerald-700 underline font-mono font-bold"
                            >
                              <Camera className="w-3 h-3" />
                              <span>View After Proof</span>
                            </a>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-slate-400 pt-1">
                        <span>📍 {item.area}</span>
                        <span>👤 Owner: {item.assignedTo}</span>
                        {item.linkedKaizenId && (
                          <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            ⭐ Linked Kaizen: {item.linkedKaizenSrNo || item.linkedKaizenId}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Workflow Step Controls & Kaizen / Audit Trail Actions */}
                    <div className="shrink-0 flex flex-col items-end space-y-2">
                      <span
                        className={`text-xs font-black font-mono px-3 py-1 rounded-xl border ${
                          item.status === 'Verified Closed'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : item.status === 'In Progress'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-rose-50 text-rose-800 border-rose-300'
                        }`}
                      >
                        {item.status === 'Verified Closed' ? (
                          <span className="inline-flex items-center space-x-1">
                            <Lock className="w-3 h-3" />
                            <span>Verified Closed</span>
                          </span>
                        ) : (
                          item.status
                        )}
                      </span>

                      {item.status === 'Open' && (
                        <button
                          type="button"
                          onClick={() => handleOpenStartModal(item)}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px] font-mono px-3 py-1.5 rounded-xl flex items-center space-x-1.5 shadow transition"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Start Work</span>
                        </button>
                      )}

                      {item.status === 'In Progress' && (
                        <button
                          type="button"
                          disabled={!canVerify}
                          onClick={() => canVerify && handleOpenVerifyModal(item)}
                          title={
                            canVerify
                              ? 'Verify closure with completion date and after photo'
                              : 'Only Auditor, Area Leader, 5S Champion, or Plant Head can verify closure'
                          }
                          className={`font-black text-[11px] font-mono px-3 py-1.5 rounded-xl flex items-center space-x-1.5 shadow transition ${
                            canVerify
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verify &amp; Close</span>
                        </button>
                      )}

                      {!item.linkedKaizenId && (onConvertActionToKaizen || onAddKaizen) && (
                        <button
                          type="button"
                          onClick={() => handleOpenKaizenModal(item)}
                          className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[11px] font-mono px-3 py-1.5 rounded-xl flex items-center space-x-1.5 shadow transition"
                        >
                          <Lightbulb className="w-3.5 h-3.5 fill-slate-950" />
                          <span>Convert to Kaizen</span>
                        </button>
                      )}

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenHistoryModal(item)}
                          className="text-[10px] font-mono font-bold text-slate-500 hover:text-blue-600 flex items-center space-x-1 transition"
                        >
                          <History className="w-3 h-3" />
                          <span>Audit Trail</span>
                        </button>

                        {canDelete && item.status !== 'Verified Closed' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete CAPA ${item.actionNo || item.id}?`)) {
                                onDeleteActionItem(item.id);
                              }
                            }}
                            className="text-[10px] text-slate-400 hover:text-rose-600 font-mono flex items-center space-x-0.5 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Start Work Modal (Open -> In Progress) */}
      {startModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-blue-600 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Play className="w-5 h-5" />
                <h3 className="text-sm font-black uppercase tracking-tight font-mono">
                  Start CAPA Execution ({startModalItem.actionNo || startModalItem.id})
                </h3>
              </div>
              <button onClick={() => setStartModalItem(null)} className="p-1 text-blue-100 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmStartWork} className="p-6 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700 font-semibold">
                {startModalItem.findingDescription}
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Root Cause Analysis
                </label>
                <input
                  type="text"
                  value={startRootCause}
                  onChange={(e) => setStartRootCause(e.target.value)}
                  placeholder="Identify root cause..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Corrective Action Plan
                </label>
                <textarea
                  rows={2}
                  value={startCorrectiveAction}
                  onChange={(e) => setStartCorrectiveAction(e.target.value)}
                  placeholder="Permanent countermeasure..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Audit Trail Note
                </label>
                <input
                  type="text"
                  value={startNotes}
                  onChange={(e) => setStartNotes(e.target.value)}
                  placeholder="Countermeasure work started..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setStartModalItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase font-mono"
                >
                  Move to In Progress
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify & Close Modal (In Progress -> Verified Closed; requires completion date + after photo) */}
      {verifyModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5" />
                <h3 className="text-sm font-black uppercase tracking-tight font-mono">
                  Verify &amp; Close CAPA ({verifyModalItem.actionNo || verifyModalItem.id})
                </h3>
              </div>
              <button onClick={() => setVerifyModalItem(null)} className="p-1 text-emerald-100 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmVerifyClose} className="p-6 space-y-4 text-xs">
              <p className="text-slate-600">
                Verification is final. Provide the completion date and upload an &ldquo;After&rdquo; photo proving the 5S standard is restored.
              </p>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Completion Date *
                </label>
                <input
                  type="date"
                  required
                  value={verifyCompletedDate}
                  onChange={(e) => setVerifyCompletedDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  After Photo Proof *
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAfterPhotoUpload}
                  className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-bold"
                />
                {verifyPhotoAfter && (
                  <img
                    src={verifyPhotoAfter}
                    alt="After proof preview"
                    className="mt-2 h-28 rounded-xl border border-slate-200 object-cover"
                  />
                )}
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Implemented Corrective Action
                </label>
                <textarea
                  rows={2}
                  value={verifyCorrectiveAction}
                  onChange={(e) => setVerifyCorrectiveAction(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Verifier Sign-Off Notes
                </label>
                <input
                  type="text"
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Verified on shopfloor Gemba check"
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setVerifyModalItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase font-mono flex items-center space-x-1.5"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Verify &amp; Close</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Audit Trail Modal */}
      {historyModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl max-h-[85vh] flex flex-col rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2">
                <History className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-black uppercase tracking-tight font-mono">
                  CAPA Audit Trail · {historyModalItem.actionNo || historyModalItem.id}
                </h3>
              </div>
              <button onClick={() => setHistoryModalItem(null)} className="p-1 text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 text-xs">
              {historyLoading ? (
                <div className="text-center py-6 text-slate-400 font-mono">
                  Loading immutable audit history...
                </div>
              ) : historyError ? (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-mono">
                  {historyError}
                </div>
              ) : historyLogs.length === 0 ? (
                <div className="text-center py-6 text-slate-400 font-mono">
                  No audit trail events recorded yet.
                </div>
              ) : (
                historyLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md font-mono font-black text-[10px] bg-blue-100 text-blue-800 uppercase">
                        {log.eventType}
                        {log.fromStatus || log.toStatus
                          ? ` · ${log.fromStatus || 'New'} -> ${log.toStatus || ''}`
                          : ''}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(log.changedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-800">
                      {log.changedBy}{' '}
                      <span className="text-slate-500 font-mono">({log.changedByRole})</span>
                    </div>
                    {log.notes && <p className="text-slate-600">{log.notes}</p>}
                    {log.changes && Object.keys(log.changes).length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-xl p-2 font-mono text-[10px] text-slate-600 space-y-0.5">
                        {(
                          Object.entries(log.changes) as Array<
                            [string, { from: unknown; to: unknown }]
                          >
                        ).map(([field, diff]) => (
                          <div key={field}>
                            <strong>{field}:</strong>{' '}
                            <span className="text-rose-600">{JSON.stringify(diff.from)}</span> →{' '}
                            <span className="text-emerald-700">{JSON.stringify(diff.to)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Convert to Kaizen Modal */}
      {convertModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-amber-500 text-slate-950 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Lightbulb className="w-5 h-5 fill-slate-950" />
                <h3 className="text-sm font-black uppercase tracking-tight font-mono">
                  Convert 5S CAPA to Real Kaizen Sheet
                </h3>
              </div>
              <button
                onClick={() => setConvertModalItem(null)}
                className="p-1 rounded-lg text-slate-800 hover:text-slate-950"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmKaizenConversion} className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 text-xs">
                Creates a real Kaizen record in PostgreSQL and stores its persistent Kaizen ID on this CAPA.
              </p>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Kaizen Title
                </label>
                <input
                  type="text"
                  required
                  value={kaizenTitle}
                  onChange={(e) => setKaizenTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Shopfloor Area
                </label>
                <input
                  type="text"
                  required
                  value={kaizenArea}
                  onChange={(e) => setKaizenArea(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Estimated Cost / Downtime Savings (₹ INR)
                </label>
                <input
                  type="number"
                  value={costSaveEst}
                  onChange={(e) => setCostSaveEst(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setConvertModalItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black uppercase tracking-wider font-mono shadow-md shadow-amber-500/30"
                >
                  Generate Kaizen Sheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Add Action Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
            <div className="px-6 py-4 bg-blue-600 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CheckSquare className="w-5 h-5 text-white" />
                <h3 className="text-sm font-black uppercase tracking-tight font-mono">
                  Log 5S Corrective Action (CAPA)
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-blue-200 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    5S Pillar
                  </label>
                  <select
                    value={pillar}
                    onChange={(e) => setPillar(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="1S">1S - Sort (Seiri)</option>
                    <option value="2S">2S - Set In Order (Seiton)</option>
                    <option value="3S">3S - Shine (Seiso)</option>
                    <option value="4S">4S - Standardize (Seiketsu)</option>
                    <option value="5S">5S - Sustain (Shitsuke)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Priority Level (Auto-SLA)
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => {
                      const nextPriority = e.target.value as any;
                      setPriority(nextPriority);
                      const days =
                        nextPriority === 'Critical'
                          ? 2
                          : nextPriority === 'High'
                          ? 7
                          : nextPriority === 'Medium'
                          ? 14
                          : 30;
                      setTargetDate(
                        new Date(Date.now() + days * 86400000).toISOString().split('T')[0]
                      );
                    }}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Critical">Critical (2d SLA)</option>
                    <option value="High">High Priority (7d SLA)</option>
                    <option value="Medium">Medium Priority (14d SLA)</option>
                    <option value="Low">Low Priority (30d SLA)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Non-Conformity / Finding Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={findingDescription}
                  onChange={(e) => setFindingDescription(e.target.value)}
                  placeholder="Describe exact physical gap observed on shop floor..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Root Cause
                </label>
                <input
                  type="text"
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="Why did this abnormality occur?"
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                  Planned Corrective Action
                </label>
                <textarea
                  rows={2}
                  value={correctiveAction}
                  onChange={(e) => setCorrectiveAction(e.target.value)}
                  placeholder="Exact permanent countermeasure to standardize..."
                  className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Shopfloor Area
                  </label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 font-mono mb-1">
                    Assigned Owner
                  </label>
                  <input
                    type="text"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider font-mono shadow-md shadow-blue-600/30"
                >
                  Save CAPA Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
