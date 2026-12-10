import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { SfcModuleStandardDrillBoard, SfcStandardRecord } from '../common/SfcPowerBiShared';

interface RedFlagDashboardFiltersProps {
  redFlags: RedFlag[];
  filteredFlags: RedFlag[];
  plantFilter: string;
  setPlantFilter: (v: string) => void;
  originatorDeptFilter: string;
  setOriginatorDeptFilter: (v: string) => void;
  targetDeptFilter: string;
  setTargetDeptFilter: (v: string) => void;
  defectTypeFilter: string;
  setDefectTypeFilter: (v: string) => void;
  category5MFilter: string;
  setCategory5MFilter: (v: string) => void;
  severityFilter: string;
  setSeverityFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  viewMode: 'all' | 'workflow' | 'matrix' | 'pareto' | 'sustenance';
  setViewMode: (v: 'all' | 'workflow' | 'matrix' | 'pareto' | 'sustenance') => void;
  resetFilters: () => void;
}

export function RedFlagDashboardFilters({
  redFlags,
  filteredFlags,
  plantFilter, setPlantFilter,
  originatorDeptFilter, setOriginatorDeptFilter,
  targetDeptFilter, setTargetDeptFilter,
  defectTypeFilter, setDefectTypeFilter,
  category5MFilter, setCategory5MFilter,
  severityFilter, setSeverityFilter,
  statusFilter, setStatusFilter,
  viewMode, setViewMode,
  resetFilters
}: RedFlagDashboardFiltersProps) {
  return (
    <>
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div className="flex items-center flex-wrap gap-2">
            <Filter className="w-4 h-4 text-rose-600" />
            <span className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              Red Flag Analytics &amp; Multi-Combination Intelligence Matrix
            </span>
            <span className="text-xs font-mono bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-bold">
              Showing {filteredFlags.length} of {redFlags.length} Incidents
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={resetFilters}
              className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition flex items-center space-x-1 cursor-pointer border border-slate-200"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All</span>
            </button>

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-bold">
              <button
                onClick={() => setViewMode('all')}
                className={`px-2.5 py-1 rounded transition cursor-pointer ${viewMode === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                All Analytics
              </button>
              <button
                onClick={() => setViewMode('workflow')}
                className={`px-2.5 py-1 rounded transition cursor-pointer ${viewMode === 'workflow' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                3-Actor Workflow &amp; Time Gap
              </button>
              <button
                onClick={() => setViewMode('matrix')}
                className={`px-2.5 py-1 rounded transition cursor-pointer ${viewMode === 'matrix' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Initiator × Target Matrix
              </button>
              <button
                onClick={() => setViewMode('pareto')}
                className={`px-2.5 py-1 rounded transition cursor-pointer ${viewMode === 'pareto' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                5M Pareto &amp; Hotspots
              </button>
              <button
                onClick={() => setViewMode('sustenance')}
                className={`px-2.5 py-1 rounded transition cursor-pointer ${viewMode === 'sustenance' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                3M Sustenance &amp; Photos
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Mini-Factory</label>
            <select value={plantFilter} onChange={(e) => setPlantFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All Plants (MF1-3)</option>
              <option value="MF1">MF1 (Assembly)</option>
              <option value="MF2">MF2 (Machining)</option>
              <option value="MF3">MF3 (Moulding)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">1. Initiator Dept</label>
            <select value={originatorDeptFilter} onChange={(e) => setOriginatorDeptFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All Initiators</option>
              <option value="Production">Production</option>
              <option value="Quality">Quality / QA</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Safety & EHS">Safety &amp; EHS</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-700 uppercase tracking-wider mb-1">2. Target Dept</label>
            <select value={targetDeptFilter} onChange={(e) => setTargetDeptFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All Target Depts</option>
              <option value="Production">Production</option>
              <option value="Quality">Quality / QA</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
              <option value="Supplier / Inward">Supplier / Inward</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Defect Type</label>
            <select value={defectTypeFilter} onChange={(e) => setDefectTypeFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All Defect Types</option>
              <option value="Quality">Quality</option>
              <option value="Machine">Machine</option>
              <option value="Process">Process</option>
              <option value="Safety">Safety</option>
              <option value="Material">Material</option>
              <option value="5S">5S</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">5M Category</label>
            <select value={category5MFilter} onChange={(e) => setCategory5MFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All 5M Categories</option>
              <option value="Machine">Machine</option>
              <option value="Method">Method</option>
              <option value="Material">Material</option>
              <option value="Man">Man</option>
              <option value="Measurement">Measurement</option>
              <option value="Environment">Environment</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Severity</label>
            <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All Severities</option>
              <option value="Critical">Critical (Line Stop)</option>
              <option value="Major">Major (Quarantine)</option>
              <option value="Moderate">Moderate (Rework)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Workflow Stage</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800 outline-none text-xs">
              <option value="ALL">All Stages</option>
              <option value="Open">Stage 1➔2: Open (At Target)</option>
              <option value="Contained">Stage 2➔3: Contained (At QA)</option>
              <option value="Sustenance">Stage 3: 3M Sustenance</option>
              <option value="Closed">Closed (90d Verified)</option>
            </select>
          </div>
        </div>
      </div>

      <SfcModuleStandardDrillBoard
        moduleTitle="Red Flag Hierarchical Drill-Down & Quarantine Pareto"
        moduleSubtitle="Drill down from Minifactory → Production Line / Area → 5M Cause / Defect Type → Responsible Target Person"
        moduleBadge="RED FLAG ANALYTICS"
        accentColor="rose"
        level1Label="Minifactory"
        level2Label="Line / Area"
        level3Label="5M Root Category"
        metricLabel="Quarantined WIP (Pcs)"
        records={filteredFlags.map((rf): SfcStandardRecord => ({
          id: rf.id,
          code: rf.redFlagNo,
          title: rf.redFlagDescription,
          level1: rf.mfName || 'MF1',
          level2: rf.lineAreaName || 'Assembly Line',
          level3: rf.category5M || rf.redFlagType || 'Method',
          owner: rf.targetPerson || rf.raisedBy,
          status: rf.status === 'Closed' ? 'Completed' : rf.status === 'Open' ? 'Open' : 'In-Progress',
          rawStatus: rf.status,
          period: rf.raisedDate,
          metricValue: rf.suspectQtyQuarantined || 0
        }))}
      />
    </>
  );
}
