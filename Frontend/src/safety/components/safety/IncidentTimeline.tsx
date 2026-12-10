import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Check,
  ShieldCheck,
  RefreshCw,
  Play,
  MapPin,
  Building,
  User,
  Printer,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  buildTimelineItems,
  DEFAULT_TIMELINE_PRESETS,
  type IncidentTimelineItem,
  type IncidentTimelineProps,
  type TimelineStage,
} from './safetyTimelinePresets';

export type { IncidentTimelineItem, TimelineStage };

export default function IncidentTimeline({
  observations = [],
  selectedIncidentId,
  onSelectIncident,
  onAdvanceStage,
  isCoordinatorRole = false,
}: IncidentTimelineProps) {
  const timelineItems = useMemo(() => buildTimelineItems(observations), [observations]);

  // Selected Incident State
  const [activeIncidentId, setActiveIncidentId] = useState<string>(
    selectedIncidentId || DEFAULT_TIMELINE_PRESETS[0].id
  );

  // Active incident item
  const activeIncident = useMemo(() => {
    return timelineItems.find(item => item.id === activeIncidentId) || timelineItems[0];
  }, [timelineItems, activeIncidentId]);

  // Expanded Stage IDs (Default: active stage expanded)
  const [expandedStageIds, setExpandedStageIds] = useState<Record<string, boolean>>({
    'stage-1': true,
    'stage-2': true,
    'stage-3': true,
    'stage-4': true,
    'stg-1': true,
    'stg-2': true,
    'stg-3': true,
    'stg-4': true
  });

  const toggleExpand = (stageId: string) => {
    setExpandedStageIds(prev => ({
      ...prev,
      [stageId]: !prev[stageId]
    }));
  };

  const expandAll = () => {
    const allExpanded: Record<string, boolean> = {};
    activeIncident.stages.forEach(stg => {
      allExpanded[stg.id] = true;
    });
    setExpandedStageIds(allExpanded);
  };

  const collapseAll = () => {
    setExpandedStageIds({});
  };

  // Local simulated stage advance
  const [localStageProgress, setLocalStageProgress] = useState<Record<string, number>>({});
  
  const currentStageNum = localStageProgress[activeIncident.id] ?? activeIncident.currentStageNumber;

  const handleSimulateNextStage = () => {
    if (currentStageNum < 5) {
      const nextStage = currentStageNum + 1;
      setLocalStageProgress(prev => ({
        ...prev,
        [activeIncident.id]: nextStage
      }));
      // Expand newly active stage
      const nextStageObj = activeIncident.stages.find(s => s.stageNumber === nextStage);
      if (nextStageObj) {
        setExpandedStageIds(prev => ({ ...prev, [nextStageObj.id]: true }));
      }
      if (onAdvanceStage) {
        onAdvanceStage(activeIncident.id, nextStage);
      }
    }
  };

  const handleResetStages = () => {
    setLocalStageProgress(prev => ({
      ...prev,
      [activeIncident.id]: activeIncident.currentStageNumber
    }));
  };

  // Calculate progress percentage
  const progressPercent = Math.min(100, Math.round(((currentStageNum - 1) / 4) * 100));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      
      {/* Top Banner & Incident Selector */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider">
                EHS Incident Lifecycle Stepper
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-mono">5-Stage SOP Progression</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1 flex items-center space-x-2">
              <span>Incident Progression Timeline</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center space-x-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Print Timeline</span>
            </button>
            {isCoordinatorRole && (
              <>
                <button
                  onClick={handleSimulateNextStage}
                  disabled={currentStageNum >= 5}
                  className="flex items-center space-x-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{currentStageNum >= 5 ? 'All Stages Complete' : `Advance to Stage ${currentStageNum + 1}`}</span>
                </button>
                {localStageProgress[activeIncident.id] && (
                  <button
                    onClick={handleResetStages}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                    title="Reset stage"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Incident Filter Selector Tabs */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 font-mono">
            Select Active Incident to Trace Progression:
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {timelineItems.map(item => {
              const isSelected = item.id === activeIncident.id;
              const itemCurrentStage = localStageProgress[item.id] ?? item.currentStageNumber;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveIncidentId(item.id);
                    if (onSelectIncident) onSelectIncident(item.id);
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'bg-amber-50/50 border-amber-400 ring-2 ring-amber-500/20 shadow-xs'
                      : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {item.referenceNo}
                    </span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full font-mono uppercase ${
                      item.type === 'Safety Observation' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                      item.type === 'Near Miss' ? 'bg-orange-100 text-orange-900 border border-orange-300' :
                      'bg-rose-100 text-rose-900 border border-rose-300'
                    }`}>
                      {item.type}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 mt-2 line-clamp-1">
                    {item.title}
                  </h4>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/60 text-xs text-slate-500 font-mono">
                    <span>{item.minifactory}</span>
                    <span className="font-semibold text-amber-700">
                      Stage {itemCurrentStage}/5
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Incident Header Overview Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="font-mono text-xs font-bold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded border border-amber-400/20">
                {activeIncident.referenceNo}
              </span>
              <span className="text-xs text-slate-400 font-mono">·</span>
              <span className="text-xs text-slate-300 font-mono">{activeIncident.type}</span>
              <span className="text-xs text-slate-400 font-mono">·</span>
              <span className="text-xs font-bold text-rose-400">{activeIncident.severity}</span>
            </div>
            <h1 className="text-lg font-bold text-white tracking-wide mt-1">
              {activeIncident.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-1 font-mono">
              <span className="flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-amber-500" />
                <span>{activeIncident.location}</span>
              </span>
              <span className="flex items-center space-x-1">
                <Building className="w-3.5 h-3.5 text-indigo-400" />
                <span>{activeIncident.minifactory}</span>
              </span>
              <span className="flex items-center space-x-1">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span>Reported by: {activeIncident.reportedBy}</span>
              </span>
            </div>
          </div>

          {/* Progress Circular Badge / Metrics */}
          <div className="flex items-center space-x-4 shrink-0 bg-slate-800/80 p-3.5 rounded-xl border border-slate-700/80">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">
                Current Status
              </div>
              <div className="text-sm font-black text-amber-400 mt-0.5">
                {currentStageNum >= 5 ? '✅ Full Closure' : `Stage ${currentStageNum}: ${activeIncident.stages[currentStageNum - 1]?.shortName}`}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 font-mono">
                {progressPercent}% Complete
              </div>
            </div>
            <div className="w-12 h-12 rounded-full border-4 border-amber-500/30 border-t-amber-400 flex items-center justify-center font-black text-xs font-mono text-white">
              {currentStageNum}/5
            </div>
          </div>
        </div>

        {/* Horizontal Progress Bar Strip */}
        <div className="pt-4">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1.5">
            <span>Stage 1: Logged</span>
            <span>Stage 2: Contained</span>
            <span>Stage 3: 5-Why RCA</span>
            <span>Stage 4: CAPA</span>
            <span>Stage 5: Closure</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 h-2.5 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent === 0 ? 20 : progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Expand / Collapse Controls */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 font-mono">
            Vertical Stepper Journey ({activeIncident.stages.length} Milestones)
          </span>
        </div>
        <div className="flex items-center space-x-3 text-xs">
          <button
            onClick={expandAll}
            className="text-amber-700 hover:text-amber-900 font-semibold cursor-pointer"
          >
            Expand All
          </button>
          <span className="text-slate-300">|</span>
          <button
            onClick={collapseAll}
            className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* THE VERTICAL STEPPER COMPONENT */}
      <div className="relative pl-6 md:pl-10 space-y-8 before:absolute before:left-3 md:before:left-5 before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-200">
        {activeIncident.stages.map((stage, idx) => {
          const isCurrentActive = stage.stageNumber === currentStageNum;
          const isPassed = stage.stageNumber < currentStageNum;
          const isPending = stage.stageNumber > currentStageNum;
          const isExpanded = !!expandedStageIds[stage.id];

          // Determine stage color accents
          const accentColor = isPassed 
            ? 'emerald' 
            : isCurrentActive 
            ? 'amber' 
            : 'slate';

          return (
            <div key={stage.id} className="relative group">
              
              {/* Stepper Node Icon on Vertical Line */}
              <div 
                className={`absolute -left-6 md:-left-10 top-0.5 w-7 h-7 md:w-9 md:h-9 rounded-full flex items-center justify-center font-bold text-xs shadow-md transition-all z-10 ${
                  isPassed
                    ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                    : isCurrentActive
                    ? 'bg-amber-600 text-white ring-4 ring-amber-100 animate-pulse'
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                {isPassed ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : (
                  <span>{stage.stageNumber}</span>
                )}
              </div>

              {/* Stage Card */}
              <div 
                className={`bg-white border rounded-2xl transition-all shadow-xs overflow-hidden ${
                  isCurrentActive
                    ? 'border-amber-400 ring-2 ring-amber-400/20 shadow-md'
                    : isPassed
                    ? 'border-slate-250 hover:border-slate-300'
                    : 'border-slate-200 opacity-80'
                }`}
              >
                {/* Header (Clickable to Toggle Expansion) */}
                <div 
                  onClick={() => toggleExpand(stage.id)}
                  className={`p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer select-none transition ${
                    isCurrentActive ? 'bg-amber-50/40' : 'bg-slate-50/50 hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded uppercase tracking-wider ${
                        isPassed
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : isCurrentActive
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-slate-200 text-slate-700'
                      }`}>
                        {isPassed ? 'Completed' : isCurrentActive ? 'Active Stage' : 'Upcoming'}
                      </span>
                      <span className="text-slate-300 font-mono">·</span>
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        SLA: {stage.slaHours}
                      </span>
                      {stage.timestamp && (
                        <>
                          <span className="text-slate-300 font-mono">·</span>
                          <span className="text-xs font-mono text-slate-600 flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{stage.timestamp}</span>
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {stage.title}
                    </h3>
                  </div>

                  {/* Responsible Role & Expand Arrow */}
                  <div className="flex items-center space-x-4">
                    <div className="text-right hidden sm:block">
                      <div className="text-xs uppercase font-bold text-slate-400 font-mono">Responsible</div>
                      <div className="text-xs font-bold text-slate-800">{stage.responsibleRole}</div>
                      <div className="text-xs text-slate-500 font-mono">{stage.responsiblePerson}</div>
                    </div>
                    <div className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition">
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Collapsible Content Body */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-100 space-y-4 text-xs animate-fade-in">
                    
                    {/* Summary Description */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-slate-800 leading-relaxed font-medium">
                      {stage.summary}
                    </div>

                    {/* Action Items List */}
                    {stage.actionDetails && stage.actionDetails.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="font-bold text-slate-700 uppercase tracking-wider font-mono text-xs block">
                          Stage Execution Checklist &amp; Actions Taken:
                        </span>
                        <div className="space-y-1.5">
                          {stage.actionDetails.map((action, aIdx) => (
                            <div key={aIdx} className="flex items-start space-x-2 text-slate-700 bg-white p-2 rounded-lg border border-slate-150">
                              <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isPassed || isCurrentActive ? 'text-emerald-600' : 'text-slate-300'}`} />
                              <span className="leading-snug">{action}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Photographic Visual Proof (If Available for this Stage) */}
                    {(stage.stageNumber === 1 && activeIncident.photoBefore) && (
                      <div className="pt-2 border-t border-slate-100">
                        <span className="font-bold text-slate-800 uppercase tracking-wider font-mono text-xs block mb-1.5">
                          📸 Stage 1 Visual Evidence (Before Status Hazard):
                        </span>
                        <div className="border border-red-200 rounded-xl overflow-hidden max-w-sm aspect-video bg-red-50/20 p-1 flex items-center justify-center shadow-xs">
                          <img src={activeIncident.photoBefore} alt="Stage 1 Hazard Proof" className="max-h-full max-w-full object-contain rounded" />
                        </div>
                      </div>
                    )}

                    {(stage.stageNumber === 4 && activeIncident.photoAfter) && (
                      <div className="pt-2 border-t border-slate-100">
                        <span className="font-bold text-slate-800 uppercase tracking-wider font-mono text-xs block mb-1.5">
                          📸 Stage 4 Visual Verification (Permanent After Status):
                        </span>
                        <div className="border border-emerald-200 rounded-xl overflow-hidden max-w-sm aspect-video bg-emerald-50/20 p-1 flex items-center justify-center shadow-xs">
                          <img src={activeIncident.photoAfter} alt="Stage 4 CAPA Verification" className="max-h-full max-w-full object-contain rounded" />
                        </div>
                      </div>
                    )}

                    {/* Deliverables Badges */}
                    {stage.deliverables && stage.deliverables.length > 0 && (
                      <div className="pt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold font-mono text-slate-500 uppercase mr-1">
                          Audited Deliverables:
                        </span>
                        {stage.deliverables.map((deliv, dIdx) => (
                          <span key={dIdx} className="text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded font-mono">
                            📄 {deliv}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Official Sign-Off Block */}
                    {stage.signOff && (
                      <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 flex items-start space-x-3">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="text-xs space-y-0.5">
                          <div className="font-bold text-emerald-950">
                            Signed Off by {stage.signOff.approvedBy} · {stage.signOff.approvedAt}
                          </div>
                          <div className="text-emerald-800 italic">
                            "{stage.signOff.remarks}"
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Quick Stage Controls if Current Active & Coordinator Role */}
                    {isCoordinatorRole && isCurrentActive && (
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSimulateNextStage();
                          }}
                          className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Stage {stage.stageNumber} Complete</span>
                        </button>
                      </div>
                    )}

                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
