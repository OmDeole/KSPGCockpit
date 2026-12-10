import React, { useState, useEffect } from 'react';
import { Kaizen } from '../types';
import { ChevronLeft, ChevronRight, Download, Printer, Loader2 } from 'lucide-react';
import PhotoZoomModal from '../shared/components/PhotoZoomModal';
import { downloadElementAsPdf, triggerA4Print } from '../lib/pdfExporter';
import { KaizenPresentationSidebar } from './components/presentation/KaizenPresentationSidebar';
import {
  KaizenSlide1Before,
  KaizenSlide2After,
  KaizenSlide3Impact,
  KaizenSlide4Review
} from './components/presentation/KaizenPresentationSlides';

interface KaizenPresentationModeProps {
  kaizen: Kaizen;
  allKaizens?: Kaizen[];
  onClose: () => void;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  onSelectKaizen?: (id: string) => void;
}

const STEPS = [
  { id: 1, title: '1. Problem & Before State', subtitle: 'Shopfloor Defect & Baseline Photo' },
  { id: 2, title: '2. Countermeasure & After State', subtitle: 'Implemented Action & Post Photo' },
  { id: 3, title: '3. PQCDSM & Financial Impact', subtitle: '6-Pillar Metrics & Cost Savings' },
  { id: 4, title: '4. Committee Review & Sign-Off', subtitle: 'Classification, Remarks & Approval' }
];

