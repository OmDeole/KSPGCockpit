import React, { useState, useMemo } from 'react';
import { SafetyObservation, NearMissReport, AccidentReport, SafetyIncident } from '../../types';
import { Target, CheckCircle, Crosshair, Zap } from 'lucide-react';
import {
  RiskMatrixResult,
  computeTargetDateString,
  evaluateRiskCell,
} from './riskMatrixData';
import { RiskMatrixGrid } from './RiskMatrixGrid';

export type { RiskMatrixResult };

interface RiskAssessmentMatrixProps {
  observations?: SafetyObservation[];
  nearMisses?: NearMissReport[];
  accidents?: AccidentReport[];
  incidents?: SafetyIncident[];
  onUpdateObservation?: (id: string, data: Partial<SafetyObservation>) => Promise<void> | void;
  onUpdateNearMiss?: (id: string, data: Partial<NearMissReport>) => Promise<void> | void;
  onUpdateAccident?: (id: string, data: Partial<AccidentReport>) => Promise<void> | void;
  onUpdateIncident?: (id: string, data: Partial<SafetyIncident>) => Promise<void> | void;
  /** Compact mode for embedding inside Coordinator Assessment or Raise Modals */
  compact?: boolean;
  initialLikelihood?: number;
  initialSeverity?: number;
  onSelectPriority?: (result: RiskMatrixResult) => void;
  isCoordinatorRole?: boolean;
}

interface UnifiedAssessableItem {
  uid: string;
  rawId: string;
  source: 'observation' | 'nearmiss' | 'accident' | 'incident';
  code: string;
  title: string;
  location: string;
  date: string;
  currentPriorityLabel: string;
  inferredLikelihood: number;
  inferredSeverity: number;
}

