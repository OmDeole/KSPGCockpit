import React, { useState, useEffect } from 'react';
import { RedFlag, RedFlagRole } from '../../types';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  Loader2,
  Layers,
  UserCheck,
  PackageCheck,
  PanelLeftOpen
} from 'lucide-react';
import PhotoZoomModal from '../../shared/components/PhotoZoomModal';
import { useRedFlag } from '../context/RedFlagContext';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { RedFlagPresentationSidebar } from './presentation/RedFlagPresentationSidebar';
import { RedFlagSlide1Initiator, RedFlagSlide2Containment } from './presentation/RedFlagSlidesEarly';
import { RedFlagSlide3RootCause, RedFlagSlide4Quality } from './presentation/RedFlagSlidesLate';

interface RedFlagPresentationModeProps {
  redFlag?: RedFlag;
  flag?: RedFlag;
  allRedFlags?: RedFlag[];
  flagsList?: RedFlag[];
  onClose: () => void;
  onUpdateRedFlag?: (id: string, updatedFields: Partial<RedFlag>) => void;
  onUpdateFlag?: (id: string, updatedFields: Partial<RedFlag>) => void;
  onSelectRedFlag?: (id: string) => void;
  onSelectFlag?: (flag: RedFlag) => void;
  currentRole?: RedFlagRole;
  onChangeRole?: (role: RedFlagRole) => void;
  onRoleChange?: (role: RedFlagRole) => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
}

const REDFLAG_STAGES = [
  { id: 1, stageNumber: 'Stage 1', title: '1. Initiator Form', subtitle: 'Point-of-Defect & Problem Anomaly (T0 Photo)', role: 'Initiator (Originator)', icon: Camera, color: 'rose' },
  { id: 2, stageNumber: 'Stage 2', title: '2. Containment Action', subtitle: 'Immediate Quarantine & Containment Photo (T1 Photo)', role: 'Target Person', icon: PackageCheck, color: 'amber' },
  { id: 3, stageNumber: 'Stage 3', title: '3. Root Cause & Permanent Action', subtitle: '5-Why RCA, CAPA & Engineering Standardization', role: 'Target Person / CFT', icon: Layers, color: 'indigo' },
  { id: 4, stageNumber: 'Stage 4', title: '4. Quality Verification', subtitle: 'QA Custodian Approval & 3-Month Sustenance Audits', role: 'Quality Custodian', icon: UserCheck, color: 'emerald' }
];

