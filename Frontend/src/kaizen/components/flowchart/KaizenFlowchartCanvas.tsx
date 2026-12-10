import React from 'react';
import {
  Play,
  CheckCircle2,
  HelpCircle,
  FileText,
  Database,
  ArrowDown,
  ShieldCheck,
  XCircle,
  Flame
} from 'lucide-react';
import { FlowchartNode } from './kaizenFlowchartData';

interface KaizenFlowchartCanvasProps {
  selectedNodeId: string;
  setSelectedNodeId: (id: string) => void;
  selectedNode: FlowchartNode;
}

export function KaizenFlowchartCanvas({
  selectedNodeId,
  setSelectedNodeId,
  selectedNode,
}: KaizenFlowchartCanvasProps) {
  return (
    <div
      id="kaizen-flowchart-canvas"
      className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl space-y-8 text-white"
    >
      <div className="hidden print:block border-b-2 border-slate-700 pb-4 mb-4">
        <h2 className="text-xl font-black font-display text-white">SHOPFLOOR MS — KAIZEN PROCESS FLOWCHART</h2>
        <p className="text-xs text-slate-300 font-mono">Standard Operating Procedure mapping including 5M Process Impact Assessment.</p>
      </div>

      <div className="flex flex-col items-center space-y-5 max-w-3xl mx-auto py-2">
        {/* 1. START TERMINAL */}
        <div
          onClick={() => setSelectedNodeId('start')}
          className={`w-full max-w-md p-4 rounded-3xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'start'
              ? 'bg-emerald-500 text-slate-950 border-emerald-200 ring-4 ring-emerald-500/30 scale-102'
              : 'bg-slate-800/90 text-emerald-300 border-emerald-500/60 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-950 text-emerald-300 rounded-2xl border border-emerald-500/40">
              <Play className="w-5 h-5 fill-current" />
            </div>
            <div>
              <span className="text-xs font-mono font-black uppercase tracking-wider block opacity-80">
                ([ TERMINAL SYMBOL ])
              </span>
              <h3 className="text-sm font-black font-display">START: Idea Identification & Gemba Walk</h3>
            </div>
          </div>
          <span className="text-xs font-mono font-bold bg-emerald-950/60 px-2.5 py-1 rounded-xl text-emerald-200 border border-emerald-500/30">
            Operator
          </span>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 2. STEP 1: LOG KAIZEN */}
        <div className="w-full max-w-md relative">
          <div
            onClick={() => setSelectedNodeId('process-1')}
            className={`p-4 rounded-2xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
              selectedNodeId === 'process-1'
                ? 'bg-sky-600 text-white border-sky-200 ring-4 ring-sky-500/30 scale-102'
                : 'bg-slate-800/90 text-slate-100 border-sky-500/50 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center space-x-3">
              <span className="text-xs font-mono font-black bg-sky-950 text-sky-300 px-2 py-1 rounded-lg border border-sky-500/40 shrink-0">
                STEP 1
              </span>
              <div>
                <h3 className="text-sm font-black font-display">1. Log Kaizen Idea & Draft Sheet</h3>
                <p className="text-xs font-mono text-slate-300">Shopfloor Portal Input</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-sky-300">Initiator</span>
          </div>

          <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 hidden md:flex items-center space-x-2">
            <div className="w-8 h-0.5 bg-amber-500/60 border-t border-dashed border-amber-400" />
            <div
              onClick={() => setSelectedNodeId('doc-1')}
              className={`px-3 py-2 rounded-xl border cursor-pointer text-xs font-mono font-bold flex items-center space-x-2 shadow-md shrink-0 ${
                selectedNodeId === 'doc-1'
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-amber-950/80 text-amber-300 border-amber-600/60'
              }`}
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>📄 [/ Kaizen Sheet Draft /]</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 3. STEP 2: COUNTERMEASURE */}
        <div
          onClick={() => setSelectedNodeId('process-2')}
          className={`w-full max-w-md p-4 rounded-2xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'process-2'
              ? 'bg-blue-600 text-white border-blue-200 ring-4 ring-blue-500/30 scale-102'
              : 'bg-slate-800/90 text-slate-100 border-blue-500/50 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <span className="text-xs font-mono font-black bg-blue-950 text-blue-300 px-2 py-1 rounded-lg border border-blue-500/40 shrink-0">
              STEP 2
            </span>
            <div>
              <h3 className="text-sm font-black font-display">2. Execute Physical Countermeasure</h3>
              <p className="text-xs font-mono text-slate-300">Fabricate Jig / 5S / Poka-Yoke</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-blue-300">Maintenance</span>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 4. DECISION GATEWAY 1 */}
        <div className="w-full max-w-md relative my-1">
          <div
            onClick={() => setSelectedNodeId('decision-1')}
            className={`p-4 rounded-2xl border-2 shadow-xl cursor-pointer transition-all space-y-2 text-center ${
              selectedNodeId === 'decision-1'
                ? 'bg-purple-600 text-white border-purple-200 ring-4 ring-purple-500/30'
                : 'bg-purple-950/80 text-purple-100 border-purple-500/70 hover:bg-purple-900/80'
            }`}
          >
            <div className="flex items-center justify-center space-x-1.5">
              <HelpCircle className="w-4 h-4 text-purple-300" />
              <span className="text-xs font-mono font-black uppercase tracking-widest text-purple-300">
                &#123; DECISION GATEWAY &#125;
              </span>
            </div>
            <h3 className="text-sm font-black font-display">Is Improvement Physically Verified & Safe?</h3>
            <p className="text-xs font-mono text-purple-200">Line Leader / Supervisor Sign-off</p>
          </div>

          <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 flex items-center space-x-1.5">
            <div className="w-6 h-0.5 bg-rose-500" />
            <div className="bg-rose-950 border border-rose-600 text-rose-300 font-mono font-black text-xs px-2.5 py-1 rounded-lg flex items-center space-x-1 shadow-md shrink-0">
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>NO: Refine Action</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center space-y-1">
          <div className="bg-emerald-950 border border-emerald-500 text-emerald-300 font-mono font-black text-xs px-3 py-0.5 rounded-md flex items-center space-x-1 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>YES: Verified & Safe</span>
          </div>
          <div className="w-0.5 h-5 bg-emerald-500" />
          <ArrowDown className="w-4 h-4 text-emerald-400 -mt-1" />
        </div>

        {/* 5. DATABASE NODE */}
        <div
          onClick={() => setSelectedNodeId('db-register')}
          className={`w-full max-w-md p-4 rounded-2xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'db-register'
              ? 'bg-slate-700 text-white border-amber-400 ring-4 ring-slate-500/30 scale-102'
              : 'bg-slate-800/90 text-slate-100 border-slate-600 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-500/20 text-amber-300 rounded-xl border border-amber-400/30">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-mono font-black uppercase text-amber-400 tracking-wider block">
                [( DATABASE CYLINDER )]
              </span>
              <h3 className="text-sm font-black font-display">Kaizen Master Register Database</h3>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-slate-400">CFT Board</span>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 6. STEP 3: CFT REVIEW */}
        <div
          onClick={() => setSelectedNodeId('process-3')}
          className={`w-full max-w-md p-4 rounded-2xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'process-3'
              ? 'bg-amber-600 text-slate-950 border-amber-200 ring-4 ring-amber-500/30 scale-102'
              : 'bg-slate-800/90 text-slate-100 border-amber-500/50 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <span className="text-xs font-mono font-black bg-amber-950 text-amber-300 px-2 py-1 rounded-lg border border-amber-500/40 shrink-0">
              STEP 3
            </span>
            <div>
              <h3 className="text-sm font-black font-display">3. CFT Committee Review & Star Scoring</h3>
              <p className="text-xs font-mono text-slate-300">1-5 Star Member Rating & Cost Audit</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-amber-300">CFT Board</span>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 7. DECISION GATEWAY 2 */}
        <div className="w-full max-w-md relative my-1">
          <div
            onClick={() => setSelectedNodeId('decision-2')}
            className={`p-4 rounded-2xl border-2 shadow-xl cursor-pointer transition-all space-y-2 text-center ${
              selectedNodeId === 'decision-2'
                ? 'bg-indigo-600 text-white border-indigo-200 ring-4 ring-indigo-500/30'
                : 'bg-indigo-950/80 text-indigo-100 border-indigo-500/70 hover:bg-indigo-900/80'
            }`}
          >
            <div className="flex items-center justify-center space-x-1.5">
              <HelpCircle className="w-4 h-4 text-indigo-300" />
              <span className="text-xs font-mono font-black uppercase tracking-widest text-indigo-300">
                &#123; DECISION GATEWAY &#125;
              </span>
            </div>
            <h3 className="text-sm font-black font-display">CFT Score Approved & Savings Audited?</h3>
            <p className="text-xs font-mono text-indigo-200">Threshold &gt; 15 Stars</p>
          </div>

          <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 flex items-center space-x-1.5">
            <div className="w-6 h-0.5 bg-rose-500" />
            <div
              onClick={() => setSelectedNodeId('end-reject')}
              className="bg-rose-950 border border-rose-600 text-rose-300 font-mono font-black text-xs px-2.5 py-1 rounded-lg flex items-center space-x-1 shadow-md cursor-pointer hover:bg-rose-900 shrink-0"
            >
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
              <span>NO: Reject & Log Reason</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center space-y-1">
          <div className="bg-emerald-950 border border-emerald-500 text-emerald-300 font-mono font-black text-xs px-3 py-0.5 rounded-md flex items-center space-x-1 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>YES: Approved</span>
          </div>
          <div className="w-0.5 h-5 bg-emerald-500" />
          <ArrowDown className="w-4 h-4 text-emerald-400 -mt-1" />
        </div>

        {/* 8. STEP 4: 5M & PROCESS IMPACT ASSESSMENT */}
        <div className="w-full max-w-md relative">
          <div
            onClick={() => setSelectedNodeId('process-impact')}
            className={`p-4.5 rounded-2xl border-3 shadow-2xl cursor-pointer transition-all ${
              selectedNodeId === 'process-impact'
                ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white border-amber-200 ring-4 ring-rose-500/40 scale-103'
                : 'bg-rose-950/90 text-rose-100 border-rose-500/80 hover:bg-rose-900'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-mono font-black bg-slate-950 text-rose-300 px-2.5 py-0.5 rounded-md border border-rose-500/40 flex items-center space-x-1">
                <Flame className="w-3 h-3 text-rose-400" />
                <span>💥 PROCESS IMPACT POINT • STEP 4</span>
              </span>
              <span className="text-xs font-mono font-black text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/30">
                CRITICAL AUDIT
              </span>
            </div>

            <h3 className="text-base font-black font-display text-white">
              4. 5M & Process Impact Assessment
            </h3>
            <p className="text-xs font-mono text-rose-200 mt-0.5">
              Check 5M (Man, Machine, Material, Method, Measurement), Safety EHS, PFD Drawing & PFMEA RPN Score updates.
            </p>
          </div>

          <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 hidden md:flex items-center space-x-2">
            <div className="w-8 h-0.5 bg-amber-500/60 border-t border-dashed border-amber-400" />
            <div
              onClick={() => setSelectedNodeId('doc-impact')}
              className={`px-3 py-2 rounded-xl border cursor-pointer text-xs font-mono font-bold flex items-center space-x-2 shadow-md shrink-0 ${
                selectedNodeId === 'doc-impact'
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-amber-950/80 text-amber-300 border-amber-600/60'
              }`}
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>📄 [/ 5M Impact Sign-Off Sheet /]</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 9. STEP 5: HORIZONTAL DEPLOYMENT */}
        <div
          onClick={() => setSelectedNodeId('process-4')}
          className={`w-full max-w-md p-4 rounded-2xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'process-4'
              ? 'bg-indigo-600 text-white border-indigo-200 ring-4 ring-indigo-500/30 scale-102'
              : 'bg-slate-800/90 text-slate-100 border-indigo-500/50 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <span className="text-xs font-mono font-black bg-indigo-950 text-indigo-300 px-2 py-1 rounded-lg border border-indigo-500/40 shrink-0">
              STEP 5
            </span>
            <div>
              <h3 className="text-sm font-black font-display">5. Horizontal Deployment & SOP Update</h3>
              <p className="text-xs font-mono text-slate-300">Replicate on Sister Lines & Update WI/PM</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-300">Quality Eng</span>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 10. STEP 6: MONTHLY AWARDS */}
        <div
          onClick={() => setSelectedNodeId('process-5')}
          className={`w-full max-w-md p-4 rounded-2xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'process-5'
              ? 'bg-amber-600 text-slate-950 border-amber-200 ring-4 ring-amber-500/30 scale-102'
              : 'bg-slate-800/90 text-slate-100 border-amber-500/50 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <span className="text-xs font-mono font-black bg-amber-950 text-amber-300 px-2 py-1 rounded-lg border border-amber-500/40 shrink-0">
              STEP 6
            </span>
            <div>
              <h3 className="text-sm font-black font-display">6. Monthly Best Kaizen Award Recognition</h3>
              <p className="text-xs font-mono text-slate-300">Certificate of Excellence & Rewards</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-amber-300">Plant Head</span>
        </div>

        <div className="flex flex-col items-center -my-2">
          <div className="w-0.5 h-6 bg-slate-600" />
          <ArrowDown className="w-4 h-4 text-slate-400 -mt-1" />
        </div>

        {/* 11. END TERMINAL */}
        <div
          onClick={() => setSelectedNodeId('end-success')}
          className={`w-full max-w-md p-4 rounded-3xl border-2 shadow-lg cursor-pointer transition-all flex items-center justify-between ${
            selectedNodeId === 'end-success'
              ? 'bg-emerald-500 text-slate-950 border-emerald-200 ring-4 ring-emerald-500/30 scale-102'
              : 'bg-slate-800/90 text-emerald-300 border-emerald-500/60 hover:bg-slate-800'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-950 text-emerald-300 rounded-2xl border border-emerald-500/40">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-mono font-black uppercase tracking-wider block opacity-80">
                ([ TERMINAL SYMBOL ])
              </span>
              <h3 className="text-sm font-black font-display">END: Standardized Lean Culture Sustained</h3>
            </div>
          </div>
          <span className="text-xs font-mono font-bold bg-emerald-950/60 px-2.5 py-1 rounded-xl text-emerald-200 border border-emerald-500/30">
            Plant Culture
          </span>
        </div>
      </div>

      {/* SELECTED NODE DETAIL INSPECTOR */}
      <div className="bg-slate-950 text-white rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-black uppercase text-amber-400 tracking-wider">
                SPECIFICATION INSPECTOR
              </span>
              {selectedNode.isImpactPoint && (
                <span className="text-xs font-mono font-black bg-rose-500 text-slate-950 px-2 py-0.5 rounded uppercase">
                  💥 PROCESS IMPACT POINT
                </span>
              )}
            </div>
            <h3 className="text-base font-black text-white font-display mt-0.5">
              {selectedNode.title}
            </h3>
          </div>
          <span className={`px-3 py-1 rounded-xl text-xs font-mono font-bold border shrink-0 ${selectedNode.roleBg}`}>
            Role: {selectedNode.role}
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed font-sans">
          {selectedNode.description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans pt-1">
          <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800">
            <span className="text-xs font-mono font-bold text-amber-400 uppercase block mb-1">
              📥 Inputs / Prerequisites
            </span>
            <ul className="list-disc list-inside text-slate-300 space-y-1">
              {selectedNode.keyInputs.map((inp, idx) => (
                <li key={idx}>{inp}</li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800">
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase block mb-1">
              📤 Outputs / Deliverables
            </span>
            <ul className="list-disc list-inside text-slate-300 space-y-1">
              {selectedNode.keyOutputs.map((out, idx) => (
                <li key={idx}>{out}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
