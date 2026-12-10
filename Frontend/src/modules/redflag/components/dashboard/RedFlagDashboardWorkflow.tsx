import React from 'react';
import { Activity, Clock } from 'lucide-react';
import { RedFlag } from '../../../../types';

interface RedFlagDashboardKpiRowProps {
  totalCount: number;
  criticalCount: number;
  stage1PendingTargetCount: number;
  timeGapAvgLabel: string;
  timeGapSlaPct: number;
  totalQuarantinedWIP: number;
  totalSortingInspected: number;
  stage2PendingQualityCount: number;
  inSustenanceCount: number;
  closedCount: number;
  sustenancePassRate: number;
  linkedPpsrCount: number;
  linkedKaizenCount: number;
  linkedFiveSCount: number;
}

export function RedFlagDashboardKpiRow(p: RedFlagDashboardKpiRowProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-slate-400 uppercase font-mono">Total Raised</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-black font-mono text-slate-900 tabular-nums">{p.totalCount}</span>
          <span className="text-xs font-mono text-rose-600 font-bold">{p.criticalCount} Crit</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">Initiator T0 Logged</span>
      </div>

      <div className="bg-white border border-rose-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-rose-600 uppercase font-mono">At Target Person</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className={`text-2xl font-black font-mono tabular-nums ${p.stage1PendingTargetCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {p.stage1PendingTargetCount}
          </span>
          <span className="text-xs font-mono bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded font-bold">Stage 2</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">Awaiting T1 Photo</span>
      </div>

      <div className="bg-slate-900 text-white rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-amber-400 uppercase font-mono">Avg T0➔T1 Gap</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-xl font-black font-mono text-white tabular-nums">{p.timeGapAvgLabel}</span>
          <span className="text-xs font-mono text-emerald-400 font-bold">{p.timeGapSlaPct}% SLA</span>
        </div>
        <span className="text-xs text-slate-400 mt-1 block">Defect ➔ Containment</span>
      </div>

      <div className="bg-white border border-amber-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-amber-700 uppercase font-mono">Quarantined WIP</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-black font-mono text-amber-700 tabular-nums">{p.totalQuarantinedWIP}</span>
          <span className="text-xs font-mono text-slate-500">Pcs</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">{p.totalSortingInspected} pcs sorted</span>
      </div>

      <div className="bg-white border border-blue-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-blue-700 uppercase font-mono">At Quality (QA)</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-black font-mono text-blue-700 tabular-nums">{p.stage2PendingQualityCount}</span>
          <span className="text-xs font-mono bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold">Stage 3</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">Pending QA Sign-off</span>
      </div>

      <div className="bg-white border border-indigo-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-indigo-700 uppercase font-mono">3M Sustenance</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-black font-mono text-indigo-700 tabular-nums">{p.inSustenanceCount}</span>
          <span className="text-xs font-mono bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-bold">90d Open</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">M1 / M2 / M3 Watch</span>
      </div>

      <div className="bg-white border border-emerald-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-emerald-700 uppercase font-mono">Closed (90d OK)</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-black font-mono text-emerald-700 tabular-nums">{p.closedCount}</span>
          <span className="text-xs font-mono text-emerald-700 font-bold">{p.sustenancePassRate}%</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">Zero Recurrence</span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
        <span className="block text-xs font-bold text-slate-500 uppercase font-mono">8D / Kaizen / 5S</span>
        <div className="flex items-baseline justify-between mt-1">
          <span className="text-2xl font-black font-mono text-slate-900 tabular-nums">
            {p.linkedPpsrCount + p.linkedKaizenCount + p.linkedFiveSCount}
          </span>
          <span className="text-xs font-mono text-indigo-600 font-bold">Linked</span>
        </div>
        <span className="text-xs text-slate-500 mt-1 block">
          {p.linkedPpsrCount} 8D · {p.linkedKaizenCount} KZ · {p.linkedFiveSCount} 5S
        </span>
      </div>
    </div>
  );
}

interface RedFlagDashboardWorkflowProps {
  filteredFlags: RedFlag[];
  totalCount: number;
  stage1PendingTargetCount: number;
  stage2VerifiedContainmentCount: number;
  inSustenanceCount: number;
  containmentRate: number;
  totalQuarantinedWIP: number;
  totalSortingInspected: number;
  totalSortingOk: number;
  totalSortingRejected: number;
  timeGapStats: {
    avgLabel: string;
    slaCompliancePct: number;
    buckets: { under30m: number; from30to60m: number; from60to120m: number; over120m: number; pending: number };
  };
  onOpenWorkflowStage?: (rf: RedFlag | null, stage: 'initiator' | 'target' | 'quality') => void;
}

export function RedFlagDashboardWorkflow({
  filteredFlags,
  totalCount,
  stage1PendingTargetCount,
  stage2VerifiedContainmentCount,
  inSustenanceCount,
  containmentRate,
  totalQuarantinedWIP,
  totalSortingInspected,
  totalSortingOk,
  totalSortingRejected,
  timeGapStats,
  onOpenWorkflowStage
}: RedFlagDashboardWorkflowProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              3-Actor Shopfloor Workflow Pipeline (Initiator ➔ Target Person ➔ Quality)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500 font-bold">
            Containment Rate: {containmentRate}%
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl border-2 border-rose-200 bg-rose-50/40 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-rose-600 text-white">Stage 1 • Initiator</span>
                <span className="text-xs font-mono font-bold text-rose-700">T0 Photo</span>
              </div>
              <h4 className="text-xs font-bold text-slate-900 pt-1">Raise &amp; Defect Evidence</h4>
              <div className="text-2xl font-black font-mono text-slate-900">{totalCount}</div>
            </div>
            {onOpenWorkflowStage && (
              <button
                onClick={() => onOpenWorkflowStage(null, 'initiator')}
                className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                + Open Initiator Form
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl border-2 border-amber-300 bg-amber-50/40 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-500 text-slate-950">Stage 2 • Target Person</span>
                <span className="text-xs font-mono font-bold text-amber-800">T1 Photo</span>
              </div>
              <h4 className="text-xs font-bold text-slate-900 pt-1">Containment &amp; Quarantine</h4>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black font-mono text-amber-800">{totalCount - stage1PendingTargetCount} / {totalCount}</span>
                <span className="text-xs font-mono font-bold text-rose-600">({stage1PendingTargetCount} Open)</span>
              </div>
              <p className="text-xs text-slate-600 leading-snug">
                Target Person quarantines WIP ({totalQuarantinedWIP} pcs), logs 5-Why, &amp; uploads <strong>Containment Photo (T1)</strong>.
              </p>
            </div>
            {onOpenWorkflowStage && (
              <button
                onClick={() => onOpenWorkflowStage(filteredFlags.find(r => r.status === 'Open') || filteredFlags[0] || null, 'target')}
                className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Open Target Person Form ➔
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl border-2 border-emerald-300 bg-emerald-50/40 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-emerald-600 text-white">Stage 3 • Quality (QA)</span>
                <span className="text-xs font-mono font-bold text-emerald-800">90d Audit</span>
              </div>
              <h4 className="text-xs font-bold text-slate-900 pt-1">QA Verify &amp; 3M Sustenance</h4>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black font-mono text-emerald-800">{stage2VerifiedContainmentCount}</span>
                <span className="text-xs font-mono font-bold text-indigo-700">({inSustenanceCount} in 3M)</span>
              </div>
            </div>
            {onOpenWorkflowStage && (
              <button
                onClick={() => onOpenWorkflowStage(filteredFlags.find(r => r.status === 'Contained') || filteredFlags[0] || null, 'quality')}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Open Quality Verify Form ➔
              </button>
            )}
          </div>
        </div>

        <div className="p-3.5 bg-slate-900 text-white rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div>
            <span className="text-xs text-slate-400 uppercase block">Suspect WIP Quarantined</span>
            <span className="text-base font-black text-rose-400">{totalQuarantinedWIP} Pcs</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 uppercase block">100% Sorting Inspected</span>
            <span className="text-base font-black text-white">{totalSortingInspected} Pcs</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 uppercase block">Sorting OK Released</span>
            <span className="text-base font-black text-emerald-400">{totalSortingOk} Pcs</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 uppercase block">Rejected / Scrap</span>
            <span className="text-base font-black text-amber-400">{totalSortingRejected} Pcs</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
                T0 ➔ T1 Time-Gap Analytics (Defect Photo to Containment Photo)
              </h3>
            </div>
            <span className="text-xs font-mono bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold">
              Target SLA: &lt; 2 Hours
            </span>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Rapid Response (≤ 30 mins)', count: timeGapStats.buckets.under30m, color: 'bg-emerald-500' },
              { label: 'Standard Shift Response (31 – 60 mins)', count: timeGapStats.buckets.from30to60m, color: 'bg-teal-500' },
              { label: 'Within 2-Hour SLA (61 – 120 mins)', count: timeGapStats.buckets.from60to120m, color: 'bg-amber-500' },
              { label: 'SLA Exceeded (> 120 mins Time Gap)', count: timeGapStats.buckets.over120m, color: 'bg-rose-600' },
              { label: 'Awaiting Target Person Containment Photo (Open)', count: timeGapStats.buckets.pending, color: 'bg-slate-400' }
            ].map(row => {
              const pct = totalCount > 0 ? Math.round((row.count / totalCount) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{row.label}</span>
                    <span className="font-mono font-bold text-slate-900">
                      {row.count} <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${row.color} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-center justify-between">
          <div>
            <span className="font-bold block">Mean Time To Contain (MTTC): {timeGapStats.avgLabel}</span>
            <span className="text-xs text-amber-800">
              Measured from Initiator's T0 Point-of-Defect Photo to Target Person's T1 Containment Photo.
            </span>
          </div>
          <span className="text-sm font-mono font-black text-emerald-700 bg-white px-2.5 py-1 rounded border border-amber-300">
            {timeGapStats.slaCompliancePct}% SLA
          </span>
        </div>
      </div>
    </div>
  );
}