export default function RedFlagPresentationMode({
  redFlag: redFlagProp,
  flag,
  allRedFlags = [],
  flagsList = [],
  onClose,
  onUpdateRedFlag,
  onUpdateFlag,
  onSelectRedFlag,
  onSelectFlag,
  currentRole = 'Quality Custodian',
  onChangeRole,
  onRoleChange,
}: RedFlagPresentationModeProps) {
  const flags = flagsList.length > 0 ? flagsList : allRedFlags;
  const redFlag = flag || redFlagProp || flags[0] || ({} as RedFlag);

  const updateFlag = (id: string, updates: Partial<RedFlag>) => {
    if (onUpdateFlag) onUpdateFlag(id, updates);
    if (onUpdateRedFlag) onUpdateRedFlag(id, updates);
  };

  const selectFlag = (targetItem: RedFlag) => {
    if (onSelectFlag) onSelectFlag(targetItem);
    if (onSelectRedFlag) onSelectRedFlag(targetItem.id);
  };

  const [currentStep, setCurrentStep] = useState(1);
  const [activeLeftTab, setActiveLeftTab] = useState<'slides' | 'queue'>('slides');
  const [isLeftPanelHidden, setIsLeftPanelHidden] = useState(false);
  const [activeRole, setActiveRole] = useState<RedFlagRole>(currentRole);
  const { actions, showDevRoleSwitch } = useRedFlag();

  useEffect(() => {
    setActiveRole(currentRole);
  }, [currentRole]);

  const handleRoleChange = (role: RedFlagRole) => {
    setActiveRole(role);
    if (onChangeRole) onChangeRole(role);
    if (onRoleChange) onRoleChange(role);
  };

  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string; subtitle?: string } | null>(null);
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [qaNotes, setQaNotes] = useState(redFlag.qaCustodianNotes || '');
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  useEffect(() => {
    setQaNotes(redFlag.qaCustodianNotes || '');
  }, [redFlag.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && currentStep < 4) setCurrentStep(prev => prev + 1);
      else if (e.key === 'ArrowLeft' && currentStep > 1) setCurrentStep(prev => prev - 1);
      else if (e.key === 'Escape') {
        if (zoomedPhoto) setZoomedPhoto(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, onClose, zoomedPhoto]);

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('redflag-presentation-slide', {
      filename: `RedFlag_${redFlag.redFlagNo}_Stage_${currentStep}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const allowed = redFlag.allowedActions || [];
  const canApproveContainmentSlide = allowed.includes('approveContainment') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canStartSustenanceSlide = allowed.includes('startSustenance') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canLogAudit1Slide = allowed.includes('logAudit:1') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canLogAudit2Slide = allowed.includes('logAudit:2') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canLogAudit3Slide = allowed.includes('logAudit:3') || (showDevRoleSwitch && activeRole === 'Plant Head');
  const canEditStage4 =
    canApproveContainmentSlide || canStartSustenanceSlide || canLogAudit1Slide || canLogAudit2Slide || canLogAudit3Slide ||
    (showDevRoleSwitch && activeRole === 'Quality Custodian');

  const handleVerifyContainment = async () => {
    try {
      const updated = await actions.approveContainment(redFlag.id, qaNotes || 'Immediate containment and physical quarantine verified on shopfloor.', redFlag.rowVersion);
      updateFlag(redFlag.id, updated);
      setActionSuccessMsg('Containment & Quarantine Approved by Quality Custodian');
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err: any) {
      setActionSuccessMsg(`Error: ${err.message || 'Containment verification failed.'}`);
      setTimeout(() => setActionSuccessMsg(''), 4000);
    }
  };

  const handleStartSustenance = async () => {
    try {
      const updated = await actions.startSustenance(redFlag.id, { notes: qaNotes || 'CAPA verified. Initiated 90-day 3-Month Sustenance watch period. Point kept OPEN.' }, redFlag.rowVersion);
      updateFlag(redFlag.id, updated);
      setActionSuccessMsg('3-Month Sustenance Initiated — Point Kept OPEN for 90 Days');
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err: any) {
      setActionSuccessMsg(`Error: ${err.message || 'Failed to start sustenance.'}`);
      setTimeout(() => setActionSuccessMsg(''), 4000);
    }
  };

  const handleUpdateMonthAudit = async (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected') => {
    try {
      const updated = await actions.logAudit(redFlag.id, month, {
        status,
        observations: `Month ${month} Sustenance check ${status}. Audited by Quality Custodian.`
      }, redFlag.rowVersion);
      updateFlag(redFlag.id, updated);
      setActionSuccessMsg(`Month ${month} Audit Logged: ${status}`);
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err: any) {
      setActionSuccessMsg(`Error: ${err.message || 'Audit logging failed.'}`);
      setTimeout(() => setActionSuccessMsg(''), 4000);
    }
  };

  const currentRedFlagIndex = flags.findIndex(r => r.id === redFlag.id);

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md text-slate-900 z-[9999] flex flex-col md:flex-row overflow-hidden animate-fade-in font-sans">
      {!isLeftPanelHidden && (
        <RedFlagPresentationSidebar
          redFlag={redFlag}
          flags={flags}
          allRedFlagsCount={allRedFlags.length}
          stages={REDFLAG_STAGES}
          currentStep={currentStep}
          setCurrentStep={setCurrentStep}
          activeLeftTab={activeLeftTab}
          setActiveLeftTab={setActiveLeftTab}
          activeRole={activeRole}
          currentRedFlagIndex={currentRedFlagIndex}
          onSelectFlag={selectFlag}
          onHidePanel={() => setIsLeftPanelHidden(true)}
          onClose={onClose}
        />
      )}

      <div className="flex-1 flex flex-col overflow-hidden bg-slate-100">
        <div className="bg-white border-b border-slate-300 px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0 shadow-xs">
          <div>
            <div className="flex items-center space-x-2 flex-wrap gap-1">
              {isLeftPanelHidden && (
                <button
                  type="button"
                  onClick={() => setIsLeftPanelHidden(false)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer mr-1"
                  title="Show Left Slides & Queue Window"
                >
                  <PanelLeftOpen className="w-4 h-4 text-rose-600" />
                  <span>Show Left Panel</span>
                </button>
              )}
              <span className="text-xs font-black font-mono text-rose-700 bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                STAGE {currentStep} OF 4
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                SFC / QA / RF-01 Presentation
              </span>

              {showDevRoleSwitch && (
                <div className="flex items-center space-x-1.5 ml-2 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
                  <span className="text-xs font-mono uppercase text-slate-500 font-bold">Role:</span>
                  <select
                    value={activeRole}
                    onChange={(e) => handleRoleChange(e.target.value as RedFlagRole)}
                    className="text-xs font-bold bg-transparent border-none outline-none text-slate-900 cursor-pointer"
                  >
                    <option value="Initiator">Initiator (Originator)</option>
                    <option value="Target Person">Action Owner (Assignee)</option>
                    <option value="Quality Custodian">Quality Reviewer (QA)</option>
                    <option value="Plant Head">Coordinator (Full Access)</option>
                  </select>
                </div>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              {REDFLAG_STAGES[currentStep - 1].title}
            </h1>
            <p className="text-sm font-medium text-slate-600 mt-0.5">
              {REDFLAG_STAGES[currentStep - 1].subtitle}
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0 flex-wrap gap-2">
            <button
              type="button"
              disabled={isPdfExporting}
              onClick={handleDownloadPdf}
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold uppercase tracking-wider font-mono shadow-md cursor-pointer transition flex items-center space-x-1.5"
            >
              {isPdfExporting ? <><Loader2 className="w-4 h-4 animate-spin" /><span>PDF...</span></> : <><Download className="w-4 h-4" /><span>Download PDF</span></>}
            </button>

            <button
              type="button"
              onClick={() => triggerA4Print('redflag-presentation-slide', `Red Flag Slide - ${redFlag.redFlagNo}`)}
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
              <ChevronLeft className="w-4 h-4 text-rose-600" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              disabled={currentStep === 4}
              onClick={() => setCurrentStep(prev => Math.min(4, prev + 1))}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 disabled:opacity-40 rounded-xl text-white font-black text-xs transition cursor-pointer flex items-center space-x-1 shadow-md shadow-rose-200"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {actionSuccessMsg && (
          <div className="mx-6 mt-3 p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        <div id="redflag-presentation-slide" className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          {currentStep === 1 && <RedFlagSlide1Initiator redFlag={redFlag} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 2 && <RedFlagSlide2Containment redFlag={redFlag} onZoomPhoto={setZoomedPhoto} />}
          {currentStep === 3 && <RedFlagSlide3RootCause redFlag={redFlag} />}
          {currentStep === 4 && (
            <RedFlagSlide4Quality
              redFlag={redFlag}
              activeRole={activeRole}
              qaNotes={qaNotes}
              setQaNotes={setQaNotes}
              canEditStage4={canEditStage4}
              canLogAudit1Slide={canLogAudit1Slide}
              canLogAudit2Slide={canLogAudit2Slide}
              canLogAudit3Slide={canLogAudit3Slide}
              canApproveContainmentSlide={canApproveContainmentSlide}
              canStartSustenanceSlide={canStartSustenanceSlide}
              onUpdateMonthAudit={handleUpdateMonthAudit}
              onVerifyContainment={handleVerifyContainment}
              onStartSustenance={handleStartSustenance}
              onSwitchQualityRole={() => handleRoleChange('Quality Custodian')}
            />
          )}
        </div>
      </div>

      {zoomedPhoto && (
        <PhotoZoomModal
          photoUrl={zoomedPhoto.url}
          title={zoomedPhoto.title}
          subtitle={zoomedPhoto.subtitle}
          onClose={() => setZoomedPhoto(null)}
        />
      )}
    </div>
  );
}
