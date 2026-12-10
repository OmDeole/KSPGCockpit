import React from 'react';
import { Layers, UserCheck, Calendar } from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../../types';

export function RedFlagSlide3RootCause({ redFlag }: { redFlag: RedFlag }) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-xs font-black uppercase text-indigo-900 font-mono tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>5-Why Root Cause Analysis (Executed by Target Person / CFT)</span>
          </h3>
        </div>

        <div className="space-y-2.5 font-sans">
          {[
            { step: 'Why 1', label: 'Why did the defect occur?', val: redFlag.why1 || 'Process parameter / component slipped below minimum tolerance threshold.' },
            { step: 'Why 2', label: 'Why did the parameter slip?', val: redFlag.why2 || 'Locking collar / clamp vibrated loose during continuous shift operation.' },
            { step: 'Why 3', label: 'Why was it not prevented?', val: redFlag.why3 || 'Preventive maintenance check frequency was weekly rather than daily shift-start.' },
            { step: 'Why 4', label: 'Why did standard control fail?', val: redFlag.why4 || 'No mechanical positive lock pin or sensor interlock installed on station.' },
            { step: 'Root Cause', label: 'Systemic Root Cause (5-Why):', val: redFlag.rootCause5Why || 'Absence of fail-safe poka-yoke sensor interlock and shift-start verification standard.', isRoot: true }
          ].map((row) => (
            <div
              key={row.step}
              className={`p-3 rounded-xl border flex items-start gap-3 ${
                row.isRoot ? 'bg-rose-50/80 border-rose-300 ring-2 ring-rose-500/20' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <span className={`text-xs font-mono font-black uppercase px-2 py-0.5 rounded shrink-0 ${
                row.isRoot ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {row.step}
              </span>
              <div className="min-w-0">
                <span className="text-xs font-mono text-slate-500 block">{row.label}</span>
                <p className={`text-xs font-bold mt-0.5 ${row.isRoot ? 'text-rose-950 font-black' : 'text-slate-800'}`}>
                  {row.val}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-2">
              Permanent Corrective Action / Poka-Yoke Deployed
            </h3>
            <p className="mt-3 text-sm font-semibold text-slate-800 leading-relaxed bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
              {redFlag.systematicPermanentAction || 'Implemented mechanical anti-rotation locking pin and PLC limit interlock preventing machine start if torque is outside spec.'}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 flex justify-between pt-2 border-t border-slate-100">
            <span>Target Date: <strong className="text-slate-900">{redFlag.targetDate || 'Resolved'}</strong></span>
            <span>Owner: <strong className="text-slate-900">{redFlag.targetPerson}</strong></span>
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3">
          <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-2">
            Engineering Standardization Required
          </h3>
          <div className="space-y-2 pt-1 text-xs font-mono">
            {[
              { label: 'SOP / Work Instruction Revised', checked: redFlag.standardizationUpdates?.sopUpdated ?? true },
              { label: 'PFMEA Failure Mode Updated', checked: redFlag.standardizationUpdates?.pfmeaUpdated ?? true },
              { label: 'Control Plan Inspection Revised', checked: redFlag.standardizationUpdates?.controlPlanUpdated ?? true },
              { label: '1-Point Lesson (OPL) Training Given', checked: redFlag.standardizationUpdates?.onePointLessonIssued ?? true }
            ].map(item => (
              <div key={item.label} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <span className="font-medium text-slate-800">{item.label}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  item.checked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                }`}>
                  {item.checked ? '✓ Verified' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface RedFlagSlide4QualityProps {
  redFlag: RedFlag;
  activeRole: RedFlagRole;
  qaNotes: string;
  setQaNotes: (v: string) => void;
  canEditStage4: boolean;
  canLogAudit1Slide: boolean;
  canLogAudit2Slide: boolean;
  canLogAudit3Slide: boolean;
  canApproveContainmentSlide: boolean;
  canStartSustenanceSlide: boolean;
  onUpdateMonthAudit: (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected') => void;
  onVerifyContainment: () => void;
  onStartSustenance: () => void;
  onSwitchQualityRole: () => void;
}

export function RedFlagSlide4Quality({
  redFlag,
  activeRole,
  qaNotes,
  setQaNotes,
  canEditStage4,
  canLogAudit1Slide,
  canLogAudit2Slide,
  canLogAudit3Slide,
  canApproveContainmentSlide,
  canStartSustenanceSlide,
  onUpdateMonthAudit,
  onVerifyContainment,
  onStartSustenance,
  onSwitchQualityRole
}: RedFlagSlide4QualityProps) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-4 border rounded-2xl space-y-3 bg-white ${
          redFlag.month1Check?.status === 'Passed' ? 'border-emerald-400 bg-emerald-50/20' : 'border-slate-300'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-900 font-mono">Month 1 (30 Days)</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded font-mono ${
              redFlag.month1Check?.status === 'Passed' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-700'
            }`}>
              {redFlag.month1Check?.status || 'Scheduled'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            Target: {redFlag.month1Check?.scheduledDate || '30 days from start'}
          </p>
          {canLogAudit1Slide && (
            <div className="pt-2 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateMonthAudit(1, 'Passed')}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                ✓ Month 1 Passed (0 Recurrence)
              </button>
            </div>
          )}
        </div>

        <div className={`p-4 border rounded-2xl space-y-3 bg-white ${
          redFlag.month2Check?.status === 'Passed' ? 'border-emerald-400 bg-emerald-50/20' : 'border-slate-300'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-900 font-mono">Month 2 (60 Days)</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded font-mono ${
              redFlag.month2Check?.status === 'Passed' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-700'
            }`}>
              {redFlag.month2Check?.status || 'Scheduled'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            Target: {redFlag.month2Check?.scheduledDate || '60 days from start'}
          </p>
          {canLogAudit2Slide && (
            <div className="pt-2 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateMonthAudit(2, 'Passed')}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                ✓ Month 2 Passed (Adherence OK)
              </button>
            </div>
          )}
        </div>

        <div className={`p-4 border rounded-2xl space-y-3 bg-white ${
          redFlag.month3Check?.status === 'Passed' ? 'border-emerald-400 bg-emerald-50/30 ring-2 ring-emerald-500/30' : 'border-slate-300'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase text-slate-900 font-mono">Month 3 (90 Days)</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded font-mono ${
              redFlag.month3Check?.status === 'Passed' ? 'bg-emerald-500 text-white font-black' : 'bg-slate-200 text-slate-700'
            }`}>
              {redFlag.month3Check?.status || 'Scheduled'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            Target: {redFlag.month3Check?.scheduledDate || '90 days from start'}
          </p>
          {canLogAudit3Slide && (
            <div className="pt-2 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateMonthAudit(3, 'Passed')}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                ✓ Month 3 Passed (Final 90d Closure)
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span>Quality Custodian Authorization &amp; Sign-Off Panel</span>
          </h3>
          <span className="text-xs font-mono font-bold text-slate-500">
            Custodian: <strong className="text-slate-900">{redFlag.qaCustodian || '—'}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Quality Custodian Remarks &amp; Verification Guidance
            </label>
            <textarea
              rows={2}
              disabled={!canEditStage4}
              value={qaNotes}
              onChange={(e) => setQaNotes(e.target.value)}
              placeholder="Enter QA verification remarks on containment & CAPA effectiveness..."
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-400 uppercase block font-bold">QA Custodian Sign</span>
              <span className="font-bold text-slate-900 mt-1 block">
                {redFlag.approvedByQA || redFlag.qaCustodian || '—'}
              </span>
              <span className="text-xs text-emerald-700 block mt-0.5">Authorized Signatory</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-400 uppercase block font-bold">Plant Operations Head</span>
              <span className="font-bold text-slate-900 mt-1 block">
                {redFlag.approvedByProduction || '—'}
              </span>
              <span className="text-xs text-slate-500 block mt-0.5">Joint Concurrence</span>
            </div>
          </div>
        </div>

        {(canApproveContainmentSlide || canStartSustenanceSlide) ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <span className="text-xs text-slate-600 font-mono">
              Current QA Status: <strong className="text-emerald-700">{redFlag.qaCustodianStatus || 'Review Pending'}</strong>
            </span>

            <div className="flex items-center gap-2">
              {canApproveContainmentSlide && (
                <button
                  type="button"
                  onClick={onVerifyContainment}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  ✓ Verify Containment Action
                </button>
              )}

              {canStartSustenanceSlide && (
                <button
                  type="button"
                  onClick={onStartSustenance}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Start 3M Sustenance (Keep Open)</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
            <span>
              * Quality Custodian authorization is required to sign off on Stage 4. You are currently viewing as <strong>{activeRole}</strong>.
            </span>
            <button
              type="button"
              onClick={onSwitchQualityRole}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer transition shrink-0 ml-2"
            >
              Switch to Quality Role ➔
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
