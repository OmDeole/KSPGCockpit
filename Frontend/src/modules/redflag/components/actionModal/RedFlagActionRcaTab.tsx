import React from 'react';
import { ExternalLink } from 'lucide-react';
import { RedFlag } from '../../../../types';

export function RedFlagActionEscalationTab({
  redFlag,
  isEscalating,
  onNavigateToModule,
  onEscalatePPSR,
  onConvertKaizen,
  onLinkFiveS
}: {
  redFlag: RedFlag;
  isEscalating: string | null;
  onNavigateToModule?: (moduleKey: string) => void;
  onEscalatePPSR: () => void;
  onConvertKaizen: () => void;
  onLinkFiveS: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="border border-slate-200 rounded-lg p-4 bg-white flex flex-col justify-between space-y-3">
          <div>
            <div className="w-7 h-7 rounded bg-blue-100 text-blue-700 flex items-center justify-center font-black text-xs mb-2">8D</div>
            <h4 className="text-xs font-bold text-slate-900">PPSR (8D Problem Solving)</h4>
          </div>
          <div>
            {redFlag.linkedPpsrId ? (
              <div className="p-2 bg-blue-50 border border-blue-200 rounded text-xs space-y-1">
                <span className="text-xs text-blue-700 font-bold block uppercase">Linked PPSR Active</span>
                <div className="font-mono font-bold text-blue-900">{redFlag.linkedPpsrNo || redFlag.linkedPpsrId}</div>
                {onNavigateToModule && (
                  <button type="button" onClick={() => onNavigateToModule('ppsr')} className="text-xs text-blue-700 hover:underline flex items-center gap-1 font-semibold cursor-pointer">
                    <span>Open in PPSR Module</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={isEscalating === 'ppsr'}
                onClick={onEscalatePPSR}
                className="w-full py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded cursor-pointer transition-colors shadow-sm disabled:opacity-50"
              >
                {isEscalating === 'ppsr' ? 'Spawning 8D...' : '⚡ Escalate to PPSR 8D'}
              </button>
            )}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-white flex flex-col justify-between space-y-3">
          <div>
            <div className="w-7 h-7 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs mb-2">KZ</div>
            <h4 className="text-xs font-bold text-slate-900">Kaizen Improvement Sheet</h4>
          </div>
          <div>
            {redFlag.linkedKaizenId ? (
              <div className="p-2 bg-indigo-50 border border-indigo-200 rounded text-xs space-y-1">
                <span className="text-xs text-indigo-700 font-bold block uppercase">Linked Kaizen Active</span>
                <div className="font-mono font-bold text-indigo-900">{redFlag.linkedKaizenNo || redFlag.linkedKaizenId}</div>
                {onNavigateToModule && (
                  <button type="button" onClick={() => onNavigateToModule('kaizen')} className="text-xs text-indigo-700 hover:underline flex items-center gap-1 font-semibold cursor-pointer">
                    <span>Open in Kaizen Module</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={isEscalating === 'kaizen'}
                onClick={onConvertKaizen}
                className="w-full py-2 bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold rounded cursor-pointer transition-colors shadow-sm disabled:opacity-50"
              >
                {isEscalating === 'kaizen' ? 'Generating Kaizen...' : '💡 Convert to Kaizen'}
              </button>
            )}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg p-4 bg-white flex flex-col justify-between space-y-3">
          <div>
            <div className="w-7 h-7 rounded bg-purple-100 text-purple-700 flex items-center justify-center font-black text-xs mb-2">5S</div>
            <h4 className="text-xs font-bold text-slate-900">5S Red Tag / SOC Log</h4>
          </div>
          <div>
            {redFlag.linkedFiveSRedTagId ? (
              <div className="p-2 bg-purple-50 border border-purple-200 rounded text-xs space-y-1">
                <span className="text-xs text-purple-700 font-bold block uppercase">Linked 5S Item Active</span>
                <div className="font-mono font-bold text-purple-900">{redFlag.linkedFiveSRedTagNo || redFlag.linkedFiveSRedTagId}</div>
                {onNavigateToModule && (
                  <button type="button" onClick={() => onNavigateToModule('fives')} className="text-xs text-purple-700 hover:underline flex items-center gap-1 font-semibold cursor-pointer">
                    <span>Open in 5S Module</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={isEscalating === 'fives'}
                onClick={onLinkFiveS}
                className="w-full py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold rounded cursor-pointer transition-colors shadow-sm disabled:opacity-50"
              >
                {isEscalating === 'fives' ? 'Linking 5S...' : '🏷️ Link to 5S Red Tag'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RedFlagActionRcaTab({
  formData,
  setFormData
}: {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">5-Why Root Cause Drill-down</h4>
        <div className="space-y-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-0.5">Why 1 (Primary Symptom):</label>
            <input type="text" value={formData.why1} onChange={(e) => setFormData({ ...formData, why1: e.target.value })} placeholder="Why did the defect occur at the station?" className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-0.5">Why 2:</label>
            <input type="text" value={formData.why2} onChange={(e) => setFormData({ ...formData, why2: e.target.value })} placeholder="Why did that condition occur?" className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-0.5">Why 3:</label>
            <input type="text" value={formData.why3} onChange={(e) => setFormData({ ...formData, why3: e.target.value })} placeholder="Why was it not prevented?" className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-0.5">Why 4:</label>
            <input type="text" value={formData.why4} onChange={(e) => setFormData({ ...formData, why4: e.target.value })} placeholder="Why did standard or control check fail?" className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded focus:border-slate-900 outline-none" />
          </div>
          <div>
            <label className="block text-xs font-bold text-rose-900 mb-0.5 uppercase">Root Cause Statement (Why 5):</label>
            <input type="text" value={formData.rootCause5Why} onChange={(e) => setFormData({ ...formData, rootCause5Why: e.target.value })} placeholder="Systemic / technical root cause" className="w-full text-xs px-2.5 py-1.5 border border-rose-300 rounded focus:border-rose-900 outline-none font-bold text-rose-950 bg-rose-50/30" />
          </div>
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-200">
        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">Permanent Corrective Action (CAPA)</h4>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Systematic Countermeasure Deployed</label>
          <textarea
            rows={3}
            value={formData.systematicPermanentAction}
            onChange={(e) => setFormData({ ...formData, systematicPermanentAction: e.target.value })}
            placeholder="Specify engineering poka-yoke, sensor interlock, tooling modification, or automated inspection..."
            className="w-full text-xs p-2.5 border border-slate-300 rounded focus:border-slate-900 outline-none leading-relaxed"
          />
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
          <span className="text-xs font-bold text-slate-700 uppercase block">Engineering Standardization Required</span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.sopUpdated} onChange={(e) => setFormData({ ...formData, sopUpdated: e.target.checked })} className="rounded" />
              <span>SOP Updated</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.pfmeaUpdated} onChange={(e) => setFormData({ ...formData, pfmeaUpdated: e.target.checked })} className="rounded" />
              <span>PFMEA Revised</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.controlPlanUpdated} onChange={(e) => setFormData({ ...formData, controlPlanUpdated: e.target.checked })} className="rounded" />
              <span>Control Plan Updated</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={formData.onePointLessonIssued} onChange={(e) => setFormData({ ...formData, onePointLessonIssued: e.target.checked })} className="rounded" />
              <span>1-Point Lesson (OPL)</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
