import { AccidentReport, NearMissReport, SafetyObservation } from '../../types';
import { SlideItem } from '../common/PresentationModeView';

export function buildSafetyPresentationSlides(
  observations: SafetyObservation[],
  nearMisses: NearMissReport[],
  accidents: AccidentReport[]
): SlideItem[] {
  return [
    {
      id: 'safety-slide-kpi',
      title: 'EHS Safety & Zero Harm Live Scorecard',
      subtitle: 'Heinrich Pyramid & Integrated Proactive Stewardship',
      badge: 'Zero Harm',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-emerald-900/50 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest block">Safe Days Streak</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-emerald-400 mt-2 block">294</span>
              <span className="text-xs text-emerald-500 mt-2 block">Zero Lost-Time Incidents</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest block">Safety Observations</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-white mt-2 block">{observations.length}</span>
              <span className="text-xs text-slate-500 mt-2 block">Stage 1 &amp; 2 Register</span>
            </div>
            <div className="bg-slate-900 border border-orange-900/50 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-orange-400 uppercase tracking-widest block">Near Misses Mitigated</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-orange-400 mt-2 block">{nearMisses.length}</span>
              <span className="text-xs text-orange-300/80 mt-2 block">Investigation &amp; CAPA</span>
            </div>
            <div className="bg-slate-900 border border-rose-900/50 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-widest block">Accident 5-Why Audits</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-rose-400 mt-2 block">{accidents.length}</span>
              <span className="text-xs text-rose-300/80 mt-2 block">Doctor &amp; EHS Verified</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'safety-slide-obs',
      title: 'Safety Observations (Attachment 1 Workflow)',
      subtitle: 'Employee Hazard Identification & Coordinator 5-Why Resolution',
      badge: 'Submodule 1',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {observations.slice(0, 4).map((obs) => (
              <div key={obs.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-amber-400 font-bold">#{obs.srNo} · {obs.date} · Shift {obs.shift}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                      obs.category === 'A'
                        ? 'bg-red-500/20 text-red-400'
                        : obs.category === 'B'
                          ? 'bg-amber-500/20 text-amber-400'
                          : obs.category === 'C'
                            ? 'bg-blue-500/20 text-blue-400'
                            : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {obs.category ? `Cat ${obs.category}` : 'Pending Cat'}
                  </span>
                </div>
                <div className="text-xs text-white font-medium">{obs.beforeCondition}</div>
                <div className="text-xs text-slate-400 font-mono">Station: {obs.station} | Minifactory: {obs.minifactory}</div>
                {obs.pca && (
                  <div className="text-xs text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-900/50">
                    <strong>PCA:</strong> {obs.pca}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'safety-slide-nm',
      title: 'Near-Miss Incidents (Attachment 2 Workflow)',
      subtitle: 'Root Cause Investigations & Horizontal Deployment Across Lines',
      badge: 'Submodule 2',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nearMisses.slice(0, 4).map((nm) => (
              <div key={nm.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-orange-400 font-bold">#{nm.srNo} · {nm.incidentDate} {nm.incidentTime}</span>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-500/20 text-orange-400 uppercase">
                    Type: {nm.incidentType}
                  </span>
                </div>
                <div className="text-xs text-white font-medium">{nm.briefDescription}</div>
                <div className="text-xs text-slate-400 font-mono">Location: {nm.exactLocation} | Dept: {nm.deptPlant}</div>
                {nm.correctiveActionRecommended && (
                  <div className="text-xs text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-900/50">
                    <strong>Action:</strong> {nm.correctiveActionRecommended}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'safety-slide-acc',
      title: 'KSPG / EHS Accident 5-Why Reports (Attachment 3)',
      subtitle: 'Doctor Medical Assessment + Safety Coordinator Root Cause Breakdown',
      badge: 'Submodule 3',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accidents.slice(0, 4).map((acc) => (
              <div key={acc.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-rose-400 font-bold">{acc.recordNo} · {acc.department}</span>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-500/20 text-rose-400">
                    {acc.mandaysLost} Mandays Lost
                  </span>
                </div>
                <div className="text-xs text-white font-medium">{acc.briefDescription}</div>
                <div className="text-xs text-slate-400 font-mono">
                  Injured: {acc.nameOfInjured} ({acc.ticketNo}) | Doctor: {acc.medicalOfficerName}
                </div>
                {acc.rootCauseDescription && (
                  <div className="text-xs text-amber-300 bg-amber-950/40 p-2 rounded border border-amber-900/50">
                    <strong>5-Why Cause:</strong> {acc.rootCauseDescription}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ];
}
