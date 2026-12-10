import React from 'react';
import { Check } from 'lucide-react';
import { RedFlag } from '../../../../types';

export function RedFlagActionSustenanceTab({
  redFlag,
  formData,
  setFormData,
  canStartSustenance,
  canLogAudit1,
  canLogAudit2,
  canLogAudit3,
  canEarlyClose,
  canCloseFlag,
  onStartSustenance,
  onUpdateMonthAudit,
  onOpenEarlyClose,
  onCloseFlag
}: {
  redFlag: RedFlag;
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  canStartSustenance: boolean;
  canLogAudit1: boolean;
  canLogAudit2: boolean;
  canLogAudit3: boolean;
  canEarlyClose: boolean;
  canCloseFlag: boolean;
  onStartSustenance: () => void;
  onUpdateMonthAudit: (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected' | 'Pending', observations?: string) => void;
  onOpenEarlyClose: () => void;
  onCloseFlag: () => void;
}) {
  return (
    <div className="space-y-6">
      {!formData.sustenanceStartDate ? (
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-3">
          <p className="text-xs text-slate-700 font-medium">
            {canStartSustenance
              ? 'Stage 3 Root Cause & CAPA submitted. Ready to initiate the official 90-day 3-Month Sustenance tracking window.'
              : 'Waiting for Action Owner to complete Stage 2 & 3 (status In-Progress) before Quality Reviewer can initiate 3-Month Sustenance.'}
          </p>
          {canStartSustenance && (
            <button type="button" onClick={onStartSustenance} className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded cursor-pointer transition-colors shadow-sm">
              Initiate 3-Month Sustenance Period (Keep Point Open)
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600 pb-1 border-b border-slate-200">
            <div>Sustenance Started: <strong className="font-mono text-slate-900">{formData.sustenanceStartDate}</strong></div>
            <div>QA Custodian: <strong className="text-rose-900">{formData.qaCustodian}</strong></div>
            <div>Status: <strong className="uppercase text-slate-900">{formData.status.replace('-', ' ')}</strong></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`p-4 border rounded-lg space-y-3 ${formData.month1Check?.status === 'Passed' ? 'bg-emerald-50/50 border-emerald-300' : 'bg-white border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-900">Month 1 (30 Days)</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${formData.month1Check?.status === 'Passed' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-700'}`}>
                  {formData.month1Check?.status || 'Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono">Target Date: {formData.month1Check?.scheduledDate || '30 days from start'}</p>
              {formData.month1Check?.auditDate && <p className="text-xs text-slate-500">Audited: {formData.month1Check.auditDate} by {formData.month1Check.auditor}</p>}
              <div className="pt-2 flex flex-col gap-1.5">
                <button type="button" disabled={!canLogAudit1} onClick={() => onUpdateMonthAudit(1, 'Passed')} className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                  ✓ Month 1 Passed (0 Recurrence)
                </button>
                <button type="button" disabled={!canLogAudit1} onClick={() => onUpdateMonthAudit(1, 'Recurrence Detected', 'Recurrence observed during Month 1 inspection.')} className="w-full py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium rounded cursor-pointer border border-rose-200 disabled:opacity-40 disabled:cursor-not-allowed">
                  ⚠️ Flag Recurrence
                </button>
              </div>
            </div>

            <div className={`p-4 border rounded-lg space-y-3 ${formData.month2Check?.status === 'Passed' ? 'bg-emerald-50/50 border-emerald-300' : 'bg-white border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-900">Month 2 (60 Days)</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${formData.month2Check?.status === 'Passed' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-700'}`}>
                  {formData.month2Check?.status || 'Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono">Target Date: {formData.month2Check?.scheduledDate || '60 days from start'}</p>
              {formData.month2Check?.auditDate && <p className="text-xs text-slate-500">Audited: {formData.month2Check.auditDate} by {formData.month2Check.auditor}</p>}
              <div className="pt-2 flex flex-col gap-1.5">
                <button type="button" disabled={!canLogAudit2 || formData.month1Check?.status !== 'Passed'} onClick={() => onUpdateMonthAudit(2, 'Passed')} className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                  ✓ Month 2 Passed (0 Recurrence)
                </button>
                <button type="button" disabled={!canLogAudit2 || formData.month1Check?.status !== 'Passed'} onClick={() => onUpdateMonthAudit(2, 'Recurrence Detected', 'Recurrence observed during Month 2 inspection.')} className="w-full py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium rounded cursor-pointer border border-rose-200 disabled:opacity-40 disabled:cursor-not-allowed">
                  ⚠️ Flag Recurrence
                </button>
              </div>
            </div>

            <div className={`p-4 border rounded-lg space-y-3 ${formData.month3Check?.status === 'Passed' ? 'bg-emerald-50/50 border-emerald-300' : 'bg-white border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-900">Month 3 (90 Days)</span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${formData.month3Check?.status === 'Passed' ? 'bg-emerald-200 text-emerald-900' : 'bg-slate-200 text-slate-700'}`}>
                  {formData.month3Check?.status || 'Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono">Target Date: {formData.month3Check?.scheduledDate || '90 days from start'}</p>
              {formData.month3Check?.auditDate && <p className="text-xs text-slate-500">Audited: {formData.month3Check.auditDate} by {formData.month3Check.auditor}</p>}
              <div className="pt-2 flex flex-col gap-1.5">
                <button type="button" disabled={!canLogAudit3 || formData.month2Check?.status !== 'Passed'} onClick={() => onUpdateMonthAudit(3, 'Passed')} className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                  ✓ Month 3 Passed (Final 90d)
                </button>
                <button type="button" disabled={!canLogAudit3 || formData.month2Check?.status !== 'Passed'} onClick={() => onUpdateMonthAudit(3, 'Recurrence Detected', 'Recurrence observed during Month 3 inspection.')} className="w-full py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium rounded cursor-pointer border border-rose-200 disabled:opacity-40 disabled:cursor-not-allowed">
                  ⚠️ Flag Recurrence
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 pt-4">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">QA Custodian Closure Authorization</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">QA Custodian Sign-Off</label>
                <input type="text" value={formData.approvedByQA || formData.qaCustodian} onChange={(e) => setFormData({ ...formData, approvedByQA: e.target.value })} className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none font-bold" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Plant Operations Head Sign-Off</label>
                <input type="text" value={formData.approvedByProduction || ''} placeholder="Plant Operations Head Sign-Off" onChange={(e) => setFormData({ ...formData, approvedByProduction: e.target.value })} className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none font-bold" />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs">
                {formData.sustenanceAchieved ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> 3-Month Sustenance Achieved: Ready for Official Closure
                  </span>
                ) : (
                  <span className="text-amber-800 font-medium">
                    Point remains <strong>OPEN</strong> until Month 1, 2, and 3 sustenance checks are passed.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {canEarlyClose && redFlag.status !== 'Closed' && (
                  <button type="button" onClick={onOpenEarlyClose} className="px-4 py-2 border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold rounded cursor-pointer">
                    Coordinator: Override Early Closure
                  </button>
                )}
                {canCloseFlag && (
                  <button type="button" disabled={!formData.sustenanceAchieved} onClick={onCloseFlag} className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded cursor-pointer transition-colors shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
                    Approve 3-Month Sustenance &amp; Close Red Flag
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
