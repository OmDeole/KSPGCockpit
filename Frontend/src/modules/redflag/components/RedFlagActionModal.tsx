import React from 'react';
import { X, Printer, Check, Save, Tv, Lock, MessageSquare, History } from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../types';
import { CameraModal } from '../../../ui';
import { useRedFlagActionModal } from '../hooks/useRedFlagActionModal';
import { RedFlagActionDetailsTab, RedFlagActionContainmentTab } from './actionModal/RedFlagActionDetailsTab';
import { RedFlagActionEscalationTab, RedFlagActionRcaTab } from './actionModal/RedFlagActionRcaTab';
import { RedFlagActionSustenanceTab } from './actionModal/RedFlagActionSustenanceTab';
import {
  RedFlagActionCommentsTab,
  RedFlagActionGovernanceTab,
  RedFlagEarlyClosureModal
} from './actionModal/RedFlagActionGovernanceTab';

interface RedFlagActionModalProps {
  redFlag: RedFlag;
  onClose: () => void;
  onUpdate: (id: string, updatedData: Partial<RedFlag>) => void;
  onEscalateToPpsr: (id: string) => Promise<void>;
  onConvertToKaizen: (id: string) => Promise<void>;
  onLinkToFiveS: (id: string) => Promise<void>;
  onOpenPrintSheet: (flag: RedFlag) => void;
  currentPersona?: string;
  onNavigateToModule?: (moduleKey: string) => void;
  currentRole?: RedFlagRole;
  onRoleChange?: (role: RedFlagRole) => void;
  onOpenPresentation?: (flag: RedFlag) => void;
}

