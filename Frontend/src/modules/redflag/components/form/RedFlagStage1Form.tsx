import React from 'react';
import { AlertTriangle, Camera, Clock, Lock, ShieldAlert, Upload } from 'lucide-react';
import { DepartmentLookup } from '../../../../types';

interface RedFlagStage1FormProps {
  isInitiatorAuthorized: boolean;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
  loadInitiatorPreset: (presetType: 'torque' | 'leak') => void;
  raisedBy: string;
  setRaisedBy: (v: string) => void;
  raisedByDepartment: string;
  setRaisedByDepartment: (v: string) => void;
  raisedTimestamp: string;
  setRaisedTimestamp: (v: string) => void;
  targetDepartment: string;
  setTargetDepartment: (v: string) => void;
  targetDepartments: DepartmentLookup[];
  targetPerson: string;
  setTargetPerson: (v: string) => void;
  mfName: string;
  setMfName: (v: string) => void;
  lineAreaName: string;
  setLineAreaName: (v: string) => void;
  stationName: string;
  setStationName: (v: string) => void;
  modelName: string;
  setModelName: (v: string) => void;
  redFlagType: 'Quality' | 'Safety' | 'Machine' | 'Process' | 'Material' | '5S' | '';
  setRedFlagType: (v: 'Quality' | 'Safety' | 'Machine' | 'Process' | 'Material' | '5S' | '') => void;
  category5M: 'Man' | 'Machine' | 'Method' | 'Material' | 'Measurement' | 'Environment' | '';
  setCategory5M: (v: 'Man' | 'Machine' | 'Method' | 'Material' | 'Measurement' | 'Environment' | '') => void;
  severity: 'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)' | '';
  setSeverity: (v: 'Critical (Line Stop)' | 'Major (Quarantine)' | 'Moderate (Rework)' | '') => void;
  qaCustodian: string;
  setQaCustodian: (v: string) => void;
  photoBefore: string;
  redFlagDescription: string;
  setRedFlagDescription: (v: string) => void;
  error: string | null;
  onOpenCamera: () => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function RedFlagStage1Form(p: RedFlagStage1FormProps) {
  if (!p.isInitiatorAuthorized) {
    return (
      <div className="p-8 space-y-4">
        <div className="p-6 bg-amber-50 border border-amber-300 rounded-2xl text-xs text-amber-950 space-y-2">
          <div className="flex items-center gap-2 font-black uppercase text-sm">
            <Lock className="w-4 h-4 text-amber-700" />
            <span>Stage 1 Access Restricted</span>
          </div>
          <p>
            Only a <strong>Red Flag Initiator</strong> or <strong>Red Flag Coordinator</strong> can create/raise new Stage 1 Red Flags.
            Action Owners and Quality Reviewers cannot initiate Red Flags on behalf of others.
          </p>
          <button
            type="button"
            onClick={p.onCancel}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
          >
            Back to Tracker
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={p.onSubmit} className="p-6 sm:p-8 space-y-6">
      <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <Camera className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <span className="font-black text-rose-950 uppercase tracking-wide block">
              Stage 1: Initiator Form (Defect Anomaly &amp; Point-of-Defect Photo T0)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono font-bold uppercase text-slate-400">Presets:</span>
          <button
            type="button"
            onClick={() => p.loadInitiatorPreset('torque')}
            className="px-2.5 py-1 text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 transition cursor-pointer"
          >
            Torque Defect
          </button>
          <button
            type="button"
            onClick={() => p.loadInitiatorPreset('leak')}
            className="px-2.5 py-1 text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 transition cursor-pointer"
          >
            Hydraulic Leak
          </button>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider">
            1. Initiator (Raised By) &amp; Target Person (Raised On — Responsible for Stage 2)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white p-4.5 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase">1A. Initiator (Person Raising)</span>
              <span className="text-xs font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                Raiser (T0)
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Your Name &amp; Designation *</label>
              <input
                type="text"
                required
                value={p.raisedBy}
                onChange={(e) => p.setRaisedBy(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none focus:bg-white focus:border-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Originator Dept</label>
                <select
                  value={p.raisedByDepartment}
                  onChange={(e) => p.setRaisedByDepartment(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none"
                >
                  <option value="">Select Originator Dept...</option>
                  <option value="Production">Production</option>
                  <option value="Quality">Quality / QA</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Safety & EHS">Safety &amp; EHS</option>
                  <option value="Logistics & Stores">Logistics &amp; Stores</option>
                  <option value="Tooling & Die">Tooling &amp; Die</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Detection Time (T0)</label>
                <input
                  type="datetime-local"
                  value={p.raisedTimestamp}
                  onChange={(e) => p.setRaisedTimestamp(e.target.value)}
                  className="w-full px-2 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono outline-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white p-4.5 rounded-2xl border-2 border-amber-300 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase">1B. Target Person (Raised Against)</span>
              <span className="text-xs font-mono bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-bold">
                Action Owner (Stage 2 &amp; 3)
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Department *</label>
              <select
                value={p.targetDepartment}
                onChange={(e) => p.setTargetDepartment(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none"
              >
                <option value="">Select Target Dept...</option>
                {p.targetDepartments.length > 0 ? (
                  p.targetDepartments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))
                ) : (
                  <>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Production">Production</option>
                    <option value="Tooling & Die">Tooling &amp; Die</option>
                    <option value="Quality">Quality</option>
                    <option value="Logistics & Stores">Logistics &amp; Stores</option>
                    <option value="Supplier / Inward">Supplier / Inward</option>
                  </>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Target Person / Area Lead *</label>
              <input
                type="text"
                required
                value={p.targetPerson}
                onChange={(e) => p.setTargetPerson(e.target.value)}
                placeholder="Target Department Lead"
                className="w-full px-3 py-2 bg-amber-50/40 border border-amber-300 rounded-xl text-xs font-bold text-slate-900 outline-none focus:bg-white"
              />
              <span className="text-xs text-amber-800 font-medium block mt-1">
                → Will receive Red Flag to take Stage 2 Containment Action and upload T1 photo.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-3">
          2. Shopfloor Machine Location &amp; 5M Classification
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mini-Factory</label>
            <select value={p.mfName} onChange={(e) => p.setMfName(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none">
              <option value="">Select Mini-Factory...</option>
              <option value="MF1">MF1 (Assembly &amp; Testing)</option>
              <option value="MF2">MF2 (Machining &amp; CNC)</option>
              <option value="MF3">MF3 (Moulding &amp; Tooling)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Line / Bay Area *</label>
            <input type="text" required value={p.lineAreaName} onChange={(e) => p.setLineAreaName(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Station / Machine *</label>
            <input type="text" required value={p.stationName} onChange={(e) => p.setStationName(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Model / Part No. *</label>
            <input type="text" required value={p.modelName} onChange={(e) => p.setModelName(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-slate-200">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Red Flag Type</label>
            <select value={p.redFlagType} onChange={(e) => p.setRedFlagType(e.target.value as any)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none">
              <option value="">Select Red Flag Type...</option>
              <option value="Quality">Quality (Defect/Spec)</option>
              <option value="Machine">Machine Breakdown</option>
              <option value="Process">Process Parameter</option>
              <option value="Safety">Safety &amp; EHS Hazard</option>
              <option value="Material">Material Inward Defect</option>
              <option value="5S">5S Contamination</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">5M Category</label>
            <select value={p.category5M} onChange={(e) => p.setCategory5M(e.target.value as any)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none">
              <option value="">Select 5M Category...</option>
              <option value="Machine">Machine (Tool/Fixture/Sensor)</option>
              <option value="Method">Method (Standard/Process)</option>
              <option value="Material">Material (Vendor/Raw Stock)</option>
              <option value="Man">Man (Operator Skill/Handling)</option>
              <option value="Measurement">Measurement (Gauge/Cal)</option>
              <option value="Environment">Environment (Oil/Mist/Dust)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Severity</label>
            <select value={p.severity} onChange={(e) => p.setSeverity(e.target.value as any)} className="w-full px-3 py-2 bg-rose-50 border border-rose-300 text-rose-700 rounded-xl text-xs font-bold outline-none">
              <option value="">Select Severity...</option>
              <option value="Critical (Line Stop)">Critical (Line Stop)</option>
              <option value="Major (Quarantine)">Major (Quarantine Lot)</option>
              <option value="Moderate (Rework)">Moderate (Rework)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">QA Custodian</label>
            <input type="text" value={p.qaCustodian} onChange={(e) => p.setQaCustodian(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 outline-none" />
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-3 flex items-center justify-between">
          <span>3. Anomaly Description &amp; Compulsory Point-of-Defect Photo (T0)</span>
          <span className="text-xs text-rose-600 font-bold">* Compulsory Evidence</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="bg-white p-4.5 rounded-2xl border border-rose-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-700 uppercase font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                Point-of-Defect Photo (T0)
              </span>
              <span className="text-xs font-mono text-slate-500 font-bold">{p.raisedTimestamp.replace('T', ' ')}</span>
            </div>
            <div className="relative border-2 border-dashed border-rose-200 rounded-xl overflow-hidden bg-rose-50/40 aspect-video flex items-center justify-center">
              <img crossOrigin="anonymous" src={p.photoBefore} alt="Defect Before" className="w-full h-full object-contain" />
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={p.onOpenCamera}
                className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Take Defect Photo</span>
              </button>
              <label className="flex-1 flex items-center justify-center space-x-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload File</span>
                <input type="file" accept="image/*" onChange={p.onPhotoUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-900 uppercase mb-1.5">Defect / Anomaly Statement *</label>
              <textarea
                required
                rows={5}
                value={p.redFlagDescription}
                onChange={(e) => p.setRedFlagDescription(e.target.value)}
                placeholder="Describe exact defect parameter observed, deviation from specification, affected batch, and why this is raised on the Target Person..."
                className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs font-medium outline-none focus:border-slate-900 leading-relaxed"
              />
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-700" />
                Handoff to Stage 2 (Containment Action)
              </span>
              <p className="text-xs leading-relaxed text-amber-800">
                Submitting this form routes the Red Flag to <strong>{p.targetPerson}</strong> ({p.targetDepartment}) with status <strong>Open</strong>. The Target Person will execute physical containment, quarantine suspect parts, and log the Containment Photo (T1) in Stage 2.
              </p>
            </div>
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
          onClick={p.onCancel}
          className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
        >
          Cancel / Back to Tracker
        </button>

        <button
          type="submit"
          className="px-7 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>SUBMIT STAGE 1 &amp; ROUTE TO TARGET PERSON ({p.targetDepartment.toUpperCase()})</span>
        </button>
      </div>
    </form>
  );
}
