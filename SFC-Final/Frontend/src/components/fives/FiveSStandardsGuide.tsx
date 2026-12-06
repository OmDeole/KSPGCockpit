import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle, Download, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { FiveSStandardItem } from '../../types';

export default function FiveSStandardsGuide() {
  const [activeTab, setActiveTab] = useState<
    'colors' | 'shadowboards' | 'visualcontrols' | 'opl'
  >('colors');
  const [standards, setStandards] = useState<FiveSStandardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<FiveSStandardItem[]>('/api/fives/standards')
      .then((rows) => {
        if (!active) return;
        setStandards(Array.isArray(rows) ? rows : []);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Failed to load 5S standards from database');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const colorStandards = standards.filter((s) => s.category === 'color');
  const shadowBoardStandards = standards.filter(
    (s) => s.category === 'shadowboard'
  );
  const visualControlStandards = standards.filter(
    (s) => s.category === 'visualcontrol'
  );
  const oplLessons = standards.filter((s) => s.category === 'opl');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <BookOpen className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
              Plant 5S Visual Workplace Standards &amp; OPL Library
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Standard Operating Procedures, floor tape demarcation codes, tool shadow board specs, and OPLs served from PostgreSQL.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider font-mono flex items-center space-x-2 shadow-lg shadow-indigo-600/30 transition"
          >
            <Download className="w-4 h-4" />
            <span>Print 5S Standard Card</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 bg-white px-6 pt-3 gap-3 overflow-x-auto rounded-t-3xl">
        {[
          { id: 'colors', label: `Floor Color Standards (${colorStandards.length})` },
          { id: 'shadowboards', label: `Tool Shadow Boards (${shadowBoardStandards.length})` },
          { id: 'visualcontrols', label: `Visual Controls & Match-Marking (${visualControlStandards.length})` },
          { id: 'opl', label: `One-Point Lessons (${oplLessons.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 font-mono text-xs font-bold border-b-2 transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs font-mono text-slate-500">
          Loading visual 5S standards from database...
        </div>
      )}

      {error && (
        <div className="bg-rose-50 p-4 rounded-2xl border border-rose-200 text-rose-700 text-xs font-bold flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && activeTab === 'colors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {colorStandards.map((color) => (
            <div
              key={color.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm hover:border-slate-300 transition"
            >
              <div className="flex items-center space-x-3">
                <div
                  className={`w-8 h-8 rounded-xl shadow-inner border ${
                    color.visualMeta?.borderClass || 'border-slate-300'
                  } ${color.visualMeta?.bgClass || ''}`}
                  style={
                    color.visualMeta?.bgClass
                      ? undefined
                      : { backgroundColor: color.colorHex || '#cbd5e1' }
                  }
                />
                <div>
                  <h4 className="font-black text-xs text-slate-800 uppercase tracking-tight font-sans">
                    {color.title}
                  </h4>
                  <span className="text-[10px] font-mono text-slate-400">
                    {color.code} · Width: {color.subtitle}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                <p>
                  <strong className="text-slate-700 font-mono text-[10px] uppercase">
                    Use Cases:{' '}
                  </strong>
                  {color.summary}
                </p>
                <p className="bg-slate-50 p-2 rounded-xl border border-slate-100 text-[11px] text-slate-500">
                  <strong className="text-slate-700 font-mono text-[10px] uppercase">
                    Shopfloor Rule:{' '}
                  </strong>
                  {color.rule}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && activeTab === 'shadowboards' && (
        <div className="space-y-4">
          {shadowBoardStandards.map((sb) => {
            const specs = Array.isArray(sb.visualMeta?.specs)
              ? (sb.visualMeta.specs as string[])
              : [];
            const slots = Array.isArray(sb.visualMeta?.slots)
              ? (sb.visualMeta.slots as Array<{ name: string; spec: string }>)
              : [];
            return (
              <div
                key={sb.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
                  <div className="space-y-4">
                    <span className="text-[10px] font-black uppercase text-indigo-600 font-mono tracking-wider">
                      {sb.code} · {sb.subtitle || sb.pillar}
                    </span>
                    <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">
                      {sb.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {sb.summary}
                    </p>
                    <div className="space-y-2.5 text-xs font-medium">
                      {specs.map((spec, idx) => (
                        <div
                          key={idx}
                          className="flex items-start space-x-2 text-slate-700"
                        >
                          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{spec}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900 p-6 rounded-2xl border-4 border-slate-800 text-center space-y-4 shadow-xl">
                    <span className="text-xs font-mono font-black text-blue-400 uppercase tracking-wider block">
                      STANDARD STATION TOOL SHADOW BOARD
                    </span>
                    <div className="p-4 bg-slate-950 rounded-xl border border-blue-500/30 flex items-center justify-around">
                      {slots.map((slot, idx) => (
                        <div
                          key={idx}
                          className="w-16 h-24 border-2 border-dashed border-sky-400 bg-sky-950/40 rounded flex flex-col items-center justify-center text-[10px] font-mono text-sky-300"
                        >
                          <span>{slot.name}</span>
                          <span className="text-[9px] text-sky-400">
                            {slot.spec}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] font-mono text-slate-400">
                      Auditor rule: {sb.rule}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && !error && activeTab === 'visualcontrols' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visualControlStandards.map((vc) => (
              <div
                key={vc.id}
                className="p-5 rounded-2xl border border-slate-200 space-y-3 bg-slate-50/50"
              >
                <span className="text-[9px] font-mono font-bold text-indigo-600 uppercase">
                  {vc.code} · {vc.pillar}
                </span>
                <h4 className="font-black text-xs text-slate-800 uppercase font-mono">
                  {vc.title}
                </h4>
                <p className="text-xs text-slate-600">{vc.summary}</p>
                <div className="p-3 bg-white rounded-xl border border-slate-200 text-center font-mono text-xs space-y-1">
                  {vc.visualMeta?.safeText && (
                    <span className="text-emerald-600 font-bold block">
                      {vc.visualMeta.safeText}
                    </span>
                  )}
                  {vc.visualMeta?.alertText && (
                    <span className="block text-[10px] text-rose-600 font-bold">
                      {vc.visualMeta.alertText}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">{vc.rule}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && !error && activeTab === 'opl' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {oplLessons.map((opl) => (
            <div
              key={opl.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm hover:border-slate-300 transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                  {opl.code || opl.id}
                </span>
                <span className="text-[9px] font-mono font-bold uppercase text-slate-400">
                  {opl.visualMeta?.tag || opl.subtitle}
                </span>
              </div>

              <h4 className="font-bold text-xs text-slate-800 uppercase leading-snug">
                {opl.title}
              </h4>

              <p className="text-xs text-slate-600 leading-relaxed">
                {opl.summary}
              </p>

              <div className="bg-indigo-50/50 border border-indigo-100 p-2.5 rounded-xl text-[11px] text-indigo-900 font-medium">
                <strong className="text-indigo-700 font-mono text-[10px] uppercase block mb-0.5">
                  KEY LESSON / GUARDRAIL:
                </strong>
                {opl.rule}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