export default function KaizenPresentationMode({
  kaizen,
  allKaizens = [],
  onClose,
  onUpdateKaizen,
  onSelectKaizen
}: KaizenPresentationModeProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [activeLeftTab, setActiveLeftTab] = useState<'slides' | 'queue'>('slides');

  const [classification, setClassification] = useState<'Kaizen' | 'Good Point' | 'Pending' | 'None'>(kaizen.classification || 'Pending');
  const [status, setStatus] = useState<'Pending' | 'Approved' | 'Good Point' | 'Rejected'>(kaizen.status || 'Pending');
  const [remark, setRemark] = useState(kaizen.remark || '');
  const [costSave, setCostSave] = useState<number>(kaizen.costSave || 0);
  const [approvedBy, setApprovedBy] = useState(kaizen.approvedBy || 'Rajesh Patil (Supervisor)');
  const [verifiedBy, setVerifiedBy] = useState(kaizen.verifiedBy || 'Amit Mehta (Kaizen Lead)');
  const [benefits, setBenefits] = useState(kaizen.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string } | null>(null);
  const [isPdfExporting, setIsPdfExporting] = useState(false);

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('kaizen-presentation-slide', {
      filename: `Kaizen_${kaizen.srNo}_Slide_${currentStep}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  useEffect(() => {
    setClassification(kaizen.classification || 'Pending');
    setStatus(kaizen.status || 'Pending');
    setRemark(kaizen.remark || '');
    setCostSave(kaizen.costSave || 0);
    setApprovedBy(kaizen.approvedBy || 'Rajesh Patil (Supervisor)');
    setVerifiedBy(kaizen.verifiedBy || 'Amit Mehta (Kaizen Lead)');
    setBenefits(kaizen.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
  }, [kaizen.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && currentStep < 4) {
        setCurrentStep(prev => prev + 1);
      } else if (e.key === 'ArrowLeft' && currentStep > 1) {
        setCurrentStep(prev => prev - 1);
      } else if (e.key === 'Escape') {
        if (zoomedPhoto) setZoomedPhoto(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, onClose, zoomedPhoto]);

  const handleSaveDecision = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    let targetStatus = status;
    if (status === 'Pending' && (classification === 'Kaizen' || classification === 'Good Point')) {
      targetStatus = classification === 'Good Point' ? 'Good Point' : 'Approved';
    }

    onUpdateKaizen(kaizen.id, {
      classification,
      status: targetStatus,
      remark,
      costSave,
      approvedBy,
      verifiedBy,
      benefits
    });

    setSaveSuccessMsg(`Decision Saved: ${classification}`);
    setTimeout(() => setSaveSuccessMsg(''), 3000);
  };

  const currentKaizenIndex = allKaizens.findIndex(k => k.id === kaizen.id);

  return (
    <div className="fixed inset-0 bg-slate-100 text-slate-900 z-[9999] flex flex-col md:flex-row overflow-hidden animate-fade-in font-sans">
      <KaizenPresentationSidebar
        kaizen={kaizen}
        allKaizens={allKaizens}
        steps={STEPS}
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        activeLeftTab={activeLeftTab}
        setActiveLeftTab={setActiveLeftTab}
        classification={classification}
        currentKaizenIndex={currentKaizenIndex}
        onQuickClassify={(cls, st) => {
          setClassification(cls);
          setStatus(st);
          onUpdateKaizen(kaizen.id, { classification: cls, status: st });
        }}
        onSelectKaizen={onSelectKaizen}
        onClose={onClose}
      />

      <div className="flex-1 flex flex-col overflow-hidden bg-slate-100">
        <div className="bg-white border-b border-slate-300 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 shadow-xs">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-black font-mono text-indigo-700 bg-indigo-100 border border-indigo-200 px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                SLIDE 0{currentStep} OF 4
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                Kaizen Review Presentation
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              {STEPS[currentStep - 1].title}
            </h1>
            <p className="text-sm font-medium text-slate-600 mt-0.5">
              {STEPS[currentStep - 1].subtitle}
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              disabled={isPdfExporting}
              onClick={handleDownloadPdf}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider font-mono shadow-md cursor-pointer transition flex items-center space-x-1.5"
            >
              {isPdfExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => triggerA4Print('kaizen-presentation-slide', `Kaizen Slide - ${kaizen.srNo}`)}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider font-mono shadow-md cursor-pointer transition flex items-center space-x-1.5"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print A4</span>
            </button>

            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
              className="px-3 py-2 bg-white hover:bg-slate-100 active:scale-95 disabled:opacity-40 rounded-xl text-slate-800 border border-slate-300 font-bold text-xs transition cursor-pointer flex items-center space-x-1 shadow-xs"
            >
              <ChevronLeft className="w-4 h-4 text-indigo-600" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              disabled={currentStep === 4}
              onClick={() => setCurrentStep(prev => Math.min(4, prev + 1))}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 rounded-xl text-white font-black text-xs transition cursor-pointer flex items-center space-x-1 shadow-md shadow-indigo-200"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        <div id="kaizen-presentation-slide" className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {currentStep === 1 && <KaizenSlide1Before kaizen={kaizen} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 2 && <KaizenSlide2After kaizen={kaizen} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 3 && (
            <KaizenSlide3Impact
              kaizen={kaizen}
              costSave={costSave}
              benefits={benefits}
              onToggleBenefit={(key) => setBenefits(prev => ({ ...prev, [key]: !prev[key] }))}
            />
          )}
          {currentStep === 4 && (
            <KaizenSlide4Review
              classification={classification}
              status={status}
              costSave={costSave}
              approvedBy={approvedBy}
              verifiedBy={verifiedBy}
              remark={remark}
              saveSuccessMsg={saveSuccessMsg}
              setClassification={setClassification}
              setStatus={setStatus}
              setCostSave={setCostSave}
              setApprovedBy={setApprovedBy}
              setVerifiedBy={setVerifiedBy}
              setRemark={setRemark}
              onSaveDecision={handleSaveDecision}
            />
          )}
        </div>
      </div>

      {zoomedPhoto && (
        <PhotoZoomModal
          photoUrl={zoomedPhoto.url}
          title={zoomedPhoto.title}
          subtitle={`Kaizen ID: ${kaizen.srNo}`}
          onClose={() => setZoomedPhoto(null)}
        />
      )}
    </div>
  );
}
