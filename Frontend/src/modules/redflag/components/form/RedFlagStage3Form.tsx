import React from 'react';
import { AlertTriangle, Layers, Lock, Save, Sparkles } from 'lucide-react';
import { RedFlag } from '../../../../types';

interface RedFlagStage3FormProps {
  activeFlag: RedFlag | null;
  why1: string;
  setWhy1: (v: string) => void;
  why2: string;
  setWhy2: (v: string) => void;
  why3: string;
  setWhy3: (v: string) => void;
  why4: string;
  setWhy4: (v: string) => void;
  rootCause5Why: string;
  setRootCause5Why: (v: string) => void;
  systematicPermanentAction: string;
  setSystematicPermanentAction: (v: string) => void;
  sopUpdated: boolean;
  setSopUpdated: (v: boolean) => void;
  pfmeaUpdated: boolean;
  setPfmeaUpdated: (v: boolean) => void;
  controlPlanUpdated: boolean;
  setControlPlanUpdated: (v: boolean) => void;
  onePointLessonIssued: boolean;
  setOnePointLessonIssued: (v: boolean) => void;
  error: string | null;
  isRcaAuthorized: boolean;
  canSaveDraft: boolean;
  isSavingDraft: boolean;
  loadRcaPreset: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RedFlagStage3Form(p: RedFlagStage3FormProps) {
  return (
    <form onSubmit={p.onSubmit} className="p-6 sm:p-8 space-y-6">
      <div className="bg-indigo-50 border border-indigo-300 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-black text-indigo-950 uppercase font-mono tracking-wide flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-700" />
            <span>Stage 3: 5-Why Root Cause &amp; Permanent Action Taken (CAPA)</span>
          </span>
        </div>

        <button
          type="button"
          onClick={p.loadRcaPreset}
          className="px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition cursor-pointer shrink-0 flex items-center gap-1.5 shadow-xs"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Auto-Fill 5-Why &amp; CAPA Preset</span>
        </button>
      </div>

      {p.activeFlag ? (
        <>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-3">
              5-Why Root Cause Drill-down (Finding True Technical &amp; Systemic Cause)
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Why 1 (Immediate Symptom):</label>
                <input type="text" value={p.why1} onChange={(e) => p.setWhy1(e.target.value)} placeholder="Why did the defect occur at the station?" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Why 2 (Condition / Mechanism):</label>
                <input type="text" value={p.why2} onChange={(e) => p.setWhy2(e.target.value)} placeholder="Why did that mechanical/process condition arise?" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Why 3 (Control / Standard Gap):</label>
                <input type="text" value={p.why3} onChange={(e) => p.setWhy3(e.target.value)} placeholder="Why did current inspection/check standard fail to prevent it?" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Why 4 (Fail-Safe Absence):</label>
                <input type="text" value={p.why4} onChange={(e) => p.setWhy4(e.target.value)} placeholder="Why was there no poka-yoke or automatic cut-off?" className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none" />
              </div>
              <div className="pt-1">
                <label className="block text-xs font-bold text-rose-900 uppercase mb-1">
                  Final Systemic Root Cause Statement (Why 5) *
                </label>
                <input type="text" required value={p.rootCause5Why} onChange={(e) => p.setRootCause5Why(e.target.value)} placeholder="Final systemic and engineering root cause..." className="w-full px-3 py-2.5 bg-rose-50/50 border border-rose-300 rounded-xl text-xs font-bold text-rose-950 outline-none" />
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-3">
              Permanent Corrective Action (CAPA) &amp; Standardization
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-900 uppercase mb-1.5">
                Permanent Corrective Action / Poka-Yoke Deployed *
              </label>
              <textarea
                required
                rows={3}
                value={p.systematicPermanentAction}
                onChange={(e) => p.setSystematicPermanentAction(e.target.value)}
                placeholder="Specify physical poka-yoke, sensor interlock, tooling modification, or automated inspection deployed..."
                className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:border-slate-900 leading-relaxed"
              />
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase block font-mono">
                Engineering Standardization Required
              </span>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-medium">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={p.sopUpdated} onChange={(e) => p.setSopUpdated(e.target.checked)} />
                  <span>SOP Updated</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={p.pfmeaUpdated} onChange={(e) => p.setPfmeaUpdated(e.target.checked)} />
                  <span>PFMEA Revised</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={p.controlPlanUpdated} onChange={(e) => p.setControlPlanUpdated(e.target.checked)} />
                  <span>Control Plan Revised</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={p.onePointLessonIssued} onChange={(e) => p.setOnePointLessonIssued(e.target.checked)} />
                  <span>OPL Training Given</span>
                </label>
              </div>
            </div>
          </div>

          {p.error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span className="font-bold">{p.error}</span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-slate-200 gap-3">
            <button
              type="button"
              onClick={p.onBack}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              ← Back to Stage 2 (Containment)
            </button>

            {p.isRcaAuthorized ? (
              <div className="flex flex-wrap items-center gap-2">
                {p.canSaveDraft && (
                  <button
                    type="button"
                    disabled={p.isSavingDraft}
                    onClick={p.onSaveDraft}
                    className="px-4 py-2.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>{p.isSavingDraft ? 'Saving...' : 'Save Progress Draft'}</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>SUBMIT STAGE 3 CAPA &amp; ADVANCE TO STAGE 4 (QUALITY VERIFICATION)</span>
                </button>
              </div>
            ) : (
              <div className="px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-600 text-xs font-bold flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500" />
                <span>Read-Only: Only the assigned Action Owner ({p.activeFlag.targetPerson}) can submit Stage 3 CAPA.</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="p-8 text-center text-slate-500 text-xs font-mono">
          No Red Flag available. Select an incident in Stage 2 first.
        </div>
      )}
    </form>
  );
}
