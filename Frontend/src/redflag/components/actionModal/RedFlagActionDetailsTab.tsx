import React from 'react';
import { Camera } from 'lucide-react';

export function RedFlagActionDetailsTab({
  formData,
  setFormData,
  onOpenCamera
}: {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onOpenCamera: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-200 p-4 rounded-lg bg-white">
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-1">
            Originator (Raised By)
          </h4>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Originator Name</label>
            <input
              type="text"
              value={formData.raisedBy}
              onChange={(e) => setFormData({ ...formData, raisedBy: e.target.value })}
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Originating Department</label>
            <select
              value={formData.raisedByDepartment}
              onChange={(e) => setFormData({ ...formData, raisedByDepartment: e.target.value })}
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none"
            >
              <option value="Production">Production</option>
              <option value="Quality">Quality / QA</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Safety & EHS">Safety &amp; EHS</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Engineering">Engineering / NPE</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-100 pb-1">
            Target (Raised Against)
          </h4>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Target Department</label>
            <select
              value={formData.targetDepartment}
              onChange={(e) => setFormData({ ...formData, targetDepartment: e.target.value })}
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none font-semibold text-slate-800"
            >
              <option value="Production">Production</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Tooling & Die">Tooling &amp; Die</option>
              <option value="Quality">Quality</option>
              <option value="Logistics & Stores">Logistics &amp; Stores</option>
              <option value="Supplier / Inward">Supplier / Inward</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Responsible Person / Supervisor</label>
            <input
              type="text"
              value={formData.targetPerson}
              onChange={(e) => setFormData({ ...formData, targetPerson: e.target.value })}
              placeholder="e.g. Ramesh Kumar (Area Lead)"
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none"
            />
          </div>
        </div>
      </div>

      <div className="p-3 bg-rose-50/50 border border-rose-200 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-rose-900 uppercase mb-1">QA Custodian of Red Flag</label>
          <input
            type="text"
            value={formData.qaCustodian}
            onChange={(e) => setFormData({ ...formData, qaCustodian: e.target.value })}
            className="w-full text-xs px-2.5 py-1.5 border border-rose-300 rounded focus:border-rose-900 outline-none bg-white font-semibold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-rose-900 uppercase mb-1">Custodian Status &amp; Notes</label>
          <input
            type="text"
            value={formData.qaCustodianNotes}
            onChange={(e) => setFormData({ ...formData, qaCustodianNotes: e.target.value })}
            placeholder="QA guidance or notes for this red flag"
            className="w-full text-xs px-2.5 py-1.5 border border-rose-300 rounded focus:border-rose-900 outline-none bg-white"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Defect Type</label>
            <select
              value={formData.redFlagType}
              onChange={(e) => setFormData({ ...formData, redFlagType: e.target.value as any })}
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded outline-none"
            >
              <option value="Quality">Quality Non-conformance</option>
              <option value="Machine">Machine / Tooling Breakdown</option>
              <option value="Process">Process Parameter Drift</option>
              <option value="Safety">Safety &amp; EHS Hazard</option>
              <option value="Material">Material Defect</option>
              <option value="5S">5S Disorganization / Leakage</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">5M+1E Category</label>
            <select
              value={formData.category5M}
              onChange={(e) => setFormData({ ...formData, category5M: e.target.value as any })}
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded outline-none font-semibold"
            >
              <option value="Man">Man (Competency / Skill)</option>
              <option value="Machine">Machine (Wear / Sensor / Calibration)</option>
              <option value="Material">Material (Incoming defect / Spec deviation)</option>
              <option value="Method">Method (SOP / Sequence / Setting)</option>
              <option value="Measurement">Measurement (Gauge / Tool bias)</option>
              <option value="Environment">Environment (Mist / Temperature / FOD)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Severity Tier</label>
            <select
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded outline-none font-bold text-rose-700"
            >
              <option value="Critical (Line Stop)">Critical (Line Stop)</option>
              <option value="Major (Quarantine)">Major (Quarantine / Hold)</option>
              <option value="Moderate (Rework)">Moderate (Rework / Deviation)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Problem / Anomaly Description</label>
          <textarea
            rows={3}
            value={formData.redFlagDescription}
            onChange={(e) => setFormData({ ...formData, redFlagDescription: e.target.value })}
            className="w-full text-xs p-2 border border-slate-300 rounded focus:border-slate-900 outline-none leading-relaxed"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Point-of-Defect Evidence Photo</label>
          <div className="flex items-center gap-4">
            {formData.evidencePhoto ? (
              <div className="relative group">
                <img crossOrigin="anonymous" src={formData.evidencePhoto} alt="Evidence" className="w-24 h-24 object-cover rounded border border-slate-200" />
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, evidencePhoto: '' })}
                  className="absolute -top-1 -right-1 bg-rose-600 text-white rounded-full p-1 text-xs"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="w-24 h-24 border-2 border-dashed border-slate-300 rounded flex items-center justify-center text-slate-400 text-xs">
                No Photo
              </div>
            )}
            <button
              type="button"
              onClick={onOpenCamera}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-xs font-semibold rounded text-slate-700 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-slate-500" />
              <span>Take / Upload Photo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RedFlagActionContainmentTab({
  formData,
  setFormData,
  canSubmitContainment,
  canApproveContainment,
  canRejectContainment,
  onOpenCamera,
  onSubmitContainment,
  onApproveContainment,
  onRejectContainment
}: {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  canSubmitContainment: boolean;
  canApproveContainment: boolean;
  canRejectContainment: boolean;
  onOpenCamera: () => void;
  onSubmitContainment: () => void;
  onApproveContainment: () => void;
  onRejectContainment: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <strong className="text-amber-950 block font-bold uppercase">
            Stage 2: Target Person Responsibility — Immediate Containment &amp; Quarantine Controls (&lt; 2 Hours)
          </strong>
          <span className="text-amber-800">
            The Target Person on whom the Red Flag was raised ({formData.targetPerson || formData.targetDepartment}) must execute physical quarantine, record the containment timestamp, and upload the <strong>Containment Photo</strong>.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-slate-900 text-amber-400 px-3 py-1.5 rounded font-mono text-xs font-bold">
            Time Gap: {formData.containmentTimeGap || '—'}
          </div>
          <div className="text-right">
            <span className="text-xs text-amber-700 block uppercase font-bold">Status</span>
            <span className="font-bold text-amber-900">{formData.containmentStatus}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="bg-white p-3 rounded-lg border border-rose-200 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-rose-700 uppercase">1. Point of Defect Photo (By Initiator)</span>
            <span className="font-mono text-xs text-slate-500">{formData.raisedTimestamp}</span>
          </div>
          <div className="aspect-video bg-rose-50/30 rounded border border-rose-100 flex items-center justify-center overflow-hidden">
            {formData.evidencePhoto ? (
              <img crossOrigin="anonymous" src={formData.evidencePhoto} alt="Point of Defect" className="w-full h-full object-contain" />
            ) : (
              <span className="text-xs text-slate-400">No Point-of-Defect Photo</span>
            )}
          </div>
        </div>

        <div className="bg-white p-3 rounded-lg border-2 border-emerald-300 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-700 uppercase">2. Containment Photo (By Target Person)</span>
            <span className="font-mono text-xs text-slate-500">{formData.containmentTimestamp}</span>
          </div>
          <div className="aspect-video bg-emerald-50/30 rounded border border-emerald-100 flex items-center justify-center overflow-hidden">
            {formData.countermeasurePhoto ? (
              <img crossOrigin="anonymous" src={formData.countermeasurePhoto} alt="Containment" className="w-full h-full object-contain" />
            ) : (
              <span className="text-xs text-amber-700 font-semibold">Pending Target Person Containment Photo</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCamera}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Capture / Upload Containment Photo</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Target Person Executing Containment</label>
          <input type="text" value={formData.actionTakenBy} onChange={(e) => setFormData({ ...formData, actionTakenBy: e.target.value })} placeholder="Target Department Lead" className="w-full text-xs font-bold px-3 py-2 border border-slate-300 rounded focus:border-slate-900 outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Quarantine Hold Tag No.</label>
          <input type="text" value={formData.quarantineTagNo} onChange={(e) => setFormData({ ...formData, quarantineTagNo: e.target.value })} className="w-full text-xs font-mono font-bold text-rose-700 px-3 py-2 border border-slate-300 rounded focus:border-slate-900 outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Quarantine Location / Red Hold Bay</label>
          <input type="text" value={formData.quarantineLocation} onChange={(e) => setFormData({ ...formData, quarantineLocation: e.target.value })} className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:border-slate-900 outline-none" />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-rose-700 mb-1">Suspect Qty Quarantined (Pcs)</label>
          <input type="number" min="0" value={formData.suspectQtyQuarantined} onChange={(e) => setFormData({ ...formData, suspectQtyQuarantined: Number(e.target.value) })} className="w-full text-xs font-mono font-bold text-rose-700 px-3 py-2 border border-rose-300 bg-rose-50/40 rounded focus:border-slate-900 outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">100% Sorting Inspected (Pcs)</label>
          <input type="number" min="0" value={formData.sortingQtyInspected} onChange={(e) => setFormData({ ...formData, sortingQtyInspected: Number(e.target.value) })} className="w-full text-xs font-mono font-bold px-3 py-2 border border-slate-300 rounded focus:border-slate-900 outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-700 mb-1">Sorting OK Released (Pcs)</label>
          <input type="number" min="0" value={formData.sortingQtyOk} onChange={(e) => setFormData({ ...formData, sortingQtyOk: Number(e.target.value) })} className="w-full text-xs font-mono font-bold text-emerald-700 px-3 py-2 border border-emerald-300 bg-emerald-50/40 rounded focus:border-slate-900 outline-none" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Quality Verification Sign-Off</label>
          <input type="text" value={formData.containmentVerifiedBy} onChange={(e) => setFormData({ ...formData, containmentVerifiedBy: e.target.value })} placeholder="Quality Verification Sign-Off" className="w-full text-xs px-3 py-2 border border-slate-300 rounded focus:border-slate-900 outline-none" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">Immediate Containment &amp; Quarantine Action Description (By Target Person)</label>
        <textarea
          rows={3}
          value={formData.containmentAction}
          onChange={(e) => setFormData({ ...formData, containmentAction: e.target.value })}
          placeholder="Detail 100% sorting, quarantine bay tag numbers, machine stoppage, and temporary process checks..."
          className="w-full text-xs p-3 border border-slate-300 rounded focus:border-slate-900 outline-none leading-relaxed"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        {canSubmitContainment && (
          <button type="button" onClick={onSubmitContainment} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded cursor-pointer transition-colors">
            ✓ Action Owner: Submit Containment &amp; Quarantine
          </button>
        )}
        {canApproveContainment && (
          <button type="button" onClick={onApproveContainment} className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded cursor-pointer transition-colors">
            ✓ Quality Reviewer: Approve Containment
          </button>
        )}
        {canRejectContainment && (
          <button type="button" onClick={onRejectContainment} className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold rounded cursor-pointer transition-colors">
            ✕ Reject &amp; Return to Action Owner
          </button>
        )}
      </div>
    </div>
  );
}
