import React from 'react';
import { Search } from 'lucide-react';
import { RedFlag } from '../../../types';

interface RedFlagTrackerToolbarProps {
  redFlags: RedFlag[];
  totalFlags: number;
  openCount: number;
  containedCount: number;
  underSustenanceCount: number;
  closedCount: number;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  statusFilter: 'All' | 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed';
  setStatusFilter: (v: 'All' | 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed') => void;
  targetDeptFilter: string;
  setTargetDeptFilter: (v: string) => void;
  category5MFilter: string;
  setCategory5MFilter: (v: string) => void;
  severityFilter: string;
  setSeverityFilter: (v: string) => void;
  viewLayout: 'table' | 'cards';
  setViewLayout: (v: 'table' | 'cards') => void;
}

export function RedFlagTrackerToolbar({
  redFlags,
  totalFlags,
  openCount,
  containedCount,
  underSustenanceCount,
  closedCount,
  searchTerm, setSearchTerm,
  statusFilter, setStatusFilter,
  targetDeptFilter, setTargetDeptFilter,
  category5MFilter, setCategory5MFilter,
  severityFilter, setSeverityFilter,
  viewLayout, setViewLayout
}: RedFlagTrackerToolbarProps) {
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-lg shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Total Raised</span>
          <div className="text-xl font-bold font-mono text-slate-900 mt-0.5 tabular-nums">{totalFlags}</div>
          <div className="text-xs text-slate-500 mt-0.5">Shop floor non-conformances</div>
        </div>

        <div className="p-3 bg-white border border-rose-200 rounded-lg shadow-2xs">
          <span className="text-xs font-semibold text-rose-600 uppercase tracking-wider block">Open / Action Needed</span>
          <div className="text-xl font-bold font-mono text-rose-700 mt-0.5 tabular-nums">{openCount + containedCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">{containedCount} WIP lots contained</div>
        </div>

        <div className="p-3 bg-white border border-amber-200 rounded-lg shadow-2xs">
          <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider block">Under 3M Sustenance</span>
          <div className="text-xl font-bold font-mono text-amber-800 mt-0.5 tabular-nums">{underSustenanceCount}</div>
          <div className="text-xs text-amber-800 mt-0.5 font-medium">Points Kept Open (M1/M2/M3)</div>
        </div>

        <div className="p-3 bg-white border border-emerald-200 rounded-lg shadow-2xs">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider block">3M Sustained &amp; Closed</span>
          <div className="text-xl font-bold font-mono text-emerald-800 mt-0.5 tabular-nums">{closedCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">90-day zero recurrence audited</div>
        </div>

        <div className="p-3 bg-white border border-slate-200 rounded-lg shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">QA Custodian Backlog</span>
          <div className="text-xl font-bold font-mono text-slate-800 mt-0.5 tabular-nums">
            {redFlags.filter(r => r.qaCustodianStatus === 'Review Pending' || !r.qaCustodianStatus).length}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Pending QA verification</div>
        </div>
      </div>

      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by RF No, defect description, raised by, target lead, station..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white pl-8 pr-3 py-1.5 border border-slate-300 rounded text-xs focus:border-slate-900 outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-medium">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-white px-2 py-1.5 border border-slate-300 rounded text-xs outline-none font-medium"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open (Fresh)</option>
            <option value="Contained">Contained (WIP Quarantined)</option>
            <option value="In-Progress">In-Progress (CAPA)</option>
            <option value="Under-Sustenance">Under 3M Sustenance (Open)</option>
            <option value="Closed">Closed (3M Achieved)</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-medium">Target Dept:</span>
          <select
            value={targetDeptFilter}
            onChange={(e) => setTargetDeptFilter(e.target.value)}
            className="bg-white px-2 py-1.5 border border-slate-300 rounded text-xs outline-none font-medium"
          >
            <option value="All">All Target Depts</option>
            <option value="Production">Production</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Tooling & Die">Tooling &amp; Die</option>
            <option value="Quality">Quality</option>
            <option value="Logistics & Stores">Stores &amp; Inward</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-medium">5M Category:</span>
          <select
            value={category5MFilter}
            onChange={(e) => setCategory5MFilter(e.target.value)}
            className="bg-white px-2 py-1.5 border border-slate-300 rounded text-xs outline-none font-medium"
          >
            <option value="All">All 5M Categories</option>
            <option value="Man">Man</option>
            <option value="Machine">Machine</option>
            <option value="Material">Material</option>
            <option value="Method">Method</option>
            <option value="Measurement">Measurement</option>
            <option value="Environment">Environment</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 font-medium">Severity:</span>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-white px-2 py-1.5 border border-slate-300 rounded text-xs outline-none font-medium"
          >
            <option value="All">All Severities</option>
            <option value="Critical (Line Stop)">Critical (Line Stop)</option>
            <option value="Major (Quarantine)">Major (Quarantine)</option>
            <option value="Minor (Observation)">Minor (Observation)</option>
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewLayout('table')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
              viewLayout === 'table' ? 'bg-slate-200 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Spreadsheet
          </button>
          <button
            onClick={() => setViewLayout('cards')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
              viewLayout === 'cards' ? 'bg-slate-200 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Cards
          </button>
        </div>
      </div>
    </>
  );
}
