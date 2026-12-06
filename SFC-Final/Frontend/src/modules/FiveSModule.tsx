import React from 'react';
import FiveSAudits from '../components/FiveSAudits';
import { FiveSAudit, FiveSRedTag, FiveSActionItem, FiveSSocLog, Kaizen, UserPersona } from '../types';

interface FiveSModuleProps {
  audits: FiveSAudit[];
  redTags?: FiveSRedTag[];
  actionItems?: FiveSActionItem[];
  socLogs?: FiveSSocLog[];
  kaizens?: Kaizen[];
  onAddAudit: (auditData: Partial<FiveSAudit>) => void;
  onUpdateAudit?: (id: string, updateData: Partial<FiveSAudit>) => void;
  onDeleteAudit?: (id: string) => void;
  onReviewAudit?: (id: string, reviewNotes: string) => void;
  authUserRole?: string;
  authUserName?: string;
  authUserZoneId?: string | null;
  onAddRedTag?: (tag: Partial<FiveSRedTag>) => void;
  onUpdateRedTag?: (id: string, tag: Partial<FiveSRedTag>) => void;
  onMoveRedTagToHolding?: (id: string, payload?: { holdingLocation?: string; dispositionDeadline?: string; dispositionNotes?: string }) => void;
  onApproveRedTagDisposal?: (id: string, payload?: { actionRecommended?: string; dispositionDeadline?: string; dispositionNotes?: string }) => void;
  onDisposeRedTag?: (id: string, payload: { disposedDate: string; dispositionApprovedBy?: string; dispositionNotes?: string }) => void;
  onDeleteRedTag?: (id: string) => void;
  onAddActionItem?: (item: Partial<FiveSActionItem>) => void;
  onUpdateActionItem?: (id: string, item: Partial<FiveSActionItem>) => void;
  onStartActionItem?: (id: string, payload?: { rootCause?: string; correctiveAction?: string; assignedTo?: string; targetDate?: string; notes?: string }) => void;
  onVerifyActionItem?: (id: string, payload: { completedDate: string; photoAfter: string; correctiveAction?: string; verificationNotes?: string }) => void;
  onConvertActionToKaizen?: (id: string, payload: { title?: string; area?: string; costSave?: number }) => void;
  onDeleteActionItem?: (id: string) => void;
  onAddSocLog?: (soc: Partial<FiveSSocLog>) => void;
  onUpdateSocLog?: (id: string, soc: Partial<FiveSSocLog>) => void;
  onStartSocLog?: (id: string, payload?: { countermeasurePlanned?: string; owner?: string; targetDate?: string; notes?: string }) => void;
  onEliminateSocLog?: (id: string, payload: { eliminatedDate?: string; verificationNotes?: string; countermeasurePlanned?: string }) => void;
  onEscalateSocLog?: (id: string, payload: { targetType: 'CAPA' | 'Kaizen'; priority?: 'Critical' | 'High' | 'Medium' | 'Low'; title?: string; correctiveAction?: string; problemBefore?: string; counterMeasureAfter?: string; costSave?: number; notes?: string }) => void;
  onDeleteSocLog?: (id: string) => void;
  onAddKaizen?: (kaizen: Partial<Kaizen>) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  currentPersona?: UserPersona;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
}

export default function FiveSModule({
  audits,
  redTags = [],
  actionItems = [],
  socLogs = [],
  kaizens = [],
  onAddAudit,
  onUpdateAudit = () => {},
  onDeleteAudit = () => {},
  onReviewAudit = () => {},
  authUserRole,
  authUserName,
  authUserZoneId,
  onAddRedTag = () => {},
  onUpdateRedTag = () => {},
  onMoveRedTagToHolding = () => {},
  onApproveRedTagDisposal = () => {},
  onDisposeRedTag = () => {},
  onDeleteRedTag = () => {},
  onAddActionItem = () => {},
  onUpdateActionItem = () => {},
  onStartActionItem = () => {},
  onVerifyActionItem = () => {},
  onConvertActionToKaizen = () => {},
  onDeleteActionItem = () => {},
  onAddSocLog = () => {},
  onUpdateSocLog = () => {},
  onStartSocLog = () => {},
  onEliminateSocLog = () => {},
  onEscalateSocLog = () => {},
  onDeleteSocLog = () => {},
  onAddKaizen = () => {},
  initialAction,
  onClearInitialAction,
  currentPersona = 'manager',
  isSidebarHidden,
  onToggleSidebar
}: FiveSModuleProps) {
  return (
    <FiveSAudits
      audits={audits}
      redTags={redTags}
      actionItems={actionItems}
      socLogs={socLogs}
      kaizens={kaizens}
      onAddAudit={onAddAudit}
      onUpdateAudit={onUpdateAudit}
      onDeleteAudit={onDeleteAudit}
      onReviewAudit={onReviewAudit}
      authUserRole={authUserRole}
      authUserName={authUserName}
      authUserZoneId={authUserZoneId}
      onAddRedTag={onAddRedTag}
      onUpdateRedTag={onUpdateRedTag}
      onMoveRedTagToHolding={onMoveRedTagToHolding}
      onApproveRedTagDisposal={onApproveRedTagDisposal}
      onDisposeRedTag={onDisposeRedTag}
      onDeleteRedTag={onDeleteRedTag}
      onAddActionItem={onAddActionItem}
      onUpdateActionItem={onUpdateActionItem}
      onStartActionItem={onStartActionItem}
      onVerifyActionItem={onVerifyActionItem}
      onConvertActionToKaizen={onConvertActionToKaizen}
      onDeleteActionItem={onDeleteActionItem}
      onAddSocLog={onAddSocLog}
      onUpdateSocLog={onUpdateSocLog}
      onStartSocLog={onStartSocLog}
      onEliminateSocLog={onEliminateSocLog}
      onEscalateSocLog={onEscalateSocLog}
      onDeleteSocLog={onDeleteSocLog}
      onAddKaizen={onAddKaizen}
      initialAction={initialAction}
      onClearInitialAction={onClearInitialAction}
      currentPersona={currentPersona}
      isSidebarHidden={isSidebarHidden}
      onToggleSidebar={onToggleSidebar}
    />
  );
}
