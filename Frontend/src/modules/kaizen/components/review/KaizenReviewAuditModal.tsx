import React from 'react';
import { Save, UserCheck, X } from 'lucide-react';
import { Kaizen } from '../../../../types';

export function KaizenReviewAuditModal({
  kaizen,
  classification,
  setClassification,
  status,
  setStatus,
  costSave,
  setCostSave,
  benefits,
  setBenefits,
  verifiedBy,
  setVerifiedBy,
  approvedBy,
  setApprovedBy,
  remark,
  setRemark,
  successMessage,
  onOpenImpactModal,
  onClose,
  onSave,
}: {
  kaizen: Kaizen;
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  setClassification: (v: 'Kaizen' | 'Good Point' | 'Pending' | 'None') => void;
  status: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  setStatus: (v: 'Pending' | 'Approved' | 'Good Point' | 'Rejected') => void;
  costSave: number;
  setCostSave: (v: number) => void;
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  setBenefits: React.Dispatch<React.SetStateAction<{ p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean }>>;
  verifiedBy: string;
  setVerifiedBy: (v: string) => void;
  approvedBy: string;
  setApprovedBy: (v: string) => void;
  remark: string;
  setRemark: (v: string) => void;
  successMessage: string | null;
  onOpenImpactModal: () => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Committee Review & Audit ({kaizen.srNo})
            </span>
            <h3 className="text-base font-bold text-slate-100 leading-snug">
              {kaizen.title}
            </h3>
          </div>
        </div>

        <div className="space-y-4 text-xs font-sans">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400 uppercase font-bold">
                Kaizen Classification
              </label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-100"
              >
                <option value="Kaizen">🏆 Kaizen (High Benefit)</option>
                <option value="Good Point">💡 Good Point (Standard)</option>
                <option value="Pending">⏳ Pending Review</option>
                <option value="None">❌ None / Rejected</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400 uppercase font-bold">
                Approval Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-100"
              >
                <option value="Approved">✅ Approved</option>
                <option value="Good Point">💡 Good Point</option>
                <option value="Pending">⏳ Pending</option>
                <option value="Rejected">❌ Rejected</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              Audited Annual Cost Savings (₹)
            </label>
            <input
              type="number"
              value={costSave}
              onChange={(e) => setCostSave(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-400"
              placeholder="e.g. 85000"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              PQCDSM Benefit Areas
            </label>
            <div className="grid grid-cols-6 gap-1.5 font-mono">
              {(['p', 'q', 'c', 'd', 's', 'm'] as const).map(key => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBenefits({ ...benefits, [key]: !benefits[key] })}
                  className={`py-2 rounded-lg text-center font-black uppercase transition border ${
                    benefits[key]
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-xs'
                      : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400 uppercase font-bold">Verified Sign-off</label>
              <input
                type="text"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400 uppercase font-bold">Approved Sign-off</label>
              <input
                type="text"
                value={approvedBy}
                onChange={(e) => setApprovedBy(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              Committee Remark & Guidance
            </label>
            <textarea
              rows={2}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
              placeholder="Enter audit notes or feedback..."
            />
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-slate-300 font-bold block">5M & Safety Impact Assessment</span>
            </div>
            <button
              type="button"
              onClick={onOpenImpactModal}
              className="px-3 py-1.5 bg-amber-500 text-slate-950 rounded-lg text-xs font-black uppercase hover:bg-amber-400 transition"
            >
              Configure
            </button>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end space-x-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition flex items-center space-x-1.5 shadow-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{successMessage ? '✓ Decision Saved!' : 'Save Decision'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
