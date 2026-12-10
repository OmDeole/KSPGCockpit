import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ShieldAlert } from 'lucide-react';
import { Badge, Banner, Button, PageHeader } from '../../../ui';
import { SafetyIncident, SafetyRole, UserPersona } from '../types';
import { useSafetyData } from '../hooks/useSafetyData';
import PresentationModeView from './common/PresentationModeView';
import SafetyObservationSubmodule from './safety/SafetyObservationSubmodule';
import SafetyObservationForm from './safety/SafetyObservationForm';
import NearMissSubmodule from './safety/NearMissSubmodule';
import NearMissForm from './safety/NearMissForm';
import AccidentSubmodule from './safety/AccidentSubmodule';
import AccidentDoctorForm from './safety/AccidentDoctorForm';
import SafetyDashboardTab from './safety/SafetyDashboardTab';
import IncidentTimeline from './safety/IncidentTimeline';
import RiskAssessmentMatrix from './safety/RiskAssessmentMatrix';
import SafetyGovernanceCenter from './safety/SafetyGovernanceCenter';
import { buildSafetyPresentationSlides } from './safety/safetyPresentationSlides';

export type SafetyViewType =
  | 'dashboard'
  | 'governance'
  | 'observations'
  | 'raise-observation'
  | 'nearmiss'
  | 'raise-nearmiss'
  | 'accidents'
  | 'raise-accident'
  | 'presentation'
  | 'timeline'
  | 'risk-matrix';

interface SafetyIncidentsProps {
  incidents: SafetyIncident[];
  onAddIncident: (data: Partial<SafetyIncident>) => void;
  onUpdateIncident: (id: string, data: Partial<SafetyIncident>) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
  persona?: UserPersona;
  setPersona?: (p: UserPersona) => void;
  safetyRole?: SafetyRole;
  isSuperadmin?: boolean;
  currentUsername?: string;
  isModuleCoordinator?: boolean;
  activeView?: SafetyViewType;
  setActiveView?: (view: SafetyViewType) => void;
}

