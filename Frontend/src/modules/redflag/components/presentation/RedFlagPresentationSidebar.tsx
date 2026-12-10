import React from 'react';
import { ShieldAlert, X, ShieldCheck, PanelLeftClose } from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../../types';

interface RedFlagPresentationSidebarProps {
  redFlag: RedFlag;
  flags: RedFlag[];
  allRedFlagsCount: number;
  stages: {
    id: number;
    stageNumber: string;
    title: string;
    subtitle: string;
    role: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
  currentStep: number;
  setCurrentStep: (step: number) => void;
  activeLeftTab: 'slides' | 'queue';
  setActiveLeftTab: (tab: 'slides' | 'queue') => void;
  activeRole: RedFlagRole;
  currentRedFlagIndex: number;
  onSelectFlag: (rf: RedFlag) => void;
  onHidePanel: () => void;
  onClose: () => void;
}

export function RedFlagPresentationSidebar({
  redFlag,
  flags,
  allRedFlagsCount,
  stages,
  currentStep,
  setCurrentStep,
  activeLeftTab,
  setActiveLeftTab,
  activeRole,
  currentRedFlagIndex,
  onSelectFlag,
  onHidePanel,
  onClose
}: RedFlagPresentationSidebarProps) {
  return (
    <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-300 flex flex-col shrink-0 shadow-2xl z-20 overflow-hidden animate-fade-in">
      <div className="p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-rose-950 text-white shrink-0 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-rose-600 rounded-xl shadow-xs">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-rose-300 font-mono block">
                RED FLAG 4-STAGE PRESENTATION
              </span>
              <span className="text-xs font-mono font-bold text-slate-300">[{redFlag.redFlagNo}]</span>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <button
              type="button"
              onClick={onHidePanel}
              className="p-1.5 bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white rounded-lg transition cursor-pointer"
              title="Hide Left Window (Maximize Slide)"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white rounded-lg transition cursor-pointer"
              title="Close Presentation Mode (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <h2 className="text-sm font-bold text-white line-clamp-2 leading-snug">
          {redFlag.redFlagDescription || 'Shopfloor Non-Conformance'}
        </h2>

        <div className="mt-3 pt-3 border-t border-rose-900/60 grid grid-cols-2 gap-2 text-xs font-mono">
          <div>
            <span className="text-rose-300 block text-xs uppercase">Initiator (T0)</span>
            <span className="font-bold text-white truncate block">{redFlag.raisedBy}</span>
          </div>
          <div>
            <span className="text-amber-300 block text-xs uppercase">Target Person (T1)</span>
            <span className="font-bold text-white truncate block">{redFlag.targetPerson || redFlag.targetDepartment}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between bg-black/40 p-2 rounded-xl border border-white/10 text-xs font-mono">
          <div>
            <span className="text-xs uppercase text-slate-400 block">Status</span>
            <span className={`px-2 py-0.5 rounded font-bold text-xs uppercase ${
              redFlag.status === 'Open'
                ? 'bg-rose-500/30 text-rose-300 border border-rose-500/40'
                : redFlag.status === 'Contained'
                ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40'
                : redFlag.status === 'Under-Sustenance'
                ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40'
                : 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
            }`}>
              {redFlag.status}
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs uppercase text-slate-400 block">QA Custodian</span>
            <span className="font-bold text-rose-300 text-xs truncate max-w-[120px] block">
              {redFlag.qaCustodian || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex border-b border-slate-200 bg-slate-50 p-1 shrink-0 font-mono text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveLeftTab('slides')}
          className={`flex-1 py-2 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1.5 ${
            activeLeftTab === 'slides'
              ? 'bg-white text-rose-700 shadow-xs border border-slate-200 font-black'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📜 4 Stages</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveLeftTab('queue')}
          className={`flex-1 py-2 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1.5 ${
            activeLeftTab === 'queue'
              ? 'bg-white text-rose-700 shadow-xs border border-slate-200 font-black'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📥 Queue ({allRedFlagsCount})</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeLeftTab === 'slides' && (
          <div className="space-y-2 animate-fade-in">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono block px-2 pt-1">
              Select 4-Stage Presentation Slide
            </span>

            {stages.map((step) => {
              const isCurrent = step.id === currentStep;
              const StepIcon = step.icon;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={`w-full text-left p-3 rounded-xl transition border cursor-pointer flex items-start justify-between ${
                    isCurrent
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md font-bold'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black font-mono shrink-0 ${
                      isCurrent ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {step.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate leading-snug">{step.title}</div>
                      <div className={`text-xs truncate ${isCurrent ? 'text-slate-300 font-normal' : 'text-slate-500'}`}>
                        {step.subtitle}
                      </div>
                      <span className={`text-xs font-mono block mt-0.5 ${isCurrent ? 'text-rose-300' : 'text-slate-400'}`}>
                        Role: {step.role}
                      </span>
                    </div>
                  </div>
                  <StepIcon className={`w-4 h-4 shrink-0 mt-0.5 ${isCurrent ? 'text-rose-400' : 'text-slate-400'}`} />
                </button>
              );
            })}

            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-xs font-bold font-mono text-slate-700">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Role-Based Access
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-slate-200 font-black">{activeRole}</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {activeRole === 'Initiator' && 'You can raise & document Stage 1. Stages 2-3 are assigned to Target Person; Stage 4 to Quality Custodian.'}
                {activeRole === 'Target Person' && 'You are authorized to execute and submit Stage 2 (Containment & Photo) & Stage 3 (Root Cause & CAPA).'}
                {activeRole === 'Quality Custodian' && 'You hold official custody: authorized to verify containment, sign off 3-month sustenance, and close the incident.'}
                {activeRole === 'Plant Head' && 'Super-admin: full governance and editing across all 4 stages.'}
              </p>
            </div>
          </div>
        )}

        {activeLeftTab === 'queue' && (
          <div className="space-y-1.5 animate-fade-in">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono block px-2 pt-1">
              Red Flag Incident Queue
            </span>
            {flags.map((item) => {
              const isSelected = item.id === redFlag.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectFlag(item)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-rose-50 border-rose-300 text-rose-950 font-bold shadow-xs'
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-rose-700">{item.redFlagNo}</span>
                    <span className={`text-xs font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                      item.status === 'Open'
                        ? 'bg-rose-100 text-rose-800'
                        : item.status === 'Contained'
                        ? 'bg-amber-100 text-amber-800'
                        : item.status === 'Under-Sustenance'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold line-clamp-1 mt-1 text-slate-900">{item.stationName} - {item.lineAreaName}</div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">
                    Target: {item.targetPerson || item.targetDepartment}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {flags.length > 1 && (
        <div className="p-3 bg-slate-50 border-t border-slate-200 shrink-0 flex items-center justify-between text-xs font-mono font-bold">
          <button
            type="button"
            disabled={currentRedFlagIndex <= 0}
            onClick={() => {
              if (currentRedFlagIndex > 0) onSelectFlag(flags[currentRedFlagIndex - 1]);
            }}
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 rounded-lg text-slate-700 transition cursor-pointer"
          >
            ← Prev Incident
          </button>

          <span className="text-xs text-slate-500">{currentRedFlagIndex + 1} / {flags.length}</span>

          <button
            type="button"
            disabled={currentRedFlagIndex >= flags.length - 1}
            onClick={() => {
              if (currentRedFlagIndex < flags.length - 1) onSelectFlag(flags[currentRedFlagIndex + 1]);
            }}
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 rounded-lg text-slate-700 transition cursor-pointer"
          >
            Next Incident →
          </button>
        </div>
      )}
    </div>
  );
}
