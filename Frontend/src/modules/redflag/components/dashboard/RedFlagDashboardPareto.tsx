import React from 'react';
import { BarChart3, Layers, AlertTriangle, Calendar, CheckCircle, Award, Camera } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { parseTimeGapMinutes } from '../../hooks/useRedFlagDashboard';

interface Pareto5MItem {
  category: string;
  count: number;
  quarantined: number;
  pct: number;
  cumulativePct: number;
}

interface DefectTypeStat {
  type: string;
  count: number;
  open: number;
  quarantined: number;
  pct: number;
}

interface StationHotspot {
  station: string;
  line: string;
  mf: string;
  count: number;
  quarantined: number;
  dominant5M: string;
}

export function RedFlagDashboardParetoSection({
  pareto5M,
  defectTypeStats,
  stationHotspots,
  defectTypeFilter,
  onToggleDefectType
}: {
  pareto5M: Pareto5MItem[];
  defectTypeStats: DefectTypeStat[];
  stationHotspots: StationHotspot[];
  defectTypeFilter: string;
  onToggleDefectType: (type: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              5M Root Cause Pareto (80/20)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">Ranked</span>
        </div>

        <div className="space-y-3">
          {pareto5M.map((item, i) => (
            <div key={item.category} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">
                  #{i + 1} {item.category} <span className="text-xs font-mono text-slate-400">({item.quarantined} pcs WIP)</span>
                </span>
                <div className="font-mono text-xs">
                  <strong className="text-slate-900">{item.count}</strong>
                  <span className="text-slate-400 ml-1">({item.pct}%)</span>
                  <span className="ml-1.5 text-xs bg-indigo-50 text-indigo-700 px-1 rounded font-bold">
                    Cum: {item.cumulativePct}%
                  </span>
                </div>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${i === 0 ? 'bg-rose-600' : i === 1 ? 'bg-indigo-600' : 'bg-amber-500'}`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              Defect Category &amp; WIP Impact
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">By Type</span>
        </div>

        <div className="space-y-2.5">
          {defectTypeStats.map(dt => (
            <div
              key={dt.type}
              onClick={() => onToggleDefectType(dt.type)}
              className={`p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                defectTypeFilter === dt.type ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <div>
                <span className="text-xs font-bold block">{dt.type} Non-Conformance</span>
                <span className={`text-xs font-mono ${defectTypeFilter === dt.type ? 'text-slate-300' : 'text-slate-500'}`}>
                  {dt.quarantined} pcs quarantined · {dt.open} open
                </span>
              </div>
              <div className="text-right font-mono">
                <span className="text-sm font-black block">{dt.count}</span>
                <span className={`text-xs ${defectTypeFilter === dt.type ? 'text-amber-400' : 'text-slate-500'}`}>{dt.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              Top Shopfloor Station Hotspots
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">Gemba Focus</span>
        </div>

        <div className="space-y-2.5">
          {stationHotspots.map(st => (
            <div key={`${st.station}-${st.line}`} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono font-bold bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded">{st.mf}</span>
                  <span className="text-xs font-bold text-slate-900">{st.station}</span>
                </div>
                <span className="text-xs text-slate-500 block mt-0.5">{st.line} · 5M: {st.dominant5M}</span>
              </div>
              <div className="text-right font-mono">
                <span className="text-xs font-black text-rose-700 block">{st.count} Flags</span>
                <span className="text-xs text-amber-700 font-bold">{st.quarantined} pcs WIP</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RedFlagDashboardSustenanceSection({
  filteredFlags,
  m1Checked, m1Passed,
  m2Checked, m2Passed,
  m3Checked, m3Passed,
  closedCount,
  onNavigateToTab,
  onOpenWorkflowStage,
  onSelectRedFlag
}: {
  filteredFlags: RedFlag[];
  m1Checked: number; m1Passed: number;
  m2Checked: number; m2Passed: number;
  m3Checked: number; m3Passed: number;
  closedCount: number;
  onNavigateToTab?: (tab: string) => void;
  onOpenWorkflowStage?: (rf: RedFlag | null, stage: 'initiator' | 'target' | 'quality') => void;
  onSelectRedFlag?: (rf: RedFlag) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              3-Month Sustenance Governance Funnel (Point Kept Open for 90 Continuous Days)
            </h3>
          </div>
          {onNavigateToTab && (
            <button
              onClick={() => onNavigateToTab('sustenance')}
              className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold cursor-pointer"
            >
              Open Full 3M Audit Table &rarr;
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase font-mono block">Month 1 Audit (Day 30)</span>
              <div className="text-2xl font-black font-mono text-slate-900 mt-1">{m1Passed} / {m1Checked || 1}</div>
              <span className="text-xs text-emerald-700 font-semibold block mt-0.5">
                {m1Checked > 0 ? Math.round((m1Passed / m1Checked) * 100) : 100}% Zero Recurrence Verified
              </span>
            </div>
            <CheckCircle className="w-8 h-8 text-emerald-500/40" />
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase font-mono block">Month 2 Audit (Day 60)</span>
              <div className="text-2xl font-black font-mono text-slate-900 mt-1">{m2Passed} / {m2Checked || 1}</div>
              <span className="text-xs text-indigo-700 font-semibold block mt-0.5">
                {m2Checked > 0 ? Math.round((m2Passed / m2Checked) * 100) : 100}% Poka-Yoke &amp; SOP Sustained
              </span>
            </div>
            <CheckCircle className="w-8 h-8 text-indigo-500/40" />
          </div>

          <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-emerald-800 uppercase font-mono block">Month 3 Final Sign-Off (Day 90)</span>
              <div className="text-2xl font-black font-mono text-emerald-900 mt-1">{m3Passed} / {m3Checked || 1}</div>
              <span className="text-xs text-emerald-800 font-bold block mt-0.5">
                {closedCount} Red Flags Officially Closed by QA Custodian
              </span>
            </div>
            <Award className="w-8 h-8 text-emerald-600" />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
          <div className="flex items-center space-x-2">
            <Camera className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              Visual Time-Gap Evidence Board: Initiator Defect Photo (T0) vs. Target Person Containment Photo (T1)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Click any card to open Stage 2 / Stage 3 workflow
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFlags.slice(0, 6).map(rf => {
            const gapMins = parseTimeGapMinutes(rf);
            const gapText = rf.containmentTimeGap || (gapMins !== null ? `${gapMins} mins gap` : 'Awaiting T1 Photo');
            return (
              <div
                key={rf.id}
                className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 hover:bg-white hover:shadow-sm transition flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-xs text-rose-700">{rf.redFlagNo}</span>
                    <span className="text-xs font-mono bg-slate-900 text-amber-400 px-2 py-0.5 rounded font-bold">
                      {gapText}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 font-medium line-clamp-1">
                    {rf.stationName} ({rf.lineAreaName})
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white p-1.5 rounded-lg border border-rose-200">
                      <span className="text-xs font-mono font-bold text-rose-700 uppercase block mb-1">
                        1. Initiator (T0)
                      </span>
                      <div className="aspect-video bg-rose-50/40 rounded overflow-hidden flex items-center justify-center">
                        {rf.evidencePhoto ? (
                          <img
                            src={rf.evidencePhoto}
                            alt="T0 Defect"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const parent = (e.target as HTMLElement).parentElement;
                              if (parent && !parent.querySelector('.offline-fallback')) {
                                const fallback = document.createElement('span');
                                fallback.className = 'offline-fallback text-xs text-slate-400 font-mono text-center px-1';
                                fallback.textContent = '📷 Photo (Offline)';
                                parent.appendChild(fallback);
                              }
                            }}
                          />
                        ) : (
                          <span className="text-xs text-slate-400">No T0</span>
                        )}
                      </div>
                    </div>

                    <div className="bg-white p-1.5 rounded-lg border border-emerald-200">
                      <span className="text-xs font-mono font-bold text-emerald-700 uppercase block mb-1">
                        2. Target (T1)
                      </span>
                      <div className="aspect-video bg-emerald-50/40 rounded overflow-hidden flex items-center justify-center">
                        {rf.countermeasurePhoto || rf.closureEvidence ? (
                          <img
                            src={rf.countermeasurePhoto || rf.closureEvidence}
                            alt="T1 Containment"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = 'none';
                              const parent = (e.target as HTMLElement).parentElement;
                              if (parent && !parent.querySelector('.offline-fallback')) {
                                const fallback = document.createElement('span');
                                fallback.className = 'offline-fallback text-xs text-slate-400 font-mono text-center px-1';
                                fallback.textContent = '📷 Photo (Offline)';
                                parent.appendChild(fallback);
                              }
                            }}
                          />
                        ) : (
                          <span className="text-xs text-amber-700 font-bold text-center px-1">Pending Target T1</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1 text-xs font-mono bg-white p-2 rounded border border-slate-200">
                    <div>
                      <span className="text-slate-400 block">Initiator:</span>
                      <span className="font-bold text-slate-800 truncate block">{rf.raisedBy}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Target Person:</span>
                      <span className="font-bold text-amber-800 truncate block">{rf.targetPerson || rf.targetDepartment}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-200 gap-2">
                  <span className="text-xs font-mono font-bold text-rose-700">
                    WIP Held: {rf.suspectQtyQuarantined || 0} pcs
                  </span>
                  <div className="flex items-center gap-1.5">
                    {onOpenWorkflowStage && (
                      <button
                        onClick={() => onOpenWorkflowStage(rf, rf.status === 'Open' ? 'target' : 'quality')}
                        className={`px-2 py-1 rounded text-xs font-bold cursor-pointer ${
                          rf.status === 'Open'
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-600'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {rf.status === 'Open' ? 'Target: Log T1' : 'Quality: Verify'}
                      </button>
                    )}
                    {onSelectRedFlag && (
                      <button
                        onClick={() => onSelectRedFlag(rf)}
                        className="px-2 py-1 bg-slate-900 text-white rounded text-xs font-bold hover:bg-slate-800 cursor-pointer"
                      >
                        Inspect
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
