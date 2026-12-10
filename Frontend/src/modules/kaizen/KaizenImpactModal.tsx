import React, { useState } from 'react';
import { Kaizen, KaizenImpactAssessment, ImpactItem, AllocatedResource } from '../../types';
import {
  ShieldCheck,
  Settings,
  FileText,
  CheckCircle2,
  X,
  ClipboardList,
  ArrowLeft,
  Printer,
  Download,
  Loader2
} from 'lucide-react';
import { downloadElementAsPdf, triggerA4Print } from '../../lib/pdfExporter';
import { KaizenImpactSheetBody } from './components/impact/KaizenImpactSheetBody';

interface KaizenImpactModalProps {
  kaizen: Kaizen;
  onClose: () => void;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  mode?: 'review' | 'closure';
}

export default function KaizenImpactModal({
  kaizen,
  onClose,
  onUpdateKaizen,
}: KaizenImpactModalProps) {
  const defaultImpacts: KaizenImpactAssessment = kaizen.impactAssessment || {
    decidedInReview: false,
    fiveMChange: {
      required: true,
      description: 'Check 5M (Man, Machine, Material, Method, Measurement) changes & revise standard parameters',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    safetyImpact: {
      required: true,
      description: 'Perform EHS risk assessment & safety SOP check',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    pfdUpdate: {
      required: true,
      description: 'Revise Process Flow Diagram (PFD) drawing',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    pfmeaUpdate: {
      required: true,
      description: 'Update PFMEA failure mode RPN score & control measures',
      assignedTo: kaizen.ideaBy || 'Kaizen Initiator',
      status: 'Pending',
      notes: ''
    },
    allocatedResources: [],
    overallClosureStatus: 'In-Progress'
  };

  const [impactData, setImpactData] = useState<KaizenImpactAssessment>(defaultImpacts);
  const [isPdfExporting, setIsPdfExporting] = useState(false);
  const [currentWorker, setCurrentWorker] = useState<string>(kaizen.ideaBy || 'Kaizen Initiator');
  const [newResourceName, setNewResourceName] = useState('');
  const [newResourceRole, setNewResourceRole] = useState('Quality Engineer');
  const [newResourceTask, setNewResourceTask] = useState('PFMEA & Quality Inspection Update');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const toggleRequired = (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate') => {
    setImpactData(prev => {
      const item = prev[key];
      const newRequired = !item.required;
      return {
        ...prev,
        [key]: {
          ...item,
          required: newRequired,
          status: newRequired ? (item.status === 'Not Required' ? 'Pending' : item.status) : 'Not Required'
        }
      };
    });
  };

  const updateImpactItem = (
    key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate',
    fields: Partial<ImpactItem>
  ) => {
    setImpactData(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        ...fields
      }
    }));
  };

  const handleAddResource = () => {
    if (!newResourceName.trim()) return;
    const newRes: AllocatedResource = {
      id: `res-${Date.now()}`,
      name: newResourceName.trim(),
      role: newResourceRole.trim(),
      taskAssigned: newResourceTask.trim()
    };
    setImpactData(prev => ({
      ...prev,
      allocatedResources: [...prev.allocatedResources, newRes]
    }));
    setNewResourceName('');
    showToast(`Allocated resource ${newRes.name} for ${newRes.taskAssigned}`);
  };

  const handleRemoveResource = (id: string) => {
    setImpactData(prev => ({
      ...prev,
      allocatedResources: prev.allocatedResources.filter(r => r.id !== id)
    }));
  };

  const handleCompleteItem = (key: 'fiveMChange' | 'safetyImpact' | 'pfdUpdate' | 'pfmeaUpdate') => {
    const today = new Date().toISOString().split('T')[0];
    updateImpactItem(key, {
      status: 'Completed',
      completedBy: currentWorker,
      completedDate: today
    });
    showToast(`Marked ${key.toUpperCase()} as COMPLETED by ${currentWorker}`);
  };

  const handleSaveAssessment = () => {
    const updated: KaizenImpactAssessment = {
      ...impactData,
      decidedInReview: true,
      reviewedDate: new Date().toISOString().split('T')[0],
      reviewedBy: 'CFT Committee Lead',
      overallClosureStatus: impactData.overallClosureStatus === 'Fully Closed' ? 'Fully Closed' : 'Actions Allocated'
    };

    onUpdateKaizen(kaizen.id, {
      impactAssessment: updated
    });
    showToast(`Review decisions & resource allocations saved for Kaizen ${kaizen.srNo}!`);
  };

  const handleSubmitFinalClosure = () => {
    const today = new Date().toISOString().split('T')[0];
    const updated: KaizenImpactAssessment = {
      ...impactData,
      overallClosureStatus: 'Fully Closed',
      closedBy: currentWorker,
      closureDate: today,
      closureRemarks: `All 5M, Safety, PFD, and PFMEA impacts fully audited and completed by ${currentWorker}.`
    };

    onUpdateKaizen(kaizen.id, {
      impactAssessment: updated
    });
    showToast(`🏆 Kaizen ${kaizen.srNo} Process Impact Closure successfully submitted and finalized!`);
    setTimeout(() => onClose(), 1200);
  };

  const handleDownloadPdf = async () => {
    setIsPdfExporting(true);
    await downloadElementAsPdf('fivem-impact-sheet-container', {
      filename: `5M_Impact_Sheet_${kaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const items = [
    { key: 'fiveMChange' as const, label: '5M Changes (Man, Machine, Material, Method, Measurement)', icon: Settings, color: 'text-amber-500' },
    { key: 'safetyImpact' as const, label: 'Safety & EHS Risk Evaluation', icon: ShieldCheck, color: 'text-emerald-500' },
    { key: 'pfdUpdate' as const, label: 'Process Flow Diagram (PFD) Revision', icon: FileText, color: 'text-indigo-500' },
    { key: 'pfmeaUpdate' as const, label: 'PFMEA RPN Score & Failure Mode Update', icon: ClipboardList, color: 'text-violet-500' }
  ];

  const totalRequired = items.filter(i => impactData[i.key].required).length;
  const totalCompleted = items.filter(i => impactData[i.key].required && impactData[i.key].status === 'Completed').length;
  const isAllCompleted = totalRequired > 0 && totalCompleted === totalRequired;

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[9999] flex items-start justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
      <div className="bg-slate-100 rounded-3xl max-w-5xl w-full p-4 sm:p-6 md:p-8 shadow-2xl border border-slate-300 relative space-y-6 my-4 text-slate-900 animate-fade-in">
        {toastMsg && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[10000] bg-slate-900 text-emerald-400 border border-emerald-500 px-5 py-3 rounded-2xl shadow-2xl flex items-center space-x-2.5 text-xs font-bold font-mono animate-bounce">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-mono font-bold text-xs rounded-xl shadow-md transition flex items-center space-x-2.5 cursor-pointer border border-slate-700 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>← Back to Committee Review</span>
          </button>

          <div className="flex items-center space-x-2 flex-wrap justify-end">
            <button
              type="button"
              disabled={isPdfExporting}
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 bg-violet-700 hover:bg-violet-600 active:scale-95 text-white font-mono font-bold text-xs rounded-xl shadow-xs transition flex items-center space-x-2 cursor-pointer border border-violet-500"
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
              onClick={() => triggerA4Print('fivem-impact-sheet-container', `5M Impact Sheet - ${kaizen.srNo}`)}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-mono font-black text-xs rounded-xl shadow-xs transition flex items-center space-x-2 cursor-pointer border border-amber-300"
            >
              <Printer className="w-4 h-4" />
              <span>PRINT A4 SHEET</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl transition cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <KaizenImpactSheetBody
          kaizen={kaizen}
          impactData={impactData}
          items={items}
          totalRequired={totalRequired}
          totalCompleted={totalCompleted}
          isAllCompleted={isAllCompleted}
          newResourceName={newResourceName}
          setNewResourceName={setNewResourceName}
          newResourceRole={newResourceRole}
          setNewResourceRole={setNewResourceRole}
          newResourceTask={newResourceTask}
          setNewResourceTask={setNewResourceTask}
          currentWorker={currentWorker}
          setCurrentWorker={setCurrentWorker}
          toggleRequired={toggleRequired}
          updateImpactItem={updateImpactItem}
          handleAddResource={handleAddResource}
          handleRemoveResource={handleRemoveResource}
          handleCompleteItem={handleCompleteItem}
          handleSaveAssessment={handleSaveAssessment}
          handleSubmitFinalClosure={handleSubmitFinalClosure}
        />

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-mono font-bold text-xs rounded-xl shadow-md transition flex items-center space-x-2.5 cursor-pointer border border-slate-700"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>← Back to Committee Review</span>
          </button>

          <span className="text-xs text-slate-500 font-mono">
            Document ID: {kaizen.srNo}
          </span>
        </div>
      </div>
    </div>
  );
}
