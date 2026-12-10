import React from 'react';
import { CheckCircle2, Compass, FileText, Settings, ShieldCheck, UserCheck } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../utils';

export function KaizenReviewTable({
  filteredKaizens,
  onOpenReviewModal,
  onOpenImpactModal,
  onOpenA3Sheet,
  onOpenPresentation,
}: {
  filteredKaizens: Kaizen[];
  onOpenReviewModal: (k: Kaizen) => void;
  onOpenImpactModal: (k: Kaizen) => void;
  onOpenA3Sheet: (id: string) => void;
  onOpenPresentation: (k: Kaizen) => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden animate-fade-in">
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse min-w-[1700px]">
          <thead>
            <tr className="bg-slate-900 text-white font-mono text-xs uppercase tracking-wider">
              <th className="p-3 border-r border-slate-800 w-[230px] bg-amber-500 text-slate-950 font-black text-center sticky left-0 z-10 shadow-xs">
                ⚡ Committee Review Actions
              </th>
              <th className="p-3 border-r border-slate-800 w-[110px]">SR No & Month</th>
              <th className="p-3 border-r border-slate-800 w-[240px]">Kaizen Title & Initiator</th>
              <th className="p-3 border-r border-slate-800 w-[180px]">Location & Station</th>
              <th className="p-3 border-r border-slate-800 w-[260px]">Problem / Before Status</th>
              <th className="p-3 border-r border-slate-800 w-[260px]">Countermeasure / After</th>
              <th className="p-3 border-r border-slate-800 w-[130px] text-center">PQCDSM Benefits</th>
              <th className="p-3 border-r border-slate-800 w-[120px] text-right">Audited Savings</th>
              <th className="p-3 border-r border-slate-800 w-[120px] text-center">Classification</th>
              <th className="p-3 border-r border-slate-800 w-[100px] text-center">Status</th>
              <th className="p-3 border-r border-slate-800 w-[160px] text-center">5M & Process Impact</th>
              <th className="p-3 w-[150px]">Committee Remark</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-sans text-slate-700">
            {filteredKaizens.length === 0 ? (
              <tr>
                <td colSpan={12} className="p-8 text-center text-slate-400 font-medium">
                  No matching Kaizen entries found for the current filters.
                </td>
              </tr>
            ) : (
              filteredKaizens.map(k => (
                <tr
                  key={k.id}
                  className={`hover:bg-amber-50/30 transition-colors group ${
                    k.status === 'Pending' ? 'bg-amber-50/10' : ''
                  }`}
                >
                  <td className="p-2 border-r border-slate-200 text-center bg-white group-hover:bg-amber-50/40 sticky left-0 z-10 shadow-xs">
                    <div className="flex items-center justify-center space-x-1">
                      {k.status !== 'Pending' ? (
                        <button
                          type="button"
                          disabled
                          className="px-2.5 py-1.5 bg-slate-100 text-slate-500 rounded-lg text-xs font-bold uppercase border border-slate-300 flex items-center space-x-1 cursor-not-allowed opacity-80"
                          title="Committee Review is completed and decision is locked"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Reviewed</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenReviewModal(k)}
                          className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-black uppercase transition flex items-center space-x-1 cursor-pointer border border-amber-300 shadow-2xs"
                          title="Audit PQCDSM, Cost Savings & Decision"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenImpactModal(k)}
                        className="px-2 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1 cursor-pointer border border-slate-800"
                        title="Evaluate 5M, Safety, PFD & PFMEA Impacts"
                      >
                        <Settings className="w-3 h-3 text-amber-400" />
                        <span>5M Impact</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenA3Sheet(k.id)}
                        className="p-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold transition cursor-pointer border border-indigo-200"
                        title="Open A3 Sheet Replica View"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenPresentation(k)}
                        className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold transition cursor-pointer border border-emerald-200"
                        title="Launch Fullscreen Slides"
                      >
                        <Compass className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>

                  <td className="p-3 border-r border-slate-200 font-mono">
                    <span className="font-bold text-slate-900 block">{k.srNo}</span>
                    <span className="text-xs text-slate-400 block">{k.month || k.suggestionDate}</span>
                  </td>

                  <td className="p-3 border-r border-slate-200">
                    <span className="font-bold text-slate-900 block line-clamp-2 leading-snug">{k.title}</span>
                    <span className="text-xs text-slate-500 block mt-0.5 font-medium">Logged by: {k.ideaBy}</span>
                  </td>

                  <td className="p-3 border-r border-slate-200 text-xs">
                    <span className="font-bold text-slate-800 block">{k.minifactory}</span>
                    <span className="text-slate-500 block">{k.location}</span>
                    <span className="text-slate-400 block text-xs font-mono">{k.machine}</span>
                  </td>

                  <td className="p-3 border-r border-slate-200">
                    <p className="line-clamp-2 text-slate-700 text-xs leading-snug">{k.problemBefore}</p>
                  </td>

                  <td className="p-3 border-r border-slate-200">
                    <p className="line-clamp-2 text-slate-700 text-xs leading-snug">{k.counterMeasureAfter}</p>
                  </td>

                  <td className="p-3 border-r border-slate-200 text-center font-mono">
                    <div className="grid grid-cols-6 gap-0.5 max-w-[120px] mx-auto">
                      {['p', 'q', 'c', 'd', 's', 'm'].map(key => {
                        const active = k.benefits?.[key as keyof typeof k.benefits];
                        return (
                          <div
                            key={key}
                            className={`text-xs font-black rounded py-0.5 uppercase ${
                              active ? 'bg-slate-900 text-emerald-400' : 'bg-slate-100 text-slate-300'
                            }`}
                          >
                            {key}
                          </div>
                        );
                      })}
                    </div>
                  </td>

                  <td className="p-3 border-r border-slate-200 text-right font-mono font-extrabold text-emerald-600">
                    {formatIndianRupees(k.costSave)}
                  </td>

                  <td className="p-3 border-r border-slate-200 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-extrabold font-mono uppercase ${
                      k.classification === 'Kaizen'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : k.classification === 'Good Point'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}>
                      {k.classification || 'Pending'}
                    </span>
                  </td>

                  <td className="p-3 border-r border-slate-200 text-center">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-extrabold font-mono uppercase ${
                      k.status === 'Approved'
                        ? 'bg-emerald-600 text-white'
                        : k.status === 'Pending'
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : k.status === 'Good Point'
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-red-600 text-white'
                    }`}>
                      {k.status}
                    </span>
                  </td>

                  <td className="p-3 border-r border-slate-200 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenImpactModal(k)}
                      className={`w-full px-2 py-1 rounded-lg text-xs font-mono font-extrabold uppercase transition border flex items-center justify-center space-x-1 cursor-pointer ${
                        k.impactAssessment?.overallClosureStatus === 'Fully Closed'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                          : k.impactAssessment?.overallClosureStatus === 'Actions Allocated'
                          ? 'bg-indigo-100 text-indigo-800 border-indigo-300 hover:bg-indigo-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3 text-amber-500" />
                      <span>
                        {k.impactAssessment?.overallClosureStatus === 'Fully Closed'
                          ? '✓ Closed'
                          : k.impactAssessment?.overallClosureStatus || '5M Impact'}
                      </span>
                    </button>
                  </td>

                  <td className="p-3 text-slate-500 italic max-w-[150px] truncate">
                    {k.remark || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
