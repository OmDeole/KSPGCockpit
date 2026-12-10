import React from 'react';
import { Calendar, Lock, RotateCcw, UserCheck } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { computeTimeGapLabel } from '../../redflagPresets';

interface RedFlagStage4FormProps {
  redFlags: RedFlag[];
  selectedFlagId: string;
  setSelectedFlagId: (id: string) => void;
  activeFlag: RedFlag | null;
  qaVerifierName: string;
  setQaVerifierName: (v: string) => void;
  qaVerificationNotes: string;
  setQaVerificationNotes: (v: string) => void;
  isQualityAuthorized: boolean;
  canStartSustenance: boolean;
  canRejectContainment: boolean;
  canReturnForCorrections: boolean;
  canApproveContainment: boolean;
  onQualitySubmit: (decision: 'approve_containment' | 'start_sustenance' | 'reject_containment' | 'return_rootcause') => void;
}

export function RedFlagStage4Form(p: RedFlagStage4FormProps) {
  return (
    <div className="p-6 sm:p-8 space-y-6">
      <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-black text-emerald-950 uppercase font-mono tracking-wide flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-700" />
            <span>Stage 4: Quality Custodian Verification &amp; 3-Month Sustenance Form</span>
          </span>
        </div>

        <div className="min-w-[280px]">
          <label className="block text-xs font-mono font-bold text-emerald-900 uppercase mb-1">
            Select Red Flag for QA Review:
          </label>
          <select
            value={p.selectedFlagId}
            onChange={(e) => p.setSelectedFlagId(e.target.value)}
            className="w-full px-3 py-2 bg-white border-2 border-emerald-400 rounded-xl text-xs font-bold text-slate-900 outline-none"
          >
            {p.redFlags.map(rf => (
              <option key={rf.id} value={rf.id}>
                {rf.redFlagNo} — {rf.stationName} ({rf.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {p.activeFlag ? (
        <>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <span className="font-mono text-xs font-bold text-slate-900">
                Incident Audit: {p.activeFlag.redFlagNo} ({p.activeFlag.stationName})
              </span>
              <span className="text-xs font-mono font-bold text-slate-900 bg-slate-200 px-3 py-1 rounded-xl">
                Time Gap: {p.activeFlag.containmentTimeGap || computeTimeGapLabel(p.activeFlag.raisedTimestamp, p.activeFlag.containmentTimestamp)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white p-3.5 rounded-xl border border-rose-200 space-y-2">
                <span className="text-xs font-bold text-rose-700 uppercase font-mono block">
                  1. Initiator Point of Defect (T0)
                </span>
                <div className="aspect-video bg-rose-50/40 rounded-xl overflow-hidden border border-rose-100 flex items-center justify-center">
                  {p.activeFlag.evidencePhoto ? (
                    <img crossOrigin="anonymous" src={p.activeFlag.evidencePhoto} alt="T0" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">No Photo</span>
                  )}
                </div>
                <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded-lg">
                  <strong>Defect:</strong> {p.activeFlag.redFlagDescription}
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-emerald-200 space-y-2">
                <span className="text-xs font-bold text-emerald-700 uppercase font-mono block">
                  2. Target Containment Photo (T1)
                </span>
                <div className="aspect-video bg-emerald-50/40 rounded-xl overflow-hidden border border-emerald-100 flex items-center justify-center">
                  {p.activeFlag.countermeasurePhoto || p.activeFlag.closureEvidence ? (
                    <img crossOrigin="anonymous" src={p.activeFlag.countermeasurePhoto || p.activeFlag.closureEvidence} alt="T1" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-amber-700 font-bold">Pending Target Containment Photo</span>
                  )}
                </div>
                <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded-lg">
                  <strong>Containment:</strong> {p.activeFlag.containmentAction || 'Pending'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-3">
              Quality Custodian Sign-Off &amp; 3-Month Sustenance Authorization
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">QA Custodian Name</label>
                <input
                  type="text"
                  value={p.qaVerifierName}
                  onChange={(e) => p.setQaVerifierName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quality Remarks / Verification Guidance</label>
                <input
                  type="text"
                  value={p.qaVerificationNotes}
                  onChange={(e) => p.setQaVerificationNotes(e.target.value)}
                  placeholder="Enter QA verification notes on quarantine lot & poka-yoke..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none"
                />
              </div>
            </div>

            {p.isQualityAuthorized ? (
              <div className="space-y-3 pt-3 border-t border-slate-200">
                {p.activeFlag.status === 'Contained' && !p.canStartSustenance && (
                  <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900 font-medium">
                    Stage 3 (5-Why Root Cause &amp; CAPA) is still pending from Action Owner ({p.activeFlag.targetPerson}). Approve or return Containment first; CAPA approval becomes available once Action Owner submits Stage 3.
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.canRejectContainment && (
                      <button
                        type="button"
                        onClick={() => p.onQualitySubmit('reject_containment')}
                        className="px-4 py-2.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer"
                      >
                        ✕ Reject Containment (Return Stage 2)
                      </button>
                    )}
                    {p.canReturnForCorrections && (
                      <button
                        type="button"
                        onClick={() => p.onQualitySubmit('return_rootcause')}
                        className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Return to Action Owner for Corrections</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {p.canApproveContainment && (
                      <button
                        type="button"
                        onClick={() => p.onQualitySubmit('approve_containment')}
                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                      >
                        ✓ Verify Containment &amp; Quarantine
                      </button>
                    )}

                    {p.canStartSustenance && (
                      <button
                        type="button"
                        onClick={() => p.onQualitySubmit('start_sustenance')}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>APPROVE CAPA &amp; INITIATE 3-MONTH SUSTENANCE (KEEP OPEN)</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-100 border border-slate-300 rounded-xl text-xs text-slate-700 flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  Stage 4 Quality verification is locked for status <strong>{p.activeFlag.status}</strong> or requires a Quality Reviewer / Coordinator role.
                </span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="p-8 text-center text-slate-500 text-xs font-mono">
          No Red Flag available. Select an incident in Stage 2 first.
        </div>
      )}
    </div>
  );
}
