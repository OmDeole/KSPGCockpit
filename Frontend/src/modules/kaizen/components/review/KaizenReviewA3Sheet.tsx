import React from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Compass,
  Download,
  Loader2,
  Printer,
  UserCheck,
  ZoomIn
} from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../utils';

export function KaizenReviewA3Sheet({
  kaizens,
  selectedId,
  setSelectedId,
  selectedKaizen,
  isPdfExporting,
  onReturnToTable,
  onDownloadPdf,
  onDownloadA3Pdf,
  onOpenPresentation,
  onZoomPhoto,
  onOpenReviewModal,
}: {
  kaizens: Kaizen[];
  selectedId: string;
  setSelectedId: (id: string) => void;
  selectedKaizen: Kaizen;
  isPdfExporting: boolean;
  onReturnToTable: () => void;
  onDownloadPdf: () => void;
  onDownloadA3Pdf: () => void;
  onOpenPresentation: () => void;
  onZoomPhoto: (target: { type: 'before' | 'after'; url: string; title: string }) => void;
  onOpenReviewModal: () => void;
}) {
  return (
    <div className="space-y-4 animate-fade-in font-sans">
      {/* A3 DEDICATED ACTION BAR */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onReturnToTable}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold font-mono transition flex items-center space-x-1.5 cursor-pointer border border-slate-700"
          >
            <ChevronLeft className="w-4 h-4 text-amber-400" />
            <span>Return to Audit Table</span>
          </button>
          <div>
            <span className="text-xs font-mono uppercase font-black text-amber-400 tracking-wider block">
              📄 Pure A3 Paper Output View
            </span>
            <span className="text-xs sm:text-sm font-bold font-mono text-white">
              [{selectedKaizen.srNo}] {selectedKaizen.title}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <span className="text-xs font-mono text-slate-400 uppercase font-bold px-2">Select:</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="bg-slate-900 text-slate-100 text-xs font-bold font-mono py-1 px-2.5 rounded-lg border border-slate-700 focus:outline-none"
            >
              {kaizens.map(k => (
                <option key={k.id} value={k.id}>
                  {k.srNo} - {k.title.length > 32 ? k.title.substring(0, 32) + '...' : k.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={isPdfExporting}
            onClick={onDownloadPdf}
            className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 active:scale-95 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center space-x-2 font-mono uppercase tracking-wider cursor-pointer border border-violet-400"
          >
            {isPdfExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating A4 PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-violet-200" />
                <span>Download A4 PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isPdfExporting}
            onClick={onDownloadA3Pdf}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl shadow-md transition flex items-center space-x-2 font-mono uppercase tracking-wider cursor-pointer border border-amber-300"
            title="Save specific A3 Kaizen Sheet as PDF"
          >
            {isPdfExporting ? (
              <>
                <Loader2 className="w-4.5 h-4.5 animate-spin" />
                <span>SAVING A3 PDF...</span>
              </>
            ) : (
              <>
                <Printer className="w-4.5 h-4.5" />
                <span>PRINT / SAVE A3 PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPresentation}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition flex items-center space-x-1.5 font-mono cursor-pointer shadow-xs"
          >
            <Compass className="w-4 h-4 text-emerald-200" />
            <span>Slides</span>
          </button>
        </div>
      </div>

      {/* THE CLEAN A3 DOCUMENT PAPER SHEET */}
      <div
        id="a3-paper-document"
        className="bg-white border-2 border-slate-900 rounded-2xl shadow-xl overflow-hidden p-6 max-w-5xl mx-auto space-y-0 text-slate-900 font-sans"
      >
        <div className="border-b-2 border-slate-900 bg-white p-4 text-center">
          <h1 className="text-2xl font-black tracking-widest text-slate-950 border-b border-slate-200 pb-1 uppercase font-mono">
            KAIZEN SHEET
          </h1>
          <p className="text-xs font-black text-slate-600 uppercase tracking-widest font-mono mt-1">
            (CONTINUOUS IMPROVEMENT FORM)
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 border-b-2 border-slate-900 text-xs font-mono">
          <div className="border-r border-b md:border-b-0 border-slate-900 p-3">
            <span className="text-slate-500 block uppercase font-bold text-xs">Created by:</span>
            <span className="font-black text-slate-900 truncate block text-xs">{selectedKaizen.ideaBy}</span>
          </div>
          <div className="border-r border-b md:border-b-0 border-slate-900 p-3">
            <span className="text-slate-500 block uppercase font-bold text-xs">Approved by:</span>
            <span className="font-bold text-slate-800 truncate block text-xs">{selectedKaizen.approvedBy || 'NOT DECIDED YET'}</span>
          </div>
          <div className="border-r border-slate-900 p-3">
            <span className="text-slate-500 block uppercase font-bold text-xs">Document ID:</span>
            <span className="font-black text-slate-950 block text-xs">{selectedKaizen.srNo}</span>
          </div>
          <div className="p-3 bg-slate-50">
            <span className="text-slate-500 block uppercase font-bold text-xs">Version - Status:</span>
            <span className={`font-black block uppercase text-xs ${selectedKaizen.status === 'Pending' ? 'text-amber-600' : 'text-emerald-700'}`}>
              V1.0 - {selectedKaizen.status}
            </span>
          </div>
        </div>

        <div className="p-4 bg-slate-100 border-b-2 border-slate-900">
          <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">Kaizen Theme Title:</span>
          <h2 className="text-base font-black text-slate-900 font-mono mt-0.5">{selectedKaizen.title}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 border-b-2 border-slate-900">
          <div className="md:col-span-5 border-r-2 border-slate-900 p-4 space-y-2">
            <h3 className="text-xs font-black text-red-900 border-b border-red-200 pb-1 uppercase font-mono">
              Problem / Before Status :
            </h3>
            <p className="text-xs text-slate-800 leading-relaxed min-h-28 font-medium whitespace-pre-line bg-red-50/40 p-3 rounded-lg border border-red-100">
              {selectedKaizen.problemBefore}
            </p>
          </div>

          <div className="md:col-span-4 border-r-2 border-slate-900 p-4 space-y-2 bg-emerald-50/20">
            <h3 className="text-xs font-black text-emerald-900 border-b border-emerald-200 pb-1 uppercase font-mono">
              Counter Measure / After Improvement :
            </h3>
            <p className="text-xs text-slate-800 leading-relaxed min-h-28 font-medium whitespace-pre-line bg-emerald-50/60 p-3 rounded-lg border border-emerald-100">
              {selectedKaizen.counterMeasureAfter}
            </p>
          </div>

          <div className="md:col-span-3 p-3 bg-slate-50 text-xs space-y-2.5 font-mono">
            <h4 className="font-bold border-b border-slate-300 pb-1 text-xs text-slate-700 uppercase">
              Area of Implementation:
            </h4>
            <div>
              <span className="text-slate-400 uppercase font-bold block text-xs">Minifactory:</span>
              <span className="text-slate-900 font-bold text-xs">{selectedKaizen.minifactory}</span>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-bold block text-xs">Location:</span>
              <span className="text-slate-800 font-bold">{selectedKaizen.location}</span>
            </div>
            <div>
              <span className="text-slate-400 uppercase font-bold block text-xs">Machine / Station:</span>
              <span className="text-slate-800 font-bold">{selectedKaizen.machine}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 border-b-2 border-slate-900">
          <div className="md:col-span-5 border-r-2 border-slate-900 p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black text-red-800 uppercase font-mono">📷 PHOTO : BEFORE IMPROVEMENT</h4>
            </div>
            <div
              onClick={() => onZoomPhoto({
                type: 'before',
                url: selectedKaizen.photoBeforeUrl || '',
                title: `BEFORE IMPROVEMENT: ${selectedKaizen.title}`
              })}
              className="bg-slate-50 rounded-xl aspect-video flex items-center justify-center p-1.5 border border-slate-300 overflow-hidden cursor-pointer group relative hover:border-indigo-500 transition shadow-inner"
            >
              {selectedKaizen.photoBeforeUrl ? (
                <>
                  <img
                    src={selectedKaizen.photoBeforeUrl}
                    alt="Before"
                    className="max-h-full max-w-full object-contain rounded-lg group-hover:scale-102 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-mono text-xs font-bold space-x-1">
                    <ZoomIn className="w-4 h-4" />
                    <span>Enlarge & Zoom Photo</span>
                  </div>
                </>
              ) : (
                <span className="text-slate-400 text-xs italic font-mono">No photo before recorded</span>
              )}
            </div>
          </div>

          <div className="md:col-span-4 border-r-2 border-slate-900 p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black text-emerald-800 uppercase font-mono">📷 PHOTO : AFTER IMPROVEMENT</h4>
            </div>
            <div
              onClick={() => onZoomPhoto({
                type: 'after',
                url: selectedKaizen.photoAfterUrl || '',
                title: `AFTER IMPROVEMENT: ${selectedKaizen.title}`
              })}
              className="bg-slate-50 rounded-xl aspect-video flex items-center justify-center p-1.5 border border-slate-300 overflow-hidden cursor-pointer group relative hover:border-emerald-500 transition shadow-inner"
            >
              {selectedKaizen.photoAfterUrl ? (
                <>
                  <img
                    src={selectedKaizen.photoAfterUrl}
                    alt="After"
                    className="max-h-full max-w-full object-contain rounded-lg group-hover:scale-102 transition-transform"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-mono text-xs font-bold space-x-1">
                    <ZoomIn className="w-4 h-4" />
                    <span>Enlarge & Zoom Photo</span>
                  </div>
                </>
              ) : (
                <span className="text-slate-400 text-xs italic font-mono">No photo after recorded</span>
              )}
            </div>
          </div>

          <div className="md:col-span-3 p-4 bg-slate-50 font-mono flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase border-b border-slate-300 pb-1 mb-3">
                PQCDSM Benefits Metric:
              </h4>
              <div className="grid grid-cols-6 gap-1 text-center font-bold">
                {(['p', 'q', 'c', 'd', 's', 'm'] as const).map(key => {
                  const active = selectedKaizen.benefits?.[key];
                  return (
                    <div key={key}>
                      <div className="text-xs uppercase text-slate-500">{key}</div>
                      <div className={`mt-1 border text-xs py-1 rounded font-black ${
                        active ? 'bg-slate-900 border-slate-900 text-emerald-400' : 'border-slate-300 text-slate-300 bg-white'
                      }`}>
                        {active ? '✓' : '-'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200">
              <span className="text-xs uppercase font-bold text-slate-500 block">Audited Annual Savings:</span>
              <span className="text-sm font-black text-emerald-700 font-mono">
                {selectedKaizen.costSave ? formatIndianRupees(selectedKaizen.costSave) : '₹ 0 / year'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 text-xs grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8">
            <span className="font-black text-slate-800 uppercase font-mono block mb-1">Outcome & Result Summary:</span>
            <p className="text-slate-800 leading-relaxed font-sans font-medium whitespace-pre-line bg-white p-3 rounded-lg border border-slate-200">
              {selectedKaizen.result || 'Continuous improvement implemented on shopfloor with verified standards.'}
            </p>
          </div>

          <div className="md:col-span-4 border-l border-slate-200 pl-4 space-y-2 font-mono text-xs">
            <span className="font-bold text-slate-700 uppercase block border-b border-slate-200 pb-1">Sign-Offs:</span>
            <div className="flex justify-between">
              <span className="text-slate-500">Prepared By:</span>
              <span className="font-bold text-slate-900">{selectedKaizen.preparedBy || selectedKaizen.ideaBy}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Approved By:</span>
              <span className="font-bold text-slate-900">{selectedKaizen.approvedBy || 'Pending'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Verified By:</span>
              <span className="font-bold text-slate-900">{selectedKaizen.verifiedBy || 'Pending'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-between no-print max-w-5xl mx-auto border border-slate-800 shadow-md">
        <div>
          <h4 className="text-sm font-bold text-slate-100">Committee Review & Audit Status</h4>
        </div>
        {selectedKaizen.status !== 'Pending' ? (
          <div className="px-5 py-2.5 bg-slate-800 text-slate-300 border border-slate-700 font-black rounded-xl text-xs flex items-center space-x-2 font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>REVIEW COMPLETED ({selectedKaizen.status})</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenReviewModal}
            className="px-5 py-2.5 bg-amber-500 text-slate-950 font-black rounded-xl text-xs hover:bg-amber-400 transition cursor-pointer flex items-center space-x-1.5 shadow-md"
          >
            <UserCheck className="w-4 h-4" />
            <span>REVIEW & AUDIT THIS KAIZEN</span>
          </button>
        )}
      </div>
    </div>
  );
}
