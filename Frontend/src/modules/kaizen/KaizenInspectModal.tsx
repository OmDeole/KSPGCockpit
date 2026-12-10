import { useState } from 'react';
import { CheckCircle, FileText, Loader2, Printer, X } from 'lucide-react';
import { downloadElementAsPdf } from '../../lib/pdfExporter';
import type { Kaizen } from '../../types';
import { formatIndianRupees } from '../../utils';

export default function KaizenInspectModal({
  kaizen,
  onClose,
}: {
  kaizen: Kaizen;
  onClose: () => void;
}) {
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrint = async () => {
    setIsPrinting(true);
    await downloadElementAsPdf('kaizen-inspect-sheet-document', {
      filename: `Kaizen_A3_Sheet_${kaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a3',
      scale: 2,
    });
    setIsPrinting(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto print:absolute print:inset-0 print:bg-white print:p-0 print:m-0 print:overflow-visible">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-8 max-h-[90vh] print:border-none print:shadow-none print:rounded-none print:max-h-none print:max-w-none print:w-full print:m-0 print:p-0 print:overflow-visible">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0 print:hidden">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <span className="font-mono text-xs font-bold text-slate-300">
              INSPECT KAIZEN SHEET REGISTER • ID: {kaizen.srNo}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={isPrinting}
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
              title="Save specific A3 Kaizen Sheet as PDF"
            >
              {isPrinting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="hidden sm:inline">Saving PDF...</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print / Save A3 PDF</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition p-1.5 bg-slate-800 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto bg-slate-100/50 space-y-6 print:p-0 print:bg-white print:overflow-visible print:space-y-8">
          <div
            id="kaizen-inspect-sheet-document"
            className="bg-white border border-slate-300 rounded-2xl shadow-sm overflow-hidden text-slate-800 font-sans print:border print:border-slate-400 print:rounded-none print:shadow-none"
          >
            <div className="border-b border-slate-300 text-center py-5 px-4 bg-white">
              <h1 className="text-2xl font-black tracking-wider text-slate-900 uppercase font-mono">KAIZEN SHEET</h1>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono mt-1">
                (Continuous Improvement Protocol Form)
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 border-b border-slate-300 text-xs font-mono">
              <div className="border-r border-b md:border-b-0 border-slate-300 p-3">
                <span className="text-xs font-bold text-slate-400 uppercase block">Created By (Idea By)</span>
                <span className="font-bold text-slate-800">{kaizen.ideaBy}</span>
              </div>
              <div className="border-r border-b md:border-b-0 border-slate-300 p-3">
                <span className="text-xs font-bold text-slate-400 uppercase block">Approved By Sign-off</span>
                <span className="font-bold text-slate-800">{kaizen.approvedBy || 'NOT APPROVED YET'}</span>
              </div>
              <div className="border-r border-slate-300 p-3">
                <span className="text-xs font-bold text-slate-400 uppercase block">Document ID</span>
                <span className="font-black text-slate-900 text-sm">{kaizen.srNo}</span>
              </div>
              <div className="p-3">
                <span className="text-xs font-bold text-slate-400 uppercase block">Version - Status</span>
                <span className={`font-black uppercase text-xs ${kaizen.status === 'Pending' ? 'text-amber-600' : 'text-emerald-600'}`}>
                  V1.0 - {kaizen.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 border-b border-slate-300 divide-y md:divide-y-0 md:divide-x divide-slate-300">
              <div className="md:col-span-5 p-5 space-y-3">
                <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider border-b border-red-100 pb-1 font-mono">
                  Problem / Before Status :
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed font-medium whitespace-pre-line">{kaizen.problemBefore}</p>
              </div>
              <div className="md:col-span-4 p-5 space-y-3 bg-slate-50/20">
                <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider border-b border-emerald-100 pb-1 font-mono">
                  Counter Measure / After Improvement :
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed font-medium whitespace-pre-line">{kaizen.counterMeasureAfter}</p>
              </div>
              <div className="md:col-span-3 p-4 bg-slate-50 font-mono text-xs space-y-2.5">
                <h4 className="text-xs font-bold text-slate-600 uppercase border-b border-slate-200 pb-1">Area of Implementation:</h4>
                <div><span className="text-slate-400 uppercase font-black block">Minifactory:</span><span className="text-slate-900 font-bold text-xs">{kaizen.minifactory}</span></div>
                <div><span className="text-slate-400 uppercase font-black block">Location:</span><span className="text-slate-800 font-bold">{kaizen.location}</span></div>
                <div><span className="text-slate-400 uppercase font-black block">Machine/Station:</span><span className="text-slate-800 font-bold">{kaizen.machine}</span></div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 border-b border-slate-300 divide-y md:divide-y-0 md:divide-x divide-slate-300">
              <div className="md:col-span-5 p-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase font-mono mb-2">Photos: BEFORE</h4>
                <div className="bg-slate-50 border border-slate-200 rounded-xl aspect-video p-1 flex items-center justify-center overflow-hidden">
                  {kaizen.photoBeforeUrl ? (
                    <img src={kaizen.photoBeforeUrl} alt="Before" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="text-slate-400 text-xs text-center"><div className="text-2xl mb-1">📷</div><div>No before photo uploaded</div></div>
                  )}
                </div>
              </div>
              <div className="md:col-span-4 p-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase font-mono mb-2">Photos: AFTER</h4>
                <div className="bg-slate-50 border border-slate-200 rounded-xl aspect-video p-1 flex items-center justify-center overflow-hidden">
                  {kaizen.photoAfterUrl ? (
                    <img src={kaizen.photoAfterUrl} alt="After" className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="text-slate-400 text-xs text-center"><div className="text-2xl mb-1">📷</div><div>No after photo uploaded</div></div>
                  )}
                </div>
              </div>
              <div className="md:col-span-3 p-4 bg-slate-50 font-mono flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-600 uppercase border-b border-slate-200 pb-1 mb-3">Benefits Matrix :</h4>
                  <div className="grid grid-cols-6 gap-1 text-center font-bold">
                    {['p', 'q', 'c', 'd', 's', 'm'].map((key) => {
                      const active = kaizen.benefits?.[key as keyof typeof kaizen.benefits];
                      return (
                        <div key={key}>
                          <div className="text-xs uppercase text-slate-400">{key}</div>
                          <div className={`mt-0.5 border text-xs py-0.5 rounded-sm font-black ${active ? 'bg-slate-900 border-slate-900 text-emerald-400' : 'border-slate-200 text-slate-300 bg-white'}`}>
                            {active ? '✓' : '-'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="text-[8px] text-slate-400 leading-tight border-t border-slate-200 pt-1.5 mt-4">
                  P-Productivity | Q-Quality | C-Cost | D-Delivery | S-Safety | M-Morale
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50/10">
              <span className="font-bold text-slate-500 uppercase font-mono text-xs block mb-1">Result Summary:</span>
              <p className="text-slate-700 text-xs leading-relaxed font-sans font-medium whitespace-pre-line">
                {kaizen.result || 'No outcome results summary documented yet.'}
              </p>
            </div>

            <div className="border-t border-slate-300 p-4 bg-slate-50/80 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
              <div><span className="text-slate-400 uppercase font-bold block text-xs">Idea by:</span><span className="font-semibold text-slate-700">{kaizen.ideaBy}</span></div>
              <div><span className="text-slate-400 uppercase font-bold block text-xs">Implemented by:</span><span className="font-semibold text-slate-700">{kaizen.implementedBy || kaizen.ideaBy}</span></div>
              <div><span className="text-slate-400 uppercase font-bold block text-xs">Prepared by:</span><span className="font-semibold text-slate-700">{kaizen.preparedBy || kaizen.ideaBy}</span></div>
              <div><span className="text-slate-400 uppercase font-bold block text-xs">Verified &amp; Approved by:</span><span className="font-bold text-emerald-700">{kaizen.approvedBy || 'PENDING BOARD DECISION'}</span></div>
            </div>
          </div>

          <div className="bg-white border border-slate-250 rounded-2xl p-5 space-y-3 print:border print:border-slate-400 print:rounded-none print:shadow-none print-avoid-break">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide font-mono flex items-center space-x-1.5">
              <CheckCircle className="w-4 h-4 text-slate-800" />
              <span>Committee Classifications &amp; Remarks Log</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-medium text-slate-600">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                <span className="text-xs font-bold text-slate-400 uppercase font-mono block">Status:</span>
                <span className="font-black text-sm text-slate-800 mt-1 block">{kaizen.status}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                <span className="text-xs font-bold text-slate-400 uppercase font-mono block">Meeting Decision:</span>
                <span className={`font-black text-sm mt-1 block ${kaizen.classification === 'Kaizen' ? 'text-emerald-600' : kaizen.classification === 'Good Point' ? 'text-amber-500' : 'text-slate-500'}`}>
                  {kaizen.classification === 'Pending' ? 'Awaiting Meeting' : kaizen.classification}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                <span className="text-xs font-bold text-slate-400 uppercase font-mono block">Audited Value Saved:</span>
                <span className="font-black text-sm text-emerald-600 mt-1 block">
                  {kaizen.costSave > 0 ? `${formatIndianRupees(kaizen.costSave)}/yr` : '₹0 (Intangible)'}
                </span>
              </div>
            </div>
            {kaizen.remark && (
              <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl text-xs text-amber-900 leading-normal">
                <span className="font-black font-mono block uppercase text-xs text-amber-800 mb-1">Committee Meeting Remarks:</span>
                <p className="italic font-semibold">"{kaizen.remark}"</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end shrink-0 gap-3 print:hidden">
          <button
            type="button"
            disabled={isPrinting}
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
            title="Save specific A3 Kaizen Sheet as PDF"
          >
            {isPrinting ? (<><Loader2 className="w-4 h-4 animate-spin" /><span>SAVING A3 PDF...</span></>) : (<><Printer className="w-4 h-4" /><span>PRINT / SAVE A3 PDF</span></>)}
          </button>
          <button type="button" onClick={onClose} className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition">
            Close Sheet Viewer
          </button>
        </div>
      </div>
    </div>
  );
}
