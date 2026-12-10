import React from 'react';
import { Users, Target } from 'lucide-react';

interface TargetPersonStat {
  name: string;
  dept: string;
  totalAssigned: number;
  pendingContainment: number;
  containedCount: number;
  verifiedByQaCount: number;
  quarantinedPcs: number;
  avgGapMins: number;
}

interface RedFlagDashboardMatrixProps {
  targetPersonStats: TargetPersonStat[];
  departments: string[];
  crossMatrix: Record<string, Record<string, number>>;
  originatorDeptFilter: string;
  targetDeptFilter: string;
  onSelectPair: (origDept: string, tgtDept: string) => void;
}

export function RedFlagDashboardMatrix({
  targetPersonStats,
  departments,
  crossMatrix,
  originatorDeptFilter,
  targetDeptFilter,
  onSelectPair
}: RedFlagDashboardMatrixProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              Target Person Containment &amp; Response Scorecard
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Responsibility of Target Person
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-mono text-xs uppercase">
                <th className="p-2.5">Target Person &amp; Dept</th>
                <th className="p-2.5 text-center">Assigned</th>
                <th className="p-2.5 text-center">Contained (T1)</th>
                <th className="p-2.5 text-center">QA Verified</th>
                <th className="p-2.5 text-center">WIP Held</th>
                <th className="p-2.5 text-right">Avg Time Gap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {targetPersonStats.slice(0, 6).map(tp => (
                <tr key={tp.name} className="hover:bg-slate-50">
                  <td className="p-2.5">
                    <span className="font-bold text-slate-900 block">{tp.name}</span>
                    <span className="text-xs text-amber-700 font-mono font-semibold">{tp.dept}</span>
                  </td>
                  <td className="p-2.5 text-center font-mono font-bold text-slate-900">
                    {tp.totalAssigned}
                  </td>
                  <td className="p-2.5 text-center font-mono">
                    <span className="font-bold text-emerald-700">{tp.containedCount}</span>
                    {tp.pendingContainment > 0 && (
                      <span className="ml-1 text-xs bg-rose-100 text-rose-700 px-1 rounded font-bold">
                        {tp.pendingContainment} Open
                      </span>
                    )}
                  </td>
                  <td className="p-2.5 text-center font-mono font-bold text-indigo-700">
                    {tp.verifiedByQaCount}
                  </td>
                  <td className="p-2.5 text-center font-mono text-rose-700 font-bold">
                    {tp.quarantinedPcs} pcs
                  </td>
                  <td className="p-2.5 text-right font-mono font-bold text-slate-800">
                    {tp.avgGapMins > 0 ? `${tp.avgGapMins}m` : 'Pending'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <Target className="w-4 h-4 text-rose-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
              Initiator × Target Department Matrix (Anyone on Anyone)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Click cell to filter pair
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-mono text-xs uppercase">
                <th className="p-2 font-bold border-r border-slate-200">Initiator \ Target</th>
                {departments.map(dept => (
                  <th key={dept} className="p-2 font-bold text-center border-r border-slate-200 last:border-r-0">
                    {dept.split(' ')[0]}
                  </th>
                ))}
                <th className="p-2 font-bold text-center bg-slate-200">Total</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((origDept, idx) => {
                const rowTotal = departments.reduce((sum, tgt) => sum + (crossMatrix[origDept]?.[tgt] || 0), 0);
                return (
                  <tr key={origDept} className={`border-b border-slate-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                    <td className="p-2 font-bold text-slate-800 border-r border-slate-200 font-mono text-xs">
                      {origDept.split(' ')[0]}
                    </td>
                    {departments.map(tgtDept => {
                      const count = crossMatrix[origDept]?.[tgtDept] || 0;
                      const isSelected = originatorDeptFilter === origDept && targetDeptFilter === tgtDept;
                      return (
                        <td
                          key={tgtDept}
                          onClick={() => {
                            if (count > 0) onSelectPair(origDept, tgtDept);
                          }}
                          className={`p-2 text-center font-mono font-bold border-r border-slate-200 last:border-r-0 transition ${
                            isSelected
                              ? 'bg-rose-600 text-white cursor-pointer'
                              : count > 0
                              ? 'bg-rose-50 text-rose-700 font-black hover:bg-rose-100 cursor-pointer'
                              : 'text-slate-300'
                          }`}
                        >
                          {count > 0 ? count : '-'}
                        </td>
                      );
                    })}
                    <td className="p-2 text-center font-mono font-black text-slate-900 bg-slate-100/60">
                      {rowTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