export default function SafetyIncidents({
  incidents,
  onUpdateIncident,
  initialAction,
  onClearInitialAction,
  persona = 'coordinator',
  setPersona,
  safetyRole = 'coordinator',
  isSuperadmin = false,
  currentUsername = '',
  isModuleCoordinator = false,
  activeView: propActiveView,
  setActiveView: propSetActiveView,
}: SafetyIncidentsProps) {
  const [internalActiveView, setInternalActiveView] = useState<SafetyViewType>('dashboard');
  const activeView = propActiveView !== undefined ? propActiveView : internalActiveView;
  const setActiveView = propSetActiveView || setInternalActiveView;

  const normalizeToSafetyRole = (val?: string): SafetyRole => {
    if (val === 'initiator' || val === 'operator') return 'initiator';
    if (val === 'committee') return 'committee';
    if (val === 'medical_officer' || val === 'doctor') return 'medical_officer';
    return 'coordinator';
  };

  const [activeRole, setActiveRole] = useState<SafetyRole>(() => normalizeToSafetyRole(safetyRole || persona));

  useEffect(() => {
    setActiveRole(normalizeToSafetyRole(safetyRole || persona));
  }, [safetyRole, persona, isModuleCoordinator]);

  const data = useSafetyData(activeRole, currentUsername, (v) => setActiveView(v));

  const handleSelectRole = (role: SafetyRole) => {
    if (!isSuperadmin) return;
    setActiveRole(role);
    if (setPersona) setPersona(role);
    if (role !== 'medical_officer' && activeView === 'raise-accident') setActiveView('accidents');
    if (role === 'initiator' && activeView === 'accidents') setActiveView('dashboard');
  };

  useEffect(() => {
    if (!initialAction) return;
    if (initialAction === 'dashboard') setActiveView('dashboard');
    else if (initialAction === 'governance') setActiveView('governance');
    else if (initialAction === 'observations' || initialAction === 'report-hazard') setActiveView('observations');
    else if (initialAction === 'raise-observation') setActiveView('raise-observation');
    else if (initialAction === 'nearmiss') setActiveView('nearmiss');
    else if (initialAction === 'raise-nearmiss') setActiveView('raise-nearmiss');
    else if (initialAction === 'accidents' || initialAction === 'investigation') {
      setActiveView(activeRole === 'initiator' ? 'dashboard' : 'accidents');
    } else if (initialAction === 'raise-accident') {
      setActiveView(activeRole === 'medical_officer' ? 'raise-accident' : activeRole === 'initiator' ? 'dashboard' : 'accidents');
    } else if (initialAction === 'presentation') setActiveView('presentation');
    else if (initialAction === 'timeline' || initialAction === 'incident-timeline') setActiveView('timeline');
    else if (initialAction === 'risk-matrix') setActiveView('risk-matrix');

    if (onClearInitialAction) onClearInitialAction();
  }, [initialAction, onClearInitialAction]);

  const presentationSlides = useMemo(
    () => buildSafetyPresentationSlides(data.observations, data.nearMisses, data.accidents),
    [data.observations, data.nearMisses, data.accidents]
  );

  const currentViewTitle = useMemo(() => {
    switch (activeView) {
      case 'dashboard':
        return { title: 'Safety Dashboard', badge: 'Safety Desk' };
      case 'governance':
        return { title: 'Committee Review Queue & Drafts', badge: 'Workflow Governance' };
      case 'observations':
        return { title: 'Safety Observation Register', badge: 'Submodule 01' };
      case 'raise-observation':
        return { title: 'Raise Safety Observation', badge: 'Submodule 01' };
      case 'nearmiss':
        return { title: 'Near Miss Register', badge: 'Submodule 02' };
      case 'raise-nearmiss':
        return { title: 'Raise Near Miss Incident', badge: 'Submodule 02' };
      case 'accidents':
        return { title: 'Accident Reports Register', badge: 'Submodule 03' };
      case 'raise-accident':
        return { title: 'Raise Accident Report (Medical Officer)', badge: 'Submodule 03' };
      case 'presentation':
        return { title: 'Presentation & Print', badge: 'Safety Desk' };
      case 'timeline':
        return { title: 'Incident Timeline', badge: 'Safety Desk' };
      case 'risk-matrix':
        return { title: 'Risk Assessment Matrix', badge: '5×5 Matrix' };
      default:
        return { title: 'Safety Desk', badge: 'EHS' };
    }
  }, [activeView]);

  const unreadNotifCount = data.notifications.filter((n) => !n.isRead).length;
  const roleLabelMap: Record<SafetyRole, string> = {
    initiator: 'Safety Initiator',
    committee: 'Review Committee',
    coordinator: 'Safety Coordinator',
    medical_officer: 'Medical Officer',
  };

  return (
    <div className="space-y-6 px-4 sm:px-6 lg:px-8 pt-4">
      <PageHeader
        title={currentViewTitle.title}
        description="  "
      />
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-amber-500/10 text-amber-600 rounded-xl">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider">
              {currentViewTitle.badge}
            </span>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">{currentViewTitle.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(activeView === 'raise-observation' || activeView === 'raise-nearmiss' || activeView === 'raise-accident') && (
            <Button
              size="sm"
              variant="secondary"
              icon={ChevronLeft}
              onClick={() => {
                if (activeView === 'raise-observation') setActiveView('observations');
                else if (activeView === 'raise-nearmiss') setActiveView('nearmiss');
                else if (activeView === 'raise-accident') setActiveView('accidents');
              }}
            >
              Back to register
            </Button>
          )}

          <Button
            size="sm"
            variant={activeView === 'governance' ? 'primary' : 'secondary'}
            onClick={() => setActiveView(activeView === 'governance' ? 'dashboard' : 'governance')}
          >
            <span>Review queue &amp; drafts</span>
            {unreadNotifCount > 0 && <Badge tone="warn">{unreadNotifCount}</Badge>}
          </Button>

          <Button
            size="sm"
            variant={activeView === 'risk-matrix' ? 'primary' : 'secondary'}
            onClick={() => setActiveView(activeView === 'risk-matrix' ? 'dashboard' : 'risk-matrix')}
          >
            Risk matrix
          </Button>

          <Button
            size="sm"
            variant={activeView === 'timeline' ? 'primary' : 'secondary'}
            onClick={() => setActiveView(activeView === 'timeline' ? 'dashboard' : 'timeline')}
          >
            Timeline
          </Button>

          {isSuperadmin ? (
            <div className="flex items-center gap-1 rounded-md bg-sunken p-1 border border-line text-xs">
              {(
                [
                  { id: 'initiator', label: 'Initiator' },
                  { id: 'committee', label: 'Committee' },
                  { id: 'coordinator', label: 'Coordinator' },
                  { id: 'medical_officer', label: 'Medical officer' },
                ] as { id: SafetyRole; label: string }[]
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRole(r.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${activeRole === r.id ? 'bg-surface text-ink border border-line' : 'text-ink-muted hover:text-ink'
                    }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          ) : (
            <Badge tone="info">{roleLabelMap[activeRole]}</Badge>
          )}
        </div>
      </div>

      {activeView === 'dashboard' && (
        <SafetyDashboardTab
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={activeRole === 'initiator' ? [] : data.accidents}
          onNavigateSubmodule={(tab) => {
            if (tab === 'observations') setActiveView('observations');
            else if (tab === 'nearmiss') setActiveView('nearmiss');
            else if (tab === 'accidents' && activeRole !== 'initiator') setActiveView('accidents');
            else if (tab === 'timeline') setActiveView('timeline');
            else if (tab === 'risk-matrix') setActiveView('risk-matrix');
            else if (tab === 'dashboard') setActiveView('dashboard');
          }}
        />
      )}

      {activeView === 'governance' && (
        <SafetyGovernanceCenter
          safetyRole={activeRole}
          currentUsername={currentUsername}
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={data.accidents}
          policy={data.policy}
          notifications={data.notifications}
          auditLogs={data.auditLogs}
          onRefreshAll={data.fetchSafetySubmodules}
          onSubmitDraft={data.handleSubmitDraft}
          onDeleteDraft={data.handleDeleteDraft}
          onCastCommitteeDecision={data.handleCastCommitteeDecision}
          onUpdatePolicy={data.handleUpdatePolicy}
          onAssignReviewers={data.handleAssignReviewers}
          onRequestClarification={data.handleRequestClarification}
          onRespondClarification={data.handleRespondClarification}
          onReopenRecord={data.handleReopenRecord}
          onCloseRecord={data.handleCloseRecord}
          onMarkNotificationsRead={data.handleMarkNotificationsRead}
          onLoadAuditLogs={data.handleLoadAuditLogs}
          onRaiseAccident={activeRole === 'medical_officer' ? () => setActiveView('raise-accident') : undefined}
        />
      )}

      {activeView === 'observations' && (
        <SafetyObservationSubmodule
          observations={data.observations}
          onAddObservation={data.handleAddObservation}
          onUpdateObservation={data.handleUpdateObservation}
          isCoordinatorRole={activeRole === 'coordinator'}
          canRaise={activeRole === 'initiator' || activeRole === 'coordinator'}
          onNavigateRaise={() => setActiveView('raise-observation')}
        />
      )}

      {activeView === 'raise-observation' && (
        activeRole === 'initiator' || activeRole === 'coordinator' ? (
          <SafetyObservationForm
            onAddObservation={data.handleAddObservation}
            onCancel={() => setActiveView('observations')}
            onSuccess={() => setActiveView('observations')}
            isCoordinatorRole={activeRole === 'coordinator'}
          />
        ) : (
          <Banner tone="warn" title="Restricted action">
            Only Safety Initiators and the Safety Coordinator can raise new Safety Observations.
          </Banner>
        )
      )}

      {activeView === 'nearmiss' && (
        <NearMissSubmodule
          nearMisses={data.nearMisses}
          onAddNearMiss={data.handleAddNearMiss}
          onUpdateNearMiss={data.handleUpdateNearMiss}
          isCoordinatorRole={activeRole === 'coordinator'}
          canRaise={activeRole === 'initiator' || activeRole === 'coordinator'}
          onNavigateRaise={() => setActiveView('raise-nearmiss')}
        />
      )}

      {activeView === 'raise-nearmiss' && (
        activeRole === 'initiator' || activeRole === 'coordinator' ? (
          <NearMissForm
            onAddNearMiss={data.handleAddNearMiss}
            onCancel={() => setActiveView('nearmiss')}
            onSuccess={() => setActiveView('nearmiss')}
            isCoordinatorRole={activeRole === 'coordinator'}
          />
        ) : (
          <Banner tone="warn" title="Restricted action">
            Only Safety Initiators and the Safety Coordinator can log new Near Miss reports.
          </Banner>
        )
      )}

      {activeView === 'accidents' && (
        activeRole === 'initiator' ? (
          <Banner tone="warn" title="Confidential medical records restricted">
            Accident &amp; medical records have restricted visibility and are accessible only to the Medical Officer, Review Committee (safety-review fields only), and Safety Coordinator.
          </Banner>
        ) : (
          <AccidentSubmodule
            accidents={data.accidents}
            onAddAccident={data.handleAddAccident}
            onUpdateAccident={data.handleUpdateAccident}
            isCoordinatorRole={activeRole === 'coordinator'}
            isDoctorRole={activeRole === 'medical_officer'}
            onNavigateRaise={() => {
              if (activeRole === 'medical_officer') setActiveView('raise-accident');
            }}
          />
        )
      )}

      {activeView === 'raise-accident' && (
        activeRole === 'medical_officer' ? (
          <AccidentDoctorForm
            onAddAccident={data.handleAddAccident}
            onCancel={() => setActiveView('accidents')}
            onSuccess={() => setActiveView('accidents')}
          />
        ) : (
          <Banner tone="warn" title="Restricted to Medical Officer">
            <div className="space-y-3">
              <p>Only the Medical Officer (OHC) can create and submit Accident &amp; Medical reports.</p>
              <Button size="sm" variant="secondary" onClick={() => setActiveView(activeRole === 'initiator' ? 'dashboard' : 'accidents')}>
                Return to register
              </Button>
            </div>
          </Banner>
        )
      )}

      {activeView === 'presentation' && (
        <PresentationModeView
          moduleName="EHS SAFETY EXECUTIVE BOARD"
          moduleIcon={<ShieldAlert className="w-5 h-5 text-amber-500" />}
          slides={presentationSlides}
          onExit={() => setActiveView('dashboard')}
        />
      )}

      {activeView === 'timeline' && (
        <IncidentTimeline
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={activeRole === 'initiator' ? [] : data.accidents}
          incidents={incidents}
          isCoordinatorRole={activeRole === 'coordinator'}
        />
      )}

      {activeView === 'risk-matrix' && (
        <RiskAssessmentMatrix
          observations={data.observations}
          nearMisses={data.nearMisses}
          accidents={activeRole === 'initiator' ? [] : data.accidents}
          incidents={incidents}
          onUpdateObservation={data.handleUpdateObservation}
          onUpdateNearMiss={data.handleUpdateNearMiss}
          onUpdateAccident={data.handleUpdateAccident}
          onUpdateIncident={onUpdateIncident}
          isCoordinatorRole={activeRole === 'coordinator'}
        />
      )}
    </div>
  );
}
