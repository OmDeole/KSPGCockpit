import React from 'react';
import { ChevronDown, ChevronUp, Eye, Maximize2, Trophy, UserCheck } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../utils';

export function KaizenSpreadsheetMobileCards({
  filteredKaizens,
  expandedRowId,
  setExpandedRowId,
  getPQCDSMString,
  onSelectKaizen,
  onOpenPresentation,
  onOpenCommitteeReview,
  onOpenCftVote
}: {
  filteredKaizens: Kaizen[];
  expandedRowId: string | null;
  setExpandedRowId: (id: string | null) => void;
  getPQCDSMString: (benefits: Kaizen['benefits']) => string;
  onSelectKaizen: (k: Kaizen) => void;
  onOpenPresentation: (k: Kaizen) => void;
  onOpenCommitteeReview: (k: Kaizen) => void;
  onOpenCftVote: (k: Kaizen) => void;
}) {
  return (
    <div className="block md:hidden divide-y divide-slate-100">
      {filteredKaizens.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs">
          No matching records found.
        </div>
      ) : (
        filteredKaizens.map(k => {
          const isExpanded = expandedRowId === k.id;
          return (
            <div key={k.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-slate-900">{k.srNo}</span>
                <div className="flex space-x-1.5">
                  <span className={`px-2 py-0.5 text-xs font-bold rounded-sm uppercase font-mono ${
                    k.status === 'Approved' || k.status === 'Good Point'
                      ? 'bg-emerald-100 text-emerald-800'
                      : k.status === 'Rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {k.status}
                  </span>
                  {k.classification !== 'Pending' && k.classification !== 'None' && (
                    <span className="px-2 py-0.5 text-xs font-black rounded-sm bg-yellow-200 text-yellow-900 uppercase font-mono">
                      {k.classification}
                    </span>
                  )}
                </div>
              </div>

              <div onClick={() => onSelectKaizen(k)} className="cursor-pointer">
                <h4 className="text-sm font-bold text-slate-800 leading-snug">{k.title}</h4>
                <p className="text-xs text-slate-500 font-medium mt-1">Logged by: {k.ideaBy} • {k.minifactory}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectKaizen(k)}
                  className="px-2.5 py-1 bg-slate-900 text-white rounded text-xs font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3 text-amber-400" />
                  <span>Blowup Form</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPresentation(k)}
                  className="px-2.5 py-1 bg-indigo-600 text-white rounded text-xs font-bold flex items-center space-x-1 cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span>Slides</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCommitteeReview(k)}
                  className="px-2.5 py-1 bg-amber-500 text-slate-950 rounded text-xs font-black flex items-center space-x-1 cursor-pointer"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCftVote(k)}
                  className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs font-extrabold flex items-center space-x-1 cursor-pointer"
                >
                  <Trophy className="w-3 h-3 text-amber-300" />
                  <span>Vote</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setExpandedRowId(isExpanded ? null : k.id)}
                className="w-full py-1 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-center space-x-1.5 text-xs font-bold text-slate-600 cursor-pointer"
              >
                <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {isExpanded && (
                <div className="bg-slate-50 p-3 rounded-lg text-xs space-y-2 border border-slate-100 divide-y divide-slate-200/60 font-medium">
                  <div className="pt-1.5 first:pt-0">
                    <span className="text-slate-400 block font-bold text-xs font-mono uppercase">Problem:</span>
                    <p className="text-slate-700 whitespace-pre-wrap leading-normal">{k.problemBefore}</p>
                  </div>
                  <div className="pt-2">
                    <span className="text-slate-400 block font-bold text-xs font-mono uppercase">Countermeasure:</span>
                    <p className="text-slate-700 whitespace-pre-wrap leading-normal">{k.counterMeasureAfter}</p>
                  </div>
                  <div className="pt-2 grid grid-cols-2 gap-2 text-xs font-mono">
                    <div>
                      <span className="text-slate-400 font-bold uppercase block">Station:</span>
                      <span className="text-slate-800">{k.machine || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold uppercase block">Location:</span>
                      <span className="text-slate-800">{k.location || '-'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold uppercase block">Cost Savings:</span>
                      <span className="text-emerald-700 font-bold">{formatIndianRupees(k.costSave)}/yr</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold uppercase block">PQCDSM Benefits:</span>
                      <span className="text-slate-800">{getPQCDSMString(k.benefits)}</span>
                    </div>
                  </div>
                  {k.remark && (
                    <div className="pt-2">
                      <span className="text-amber-800 block font-bold text-xs font-mono uppercase">Committee Remark:</span>
                      <p className="text-amber-900 italic">{k.remark}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
