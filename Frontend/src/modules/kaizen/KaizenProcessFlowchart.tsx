import React, { useState } from 'react';
import { Printer, Download, Info, Flame, Code, Layers, Copy, Check } from 'lucide-react';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { FLOWCHART_NODES, MERMAID_DIAGRAM_CODE } from './components/flowchart/kaizenFlowchartData';
import { KaizenFlowchartCanvas } from './components/flowchart/KaizenFlowchartCanvas';

export { FLOWCHART_NODES, MERMAID_DIAGRAM_CODE };
export type { FlowchartNode } from './components/flowchart/kaizenFlowchartData';

export default function KaizenProcessFlowchart() {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('process-impact');
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'visual' | 'code'>('visual');
  const [copiedCode, setCopiedCode] = useState(false);

  const selectedNode = FLOWCHART_NODES.find(n => n.id === selectedNodeId) || FLOWCHART_NODES[0];

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('kaizen-flowchart-canvas', {
      filename: 'Kaizen_Standard_Mermaid_Flowchart.pdf',
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(MERMAID_DIAGRAM_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="bg-slate-950 text-white border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
            <Layers className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-black uppercase text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-500/20">
                MERMAID DIAGRAM ARCHITECTURE
              </span>
              <span className="text-xs font-mono font-black uppercase text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded border border-rose-500/20">
                INCLUDES 5M IMPACT POINT
              </span>
            </div>
            <h1 className="text-2xl font-black font-display text-white mt-0.5">
              Standard Kaizen Process Flowchart
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Professional Mermaid-style workflow mapping from Idea Generation to 5M Impact Assessment, Standardization, and Awards.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0 flex-wrap">
          <div className="bg-slate-900 p-1 rounded-2xl border border-slate-800 flex items-center space-x-1">
            <button
              type="button"
              onClick={() => setActiveTab('visual')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'visual'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Visual Diagram</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'code'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Mermaid Source</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isPdfExporting}
            onClick={handleDownloadPdf}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono font-black text-xs rounded-xl shadow-md transition flex items-center space-x-1.5 cursor-pointer border border-emerald-400"
          >
            <Download className="w-4 h-4" />
            <span>{isPdfExporting ? 'Generating A4 PDF...' : 'Download A4 PDF'}</span>
          </button>

          <button
            type="button"
            onClick={() => triggerA4Print('kaizen-flowchart-canvas', 'Kaizen End-to-End Standard Flowchart')}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono font-black text-xs rounded-xl shadow-md transition flex items-center space-x-1.5 cursor-pointer border border-amber-300"
          >
            <Printer className="w-4 h-4" />
            <span>Print A4</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs font-mono text-xs flex flex-wrap items-center justify-between gap-3">
        <span className="font-black text-slate-900 uppercase flex items-center space-x-1.5">
          <Info className="w-4 h-4 text-indigo-600" />
          <span>Mermaid Diagram Shape Key:</span>
        </span>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center space-x-1.5">
            <div className="px-2 py-0.5 rounded-full bg-emerald-100 border-2 border-emerald-500 text-xs font-black text-emerald-800">
              Start / End
            </div>
            <span className="text-slate-600 font-semibold">Terminal</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <div className="px-2 py-0.5 bg-sky-100 border-2 border-sky-500 rounded text-xs font-black text-sky-800">
              Process
            </div>
            <span className="text-slate-600 font-semibold">Action Step</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <div className="px-2 py-0.5 bg-purple-100 border-2 border-purple-500 rounded text-xs font-black text-purple-800">
              &#123; Decision &#125;
            </div>
            <span className="text-slate-600 font-semibold">Gate Check</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <div className="px-2 py-0.5 bg-rose-100 border-2 border-rose-500 rounded text-xs font-black text-rose-800 flex items-center space-x-0.5">
              <Flame className="w-2.5 h-2.5 text-rose-600" />
              <span>5M Impact</span>
            </div>
            <span className="text-slate-800 font-black">Process Impact Point</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <div className="px-2 py-0.5 bg-amber-100 border-2 border-amber-500 rounded-tr-md text-xs font-black text-amber-800">
              Document
            </div>
            <span className="text-slate-600 font-semibold">Sheet Output</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <div className="px-2 py-0.5 bg-slate-100 border-2 border-slate-600 rounded text-xs font-black text-slate-800">
              [( Database )]
            </div>
            <span className="text-slate-600 font-semibold">Master DB</span>
          </div>
        </div>
      </div>

      {activeTab === 'code' ? (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4 text-white font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <Code className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                Native Mermaid.js Flowchart Source Code (.mmd)
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'Copied to Clipboard!' : 'Copy Mermaid Code'}</span>
            </button>
          </div>

          <pre className="bg-slate-900 p-5 rounded-2xl border border-slate-800 text-xs text-amber-200 overflow-x-auto leading-relaxed">
            {MERMAID_DIAGRAM_CODE}
          </pre>
        </div>
      ) : (
        <KaizenFlowchartCanvas
          selectedNodeId={selectedNodeId}
          setSelectedNodeId={setSelectedNodeId}
          selectedNode={selectedNode}
        />
      )}
    </div>
  );
}