export default function RedFlagActionModal({
  redFlag,
  onClose,
  onUpdate,
  onEscalateToPpsr,
  onConvertToKaizen,
  onLinkToFiveS,
  onOpenPrintSheet,
  onNavigateToModule,
  currentRole = 'Quality Custodian',
  onRoleChange,
  onOpenPresentation
}: RedFlagActionModalProps) {
  const m = useRedFlagActionModal({ redFlag, onUpdate, onEscalateToPpsr, onConvertToKaizen, onLinkToFiveS });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-2 sm:p-4 overflow-hidden">
      <div className="bg-white rounded-2xl shadow-2xl w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-rose-600 flex items-center justify-center text-white font-black text-xs">RF</div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-rose-400 text-sm">{redFlag.redFlagNo}</span>
                <span className="text-slate-400">·</span>
                <span className="font-semibold text-sm">{redFlag.lineAreaName} ({redFlag.stationName})</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Raised: {redFlag.raisedDate}</span>
                <span>·</span>
                <span>Raised By: <strong className="text-slate-200">{m.formData.raisedBy}</strong> ({m.formData.raisedByDepartment})</span>
                <span>·</span>
                <span>QA Custodian: <strong className="text-rose-300">{m.formData.qaCustodian}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenPresentation && (
              <button
                type="button"
                onClick={() => onOpenPresentation(redFlag)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded transition-colors cursor-pointer shadow-xs border border-indigo-500"
                title="Open 4-Stage Executive Slide Deck for this Red Flag"
              >
                <Tv className="w-3.5 h-3.5" />
                <span>📽️ 4-Stage Slides</span>
              </button>
            )}
            <button
              onClick={() => onOpenPrintSheet(redFlag)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded transition-colors cursor-pointer border border-slate-700"
              title="Print standard Shop Floor Action Sheet"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Form</span>
            </button>
            <button onClick={onClose} className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="bg-slate-100 border-b border-slate-200 px-6 py-2 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-1 flex-wrap">
            <button onClick={() => m.setActiveTab('details')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${m.activeTab === 'details' ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'}`}>
              1. Stage 1: Initiator Form
            </button>
            <button onClick={() => m.setActiveTab('containment')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer flex items-center gap-1.5 ${m.activeTab === 'containment' ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'}`}>
              <span>2. Stage 2: Containment Action</span>
              {m.formData.containmentStatus === 'Verified' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>
            <button onClick={() => m.setActiveTab('rca')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${m.activeTab === 'rca' ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'}`}>
              3. Stage 3: Root Cause &amp; CAPA
            </button>
            <button onClick={() => m.setActiveTab('sustenance')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer flex items-center gap-1.5 ${m.activeTab === 'sustenance' ? 'bg-white text-slate-900 shadow-sm font-semibold text-emerald-700' : 'text-slate-600 hover:text-slate-900'}`}>
              <span>4. Stage 4: Quality &amp; 3M Sustenance</span>
              {m.formData.sustenanceAchieved && <Check className="w-3 h-3 text-emerald-600" />}
            </button>
            <button onClick={() => m.setActiveTab('escalation')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer flex items-center gap-1.5 ${m.activeTab === 'escalation' ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'}`}>
              <span>5. Cross-Module Escalations</span>
              {(redFlag.linkedPpsrId || redFlag.linkedKaizenId || redFlag.linkedFiveSRedTagId) && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
            </button>
            <button onClick={() => m.setActiveTab('comments')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer flex items-center gap-1.5 ${m.activeTab === 'comments' ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600 hover:text-slate-900'}`}>
              <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
              <span>6. Comments ({m.commentsList.length})</span>
              {redFlag.clarificationRequested && <span className="w-2 h-2 rounded-full bg-amber-500" title="Clarification Requested" />}
            </button>
            {(m.canReassign || m.canReopen || m.canViewAuditLogs || m.canEarlyClose) && (
              <button onClick={() => m.setActiveTab('governance')} className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer flex items-center gap-1.5 ${m.activeTab === 'governance' ? 'bg-white text-slate-900 shadow-sm font-semibold text-rose-700' : 'text-slate-600 hover:text-slate-900'}`}>
                <History className="w-3.5 h-3.5 text-rose-600" />
                <span>7. Governance &amp; Audit</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {m.showDevRoleSwitch && onRoleChange && (
              <div className="flex items-center gap-1.5 text-xs font-mono mr-2">
                <span className="text-slate-500 font-sans text-xs">Dev Role:</span>
                <select value={currentRole} onChange={(e) => onRoleChange(e.target.value as RedFlagRole)} className="bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 font-bold focus:outline-none">
                  <option value="Initiator">Initiator</option>
                  <option value="Target Person">Action Owner</option>
                  <option value="Quality Custodian">Quality Reviewer</option>
                  <option value="Plant Head">Coordinator</option>
                </select>
              </div>
            )}

            {m.saveToast && (
              <span className="text-xs text-emerald-600 font-semibold animate-fade-in flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Saved
              </span>
            )}
            {m.canSaveActionDraft && (m.activeTab === 'containment' || m.activeTab === 'rca') && (
              <button type="button" onClick={m.handleSaveDraftInModal} className="flex items-center gap-1 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-semibold rounded transition-colors cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
            )}
            {m.canSaveCurrentTab ? (
              <button onClick={() => m.handleSaveAll()} className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded transition-colors cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                <span>Save / Submit Stage</span>
              </button>
            ) : (
              <span className="flex items-center gap-1 px-2.5 py-1 bg-slate-200 text-slate-600 text-xs font-bold rounded">
                <Lock className="w-3 h-3" /> Read-Only
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {m.activeTab === 'details' && (
            <RedFlagActionDetailsTab formData={m.formData} setFormData={m.setFormData} onOpenCamera={() => m.setShowCamera('evidence')} />
          )}
          {m.activeTab === 'containment' && (
            <RedFlagActionContainmentTab
              formData={m.formData} setFormData={m.setFormData}
              canSubmitContainment={m.canSubmitContainment}
              canApproveContainment={m.canApproveContainment}
              canRejectContainment={m.canRejectContainment}
              onOpenCamera={() => m.setShowCamera('closure')}
              onSubmitContainment={() => m.handleSaveAll()}
              onApproveContainment={m.handleApproveContainment}
              onRejectContainment={m.handleRejectContainment}
            />
          )}
          {m.activeTab === 'escalation' && (
            <RedFlagActionEscalationTab
              redFlag={redFlag}
              isEscalating={m.isEscalating}
              onNavigateToModule={onNavigateToModule}
              onEscalatePPSR={m.handleEscalatePPSR}
              onConvertKaizen={m.handleConvertKaizen}
              onLinkFiveS={m.handleLinkFiveS}
            />
          )}
          {m.activeTab === 'rca' && (
            <RedFlagActionRcaTab formData={m.formData} setFormData={m.setFormData} />
          )}
          {m.activeTab === 'sustenance' && (
            <RedFlagActionSustenanceTab
              redFlag={redFlag}
              formData={m.formData} setFormData={m.setFormData}
              canStartSustenance={m.canStartSustenance}
              canLogAudit1={m.canLogAudit1} canLogAudit2={m.canLogAudit2} canLogAudit3={m.canLogAudit3}
              canEarlyClose={m.canEarlyClose} canCloseFlag={m.canCloseFlag}
              onStartSustenance={m.handleStartSustenance}
              onUpdateMonthAudit={m.updateMonthAudit}
              onOpenEarlyClose={() => m.setEarlyCloseDialogOpen(true)}
              onCloseFlag={() => m.handleSaveAll('Closed')}
            />
          )}
          {m.activeTab === 'comments' && (
            <RedFlagActionCommentsTab
              redFlag={redFlag}
              commentsList={m.commentsList}
              canComment={m.canComment}
              newCommentType={m.newCommentType} setNewCommentType={m.setNewCommentType}
              newCommentBody={m.newCommentBody} setNewCommentBody={m.setNewCommentBody}
              isPostingComment={m.isPostingComment}
              serverModuleRole={m.serverModuleRole}
              isCoordinator={m.isCoordinator}
              onPostComment={m.handlePostComment}
            />
          )}
          {m.activeTab === 'governance' && (
            <RedFlagActionGovernanceTab
              redFlag={redFlag}
              departments={m.departments} employees={m.employees}
              canReassign={m.canReassign}
              reassignTargetDept={m.reassignTargetDept} setReassignTargetDept={m.setReassignTargetDept}
              reassignTargetPerson={m.reassignTargetPerson} setReassignTargetPerson={m.setReassignTargetPerson}
              reassignReason={m.reassignReason} setReassignReason={m.setReassignReason}
              onCoordinatorReassign={m.handleCoordinatorReassign}
              canReopen={m.canReopen}
              reopenTargetStatus={m.reopenTargetStatus} setReopenTargetStatus={m.setReopenTargetStatus}
              reopenReason={m.reopenReason} setReopenReason={m.setReopenReason}
              onCoordinatorReopen={m.handleCoordinatorReopen}
              canViewAuditLogs={m.canViewAuditLogs}
              loadingAuditLogs={m.loadingAuditLogs}
              auditLogs={m.auditLogs}
            />
          )}
        </div>
      </div>

      {m.earlyCloseDialogOpen && (
        <RedFlagEarlyClosureModal
          reasonInput={m.earlyCloseReasonInput}
          setReasonInput={m.setEarlyCloseReasonInput}
          onClose={() => m.setEarlyCloseDialogOpen(false)}
          onConfirm={m.handleEarlyClosureSubmit}
        />
      )}

      {m.saveError && (
        <div className="fixed bottom-6 right-6 z-50 bg-rose-600 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold animate-shake">
          <span>⚠️ {m.saveError}</span>
          <button onClick={() => m.setSaveError(null)} className="ml-2">✕</button>
        </div>
      )}

      {m.showCamera && (
        <CameraModal
          isOpen={true}
          onClose={() => m.setShowCamera(null)}
          onCapture={(dataUrl) => {
            if (m.showCamera === 'evidence') m.setFormData({ ...m.formData, evidencePhoto: dataUrl });
            else m.setFormData({ ...m.formData, countermeasurePhoto: dataUrl, closureEvidence: dataUrl });
            m.setShowCamera(null);
          }}
          title={m.showCamera === 'evidence' ? 'Initiator: Capture Point-of-Defect Photo (T0)' : 'Target Person: Capture Containment Photo (T1)'}
        />
      )}
    </div>
  );
}
