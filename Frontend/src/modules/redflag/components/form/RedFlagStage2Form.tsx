import React from 'react';
import {
  AlertTriangle,
  Camera,
  Clock,
  Lock,
  MessageSquare,
  PackageCheck,
  Save,
  Sparkles,
  Upload
} from 'lucide-react';
import { RedFlag } from '../../../../types';
import { computeTimeGapLabel } from '../../redflagPresets';

interface RedFlagStage2FormProps {
  redFlags: RedFlag[];
  selectedFlagId: string;
  setSelectedFlagId: (id: string) => void;
  activeFlag: RedFlag | null;
  latestReturnFeedback: string | null;
  containmentTimestamp: string;
  setContainmentTimestamp: (v: string) => void;
  photoAfter: string;
  targetActionBy: string;
  setTargetActionBy: (v: string) => void;
  quarantineTagNo: string;
  setQuarantineTagNo: (v: string) => void;
  quarantineLocation: string;
  setQuarantineLocation: (v: string) => void;
  suspectQtyQuarantined: number;
  setSuspectQtyQuarantined: (v: number) => void;
  sortingQtyInspected: number;
  setSortingQtyInspected: (v: number) => void;
  sortingQtyOk: number;
  setSortingQtyOk: (v: number) => void;
  sortingQtyRejected: number;
  setSortingQtyRejected: (v: number) => void;
  containmentAction: string;
  setContainmentAction: (v: string) => void;
  error: string | null;
  isTargetAuthorized: boolean;
  canSaveDraft: boolean;
  isSavingDraft: boolean;
  loadContainmentPreset: () => void;
  onOpenCamera: () => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RedFlagStage2Form(p: RedFlagStage2FormProps) {
  return (
    <form onSubmit={p.onSubmit} className="p-6 sm:p-8 space-y-6">
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-black text-amber-950 uppercase font-mono tracking-wide flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-amber-700" />
            <span>Stage 2: Immediate Containment &amp; Quarantine Controls Form</span>
          </span>
        </div>

        <div className="min-w-[280px]">
          <label className="block text-xs font-mono font-bold text-amber-900 uppercase mb-1">
            Select Red Flag for Containment:
          </label>
          <select
            value={p.selectedFlagId}
            onChange={(e) => p.setSelectedFlagId(e.target.value)}
            className="w-full px-3 py-2 bg-white border-2 border-amber-400 rounded-xl text-xs font-bold text-slate-900 outline-none"
          >
            {p.redFlags.map(rf => (
              <option key={rf.id} value={rf.id}>
                {rf.redFlagNo} — Target: {rf.targetPerson || rf.targetDepartment} ({rf.status})
              </option>
            ))}
          </select>
        </div>
      </div>

      {p.activeFlag ? (
        <>
          {p.latestReturnFeedback && (
            <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl text-xs text-rose-900 flex items-start gap-2.5">
              <MessageSquare className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-black uppercase block text-xs text-rose-700">Quality Feedback / Returned Remarks:</span>
                <span className="font-semibold">{p.latestReturnFeedback}</span>
              </div>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-2">
              <div className="text-xs">
                <span className="font-mono font-bold text-slate-800">{p.activeFlag.redFlagNo}</span>
                <span className="mx-2 text-slate-300">|</span>
                <span>Initiator: <strong>{p.activeFlag.raisedBy}</strong> ({p.activeFlag.raisedByDepartment})</span>
                <span className="mx-2 text-slate-300">➔</span>
                <span>Target Person: <strong className="text-amber-700">{p.activeFlag.targetPerson}</strong> ({p.activeFlag.targetDepartment})</span>
              </div>

              <div className="flex items-center gap-2 bg-slate-900 text-white px-3 py-1.5 rounded-xl text-xs font-mono">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Time Gap (T0➔T1):</span>
                <strong className="text-amber-400">
                  {computeTimeGapLabel(
                    p.activeFlag.raisedTimestamp || p.activeFlag.raisedDate,
                    p.containmentTimestamp.replace('T', ' ')
                  )}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-rose-700 uppercase">1. Initiator Point-of-Defect (T0)</span>
                  <span className="text-xs text-slate-500">{p.activeFlag.raisedTimestamp || p.activeFlag.raisedDate}</span>
                </div>
                <div className="aspect-video bg-rose-50/30 rounded-xl overflow-hidden border border-rose-200 flex items-center justify-center">
                  {p.activeFlag.evidencePhoto ? (
                    <img crossOrigin="anonymous" src={p.activeFlag.evidencePhoto} alt="T0" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">No Photo</span>
                  )}
                </div>
                <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <strong>Defect:</strong> {p.activeFlag.redFlagDescription}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl border-2 border-emerald-300 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-emerald-700 uppercase">2. Target Containment Photo (T1) *</span>
                  <span className="text-xs text-slate-500">{p.containmentTimestamp.replace('T', ' ')}</span>
                </div>
                <div className="aspect-video bg-emerald-50/30 rounded-xl overflow-hidden border border-emerald-200 flex items-center justify-center">
                  <img crossOrigin="anonymous" src={p.photoAfter} alt="T1" className="w-full h-full object-contain" />
                </div>
                <div className="flex items-center space-x-2 pt-1">
                  <button
                    type="button"
                    onClick={p.onOpenCamera}
                    className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capture Containment Photo</span>
                  </button>
                  <label className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" onChange={p.onPhotoUpload} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider">
                Immediate Containment Action &amp; Physical Quarantine Controls
              </h3>
              <button
                type="button"
                onClick={p.loadContainmentPreset}
                className="px-2.5 py-1 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg transition cursor-pointer flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto-Fill Containment Preset</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Target Person Executing *</label>
                <input type="text" required value={p.targetActionBy} onChange={(e) => p.setTargetActionBy(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Containment Time (T1) *</label>
                <input type="datetime-local" value={p.containmentTimestamp} onChange={(e) => p.setContainmentTimestamp(e.target.value)} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quarantine Hold Tag No *</label>
                <input type="text" required value={p.quarantineTagNo} onChange={(e) => p.setQuarantineTagNo(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono font-bold text-rose-700 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Quarantine Bay / Cage *</label>
                <input type="text" required value={p.quarantineLocation} onChange={(e) => p.setQuarantineLocation(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-slate-200">
              <div className="bg-rose-50/70 p-3 rounded-xl border border-rose-200">
                <label className="block text-xs font-bold text-rose-800 uppercase mb-1">Suspect WIP Quarantined (Pcs) *</label>
                <input type="number" min="0" value={p.suspectQtyQuarantined} onChange={(e) => p.setSuspectQtyQuarantined(parseInt(e.target.value) || 0)} className="w-full px-2.5 py-1.5 bg-white border border-rose-300 rounded text-sm font-mono font-black text-rose-700 outline-none" />
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">100% Sorting Inspected</label>
                <input type="number" min="0" value={p.sortingQtyInspected} onChange={(e) => p.setSortingQtyInspected(parseInt(e.target.value) || 0)} className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded text-sm font-mono font-bold text-slate-800 outline-none" />
              </div>
              <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200">
                <label className="block text-xs font-bold text-emerald-800 uppercase mb-1">Sorting OK Released</label>
                <input type="number" min="0" value={p.sortingQtyOk} onChange={(e) => p.setSortingQtyOk(parseInt(e.target.value) || 0)} className="w-full px-2.5 py-1.5 bg-white border border-emerald-300 rounded text-sm font-mono font-bold text-emerald-700 outline-none" />
              </div>
              <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200">
                <label className="block text-xs font-bold text-amber-800 uppercase mb-1">Rejected / Scrap</label>
                <input type="number" min="0" value={p.sortingQtyRejected} onChange={(e) => p.setSortingQtyRejected(parseInt(e.target.value) || 0)} className="w-full px-2.5 py-1.5 bg-white border border-amber-300 rounded text-sm font-mono font-bold text-amber-800 outline-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 uppercase mb-1.5">Immediate Containment Action Description *</label>
              <textarea
                required
                rows={3}
                value={p.containmentAction}
                onChange={(e) => p.setContainmentAction(e.target.value)}
                placeholder="Describe immediate physical containment: machine stop, boundary tagging, WIP quarantine bay placement, temporary sorting criteria..."
                className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:border-slate-900 leading-relaxed"
              />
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
              ← Back to Stage 1 (Initiator)
            </button>

            {p.isTargetAuthorized ? (
              <div className="flex flex-wrap items-center gap-2">
                {p.canSaveDraft && (
                  <button
                    type="button"
                    disabled={p.isSavingDraft}
                    onClick={p.onSaveDraft}
                    className="px-4 py-2.5 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>{p.isSavingDraft ? 'Saving...' : 'Save Progress Draft'}</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="px-7 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>SUBMIT STAGE 2 CONTAINMENT &amp; ADVANCE TO STAGE 3 (ROOT CAUSE)</span>
                </button>
              </div>
            ) : (
              <div className="px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-600 text-xs font-bold flex items-center gap-2">
                <Lock className="w-4 h-4 text-slate-500" />
                <span>Read-Only: Only the assigned Action Owner ({p.activeFlag.targetPerson}) can submit Stage 2 containment while Open.</span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="p-8 text-center text-slate-500 text-xs font-mono">
          No Red Flag available. Raise a Red Flag in Stage 1 first.
        </div>
      )}
    </form>
  );
}
