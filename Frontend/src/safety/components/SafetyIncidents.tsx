import React, { useState, useEffect, useMemo } from 'react';
import { authFetch } from '../../lib/auth';
import {
  AccidentReport,
  NearMissReport,
  SafetyAuditLog,
  SafetyCommitteePolicy,
  SafetyIncident,
  SafetyNotification,
  SafetyObservation,
  SafetyReviewDecision,
  SafetyRole,
  UserPersona,
} from '../types';
import { 
  ShieldAlert, 
  Plus, 
  CheckCircle, 
  Clock, 
  X, 
  AlertTriangle, 
  User, 
  Calendar, 
  FileText,
  BarChart3,
  Tv,
  PlusCircle,
  ClipboardList,
  Layers,
  Download,
  Filter,
  Activity,
  HardHat,
  Flame,
  CheckSquare,
  Eye,
  Stethoscope,
  ShieldCheck,
  Building,
  UserCheck,
  ChevronLeft,
  Target,
  Lock
} from 'lucide-react';
import PresentationModeView, { SlideItem } from './common/PresentationModeView';
import { Badge, Banner, Button, PageHeader } from '../../ui';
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
  onAddIncident,
  onUpdateIncident,
  initialAction,
  onClearInitialAction,
  isSidebarHidden,
  onToggleSidebar,
  persona = 'coordinator',
  setPersona,
  safetyRole = 'coordinator',
  isSuperadmin = false,
  currentUsername = '',
  isModuleCoordinator = false,
  activeView: propActiveView,
  setActiveView: propSetActiveView
}: SafetyIncidentsProps) {
  const [internalActiveView, setInternalActiveView] = useState<SafetyViewType>('dashboard');
  const activeView = propActiveView !== undefined ? propActiveView : internalActiveView;
  const setActiveView = propSetActiveView || setInternalActiveView;
  const [observations, setObservations] = useState<SafetyObservation[]>([]);
  const [nearMisses, setNearMisses] = useState<NearMissReport[]>([]);
  const [accidents, setAccidents] = useState<AccidentReport[]>([]);
  const [policy, setPolicy] = useState<SafetyCommitteePolicy>({
    quorumCount: 2,
    approvalRule: 'majority',
    decisionVisibility: 'after_vote',
    eligibleReviewers: [],
  });
  const [notifications, setNotifications] = useState<SafetyNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<SafetyAuditLog[]>([]);
  const [isLoadingSubmodules, setIsLoadingSubmodules] = useState(true);

  const normalizeToSafetyRole = (val?: string): SafetyRole => {
    if (val === 'initiator' || val === 'operator') return 'initiator';
    if (val === 'committee') return 'committee';
    if (val === 'medical_officer' || val === 'doctor') return 'medical_officer';
    return 'coordinator';
  };

  const [activeRole, setActiveRole] = useState<SafetyRole>(() =>
    normalizeToSafetyRole(safetyRole || persona)
  );

  useEffect(() => {
    const mapped = normalizeToSafetyRole(safetyRole || persona);
    setActiveRole(mapped);
  }, [safetyRole, persona, isModuleCoordinator]);

  const handleSelectRole = (role: SafetyRole) => {
    if (!isSuperadmin) return;
    setActiveRole(role);
    if (setPersona) {
      setPersona(role);
    }
    if (role !== 'medical_officer' && activeView === 'raise-accident') {
      setActiveView('accidents');
    }
    if (role === 'initiator' && activeView === 'accidents') {
      setActiveView('dashboard');
    }
  };

  const safetyHeaders = (extra?: Record<string, string>) => ({
    'X-Persona-Role': activeRole,
    ...(currentUsername ? { 'X-Actor-Username': currentUsername } : {}),
    ...(extra || {}),
  });

  // Fetch Submodules Data & Governance Metadata
  const fetchSafetySubmodules = async () => {
    try {
      setIsLoadingSubmodules(true);
      const [resObs, resNm, resAcc, resPol, resNotif] = await Promise.all([
        authFetch('/api/safety/observations', { headers: safetyHeaders() }),
        authFetch('/api/safety/nearmiss', { headers: safetyHeaders() }),
        activeRole === 'initiator'
          ? Promise.resolve(null)
          : authFetch('/api/safety/accidents', { headers: safetyHeaders() }),
        authFetch('/api/safety/committee-policy', { headers: safetyHeaders() }),
        authFetch('/api/safety/notifications', { headers: safetyHeaders() }),
      ]);

      if (resObs.ok) {
        const dataObs = await resObs.json();
        if (dataObs.success) setObservations(dataObs.data || []);
      }

      if (resNm.ok) {
        const dataNm = await resNm.json();
        if (dataNm.success) setNearMisses(dataNm.data || []);
      }

      if (resAcc && resAcc.ok) {
        const dataAcc = await resAcc.json();
        if (dataAcc.success) setAccidents(dataAcc.data || []);
      } else {
        setAccidents([]);
      }

      if (resPol.ok) {
        const dataPol = await resPol.json();
        if (dataPol.success && dataPol.data) setPolicy(dataPol.data);
      }

      if (resNotif.ok) {
        const dataNotif = await resNotif.json();
        if (dataNotif.success) setNotifications(dataNotif.data || []);
      }
    } catch (err) {
      console.error('Error fetching safety submodules:', err);
    } finally {
      setIsLoadingSubmodules(false);
    }
  };

  useEffect(() => {
    fetchSafetySubmodules();
  }, [activeRole]);

  // Handle Initial Quick Actions from Left Sidebar Submenu
  useEffect(() => {
    if (!initialAction) return;

    if (initialAction === 'dashboard') {
      setActiveView('dashboard');
    } else if (initialAction === 'governance') {
      setActiveView('governance');
    } else if (initialAction === 'observations' || initialAction === 'report-hazard') {
      setActiveView('observations');
    } else if (initialAction === 'raise-observation') {
      setActiveView('raise-observation');
    } else if (initialAction === 'nearmiss') {
      setActiveView('nearmiss');
    } else if (initialAction === 'raise-nearmiss') {
      setActiveView('raise-nearmiss');
    } else if (initialAction === 'accidents' || initialAction === 'investigation') {
      setActiveView(activeRole === 'initiator' ? 'dashboard' : 'accidents');
    } else if (initialAction === 'raise-accident') {
      if (activeRole === 'medical_officer') {
        setActiveView('raise-accident');
      } else {
        setActiveView(activeRole === 'initiator' ? 'dashboard' : 'accidents');
      }
    } else if (initialAction === 'presentation') {
      setActiveView('presentation');
    } else if (initialAction === 'timeline' || initialAction === 'incident-timeline') {
      setActiveView('timeline');
    } else if (initialAction === 'risk-matrix') {
      setActiveView('risk-matrix');
    }

    if (onClearInitialAction) onClearInitialAction();
  }, [initialAction, onClearInitialAction]);

  // Submodule 1 Handlers (Safety Observations)
  const handleAddObservation = async (data: Partial<SafetyObservation>) => {
    const res = await authFetch('/api/safety/observations', {
      method: 'POST',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to create safety observation (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setObservations(prev => [result.data, ...prev]);
      setActiveView(data.reviewStatus === 'Draft' ? 'governance' : 'observations');
    }
  };

  const handleUpdateObservation = async (id: string, data: Partial<SafetyObservation>) => {
    const res = await authFetch(`/api/safety/observations/${id}`, {
      method: 'PUT',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to update safety observation (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setObservations(prev => prev.map(o => o.id === id ? result.data : o));
    }
  };

  // Submodule 2 Handlers (Near Miss)
  const handleAddNearMiss = async (data: Partial<NearMissReport>) => {
    const res = await authFetch('/api/safety/nearmiss', {
      method: 'POST',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to log near-miss incident (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setNearMisses(prev => [result.data, ...prev]);
      setActiveView(data.reviewStatus === 'Draft' ? 'governance' : 'nearmiss');
    }
  };

  const handleUpdateNearMiss = async (id: string, data: Partial<NearMissReport>) => {
    const res = await authFetch(`/api/safety/nearmiss/${id}`, {
      method: 'PUT',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to update near-miss incident (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setNearMisses(prev => prev.map(nm => nm.id === id ? result.data : nm));
    }
  };

  // Submodule 3 Handlers (Accident Reports)
  const handleAddAccident = async (data: Partial<AccidentReport>) => {
    const res = await authFetch('/api/safety/accidents', {
      method: 'POST',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to record accident report (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setAccidents(prev => [result.data, ...prev]);
      setActiveView('accidents');
    }
  };

  const handleUpdateAccident = async (id: string, data: Partial<AccidentReport>) => {
    const res = await authFetch(`/api/safety/accidents/${id}`, {
      method: 'PUT',
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Failed to update accident report (status: ${res.status})`);
    }
    const result = await res.json();
    if (result.success) {
      setAccidents(prev => prev.map(a => a.id === id ? result.data : a));
    }
  };

  // Governance, Committee & Workflow Handlers
  const postGovernanceJson = async (url: string, method: 'POST' | 'PUT', body: Record<string, any>) => {
    const res = await authFetch(url, {
      method,
      headers: safetyHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || `Request failed (${res.status})`);
    }
    return json;
  };

  const handleSubmitDraft = async (kind: 'observation' | 'nearmiss', id: string) => {
    const url = kind === 'observation' ? `/api/safety/observations/${id}` : `/api/safety/nearmiss/${id}`;
    await postGovernanceJson(url, 'PUT', { submit: true });
    await fetchSafetySubmodules();
  };

  const handleDeleteDraft = async (kind: 'observation' | 'nearmiss', id: string) => {
    const url = kind === 'observation' ? `/api/safety/observations/${id}` : `/api/safety/nearmiss/${id}`;
    const res = await authFetch(url, { method: 'DELETE', headers: safetyHeaders() });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error || 'Could not delete draft');
    }
    await fetchSafetySubmodules();
  };

  const handleCastCommitteeDecision = async (payload: {
    recordType: 'observation' | 'nearmiss' | 'accident';
    recordId: string;
    decision: SafetyReviewDecision;
    remarks: string;
  }) => {
    await postGovernanceJson('/api/safety/reviews', 'POST', payload);
    await fetchSafetySubmodules();
  };

  const handleUpdatePolicy = async (payload: Partial<SafetyCommitteePolicy>) => {
    const res = await postGovernanceJson('/api/safety/committee-policy', 'PUT', payload);
    if (res.data) setPolicy(res.data);
    await fetchSafetySubmodules();
  };

  const handleAssignReviewers = async (
    kind: 'observation' | 'nearmiss' | 'accident',
    id: string,
    reviewers: { username: string; name?: string }[]
  ) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/assign-reviewers`, 'POST', { reviewers });
    await fetchSafetySubmodules();
  };

  const handleRequestClarification = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, note: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/clarification`, 'POST', { action: 'request', note });
    await fetchSafetySubmodules();
  };

  const handleRespondClarification = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, response: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/clarification`, 'POST', { action: 'respond', response });
    await fetchSafetySubmodules();
  };

  const handleReopenRecord = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, reason: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/reopen`, 'POST', { reason });
    await fetchSafetySubmodules();
  };

  const handleCloseRecord = async (kind: 'observation' | 'nearmiss' | 'accident', id: string, overrideReason?: string) => {
    await postGovernanceJson(`/api/safety/${kind}/${id}/close`, 'POST', { overrideReason: overrideReason || '' });
    await fetchSafetySubmodules();
  };

  const handleMarkNotificationsRead = async (id?: string) => {
    await postGovernanceJson('/api/safety/notifications', 'POST', id ? { id } : { markAll: true });
    setNotifications((prev) => prev.map((n) => (!id || n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleLoadAuditLogs = async () => {
    const res = await authFetch('/api/safety/audit-logs', { headers: safetyHeaders() });
    if (res.ok) {
      const json = await res.json();
      if (json.success) setAuditLogs(json.data || []);
    }
  };

  // Presentation Slides
  const presentationSlides: SlideItem[] = useMemo(() => [
    {
      id: 'safety-slide-kpi',
      title: 'EHS Safety & Zero Harm Live Scorecard',
      subtitle: 'Heinrich Pyramid & Integrated Proactive Stewardship',
      badge: 'Zero Harm',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-emerald-900/50 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest block">Safe Days Streak</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-emerald-400 mt-2 block">294</span>
              <span className="text-xs text-emerald-500 mt-2 block">Zero Lost-Time Incidents</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest block">Safety Observations</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-white mt-2 block">{observations.length}</span>
              <span className="text-xs text-slate-500 mt-2 block">Stage 1 &amp; 2 Register</span>
            </div>
            <div className="bg-slate-900 border border-orange-900/50 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-orange-400 uppercase tracking-widest block">Near Misses Mitigated</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-orange-400 mt-2 block">{nearMisses.length}</span>
              <span className="text-xs text-orange-300/80 mt-2 block">Investigation &amp; CAPA</span>
            </div>
            <div className="bg-slate-900 border border-rose-900/50 rounded-2xl p-6 text-center">
              <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-widest block">Accident 5-Why Audits</span>
              <span className="text-4xl md:text-5xl font-black font-mono text-rose-400 mt-2 block">{accidents.length}</span>
              <span className="text-xs text-rose-300/80 mt-2 block">Doctor &amp; EHS Verified</span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-start space-x-4">
            <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl shrink-0">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-wider">
                EHS 3-Submodule Integration Complete
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                1) Safety Observations (Initiator raises till Before Condition → Safety Coordinator assigns Category A/B/C and 5-Why CAPA).<br/>
                2) Near-Miss Incident Register (Initiator logs incident → Coordinator completes Cause Investigation* and Corrective Actions).<br/>
                3) KSPG/EHS Accident Reports (Raised by Doctor/Medical Officer → Coordinator performs 5-Why Root Cause Analysis in 'Describe Causes').
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'safety-slide-obs',
      title: 'Safety Observations (Attachment 1 Workflow)',
      subtitle: 'Employee Hazard Identification & Coordinator 5-Why Resolution',
      badge: 'Submodule 1',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {observations.slice(0, 4).map(obs => (
              <div key={obs.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-amber-400 font-bold">#{obs.srNo} · {obs.date} · Shift {obs.shift}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                    obs.category === 'A' ? 'bg-red-500/20 text-red-400' :
                    obs.category === 'B' ? 'bg-amber-500/20 text-amber-400' :
                    obs.category === 'C' ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-300'
                  }`}>
                    {obs.category ? `Cat ${obs.category}` : 'Pending Cat'}
                  </span>
                </div>
                <div className="text-xs text-white font-medium">{obs.beforeCondition}</div>
                <div className="text-xs text-slate-400 font-mono">Station: {obs.station} | Minifactory: {obs.minifactory}</div>
                {obs.pca && (
                  <div className="text-xs text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-900/50">
                    <strong>PCA:</strong> {obs.pca}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      id: 'safety-slide-nm',
      title: 'Near-Miss Incidents (Attachment 2 Workflow)',
      subtitle: 'Root Cause Investigations & Horizontal Deployment Across Lines',
      badge: 'Submodule 2',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {nearMisses.slice(0, 4).map(nm => (
              <div key={nm.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-orange-400 font-bold">#{nm.srNo} · {nm.incidentDate} {nm.incidentTime}</span>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-500/20 text-orange-400 uppercase">
                    Type: {nm.incidentType}
                  </span>
                </div>
                <div className="text-xs text-white font-medium">{nm.briefDescription}</div>
                <div className="text-xs text-slate-400 font-mono">Location: {nm.exactLocation} | Dept: {nm.deptPlant}</div>
                {nm.correctiveActionRecommended && (
                  <div className="text-xs text-emerald-400 bg-emerald-950/40 p-2 rounded border border-emerald-900/50">
                    <strong>Action:</strong> {nm.correctiveActionRecommended}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      id: 'safety-slide-acc',
      title: 'KSPG / EHS Accident 5-Why Reports (Attachment 3)',
      subtitle: 'Doctor Medical Assessment + Safety Coordinator Root Cause Breakdown',
      badge: 'Submodule 3',
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accidents.slice(0, 4).map(acc => (
              <div key={acc.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-rose-400 font-bold">{acc.recordNo} · {acc.department}</span>
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-500/20 text-rose-400">
                    {acc.mandaysLost} Mandays Lost
                  </span>
                </div>
                <div className="text-xs text-white font-medium">{acc.briefDescription}</div>
                <div className="text-xs text-slate-400 font-mono">
                  Injured: {acc.nameOfInjured} ({acc.ticketNo}) | Doctor: {acc.medicalOfficerName}
                </div>
                {acc.rootCauseDescription && (
                  <div className="text-xs text-amber-300 bg-amber-950/40 p-2 rounded border border-amber-900/50">
                    <strong>5-Why Cause:</strong> {acc.rootCauseDescription}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )
    }
  ], [observations, nearMisses, accidents]);

  // Determine current active sub-header title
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

  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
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
        description="Safety observations, near-miss reports, accident records, and 5x5 risk matrix."
      />
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-amber-500/10 text-amber-600 rounded-xl">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-500 font-mono uppercase tracking-wider">
              {currentViewTitle.badge}
            </span>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              {currentViewTitle.title}
            </h1>
          </div>
        </div>

        {/* Action Controls & Role Context */}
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
                  className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                    activeRole === r.id ? 'bg-surface text-ink border border-line' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          ) : (
            <Badge tone="brand">{roleLabelMap[activeRole]}</Badge>
          )}
        </div>
      </div>

      {/* VIEW 1: DASHBOARD */}
      {activeView === 'dashboard' && (
        <SafetyDashboardTab
          observations={observations}
          nearMisses={nearMisses}
          accidents={activeRole === 'initiator' ? [] : accidents}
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

      {/* VIEW 1B: GOVERNANCE, REVIEW QUEUE, DRAFTS & AUDIT TRAIL */}
      {activeView === 'governance' && (
        <SafetyGovernanceCenter
          safetyRole={activeRole}
          currentUsername={currentUsername}
          observations={observations}
          nearMisses={nearMisses}
          accidents={accidents}
          policy={policy}
          notifications={notifications}
          auditLogs={auditLogs}
          onRefreshAll={fetchSafetySubmodules}
          onSubmitDraft={handleSubmitDraft}
          onDeleteDraft={handleDeleteDraft}
          onCastCommitteeDecision={handleCastCommitteeDecision}
          onUpdatePolicy={handleUpdatePolicy}
          onAssignReviewers={handleAssignReviewers}
          onRequestClarification={handleRequestClarification}
          onRespondClarification={handleRespondClarification}
          onReopenRecord={handleReopenRecord}
          onCloseRecord={handleCloseRecord}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          onLoadAuditLogs={handleLoadAuditLogs}
          onRaiseAccident={activeRole === 'medical_officer' ? () => setActiveView('raise-accident') : undefined}
        />
      )}

      {/* VIEW 2: SUBMODULE 1 - SAFETY OBSERVATIONS REGISTER */}
      {activeView === 'observations' && (
        <SafetyObservationSubmodule
          observations={observations}
          onAddObservation={handleAddObservation}
          onUpdateObservation={handleUpdateObservation}
          isCoordinatorRole={activeRole === 'coordinator'}
          canRaise={activeRole === 'initiator' || activeRole === 'coordinator'}
          onNavigateRaise={() => setActiveView('raise-observation')}
        />
      )}

      {/* VIEW 3: SUBMODULE 1 - RAISE SAFETY OBSERVATION FORM */}
      {activeView === 'raise-observation' && (
        activeRole === 'initiator' || activeRole === 'coordinator' ? (
          <SafetyObservationForm
            onAddObservation={handleAddObservation}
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

      {/* VIEW 4: SUBMODULE 2 - NEAR MISS REGISTER */}
      {activeView === 'nearmiss' && (
        <NearMissSubmodule
          nearMisses={nearMisses}
          onAddNearMiss={handleAddNearMiss}
          onUpdateNearMiss={handleUpdateNearMiss}
          isCoordinatorRole={activeRole === 'coordinator'}
          canRaise={activeRole === 'initiator' || activeRole === 'coordinator'}
          onNavigateRaise={() => setActiveView('raise-nearmiss')}
        />
      )}

      {/* VIEW 5: SUBMODULE 2 - RAISE NEAR MISS FORM */}
      {activeView === 'raise-nearmiss' && (
        activeRole === 'initiator' || activeRole === 'coordinator' ? (
          <NearMissForm
            onAddNearMiss={handleAddNearMiss}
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

      {/* VIEW 6: SUBMODULE 3 - ACCIDENT REPORTS REGISTER */}
      {activeView === 'accidents' && (
        activeRole === 'initiator' ? (
          <Banner tone="warn" title="Confidential medical records restricted">
            Accident &amp; medical records have restricted visibility and are accessible only to the Medical Officer, Review Committee (safety-review fields only), and Safety Coordinator.
          </Banner>
        ) : (
          <AccidentSubmodule
            accidents={accidents}
            onAddAccident={handleAddAccident}
            onUpdateAccident={handleUpdateAccident}
            isCoordinatorRole={activeRole === 'coordinator'}
            isDoctorRole={activeRole === 'medical_officer'}
            onNavigateRaise={() => {
              if (activeRole === 'medical_officer') {
                setActiveView('raise-accident');
              }
            }}
          />
        )
      )}

      {/* VIEW 7: SUBMODULE 3 - RAISE DOCTOR-ONLY ACCIDENT REPORT FORM */}
      {activeView === 'raise-accident' && (
        activeRole === 'medical_officer' ? (
          <AccidentDoctorForm
            onAddAccident={handleAddAccident}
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

      {/* VIEW 8: PRESENTATION MODE */}
      {activeView === 'presentation' && (
        <PresentationModeView
          moduleName="EHS SAFETY EXECUTIVE BOARD"
          moduleIcon={<ShieldAlert className="w-5 h-5 text-amber-500" />}
          slides={presentationSlides}
          onExit={() => setActiveView('dashboard')}
        />
      )}

      {/* VIEW 9: INCIDENT PROGRESSION TIMELINE */}
      {activeView === 'timeline' && (
        <IncidentTimeline
          observations={observations}
          nearMisses={nearMisses}
          accidents={activeRole === 'initiator' ? [] : accidents}
          incidents={incidents}
          isCoordinatorRole={activeRole === 'coordinator'}
        />
      )}

      {/* VIEW 10: INTERACTIVE RISK ASSESSMENT MATRIX */}
      {activeView === 'risk-matrix' && (
        <RiskAssessmentMatrix
          observations={observations}
          nearMisses={nearMisses}
          accidents={activeRole === 'initiator' ? [] : accidents}
          incidents={incidents}
          onUpdateObservation={handleUpdateObservation}
          onUpdateNearMiss={handleUpdateNearMiss}
          onUpdateAccident={handleUpdateAccident}
          onUpdateIncident={onUpdateIncident}
          isCoordinatorRole={activeRole === 'coordinator'}
        />
      )}
    </div>
  );
}
