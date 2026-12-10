import React from 'react';
import { Calendar, Printer } from 'lucide-react';
import { RedFlag } from '../../../types';

interface RedFlagSustenanceTabProps {
  redFlags: RedFlag[];
  onSelectForAction: (rf: RedFlag) => void;
  onPrintFlag: (rf: RedFlag) => void;
}

export function RedFlagSustenanceTab({
  redFlags,
  onSelectForAction,
  onPrintFlag
}: RedFlagSustenanceTabProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white p-5 border border-slate-200 rounded-xl">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
          <Calendar className="w-4 h-4 text-emerald-600" />
          <span>3-Month Sustenance Tracking Engine</span>
        </h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono text-xs uppercase">
                <th className="p-3">Red Flag No &amp; Station</th>
                <th className="p-3">Sustenance Start</th>
                <th className="p-3 min-w-[150px]">Month 1 Audit (30d)</th>
                <th className="p-3 min-w-[150px]">Month 2 Audit (60d)</th>
                <th className="p-3 min-w-[150px]">Month 3 Audit (90d)</th>
                <th className="p-3">Sustenance Outcome</th>
                <th className="p-3">QA Custodian</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {redFlags.map((rf) => (
                <tr key={rf.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3">
                    <span className="font-mono font-bold text-rose-700 block">{rf.redFlagNo}</span>
                    <span className="text-xs text-slate-600">{rf.stationName} ({rf.lineAreaName})</span>
                  </td>

                  <td className="p-3 font-mono">
                    {rf.sustenanceStartDate || rf.raisedDate}
                  </td>

                  <td className="p-3">
                    <div className="space-y-0.5">
                      <span className={`font-bold block text-xs ${
                        rf.month1Check?.status === 'Passed' ? 'text-emerald-700' : 'text-slate-600'
                      }`}>
                        {rf.month1Check?.status === 'Passed' ? '✓ M1 Passed' : rf.month1Check?.status || 'Scheduled'}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {rf.month1Check?.auditDate || rf.month1Check?.scheduledDate || 'Day 30'}
                      </span>
                    </div>
                  </td>

                  <td className="p-3">
                    <div className="space-y-0.5">
                      <span className={`font-bold block text-xs ${
                        rf.month2Check?.status === 'Passed' ? 'text-emerald-700' : 'text-slate-600'
                      }`}>
                        {rf.month2Check?.status === 'Passed' ? '✓ M2 Passed' : rf.month2Check?.status || 'Scheduled'}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {rf.month2Check?.auditDate || rf.month2Check?.scheduledDate || 'Day 60'}
                      </span>
                    </div>
                  </td>

                  <td className="p-3">
                    <div className="space-y-0.5">
                      <span className={`font-bold block text-xs ${
                        rf.month3Check?.status === 'Passed' ? 'text-emerald-700' : 'text-slate-600'
                      }`}>
                        {rf.month3Check?.status === 'Passed' ? '✓ M3 Passed' : rf.month3Check?.status || 'Scheduled'}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {rf.month3Check?.auditDate || rf.month3Check?.scheduledDate || 'Day 90'}
                      </span>
                    </div>
                  </td>

                  <td className="p-3">
                    {rf.sustenanceAchieved ? (
                      <span className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded text-xs">
                        Achieved &amp; Closed
                      </span>
                    ) : (
                      <span className="text-amber-800 font-bold bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-xs">
                        Point Kept Open
                      </span>
                    )}
                  </td>

                  <td className="p-3 font-semibold text-slate-800">
                    {rf.qaCustodian || '—'}
                  </td>

                  <td className="p-3 text-right space-x-1.5">
                    <button
                      onClick={() => onSelectForAction(rf)}
                      className="px-2.5 py-1 bg-slate-900 text-white rounded text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      Audit
                    </button>
                    <button
                      onClick={() => onPrintFlag(rf)}
                      className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 rounded text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                      title="Print official Shopfloor Action Form"
                    >
                      <Printer className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
