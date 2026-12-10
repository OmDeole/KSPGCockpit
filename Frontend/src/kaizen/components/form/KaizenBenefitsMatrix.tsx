import React from 'react';
import { Check } from 'lucide-react';

interface KaizenBenefitsMatrixProps {
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  toggleBenefit: (key: 'p' | 'q' | 'c' | 'd' | 's' | 'm') => void;
  costSave: number;
  setCostSave: (v: number) => void;
  benefitsReasons: Record<string, string>;
}

const BENEFIT_ITEMS = [
  { key: 'p' as const, label: 'P', name: 'Productivity', color: 'bg-blue-50 text-blue-800 border-blue-200' },
  { key: 'q' as const, label: 'Q', name: 'Quality', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { key: 'c' as const, label: 'C', name: 'Cost', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { key: 'd' as const, label: 'D', name: 'Delivery', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { key: 's' as const, label: 'S', name: 'Safety', color: 'bg-red-50 text-red-800 border-red-200' },
  { key: 'm' as const, label: 'M', name: 'Morale', color: 'bg-purple-50 text-purple-800 border-purple-200' },
];

export function KaizenBenefitsMatrix({
  benefits,
  toggleBenefit,
  costSave,
  setCostSave,
  benefitsReasons,
}: KaizenBenefitsMatrixProps) {
  return (
    <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-4">
      <div className="border-b border-slate-200 pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-2">
          <span>🎯 PQCDSM METRIC BENEFITS MATRIX</span>
          <span className="text-xs font-normal text-slate-500 font-mono italic">(Select affected areas)</span>
        </h3>

        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-700">Estimated Cost Savings:</span>
          <div className="flex items-center">
            <span className="text-sm font-semibold text-slate-500 mr-1">₹</span>
            <input
              type="number"
              value={costSave || ''}
              onChange={(e) => setCostSave(Number(e.target.value))}
              className="w-24 border border-slate-250 rounded-lg px-2 py-1 text-sm font-mono font-bold focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="0"
            />
            <span className="text-xs text-slate-500 font-semibold ml-1">/yr</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {BENEFIT_ITEMS.map(item => {
          const active = benefits[item.key];
          return (
            <button
              type="button"
              key={item.key}
              onClick={() => toggleBenefit(item.key)}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                active
                  ? `${item.color} font-bold scale-[1.02] ring-2 ring-slate-800/20`
                  : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
              }`}
            >
              <span className="text-xl font-black">{item.label}</span>
              <span className="text-xs uppercase font-mono tracking-wider font-semibold">{item.name}</span>
              {active && (
                <div className="mt-1.5 bg-slate-900 text-white rounded-full p-0.5">
                  <Check className="w-2.5 h-2.5" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {Object.keys(benefitsReasons).length > 0 && (
        <div className="mt-4 p-3.5 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider font-mono">Gemini Metric Analysis Log:</span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {Object.entries(benefitsReasons).map(([key, value]) => {
              const labelMap: Record<string, string> = {
                p: 'Productivity', q: 'Quality', c: 'Cost', d: 'Delivery', s: 'Safety', m: 'Morale'
              };
              return (
                <div key={key} className="flex items-start space-x-1.5 bg-white p-2 rounded border border-slate-150">
                  <span className="font-extrabold uppercase text-slate-700 bg-slate-100 px-1 rounded text-xs mt-0.5">{key}</span>
                  <p className="text-slate-600 leading-snug"><span className="font-semibold text-slate-800">{labelMap[key]}:</span> {value}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
