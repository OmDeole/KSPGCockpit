import React from 'react';
import { Printer, Trash2, Tv } from 'lucide-react';
import { RedFlag } from '../../../types';
import { RedFlagTrackerToolbar } from './RedFlagTrackerToolbar';

interface RedFlagTrackerTabProps {
  redFlags: RedFlag[];
  filteredFlags: RedFlag[];
  totalFlags: number;
  openCount: number;
  containedCount: number;
  underSustenanceCount: number;
  closedCount: number;
  totalCount: number;
  currentPage: number;
  pageSize: number;
  setPage: (p: number) => void;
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
  onPreviewPhoto: (url: string | null) => void;
  onOpenFormStage: (id: string, stage: 'initiator' | 'containment' | 'rootcause' | 'quality') => void;
  onPresentFlag: (rf: RedFlag) => void;
  onSelectFlagForAction: (rf: RedFlag) => void;
  onPrintFlag: (rf: RedFlag) => void;
  onDeleteFlag: (rf: RedFlag) => Promise<void>;
}

export function RedFlagTrackerTab(p: RedFlagTrackerTabProps) {
  return (
    <div className="space-y-4">
      <RedFlagTrackerToolbar
        redFlags={p.redFlags}
        totalFlags={p.totalFlags}
        openCount={p.openCount}
        containedCount={p.containedCount}
        underSustenanceCount={p.underSustenanceCount}
        closedCount={p.closedCount}
        searchTerm={p.searchTerm}
        setSearchTerm={p.setSearchTerm}
        statusFilter={p.statusFilter}
        setStatusFilter={p.setStatusFilter}
        targetDeptFilter={p.targetDeptFilter}
        setTargetDeptFilter={p.setTargetDeptFilter}
        category5MFilter={p.category5MFilter}
        setCategory5MFilter={p.setCategory5MFilter}
        severityFilter={p.severityFilter}
        setSeverityFilter={p.setSeverityFilter}
        viewLayout={p.viewLayout}
        setViewLayout={p.setViewLayout}
      />

      {p.viewLayout === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse font-sans">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-mono text-xs uppercase tracking-wider">
                  <th className="p-2.5 font-bold">Sr / RF No</th>
                  <th className="p-2.5 font-bold">1. Initiator (T0 Defect)</th>
                  <th className="p-2.5 font-bold">2. Target Person (T1 Containment)</th>
                  <th className="p-2.5 font-bold">Line &amp; Station</th>
                  <th className="p-2.5 font-bold">Type &amp; Severity</th>
                  <th className="p-2.5 font-bold min-w-[200px]">Defect &amp; Containment Proof</th>
                  <th className="p-2.5 font-bold text-center">Photos &amp; Time Gap</th>
                  <th className="p-2.5 font-bold text-center">Quarantined WIP</th>
                  <th className="p-2.5 font-bold">3. Quality (QA &amp; 3M)</th>
                  <th className="p-2.5 font-bold">Workflow Stage</th>
                  <th className="p-2.5 font-bold text-right">Role Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {p.filteredFlags.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="p-8 text-center text-slate-400">
                      No Red Flag records found matching current search and filter criteria.
                    </td>
                  </tr>
                ) : (
                  p.filteredFlags.map((rf) => (
                    <tr key={rf.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-2.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-rose-700 block">{rf.redFlagNo}</span>
                        <span className="text-xs text-slate-600 font-mono">{rf.raisedDate}</span>
                      </td>

                      <td className="p-2.5">
                        <span className="font-semibold text-slate-900 block truncate max-w-[140px]">{rf.raisedBy}</span>
                        <span className="text-xs text-emerald-700 font-mono block">Dept: {rf.raisedByDepartment}</span>
                      </td>

                      <td className="p-2.5">
                        <span className="font-bold text-slate-900 block truncate max-w-[140px]">{rf.targetPerson || 'Area In-charge'}</span>
                        <span className="text-xs text-amber-700 font-mono font-bold block">Target: {rf.targetDepartment || rf.responsibleDepartment}</span>
                      </td>

                      <td className="p-2.5">
                        <span className="font-medium text-slate-800 block truncate max-w-[130px]">{rf.stationName}</span>
                        <span className="text-xs text-slate-600 truncate block max-w-[130px]">{rf.lineAreaName} ({rf.mfName})</span>
                      </td>

                      <td className="p-2.5 whitespace-nowrap">
                        <span className={`font-mono text-xs font-bold block ${
                          rf.severity?.includes('Critical') ? 'text-rose-700' :
                          rf.severity?.includes('Major') ? 'text-amber-700' : 'text-slate-600'
                        }`}>
                          {rf.severity || 'Major'}
                        </span>
                        <span className="text-xs text-slate-600 font-mono">{rf.redFlagType} · 5M: {rf.category5M || 'Method'}</span>
                      </td>

                      <td className="p-2.5">
                        <p className="text-xs text-slate-800 font-medium line-clamp-2 max-w-[240px] leading-snug" title={rf.redFlagDescription}>
                          <strong className="text-rose-700">Defect:</strong> {rf.redFlagDescription}
                        </p>
                        {rf.containmentAction ? (
                          <p className="text-xs text-emerald-800 font-mono truncate max-w-[240px] mt-0.5" title={rf.containmentAction}>
                            <strong>Containment:</strong> {rf.containmentAction}
                          </p>
                        ) : (
                          <span className="text-xs text-amber-600 font-mono font-semibold block mt-0.5">
                            ⏳ Awaiting Target Person Containment
                          </span>
                        )}
                      </td>

                      <td className="p-2.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {rf.evidencePhoto ? (
                            <button
                              type="button"
                              onClick={() => p.onPreviewPhoto(rf.evidencePhoto)}
                              className="px-1.5 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 rounded text-xs font-mono font-bold hover:bg-rose-100 cursor-pointer"
                              title="View Initiator Point-of-Defect Photo (T0)"
                            >
                              T0 Photo
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">No T0</span>
                          )}
                          <span className="text-slate-400 text-xs">➔</span>
                          {rf.countermeasurePhoto || rf.closureEvidence ? (
                            <button
                              type="button"
                              onClick={() => p.onPreviewPhoto(rf.countermeasurePhoto || rf.closureEvidence || null)}
                              className="px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded text-xs font-mono font-bold hover:bg-emerald-100 cursor-pointer"
                              title="View Target Person Containment Photo (T1)"
                            >
                              T1 Photo
                            </button>
                          ) : (
                            <span className="px-1.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 rounded text-xs font-mono">
                              T1 Pending
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono text-slate-500 block mt-0.5">
                          {rf.containmentTimeGap || (rf.status === 'Open' ? 'Pending' : '—')}
                        </span>
                      </td>

                      <td className="p-2.5 text-center whitespace-nowrap font-mono tabular-nums">
                        {rf.suspectQtyQuarantined ? (
                          <div>
                            <span className="font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 block">
                              {rf.suspectQtyQuarantined} pcs
                            </span>
                            <span className="text-xs text-slate-500 block mt-0.5">
                              {rf.quarantineTagNo || `QT-${rf.redFlagNo}`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-600 font-semibold">Pending</span>
                        )}
                      </td>

                      <td className="p-2.5 whitespace-nowrap">
                        <span className="font-semibold text-slate-800 block text-xs">{rf.qaCustodian || '—'}</span>
                        <div className="flex items-center gap-1 font-mono text-xs mt-0.5">
                          <span className={`px-1 rounded ${rf.month1Check?.status === 'Passed' ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-100 text-slate-500'}`}>M1</span>
                          <span className={`px-1 rounded ${rf.month2Check?.status === 'Passed' ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-100 text-slate-500'}`}>M2</span>
                          <span className={`px-1 rounded ${rf.month3Check?.status === 'Passed' ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-100 text-slate-500'}`}>M3</span>
                        </div>
                      </td>

                      <td className="p-2.5 whitespace-nowrap font-mono text-xs">
                        <span className={`font-bold block ${
                          rf.status === 'Open' ? 'text-rose-600' :
                          rf.status === 'Contained' ? 'text-amber-600' :
                          rf.status === 'In-Progress' ? 'text-blue-600' :
                          rf.status === 'Under-Sustenance' ? 'text-indigo-600' :
                          'text-emerald-700'
                        }`}>
                          {rf.status}
                        </span>
                        <span className="text-xs text-slate-500 block">
                          {rf.status === 'Open'
                            ? 'At: Target Person'
                            : rf.status === 'Contained'
                            ? 'At: Quality Verify'
                            : 'At: QA 3M Audit'}
                        </span>
                      </td>

                      <td className="p-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {rf.allowedActions?.includes('submitContainment') ? (
                            <button
                              onClick={() => p.onOpenFormStage(rf.id, 'containment')}
                              className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded text-xs font-bold transition-colors cursor-pointer"
                              title="Open Action Owner Stage 2 Containment Form"
                            >
                              Stage 2: Contain
                            </button>
                          ) : rf.allowedActions?.includes('saveRootCause') ? (
                            <button
                              onClick={() => p.onOpenFormStage(rf.id, 'rootcause')}
                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold transition-colors cursor-pointer"
                              title="Open Action Owner Stage 3 Root Cause Form"
                            >
                              Stage 3: 5-Why
                            </button>
                          ) : rf.allowedActions?.some((act) =>
                              ['approveContainment', 'rejectContainment', 'returnForCorrections', 'startSustenance', 'logAudit:1', 'logAudit:2', 'logAudit:3', 'close', 'closeEarly'].includes(act)
                            ) ? (
                            <button
                              onClick={() => p.onOpenFormStage(rf.id, 'quality')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold transition-colors cursor-pointer"
                              title="Open Quality Reviewer Stage 4 Verification Form"
                            >
                              Quality: Verify
                            </button>
                          ) : null}

                          <button
                            onClick={() => p.onPresentFlag(rf)}
                            className="p-1 text-indigo-700 hover:text-indigo-950 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded transition-colors cursor-pointer flex items-center gap-1 px-1.5"
                            title="Open 4-Stage Executive Slide Deck for this Red Flag"
                          >
                            <Tv className="w-3.5 h-3.5" />
                            <span className="text-xs font-bold">Slides</span>
                          </button>

                          <button
                            onClick={() => p.onSelectFlagForAction(rf)}
                            className="px-2 py-1 bg-slate-900 text-white rounded text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Review Full 4-Stage Action Modal"
                          >
                            Details
                          </button>

                          <button
                            onClick={() => p.onPrintFlag(rf)}
                            className="p-1 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
                            title="Print official SFC Action Form (SFC/QA/RF-01)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {rf.allowedActions?.includes('delete') && (
                            <button
                              onClick={() => p.onDeleteFlag(rf)}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                              title="Soft delete entry (Audit preserved)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {p.filteredFlags.map((rf) => (
            <div key={rf.id} className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5 font-mono">
                    <span className="font-bold text-rose-700">{rf.redFlagNo}</span>
                    <span className="text-xs text-slate-500">· {rf.raisedDate}</span>
                  </div>
                  <span className={`font-mono text-xs font-bold ${
                    rf.status === 'Open' ? 'text-rose-600' :
                    rf.status === 'Contained' ? 'text-amber-600' : 'text-emerald-700'
                  }`}>
                    {rf.status}
                  </span>
                </div>

                <p className="text-xs text-slate-900 font-medium line-clamp-2 leading-relaxed">
                  {rf.redFlagDescription}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2 rounded border border-slate-100">
                  <div>
                    <span className="text-xs text-slate-400 block font-mono">Raised By</span>
                    <span className="font-semibold text-slate-800">{rf.raisedByDepartment}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-mono">Target Dept</span>
                    <span className="font-bold text-slate-800">{rf.targetDepartment || rf.responsibleDepartment}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs font-mono text-slate-500">
                  QA: {rf.qaCustodian || '—'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => p.onPresentFlag(rf)}
                    className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-xs font-bold cursor-pointer flex items-center gap-1"
                    title="Open 4-Stage Presentation Mode"
                  >
                    <Tv className="w-3.5 h-3.5" />
                    <span>Slides</span>
                  </button>
                  <button
                    onClick={() => p.onSelectFlagForAction(rf)}
                    className="px-2.5 py-1 bg-slate-900 text-white rounded text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Action
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs text-slate-600">
        <span className="font-mono">
          Showing {p.totalCount > 0 ? (p.currentPage - 1) * p.pageSize + 1 : 0} to {Math.min(p.currentPage * p.pageSize, p.totalCount)} of {p.totalCount} Red Flags
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={p.currentPage <= 1}
            onClick={() => p.setPage(p.currentPage - 1)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition cursor-pointer"
          >
            ← Previous
          </button>
          <span className="px-2 font-mono font-bold">
            Page {p.currentPage} of {Math.max(1, Math.ceil(p.totalCount / p.pageSize))}
          </span>
          <button
            type="button"
            disabled={p.currentPage >= Math.ceil(p.totalCount / p.pageSize)}
            onClick={() => p.setPage(p.currentPage + 1)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition cursor-pointer"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
