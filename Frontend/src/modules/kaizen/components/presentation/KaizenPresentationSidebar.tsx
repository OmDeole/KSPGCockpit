import React from 'react';
import { Compass, X } from 'lucide-react';
import { Kaizen } from '../../../../types';

interface StepMeta {
  id: number;
  title: string;
  subtitle: string;
}

interface KaizenPresentationSidebarProps {
  kaizen: Kaizen;
  allKaizens: Kaizen[];
  steps: StepMeta[];
  currentStep: number;
  setCurrentStep: (s: number) => void;
  activeLeftTab: 'slides' | 'queue';
  setActiveLeftTab: (t: 'slides' | 'queue') => void;
  classification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  currentKaizenIndex: number;
  onQuickClassify: (classification: 'Kaizen' | 'Good Point', status: 'Approved' | 'Good Point') => void;
  onSelectKaizen?: (id: string) => void;
  onClose: () => void;
}

export function KaizenPresentationSidebar({
  kaizen,
  allKaizens,
  steps,
  currentStep,
  setCurrentStep,
  activeLeftTab,
  setActiveLeftTab,
  classification,
  currentKaizenIndex,
  onQuickClassify,
  onSelectKaizen,
  onClose,
}: KaizenPresentationSidebarProps) {
  return (
    <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-300 flex flex-col shrink-0 shadow-xl z-20 overflow-hidden">
      <div className="p-4 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white shrink-0 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-600 rounded-xl shadow-xs">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-indigo-300 font-mono block">
                KAIZEN REVIEW PRESENTATION
              </span>
              <span className="text-xs font-mono font-bold text-slate-300">[{kaizen.srNo}]</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white rounded-xl transition cursor-pointer"
            title="Close Presentation Mode (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 className="text-sm font-bold text-white line-clamp-2 leading-snug">
          {kaizen.title}
        </h2>

        <div className="mt-3 pt-3 border-t border-indigo-800/60 grid grid-cols-2 gap-2 text-xs font-mono">
          <div>
            <span className="text-indigo-300 block text-xs uppercase">Idea By</span>
            <span className="font-bold text-white truncate block">{kaizen.ideaBy}</span>
          </div>
          <div>
            <span className="text-indigo-300 block text-xs uppercase">Minifactory</span>
            <span className="font-bold text-white truncate block">{kaizen.minifactory}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between bg-black/30 p-2 rounded-xl border border-white/10 text-xs">
          <span className="text-xs uppercase font-mono font-bold text-slate-300">Status:</span>
          <span className={`px-2.5 py-0.5 rounded-full font-bold font-mono text-xs uppercase ${
            kaizen.classification === 'Kaizen'
              ? 'bg-emerald-500 text-white'
              : kaizen.classification === 'Good Point'
              ? 'bg-amber-500 text-slate-950 font-black'
              : kaizen.status === 'Rejected'
              ? 'bg-red-500 text-white'
              : 'bg-slate-600 text-slate-200'
          }`}>
            {kaizen.classification && kaizen.classification !== 'None' ? kaizen.classification : kaizen.status}
          </span>
        </div>
      </div>

      <div className="flex border-b border-slate-200 bg-slate-50 p-1 shrink-0 font-mono text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveLeftTab('slides')}
          className={`flex-1 py-2 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1.5 ${
            activeLeftTab === 'slides'
              ? 'bg-white text-indigo-700 shadow-xs border border-slate-200 font-black'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📜 Slides</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveLeftTab('queue')}
          className={`flex-1 py-2 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1.5 ${
            activeLeftTab === 'queue'
              ? 'bg-white text-indigo-700 shadow-xs border border-slate-200 font-black'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>📥 Queue ({allKaizens.length})</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeLeftTab === 'slides' && (
          <div className="space-y-1.5 animate-fade-in">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono block px-2 pt-1">
              Select Slide Step
            </span>

            {steps.map((step) => {
              const isCurrent = step.id === currentStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={`w-full text-left p-3 rounded-xl transition border cursor-pointer flex items-center justify-between ${
                    isCurrent
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md font-bold'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black font-mono shrink-0 ${
                      isCurrent ? 'bg-white text-indigo-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {step.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate leading-snug">
                        {step.title.split('. ')[1]}
                      </div>
                      <div className={`text-xs truncate ${isCurrent ? 'text-indigo-100 font-normal' : 'text-slate-500'}`}>
                        {step.subtitle}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2 px-1">
              <span className="text-xs font-bold uppercase font-mono text-slate-500 block">
                Quick Committee Classification
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onQuickClassify('Kaizen', 'Approved')}
                  className={`py-2 px-2 rounded-lg font-mono font-bold text-xs uppercase text-center transition border cursor-pointer ${
                    classification === 'Kaizen'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-emerald-800 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  🏆 Kaizen
                </button>
                <button
                  type="button"
                  onClick={() => onQuickClassify('Good Point', 'Good Point')}
                  className={`py-2 px-2 rounded-lg font-mono font-bold text-xs uppercase text-center transition border cursor-pointer ${
                    classification === 'Good Point'
                      ? 'bg-amber-500 text-slate-950 font-black border-amber-500 shadow-xs'
                      : 'bg-slate-50 text-amber-900 border-slate-200 hover:bg-amber-50'
                  }`}
                >
                  💡 Good Point
                </button>
              </div>
            </div>
          </div>
        )}

        {activeLeftTab === 'queue' && (
          <div className="space-y-1 animate-fade-in">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono block px-2 pt-1">
              Kaizen Queue Items
            </span>
            {allKaizens.map((item) => {
              const isSelected = item.id === kaizen.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectKaizen && onSelectKaizen(item.id)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-bold'
                      : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-500">{item.srNo}</span>
                    <span className={`text-xs font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                      item.classification === 'Kaizen'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.classification === 'Good Point'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {item.classification || item.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold line-clamp-1 mt-1">{item.title}</div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">{item.ideaBy}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {allKaizens.length > 1 && (
        <div className="p-3 bg-slate-50 border-t border-slate-200 shrink-0 flex items-center justify-between text-xs font-mono font-bold">
          <button
            type="button"
            disabled={currentKaizenIndex <= 0}
            onClick={() => {
              if (currentKaizenIndex > 0 && onSelectKaizen) {
                onSelectKaizen(allKaizens[currentKaizenIndex - 1].id);
              }
            }}
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 rounded-lg text-slate-700 transition cursor-pointer"
          >
            ← Prev Kaizen
          </button>

          <span className="text-xs text-slate-500">
            {currentKaizenIndex + 1} / {allKaizens.length}
          </span>

          <button
            type="button"
            disabled={currentKaizenIndex >= allKaizens.length - 1}
            onClick={() => {
              if (currentKaizenIndex < allKaizens.length - 1 && onSelectKaizen) {
                onSelectKaizen(allKaizens[currentKaizenIndex + 1].id);
              }
            }}
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 rounded-lg text-slate-700 transition cursor-pointer"
          >
            Next Kaizen →
          </button>
        </div>
      )}
    </div>
  );
}
