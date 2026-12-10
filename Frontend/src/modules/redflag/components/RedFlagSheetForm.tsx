import React from 'react';
import {
  ShieldAlert,
  Camera,
  Layers,
  PackageCheck,
  CheckCircle2,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../types';
import { CameraModal } from '../../../ui';
import { useRedFlagSheetForm } from '../hooks/useRedFlagSheetForm';
import { RedFlagStage1Form } from './form/RedFlagStage1Form';
import { RedFlagStage2Form } from './form/RedFlagStage2Form';
import { RedFlagStage3Form } from './form/RedFlagStage3Form';
import { RedFlagStage4Form } from './form/RedFlagStage4Form';

export { dataUriToPngBlob, presetRedFlagImages, computeTimeGapLabel } from '../redflagPresets';

interface RedFlagSheetFormProps {
  redFlags?: RedFlag[];
  onAddRedFlag: (rf: Partial<RedFlag>) => void;
  onUpdateRedFlag?: (id: string, data: Partial<RedFlag>) => void;
  onCancel: () => void;
  onNavigateToTracker?: () => void;
  initialWorkflowStage?: 'initiator' | 'containment' | 'rootcause' | 'quality' | 'target';
  initialSelectedFlagId?: string | null;
  currentRole?: RedFlagRole;
  onChangeRole?: (role: RedFlagRole) => void;
  onRoleChange?: (role: RedFlagRole) => void;
}

export default function RedFlagSheetForm({
  redFlags = [],
  onAddRedFlag,
  onUpdateRedFlag,
  onCancel,
  onNavigateToTracker,
  initialWorkflowStage = 'initiator',
  initialSelectedFlagId = null,
  currentRole = 'Initiator',
  onChangeRole,
  onRoleChange
}: RedFlagSheetFormProps) {
  const f = useRedFlagSheetForm({
    redFlags, onAddRedFlag, onUpdateRedFlag, onNavigateToTracker,
    initialWorkflowStage, initialSelectedFlagId, currentRole, onChangeRole, onRoleChange
  });

  return (
    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden max-w-5xl mx-auto my-4 transition-all">
      <div className="bg-slate-950 px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 bg-rose-600 text-white rounded-2xl shadow-sm">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-white tracking-wide">
                RED FLAG 4-STAGE GOVERNANCE FORM
              </h2>
              <span className="text-xs font-mono bg-rose-500/30 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded uppercase font-bold">
                SFC / QA / RF-01
              </span>
            </div>
          </div>
        </div>

        {f.showDevRoleSwitch && (
          <div className="flex items-center space-x-3 bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-2xl">
            <div className="flex items-center space-x-1.5 text-xs text-slate-300 font-mono">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-xs uppercase font-bold text-slate-400">Active Role:</span>
              <select
                value={f.activeRole}
                onChange={(e) => f.handleRoleChange(e.target.value as RedFlagRole)}
                className="bg-slate-800 text-white font-bold text-xs rounded px-2 py-1 border border-slate-700 outline-none cursor-pointer"
              >
                <option value="Initiator">Initiator (Originator)</option>
                <option value="Target Person">Target Person (Assignee)</option>
                <option value="Quality Custodian">Quality Custodian (QA)</option>
                <option value="Plant Head">Plant Head (Super-Admin)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-100 border-b border-slate-200 px-6 sm:px-8 py-3.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => { f.setWorkflowStage('initiator'); f.setError(null); }}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              f.workflowStage === 'initiator' ? 'bg-white border-rose-600 ring-2 ring-rose-500/20 shadow-xs' : 'bg-white/60 border-slate-200 hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-5 h-5 rounded-full text-xs font-black font-mono flex items-center justify-center ${f.workflowStage === 'initiator' ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'}`}>1</span>
              <Camera className={`w-4 h-4 ${f.workflowStage === 'initiator' ? 'text-rose-600' : 'text-slate-400'}`} />
            </div>
            <div className="mt-2">
              <span className="text-xs font-black uppercase text-slate-900 block truncate">1. Initiator Form</span>
              <span className="text-xs text-slate-500 font-mono block">Point-of-Defect T0 Photo</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { f.setWorkflowStage('containment'); f.setError(null); }}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              f.workflowStage === 'containment' ? 'bg-white border-amber-600 ring-2 ring-amber-500/20 shadow-xs' : 'bg-white/60 border-slate-200 hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-5 h-5 rounded-full text-xs font-black font-mono flex items-center justify-center ${f.workflowStage === 'containment' ? 'bg-amber-500 text-slate-950 font-black' : 'bg-slate-200 text-slate-700'}`}>2</span>
              <PackageCheck className={`w-4 h-4 ${f.workflowStage === 'containment' ? 'text-amber-600' : 'text-slate-400'}`} />
            </div>
            <div className="mt-2">
              <span className="text-xs font-black uppercase text-slate-900 block truncate">2. Containment Action</span>
              <span className="text-xs text-slate-500 font-mono block">Quarantine &amp; T1 Photo</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { f.setWorkflowStage('rootcause'); f.setError(null); }}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              f.workflowStage === 'rootcause' ? 'bg-white border-indigo-600 ring-2 ring-indigo-500/20 shadow-xs' : 'bg-white/60 border-slate-200 hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-5 h-5 rounded-full text-xs font-black font-mono flex items-center justify-center ${f.workflowStage === 'rootcause' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'}`}>3</span>
              <Layers className={`w-4 h-4 ${f.workflowStage === 'rootcause' ? 'text-indigo-600' : 'text-slate-400'}`} />
            </div>
            <div className="mt-2">
              <span className="text-xs font-black uppercase text-slate-900 block truncate">3. Root Cause &amp; CAPA</span>
              <span className="text-xs text-slate-500 font-mono block">5-Why &amp; Permanent Action</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => { f.setWorkflowStage('quality'); f.setError(null); }}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              f.workflowStage === 'quality' ? 'bg-white border-emerald-600 ring-2 ring-emerald-500/20 shadow-xs' : 'bg-white/60 border-slate-200 hover:bg-white'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-5 h-5 rounded-full text-xs font-black font-mono flex items-center justify-center ${f.workflowStage === 'quality' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>4</span>
              <UserCheck className={`w-4 h-4 ${f.workflowStage === 'quality' ? 'text-emerald-600' : 'text-slate-400'}`} />
            </div>
            <div className="mt-2">
              <span className="text-xs font-black uppercase text-slate-900 block truncate">4. Quality Verification</span>
              <span className="text-xs text-slate-500 font-mono block">QA Verify &amp; 3M Sustenance</span>
            </div>
          </button>
        </div>
      </div>

      {f.successBanner && (
        <div className="mx-6 sm:mx-8 mt-5 p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs font-bold flex items-center gap-2.5 animate-fade-in shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{f.successBanner}</span>
        </div>
      )}

      {f.workflowStage === 'initiator' && (
        <RedFlagStage1Form
          isInitiatorAuthorized={f.isInitiatorAuthorized}
          onCancel={onCancel}
          onSubmit={f.handleInitiatorSubmit}
          loadInitiatorPreset={f.loadInitiatorPreset}
          raisedBy={f.raisedBy} setRaisedBy={f.setRaisedBy}
          raisedByDepartment={f.raisedByDepartment} setRaisedByDepartment={f.setRaisedByDepartment}
          raisedTimestamp={f.raisedTimestamp} setRaisedTimestamp={f.setRaisedTimestamp}
          targetDepartment={f.targetDepartment} setTargetDepartment={f.setTargetDepartment}
          targetDepartments={f.targetDepartments}
          targetPerson={f.targetPerson} setTargetPerson={f.setTargetPerson}
          mfName={f.mfName} setMfName={f.setMfName}
          lineAreaName={f.lineAreaName} setLineAreaName={f.setLineAreaName}
          stationName={f.stationName} setStationName={f.setStationName}
          modelName={f.modelName} setModelName={f.setModelName}
          redFlagType={f.redFlagType} setRedFlagType={f.setRedFlagType}
          category5M={f.category5M} setCategory5M={f.setCategory5M}
          severity={f.severity} setSeverity={f.setSeverity}
          qaCustodian={f.qaCustodian} setQaCustodian={f.setQaCustodian}
          photoBefore={f.photoBefore}
          redFlagDescription={f.redFlagDescription} setRedFlagDescription={f.setRedFlagDescription}
          error={f.error}
          onOpenCamera={() => f.setCameraTarget('before')}
          onPhotoUpload={(e) => f.handlePhotoUpload(e, 'before')}
        />
      )}

      {f.workflowStage === 'containment' && (
        <RedFlagStage2Form
          redFlags={redFlags}
          selectedFlagId={f.selectedFlagId} setSelectedFlagId={f.setSelectedFlagId}
          activeFlag={f.activeFlag}
          latestReturnFeedback={f.latestReturnFeedback}
          containmentTimestamp={f.containmentTimestamp} setContainmentTimestamp={f.setContainmentTimestamp}
          photoAfter={f.photoAfter}
          targetActionBy={f.targetActionBy} setTargetActionBy={f.setTargetActionBy}
          quarantineTagNo={f.quarantineTagNo} setQuarantineTagNo={f.setQuarantineTagNo}
          quarantineLocation={f.quarantineLocation} setQuarantineLocation={f.setQuarantineLocation}
          suspectQtyQuarantined={f.suspectQtyQuarantined} setSuspectQtyQuarantined={f.setSuspectQtyQuarantined}
          sortingQtyInspected={f.sortingQtyInspected} setSortingQtyInspected={f.setSortingQtyInspected}
          sortingQtyOk={f.sortingQtyOk} setSortingQtyOk={f.setSortingQtyOk}
          sortingQtyRejected={f.sortingQtyRejected} setSortingQtyRejected={f.setSortingQtyRejected}
          containmentAction={f.containmentAction} setContainmentAction={f.setContainmentAction}
          error={f.error}
          isTargetAuthorized={f.isTargetAuthorized}
          canSaveDraft={f.canSaveDraft}
          isSavingDraft={f.isSavingDraft}
          loadContainmentPreset={f.loadContainmentPreset}
          onOpenCamera={() => f.setCameraTarget('after')}
          onPhotoUpload={(e) => f.handlePhotoUpload(e, 'after')}
          onSaveDraft={() => f.handleSaveStageDraft('containment')}
          onBack={() => f.setWorkflowStage('initiator')}
          onSubmit={f.handleContainmentSubmit}
        />
      )}

      {f.workflowStage === 'rootcause' && (
        <RedFlagStage3Form
          activeFlag={f.activeFlag}
          why1={f.why1} setWhy1={f.setWhy1}
          why2={f.why2} setWhy2={f.setWhy2}
          why3={f.why3} setWhy3={f.setWhy3}
          why4={f.why4} setWhy4={f.setWhy4}
          rootCause5Why={f.rootCause5Why} setRootCause5Why={f.setRootCause5Why}
          systematicPermanentAction={f.systematicPermanentAction} setSystematicPermanentAction={f.setSystematicPermanentAction}
          sopUpdated={f.sopUpdated} setSopUpdated={f.setSopUpdated}
          pfmeaUpdated={f.pfmeaUpdated} setPfmeaUpdated={f.setPfmeaUpdated}
          controlPlanUpdated={f.controlPlanUpdated} setControlPlanUpdated={f.setControlPlanUpdated}
          onePointLessonIssued={f.onePointLessonIssued} setOnePointLessonIssued={f.setOnePointLessonIssued}
          error={f.error}
          isRcaAuthorized={f.isRcaAuthorized}
          canSaveDraft={f.canSaveDraft}
          isSavingDraft={f.isSavingDraft}
          loadRcaPreset={f.loadRcaPreset}
          onSaveDraft={() => f.handleSaveStageDraft('rootcause')}
          onBack={() => f.setWorkflowStage('containment')}
          onSubmit={f.handleRootCauseSubmit}
        />
      )}

      {f.workflowStage === 'quality' && (
        <RedFlagStage4Form
          redFlags={redFlags}
          selectedFlagId={f.selectedFlagId} setSelectedFlagId={f.setSelectedFlagId}
          activeFlag={f.activeFlag}
          qaVerifierName={f.qaVerifierName} setQaVerifierName={f.setQaVerifierName}
          qaVerificationNotes={f.qaVerificationNotes} setQaVerificationNotes={f.setQaVerificationNotes}
          isQualityAuthorized={f.isQualityAuthorized}
          canStartSustenance={f.canStartSustenance}
          canRejectContainment={f.canRejectContainment}
          canReturnForCorrections={f.canReturnForCorrections}
          canApproveContainment={f.canApproveContainment}
          onQualitySubmit={f.handleQualitySubmit}
        />
      )}

      {f.cameraTarget && (
        <CameraModal
          isOpen={true}
          title={f.cameraTarget === 'before' ? 'Stage 1: Capture Point-of-Defect Photo (T0)' : 'Stage 2: Capture Containment Photo (T1)'}
          onCapture={(base64) => {
            if (f.cameraTarget === 'before') f.setPhotoBefore(base64);
            else f.setPhotoAfter(base64);
            f.setCameraTarget(null);
          }}
          onClose={() => f.setCameraTarget(null)}
        />
      )}
    </div>
  );
}
