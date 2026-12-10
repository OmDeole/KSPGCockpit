import React from 'react';
import {
  Award,
  Lightbulb,
  XCircle,
  AlertCircle,
  CheckCircle2,
  Save,
  IndianRupee,
  FileText,
  ZoomIn,
  UserCheck
} from 'lucide-react';
import { Kaizen } from '../../../../types';

export function KaizenSlide1Before({
  kaizen,
  onZoomPhoto
}: {
  kaizen: Kaizen;
  onZoomPhoto: (target: { url: string; title: string }) => void;
}) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-sm grid grid-cols-2 md:grid-cols-4 gap-4 text-sm font-mono">
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">Kaizen Title</span>
          <span className="font-bold text-slate-900 text-base">{kaizen.title}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">Suggested By</span>
          <span className="font-bold text-slate-900 text-base">{kaizen.ideaBy}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">Location / Machine</span>
          <span className="font-bold text-slate-900 text-base">{kaizen.location} - {kaizen.machine}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">Suggestion Date</span>
          <span className="font-bold text-slate-900 text-base">{kaizen.suggestionDate || kaizen.createdAt}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-red-800 font-mono flex items-center space-x-2 border-b border-slate-200 pb-3">
              <FileText className="w-5 h-5 text-red-600" />
              <span>Problem Before Improvement</span>
            </h3>
            <p className="mt-4 text-base sm:text-lg font-medium text-slate-900 leading-relaxed bg-red-50/50 p-5 rounded-xl border border-red-100">
              {kaizen.problemBefore || 'No problem before detailed.'}
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono space-y-1">
            <span className="text-slate-500 block font-bold uppercase">Prepared By:</span>
            <span className="font-bold text-slate-800 text-sm">{kaizen.preparedBy || kaizen.ideaBy}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 font-mono">
              🔴 Photo Before (Defect Condition)
            </h3>
            {kaizen.photoBeforeUrl && (
              <button
                type="button"
                onClick={() => onZoomPhoto({ url: kaizen.photoBeforeUrl!, title: `BEFORE: ${kaizen.title}` })}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-mono font-bold transition flex items-center space-x-1 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Enlarge</span>
              </button>
            )}
          </div>

          <div
            onClick={() => kaizen.photoBeforeUrl && onZoomPhoto({ url: kaizen.photoBeforeUrl, title: `BEFORE IMPROVEMENT: ${kaizen.title}` })}
            className="bg-slate-50 p-2 rounded-xl border border-slate-200 aspect-video flex items-center justify-center overflow-hidden cursor-pointer group relative hover:border-indigo-400 transition"
          >
            {kaizen.photoBeforeUrl ? (
              <>
                <img src={kaizen.photoBeforeUrl} alt="Photo Before" className="max-h-full max-w-full object-contain rounded-lg group-hover:scale-102 transition-transform" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-mono text-xs font-bold space-x-1">
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to Zoom High-Res</span>
                </div>
              </>
            ) : (
              <span className="text-slate-400 text-sm italic">No photo before uploaded</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function KaizenSlide2After({
  kaizen,
  onZoomPhoto
}: {
  kaizen: Kaizen;
  onZoomPhoto: (target: { url: string; title: string }) => void;
}) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-emerald-800 font-mono flex items-center space-x-2 border-b border-slate-200 pb-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Countermeasure / Improvement Action</span>
            </h3>
            <p className="mt-4 text-base sm:text-lg font-medium text-slate-900 leading-relaxed bg-emerald-50/50 p-5 rounded-xl border border-emerald-100">
              {kaizen.counterMeasureAfter || 'No countermeasure detailed.'}
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500 font-bold">Implemented By:</span>
              <span className="font-bold text-slate-900">{kaizen.implementedBy || kaizen.ideaBy}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-bold">Implemented Date:</span>
              <span className="font-bold text-slate-900">{kaizen.implementedDate || 'Completed'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-emerald-800 font-mono">
              🟢 Photo After (Improved Condition)
            </h3>
            {kaizen.photoAfterUrl && (
              <button
                type="button"
                onClick={() => onZoomPhoto({ url: kaizen.photoAfterUrl!, title: `AFTER: ${kaizen.title}` })}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-mono font-bold transition flex items-center space-x-1 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Enlarge</span>
              </button>
            )}
          </div>

          <div
            onClick={() => kaizen.photoAfterUrl && onZoomPhoto({ url: kaizen.photoAfterUrl, title: `AFTER IMPROVEMENT: ${kaizen.title}` })}
            className="bg-slate-50 p-2 rounded-xl border border-slate-200 aspect-video flex items-center justify-center overflow-hidden cursor-pointer group relative hover:border-emerald-400 transition"
          >
            {kaizen.photoAfterUrl ? (
              <>
                <img src={kaizen.photoAfterUrl} alt="Photo After" className="max-h-full max-w-full object-contain rounded-lg group-hover:scale-102 transition-transform" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-mono text-xs font-bold space-x-1">
                  <ZoomIn className="w-4 h-4" />
                  <span>Click to Zoom High-Res</span>
                </div>
              </>
            ) : (
              <span className="text-slate-400 text-sm italic">No photo after uploaded</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function KaizenSlide3Impact({
  kaizen,
  costSave,
  benefits,
  onToggleBenefit
}: {
  kaizen: Kaizen;
  costSave: number;
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  onToggleBenefit: (key: 'p' | 'q' | 'c' | 'd' | 's' | 'm') => void;
}) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold text-emerald-100 uppercase tracking-widest block">
            Verified Annual Cost Savings
          </span>
          <div className="text-4xl sm:text-5xl font-black font-mono mt-1 flex items-center">
            <IndianRupee className="w-10 h-10 mr-1 text-emerald-200" />
            <span>{(costSave || kaizen.costSave || 0).toLocaleString('en-IN')}</span>
            <span className="text-lg text-emerald-200 ml-2 font-normal">/ year</span>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/20 text-xs font-mono text-white text-right space-y-1">
          <div>Minifactory: <span className="font-bold">{kaizen.minifactory}</span></div>
          <div>Area: <span className="font-bold">{kaizen.area || kaizen.location}</span></div>
        </div>
      </div>

      <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-black uppercase tracking-wider text-indigo-800 font-mono flex items-center space-x-2 border-b border-slate-200 pb-3">
          <Award className="w-5 h-5 text-indigo-600" />
          <span>PQCDSM Benefit Categories Verified</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { key: 'p' as const, label: 'P - Productivity', color: 'bg-blue-50 text-blue-900 border-blue-200' },
            { key: 'q' as const, label: 'Q - Quality', color: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
            { key: 'c' as const, label: 'C - Cost', color: 'bg-amber-50 text-amber-900 border-amber-200' },
            { key: 'd' as const, label: 'D - Delivery', color: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
            { key: 's' as const, label: 'S - Safety', color: 'bg-red-50 text-red-900 border-red-200' },
            { key: 'm' as const, label: 'M - Morale', color: 'bg-purple-50 text-purple-900 border-purple-200' },
          ].map((m) => {
            const active = benefits[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => onToggleBenefit(m.key)}
                className={`p-4 rounded-xl border font-mono font-bold text-xs transition text-center cursor-pointer flex flex-col items-center justify-center space-y-2 ${
                  active
                    ? `${m.color} shadow-sm ring-2 ring-indigo-500`
                    : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${active ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                  {active ? '✓' : ''}
                </div>
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-2">
        <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 font-mono">
          Result / Quantitative Impact Summary
        </h3>
        <p className="text-base text-slate-800 font-medium bg-slate-50 p-4 rounded-xl border border-slate-200">
          {kaizen.result || 'No specific outcome summary documented.'}
        </p>
      </div>
    </div>
  );
}

export function KaizenSlide4Review({
  classification,
  status,
  costSave,
  approvedBy,
  verifiedBy,
  remark,
  saveSuccessMsg,
  setClassification,
  setStatus,
  setCostSave,
  setApprovedBy,
  setVerifiedBy,
  setRemark,
  onSaveDecision
}: {
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  status: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  costSave: number;
  approvedBy: string;
  verifiedBy: string;
  remark: string;
  saveSuccessMsg: string;
  setClassification: (v: 'Kaizen' | 'Good Point' | 'Pending' | 'None') => void;
  setStatus: (v: 'Pending' | 'Approved' | 'Good Point' | 'Rejected') => void;
  setCostSave: (v: number) => void;
  setApprovedBy: (v: string) => void;
  setVerifiedBy: (v: string) => void;
  setRemark: (v: string) => void;
  onSaveDecision: (e?: React.FormEvent) => void;
}) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-slate-200 pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-black uppercase tracking-wider text-indigo-900 font-mono flex items-center space-x-2">
              <UserCheck className="w-6 h-6 text-indigo-600" />
              <span>Committee Decision & Official Sign-off</span>
            </h3>
          </div>

          {saveSuccessMsg && (
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-mono font-bold text-xs rounded-lg animate-fade-in border border-emerald-300">
              ✓ {saveSuccessMsg}
            </span>
          )}
        </div>

        <form onSubmit={onSaveDecision} className="space-y-6">
          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase tracking-wide mb-2">
              1. Classification Decision
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => {
                  setClassification('Kaizen');
                  setStatus('Approved');
                }}
                className={`p-4 rounded-xl border text-sm font-black font-mono transition cursor-pointer flex items-center justify-center space-x-2 ${
                  classification === 'Kaizen'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-emerald-50'
                }`}
              >
                <Award className="w-5 h-5" />
                <span>🏆 KAIZEN</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setClassification('Good Point');
                  setStatus('Good Point');
                }}
                className={`p-4 rounded-xl border text-sm font-black font-mono transition cursor-pointer flex items-center justify-center space-x-2 ${
                  classification === 'Good Point'
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-amber-50'
                }`}
              >
                <Lightbulb className="w-5 h-5" />
                <span>💡 GOOD POINT</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setClassification('None');
                  setStatus('Rejected');
                }}
                className={`p-4 rounded-xl border text-sm font-bold font-mono transition cursor-pointer flex items-center justify-center space-x-2 ${
                  status === 'Rejected'
                    ? 'bg-red-600 text-white border-red-600 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-red-50'
                }`}
              >
                <XCircle className="w-5 h-5" />
                <span>❌ REJECT</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setClassification('Pending');
                  setStatus('Pending');
                }}
                className={`p-4 rounded-xl border text-sm font-bold font-mono transition cursor-pointer flex items-center justify-center space-x-2 ${
                  status === 'Pending'
                    ? 'bg-slate-700 text-white border-slate-700 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <AlertCircle className="w-5 h-5" />
                <span>⏳ HOLD</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase tracking-wide mb-1">
                Audited Cost Savings (₹ / year)
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  value={costSave}
                  onChange={(e) => setCostSave(Number(e.target.value))}
                  placeholder="0"
                  className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-base font-mono font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase tracking-wide mb-1">
                Approved By (Supervisor)
              </label>
              <input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                placeholder="Supervisor Name"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold font-mono text-slate-700 uppercase tracking-wide mb-1">
                Verified By (Kaizen Lead)
              </label>
              <input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                placeholder="Kaizen Lead Name"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold font-mono text-slate-700 uppercase tracking-wide mb-1">
              Committee Review Remarks & Feedback
            </label>
            <textarea
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Add official notes, commendations, or required changes..."
              className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-700 hover:from-indigo-700 hover:to-violet-800 text-white font-black text-sm rounded-xl font-mono uppercase tracking-wider transition cursor-pointer flex items-center justify-center space-x-2 shadow-md shadow-indigo-200"
          >
            <Save className="w-5 h-5" />
            <span>Save Official Committee Review Decision</span>
          </button>
        </form>
      </div>
    </div>
  );
}