export default function RiskAssessmentMatrix({
  observations = [],
  nearMisses = [],
  accidents = [],
  incidents = [],
  onUpdateObservation,
  onUpdateNearMiss,
  onUpdateAccident,
  onUpdateIncident,
  compact = false,
  initialLikelihood = 4,
  initialSeverity = 4,
  onSelectPriority,
  isCoordinatorRole = false
}: RiskAssessmentMatrixProps) {
  const [selectedLikelihood, setSelectedLikelihood] = useState<number>(initialLikelihood);
  const [selectedSeverity, setSelectedSeverity] = useState<number>(initialSeverity);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'observation' | 'nearmiss' | 'accident'>('all');
  const [selectedRecordUid, setSelectedRecordUid] = useState<string>('');
  const [autoAssignOnClick, setAutoAssignOnClick] = useState<boolean>(true);
  const [lastAssignedBanner, setLastAssignedBanner] = useState<string | null>(null);
  const [localPriorityOverrides, setLocalPriorityOverrides] = useState<Record<string, RiskMatrixResult>>({});

  // Build unified list of safety items that can be prioritized
  const assessableItems = useMemo<UnifiedAssessableItem[]>(() => {
    const list: UnifiedAssessableItem[] = [];

    observations.forEach(obs => {
      const cat = obs.category;
      const infL = cat === 'A' ? 4 : cat === 'B' ? 3 : 2;
      const infS = cat === 'A' ? 4 : cat === 'B' ? 3 : 2;
      list.push({
        uid: `obs-${obs.id}`,
        rawId: obs.id,
        source: 'observation',
        code: `OBS #${obs.srNo}`,
        title: obs.beforeCondition,
        location: `${obs.minifactory} · ${obs.station}`,
        date: obs.date,
        currentPriorityLabel: cat
          ? `Category ${cat} (${cat === 'A' ? 'P1 Critical' : cat === 'B' ? 'P2 High' : 'P3 Medium'})`
          : 'Unassigned (Pending Coordinator)',
        inferredLikelihood: infL,
        inferredSeverity: infS
      });
    });

    nearMisses.forEach(nm => {
      list.push({
        uid: `nm-${nm.id}`,
        rawId: nm.id,
        source: 'nearmiss',
        code: `NM #${nm.srNo}`,
        title: nm.briefDescription,
        location: `${nm.deptPlant} · ${nm.exactLocation}`,
        date: nm.incidentDate,
        currentPriorityLabel: nm.status === 'Closed' ? 'P3 Medium (Closed)' : 'P2 High (Active Investigation)',
        inferredLikelihood: 3,
        inferredSeverity: 3
      });
    });

    accidents.forEach(acc => {
      const hasLti = (acc.mandaysLost || 0) > 0;
      list.push({
        uid: `acc-${acc.id}`,
        rawId: acc.id,
        source: 'accident',
        code: acc.recordNo || 'ACC',
        title: `${acc.briefDescription} (${acc.natureOfInjury})`,
        location: `${acc.division} · ${acc.department}`,
        date: acc.accidentDate,
        currentPriorityLabel: hasLti ? 'P1 Critical (Category A · LTI)' : 'P2 High (Category B · Medical)',
        inferredLikelihood: hasLti ? 4 : 3,
        inferredSeverity: hasLti ? 4 : 3
      });
    });

    incidents.forEach(inc => {
      const isHigh = inc.type === 'Minor Injury' || inc.type === 'Near Miss';
      list.push({
        uid: `inc-${inc.id}`,
        rawId: inc.id,
        source: 'incident',
        code: `INC-${inc.id.slice(0, 5).toUpperCase()}`,
        title: inc.description,
        location: inc.area,
        date: inc.incidentDate,
        currentPriorityLabel: `${inc.type} (${inc.status})`,
        inferredLikelihood: isHigh ? 4 : 3,
        inferredSeverity: isHigh ? 4 : 2
      });
    });

    return list;
  }, [observations, nearMisses, accidents, incidents]);

  const filteredItems = useMemo(() => {
    if (sourceFilter === 'all') return assessableItems;
    return assessableItems.filter(item => item.source === sourceFilter);
  }, [assessableItems, sourceFilter]);

  const activeItem = useMemo(() => {
    if (!selectedRecordUid && filteredItems.length > 0) {
      return filteredItems[0];
    }
    return filteredItems.find(i => i.uid === selectedRecordUid) || filteredItems[0] || null;
  }, [filteredItems, selectedRecordUid]);

  const currentEvaluation = useMemo(
    () => evaluateRiskCell(selectedLikelihood, selectedSeverity),
    [selectedLikelihood, selectedSeverity]
  );

  // Apply priority level to the selected record
  const applyPriorityToRecord = async (result: RiskMatrixResult, targetItem: UnifiedAssessableItem | null) => {
    if (onSelectPriority) {
      onSelectPriority(result);
    }

    if (!targetItem) return;

    setLocalPriorityOverrides(prev => ({
      ...prev,
      [targetItem.uid]: result
    }));

    const targetDateStr = computeTargetDateString(result.recommendedTargetDays);

    if (targetItem.source === 'observation' && onUpdateObservation) {
      await onUpdateObservation(targetItem.rawId, {
        category: result.category,
        targetDate: targetDateStr
      });
    } else if (targetItem.source === 'nearmiss' && onUpdateNearMiss) {
      await onUpdateNearMiss(targetItem.rawId, {
        actionTargetDate: targetDateStr
      });
    } else if (targetItem.source === 'accident' && onUpdateAccident) {
      await onUpdateAccident(targetItem.rawId, {
        status: result.score >= 15 ? 'Under Coordinator Investigation' : 'Actions In-Progress'
      });
    } else if (targetItem.source === 'incident' && onUpdateIncident) {
      await onUpdateIncident(targetItem.rawId, {
        targetDate: targetDateStr
      });
    }

    setLastAssignedBanner(
      `Assigned ${result.priorityLevel} (Category ${result.category} · Score ${result.score}/25) to ${targetItem.code}`
    );
  };

  const handleCellClick = (likelihood: number, severity: number) => {
    setSelectedLikelihood(likelihood);
    setSelectedSeverity(severity);
    const result = evaluateRiskCell(likelihood, severity);

    if (compact && onSelectPriority) {
      onSelectPriority(result);
      setLastAssignedBanner(
        `Auto-assigned ${result.priorityLevel} → Category ${result.category} (Risk Score: ${result.score}/25)`
      );
      return;
    }

    if (isCoordinatorRole && autoAssignOnClick && activeItem) {
      applyPriorityToRecord(result, activeItem);
    }
  };

  // COMPACT MODE (Used inside Coordinator Assessment Modal or Initiator Forms)
  if (compact) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div className="flex items-center space-x-2">
            <Crosshair className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-900 font-mono">
              Interactive 5×5 Risk Assessment Matrix (Click Cell to Auto-Assign Priority)
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-slate-700">
            Score: {currentEvaluation.score}/25 · {currentEvaluation.priorityLevel} (Cat {currentEvaluation.category})
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 overflow-x-auto">
            <RiskMatrixGrid
              compact
              selectedLikelihood={selectedLikelihood}
              selectedSeverity={selectedSeverity}
              onCellClick={handleCellClick}
            />
          </div>

          {/* Selected Cell Output Summary */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-mono text-slate-500">
              L{selectedLikelihood} ({currentEvaluation.likelihoodLabel}) × S{selectedSeverity} ({currentEvaluation.severityLabel})
            </div>
            <div className="text-sm font-black text-slate-900">
              {currentEvaluation.priorityLevel} · Category {currentEvaluation.category}
            </div>
            <div className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-800">SLA:</strong> {currentEvaluation.slaTarget}
            </div>
            <div className="text-xs text-slate-600 leading-snug">
              {currentEvaluation.actionProtocol}
            </div>
            {lastAssignedBanner && (
              <div className="text-xs font-semibold text-emerald-700 flex items-center space-x-1 pt-1">
                <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{lastAssignedBanner}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // FULL STANDALONE INTERACTIVE RISK MATRIX VIEW
  return (
    <div className="space-y-6">
      {/* Top Executive Context Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-xs text-amber-400 font-mono">
              <Target className="w-4 h-4" />
              <span>ISO 45001 / EHS HIRA Risk Evaluation</span>
              <span aria-hidden="true">·</span>
              <span>5×5 Likelihood vs Severity</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Risk Assessment Matrix (Likelihood × Severity)
            </h2>
          </div>

          {/* Live Calculated Score Readout */}
          <div className="bg-slate-800/90 border border-slate-700 rounded-xl px-5 py-3.5 flex items-center space-x-4 shrink-0">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Active Matrix Cell
              </div>
              <div className="text-lg font-black font-mono text-white mt-0.5">
                L{selectedLikelihood} × S{selectedSeverity} = {currentEvaluation.score}/25
              </div>
              <div className="text-xs font-semibold text-amber-400">
                {currentEvaluation.priorityLevel} · Category {currentEvaluation.category}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Banner when a cell click assigns priority */}
      {lastAssignedBanner && (
        <div className="bg-emerald-950 text-emerald-200 border border-emerald-800 rounded-xl px-4 py-3 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2.5">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{lastAssignedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setLastAssignedBanner(null)}
            className="text-emerald-400 hover:text-white font-mono text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Two-Column Workspace: Left = 5x5 Interactive Grid, Right = Incident Selector & Priority Assignment Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Interactive 5x5 Matrix Grid */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
                5×5 Risk Matrix (Likelihood × Severity)
              </h3>
            </div>

            {isCoordinatorRole && (
              <label className="flex items-center space-x-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoAssignOnClick}
                  onChange={(e) => setAutoAssignOnClick(e.target.checked)}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>Auto-assign on cell click</span>
              </label>
            )}
          </div>

          <RiskMatrixGrid
            selectedLikelihood={selectedLikelihood}
            selectedSeverity={selectedSeverity}
            onCellClick={handleCellClick}
          />

          {/* Priority Band Legend (Clean unboxed rows with clear typographic hierarchy) */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200">
              <div className="font-mono font-bold text-rose-800">Score 15–25 · P1 Critical</div>
              <div className="font-semibold text-slate-900 mt-0.5">Category A (Stop Work)</div>
              <div className="text-xs text-slate-600 mt-0.5">&lt; 2 Hr Containment SLA</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="font-mono font-bold text-amber-900">Score 8–12 · P2 High</div>
              <div className="font-semibold text-slate-900 mt-0.5">Category B (Urgent CAPA)</div>
              <div className="text-xs text-slate-600 mt-0.5">24 Hr ICA · 3-Day PCA</div>
            </div>
            <div className="p-3 rounded-xl bg-yellow-50/80 border border-yellow-300">
              <div className="font-mono font-bold text-yellow-900">Score 4–6 · P3 Medium</div>
              <div className="font-semibold text-slate-900 mt-0.5">Category C (Standard Fix)</div>
              <div className="text-xs text-slate-600 mt-0.5">7-Day Engineering / SOP</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="font-mono font-bold text-emerald-800">Score 1–3 · P4 Low</div>
              <div className="font-semibold text-slate-900 mt-0.5">Category C (Monitor)</div>
              <div className="text-xs text-slate-600 mt-0.5">14-Day Gemba Sustenance</div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Target Incident Selector & Auto-Assigned Priority Action Card */}
        <div className="xl:col-span-5 space-y-5">
          {/* Card 1: Target Incident Selector */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
                  1. Target Incident
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {filteredItems.length} records
              </span>
            </div>

            {/* Interactive Source Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['all', 'observation', 'nearmiss', 'accident'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setSourceFilter(tab);
                    setSelectedRecordUid('');
                  }}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer capitalize ${
                    sourceFilter === tab
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'all'
                    ? 'All Incidents'
                    : tab === 'observation'
                    ? 'Observations'
                    : tab === 'nearmiss'
                    ? 'Near Misses'
                    : 'Accidents'}
                </button>
              ))}
            </div>

            {/* Dropdown Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Safety Record
              </label>
              <select
                value={activeItem?.uid || ''}
                onChange={(e) => {
                  const nextUid = e.target.value;
                  setSelectedRecordUid(nextUid);
                  const found = assessableItems.find(i => i.uid === nextUid);
                  if (found) {
                    const override = localPriorityOverrides[found.uid];
                    setSelectedLikelihood(override ? override.likelihood : found.inferredLikelihood);
                    setSelectedSeverity(override ? override.severity : found.inferredSeverity);
                  }
                }}
                className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {filteredItems.map((item) => (
                  <option key={item.uid} value={item.uid}>
                    [{item.code}] {item.location} — {item.title.slice(0, 65)}
                  </option>
                ))}
              </select>
            </div>

            {/* Active Incident Details Box */}
            {activeItem && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-500 font-mono text-xs">
                  <span>{activeItem.code}</span>
                  <span>·</span>
                  <span>{activeItem.date}</span>
                  <span>·</span>
                  <span>{activeItem.location}</span>
                </div>
                <div className="font-semibold text-slate-900 leading-snug">
                  {activeItem.title}
                </div>
                <div className="pt-1 flex items-center justify-between text-xs text-slate-600 border-t border-slate-200/80">
                  <span>Current Assigned Priority:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {localPriorityOverrides[activeItem.uid]
                      ? `${localPriorityOverrides[activeItem.uid].priorityLevel} (Cat ${
                          localPriorityOverrides[activeItem.uid].category
                        } · Score ${localPriorityOverrides[activeItem.uid].score})`
                      : activeItem.currentPriorityLabel}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Evaluated Priority Level & One-Click Assignment */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono">
                  2. Calculated Priority &amp; Escalation SLA
                </h3>
                <p className="text-xs text-slate-500">
                  Based on clicked cell (L{selectedLikelihood} × S{selectedSeverity})
                </p>
              </div>
              <div className="text-right font-mono">
                <span className="text-xs text-slate-500">Risk Score: </span>
                <span className="text-base font-black text-slate-900">
                  {currentEvaluation.score}/25
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs font-mono uppercase text-slate-500">
                    Assigned Priority Level
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-1">
                    {currentEvaluation.priorityLevel}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-xs font-mono uppercase text-slate-500">
                    EHS Hazard Category
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-1">
                    Category {currentEvaluation.category} ({currentEvaluation.incidentSeverity})
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Containment &amp; Closure SLA:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {currentEvaluation.slaTarget}
                  </span>
                </div>
                <div className="text-slate-600 leading-relaxed pt-1 border-t border-slate-200/70">
                  <strong className="text-slate-800">Mandatory Protocol:</strong>{' '}
                  {currentEvaluation.actionProtocol}
                </div>
              </div>

              {isCoordinatorRole ? (
                <button
                  type="button"
                  onClick={() => applyPriorityToRecord(currentEvaluation, activeItem)}
                  className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
                >
                  <Zap className="w-4 h-4" />
                  <span>
                    Assign {currentEvaluation.priorityLevel} (Category {currentEvaluation.category}) to{' '}
                    {activeItem ? activeItem.code : 'Incident'}
                  </span>
                </button>
              ) : (
                <div className="w-full py-2.5 px-4 bg-slate-100 text-slate-600 border border-slate-200 font-mono font-semibold rounded-xl text-xs text-center">
                  Safety Coordinator Role Required to Assign Priority
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
