import React, { useState, useMemo } from 'react';
import { RedFlag, RedFlagRole } from '../../types';
import { getUser } from '../../lib/auth';
import { RoleCategory, getUserRedFlagRole } from '../../lib/rbac';
import { useRedFlag } from './context/RedFlagContext';
import RedFlagActionModal from './components/RedFlagActionModal';
import RedFlagPrintSheet from './components/RedFlagPrintSheet';
import RedFlagSheetForm from './components/RedFlagSheetForm';
import RedFlagDashboard from './components/RedFlagDashboard';
import ErrorBoundary from './components/common/ErrorBoundary';
import RedFlagPresentationMode from './components/RedFlagPresentationMode';
import { RedFlagTrackerTab } from './components/RedFlagTrackerTab';
import { RedFlagSustenanceTab } from './components/RedFlagSustenanceTab';
import { Button, PageHeader } from '../../ui';
import {
  Plus,
  X,
  Download,
  LayoutDashboard,
  Tv,
  PlusCircle,
  ClipboardList,
  Calendar
} from 'lucide-react';

interface RedFlagSystemProps {
  redFlags: RedFlag[];
  onAddRedFlag: (data: Partial<RedFlag>) => void;
  onUpdateRedFlag: (id: string, data: Partial<RedFlag>) => void;
  onDeleteRedFlag?: (id: string) => void;
  onEscalateToPpsr?: (id: string) => Promise<void>;
  onConvertToKaizen?: (id: string) => Promise<void>;
  onLinkToFiveS?: (id: string) => Promise<void>;
  currentPersona: string;
  userRole?: RoleCategory;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  onNavigateToModule?: (moduleKey: string) => void;
  isSidebarHidden?: boolean;
  onToggleSidebar?: () => void;
}

export default function RedFlagSystem({
  redFlags,
  onAddRedFlag,
  onUpdateRedFlag,
  onDeleteRedFlag,
  onEscalateToPpsr,
  onConvertToKaizen,
  onLinkToFiveS,
  currentPersona,
  userRole,
  initialAction,
  onClearInitialAction,
  onNavigateToModule,
  isSidebarHidden,
  onToggleSidebar
}: RedFlagSystemProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'form' | 'tracker' | 'presentation' | 'other'>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Contained' | 'In-Progress' | 'Under-Sustenance' | 'Closed'>('All');
  const [targetDeptFilter, setTargetDeptFilter] = useState<string>('All');
  const [raisedByDeptFilter] = useState<string>('All');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [category5MFilter, setCategory5MFilter] = useState<string>('All');
  const [viewLayout, setViewLayout] = useState<'table' | 'cards'>('table');

  const { actions, showDevRoleSwitch, totalCount, currentPage, pageSize, setPage, currentUser } = useRedFlag();
  const authRedFlagRole = getUserRedFlagRole(getUser());
  const effectiveModuleRole = (
    (currentUser?.moduleRole && currentUser.moduleRole !== 'none' ? currentUser.moduleRole : null) ||
    userRole ||
    authRedFlagRole ||
    'none'
  );
  const isRedFlagCoordinator =
    effectiveModuleRole === 'coordinator' ||
    effectiveModuleRole === 'admin' ||
    effectiveModuleRole === 'superadmin';
  const canRaiseRedFlag = isRedFlagCoordinator || effectiveModuleRole === 'initiator';

  const mapModuleRoleToRedFlagRole = (r: string): RedFlagRole => {
    if (r === 'coordinator' || r === 'admin' || r === 'superadmin') return 'Plant Head';
    if (r === 'quality_reviewer') return 'Quality Custodian';
    if (r === 'action_owner') return 'Target Person';
    return 'Initiator';
  };

  const [currentRole, setCurrentRole] = useState<RedFlagRole>(() =>
    mapModuleRoleToRedFlagRole(effectiveModuleRole)
  );
  React.useEffect(() => {
    setCurrentRole(mapModuleRoleToRedFlagRole(effectiveModuleRole));
  }, [effectiveModuleRole]);

  const [presentingFlag, setPresentingFlag] = useState<RedFlag | null>(null);
  const [selectedFlagForAction, setSelectedFlagForAction] = useState<RedFlag | null>(null);
  const activeModalFlag = useMemo(() => {
    if (!selectedFlagForAction) return null;
    return redFlags.find(r => r.id === selectedFlagForAction.id) || selectedFlagForAction;
  }, [selectedFlagForAction, redFlags]);
  const [flagToPrint, setFlagToPrint] = useState<RedFlag | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [formWorkflowStage, setFormWorkflowStage] = useState<'initiator' | 'containment' | 'rootcause' | 'quality'>(() => {
    if (effectiveModuleRole === 'action_owner') return 'containment';
    if (effectiveModuleRole === 'quality_reviewer') return 'quality';
    return 'initiator';
  });
  const [formSelectedFlagId, setFormSelectedFlagId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialAction === 'dashboard') {
      setActiveTab('dashboard');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'form' || initialAction === 'raise-modal' || initialAction === 'new') {
      if (canRaiseRedFlag) {
        setFormWorkflowStage('initiator');
        setActiveTab('form');
      } else {
        setActiveTab('tracker');
      }
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'tracker' || initialAction === 'filter-all') {
      setActiveTab('tracker');
      setStatusFilter('All');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'filter-open') {
      setActiveTab('tracker');
      setStatusFilter('Open');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'presentation') {
      setActiveTab('presentation');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'filter-sustenance' || initialAction === 'sustenance' || initialAction === 'other') {
      setActiveTab('other');
      if (onClearInitialAction) onClearInitialAction();
    }
  }, [initialAction]);

  const exportToCSV = async () => {
    try {
      await actions.downloadCsv({
        search: searchTerm,
        status: statusFilter !== 'All' ? statusFilter : '',
        severity: severityFilter !== 'All' ? severityFilter : '',
        category_5m: category5MFilter !== 'All' ? category5MFilter : '',
        target_dept: targetDeptFilter !== 'All' ? targetDeptFilter : '',
        originating_dept: raisedByDeptFilter !== 'All' ? raisedByDeptFilter : ''
      });
    } catch (err: any) {
      console.error('CSV export failed:', err);
      alert(`Export failed: ${err.message || 'Server error'}`);
    }
  };

  const filteredFlags = redFlags.filter(rf => {
    const matchesSearch =
      !searchTerm ||
      rf.redFlagNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rf.redFlagDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (rf.raisedBy && rf.raisedBy.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (rf.targetPerson && rf.targetPerson.toLowerCase().includes(searchTerm.toLowerCase())) ||
      rf.lineAreaName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rf.stationName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'All' ? true :
      statusFilter === 'Under-Sustenance' ? (rf.status === 'Under-Sustenance' || (rf.sustenanceStartDate && !rf.sustenanceAchieved)) :
      rf.status === statusFilter;

    const matchesSeverity = severityFilter === 'All' ? true : (rf.severity === severityFilter);
    const matches5M = category5MFilter === 'All' ? true : (rf.category5M === category5MFilter);
    const matchesTargetDept = targetDeptFilter === 'All' ? true : (rf.targetDepartment === targetDeptFilter || rf.responsibleDepartment === targetDeptFilter);
    const matchesRaisedDept = raisedByDeptFilter === 'All' ? true : (rf.raisedByDepartment === raisedByDeptFilter);

    return matchesSearch && matchesStatus && matchesSeverity && matches5M && matchesTargetDept && matchesRaisedDept;
  });

  const safeFlags = Array.isArray(redFlags) ? redFlags.filter(r => r && typeof r === 'object' && r.id) : [];
  const totalFlags = safeFlags.length;
  const openCount = safeFlags.filter(r => r.status === 'Open').length;
  const containedCount = safeFlags.filter(r => r.status === 'Contained').length;
  const underSustenanceCount = safeFlags.filter(r => r.status === 'Under-Sustenance' || (r.sustenanceStartDate && !r.sustenanceAchieved)).length;
  const closedCount = safeFlags.filter(r => r.status === 'Closed' && r.sustenanceAchieved).length;

  return (
    <div className="space-y-6 font-sans text-slate-900 animate-fade-in px-4 sm:px-6 lg:px-8 py-5 sm:py-6 bg-slate-50/50 min-h-screen">
      <PageHeader
        title="Red Flag Incident Tracker"
        actions={
          <>
            {showDevRoleSwitch && (
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value as RedFlagRole)}
                className="h-[var(--control-h)] rounded-md border border-control bg-surface px-2.5 text-xs font-medium text-ink cursor-pointer"
                title="Switch active role preview in Dev mode"
              >
                <option value="Initiator">Initiator (Stage 1 Raising)</option>
                <option value="Target Person">Action Owner (Stage 2 &amp; 3)</option>
                <option value="Quality Custodian">Quality Reviewer (Stage 4 &amp; 3M)</option>
                <option value="Plant Head">Red Flag Coordinator (Full Access)</option>
              </select>
            )}
            <Button variant="secondary" size="sm" icon={Download} onClick={exportToCSV}>
              Export CSV
            </Button>
            {canRaiseRedFlag && (
              <Button
                variant="danger"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setFormWorkflowStage('initiator');
                  setActiveTab('form');
                }}
              >
                Raise stage 1 red flag
              </Button>
            )}
          </>
        }
      />

      <div className="flex items-center gap-1 border-b border-slate-200 pt-1 overflow-x-auto scrollbar-none bg-white px-3 rounded-lg shadow-2xs">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-700 bg-indigo-50/40' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5 text-indigo-500" />
          <span>1. Dashboard (Matrix)</span>
        </button>

        <button
          onClick={() => {
            setFormWorkflowStage(
              canRaiseRedFlag ? 'initiator' : effectiveModuleRole === 'quality_reviewer' ? 'quality' : 'containment'
            );
            setActiveTab('form');
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'form' ? 'border-rose-600 text-rose-700 bg-rose-50/40' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <PlusCircle className="w-3.5 h-3.5 text-rose-500" />
          <span>2. 4-Stage Workflow Forms</span>
        </button>

        <button
          onClick={() => setActiveTab('tracker')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'tracker' ? 'border-slate-900 text-slate-900 bg-slate-50' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5 text-slate-600" />
          <span>3. Master Tracker ({filteredFlags.length})</span>
        </button>

        <button
          onClick={() => {
            if (!presentingFlag && redFlags.length > 0) setPresentingFlag(redFlags[0]);
            setActiveTab('presentation');
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'presentation' ? 'border-indigo-600 text-indigo-700 bg-indigo-50/40' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Tv className="w-3.5 h-3.5 text-indigo-500" />
          <span>4. Presentation Mode (4 Stages)</span>
        </button>

        <button
          onClick={() => setActiveTab('other')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'other' ? 'border-emerald-600 text-emerald-700 bg-emerald-50/40' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-emerald-500" />
          <span>5. More / Sustenance &amp; Print</span>
          {underSustenanceCount > 0 && (
            <span className="text-xs font-mono font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded ml-1">
              {underSustenanceCount} Open
            </span>
          )}
        </button>
      </div>

      {activeTab === 'dashboard' && (
        <ErrorBoundary fallbackTitle="Red Flag Dashboard View">
          <RedFlagDashboard
            redFlags={redFlags}
            onSelectRedFlag={(rf) => setSelectedFlagForAction(rf)}
            onNavigateToTab={(tab) => {
              if (tab === 'form') setActiveTab('form');
              else if (tab === 'sustenance') setActiveTab('other');
              else if (tab === 'tracker') setActiveTab('tracker');
            }}
            onOpenWorkflowStage={(rf, stage) => {
              if (rf) setFormSelectedFlagId(rf.id);
              if (stage === 'initiator') setFormWorkflowStage('initiator');
              else if (stage === 'target') setFormWorkflowStage('containment');
              else setFormWorkflowStage('quality');
              setActiveTab('form');
            }}
          />
        </ErrorBoundary>
      )}

      {activeTab === 'form' && (
        <RedFlagSheetForm
          redFlags={redFlags}
          onAddRedFlag={(rfData) => {
            onAddRedFlag(rfData);
            setActiveTab('tracker');
          }}
          onUpdateRedFlag={onUpdateRedFlag}
          onCancel={() => setActiveTab('tracker')}
          onNavigateToTracker={() => setActiveTab('tracker')}
          initialWorkflowStage={formWorkflowStage}
          initialSelectedFlagId={formSelectedFlagId}
          currentRole={currentRole}
          onRoleChange={setCurrentRole}
        />
      )}

      {(activeTab === 'presentation' || presentingFlag) && (
        <RedFlagPresentationMode
          flag={presentingFlag || filteredFlags[0] || redFlags[0]}
          flagsList={redFlags}
          onSelectFlag={(flag) => setPresentingFlag(flag)}
          onUpdateFlag={(id, updates) => {
            onUpdateRedFlag(id, updates);
            if (presentingFlag && presentingFlag.id === id) {
              setPresentingFlag(prev => prev ? { ...prev, ...updates } : null);
            }
          }}
          onClose={() => {
            setPresentingFlag(null);
            if (activeTab === 'presentation') setActiveTab('tracker');
          }}
          currentRole={currentRole}
          onRoleChange={setCurrentRole}
          isSidebarHidden={isSidebarHidden}
          onToggleSidebar={onToggleSidebar}
        />
      )}

      {activeTab === 'other' && (
        <RedFlagSustenanceTab
          redFlags={redFlags}
          onSelectForAction={(rf) => setSelectedFlagForAction(rf)}
          onPrintFlag={(rf) => setFlagToPrint(rf)}
        />
      )}

      {activeTab === 'tracker' && (
        <RedFlagTrackerTab
          redFlags={redFlags}
          filteredFlags={filteredFlags}
          totalFlags={totalFlags}
          openCount={openCount}
          containedCount={containedCount}
          underSustenanceCount={underSustenanceCount}
          closedCount={closedCount}
          totalCount={totalCount}
          currentPage={currentPage}
          pageSize={pageSize}
          setPage={setPage}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          targetDeptFilter={targetDeptFilter}
          setTargetDeptFilter={setTargetDeptFilter}
          category5MFilter={category5MFilter}
          setCategory5MFilter={setCategory5MFilter}
          severityFilter={severityFilter}
          setSeverityFilter={setSeverityFilter}
          viewLayout={viewLayout}
          setViewLayout={setViewLayout}
          onPreviewPhoto={setPreviewPhoto}
          onOpenFormStage={(id, stage) => {
            setFormSelectedFlagId(id);
            setFormWorkflowStage(stage);
            setActiveTab('form');
          }}
          onPresentFlag={(rf) => {
            setPresentingFlag(rf);
            setActiveTab('presentation');
          }}
          onSelectFlagForAction={(rf) => setSelectedFlagForAction(rf)}
          onPrintFlag={(rf) => setFlagToPrint(rf)}
          onDeleteFlag={async (rf) => {
            const reason = window.prompt(`Please provide a reason for soft-deleting Red Flag ${rf.redFlagNo}:`);
            if (!reason || !reason.trim()) return;
            try {
              await actions.deleteRedFlag(rf.id, reason.trim());
              if (onDeleteRedFlag) onDeleteRedFlag(rf.id);
            } catch (err: any) {
              console.error('Delete failed:', err);
              alert(err.message || 'Failed to delete Red Flag.');
            }
          }}
        />
      )}

      {activeModalFlag && (
        <RedFlagActionModal
          redFlag={activeModalFlag}
          onClose={() => setSelectedFlagForAction(null)}
          onUpdate={(id, data) => {
            onUpdateRedFlag(id, data);
            setSelectedFlagForAction(prev => prev ? ({ ...prev, ...data }) : null);
          }}
          onEscalateToPpsr={onEscalateToPpsr || (async () => {})}
          onConvertToKaizen={onConvertToKaizen || (async () => {})}
          onLinkToFiveS={onLinkToFiveS || (async () => {})}
          onOpenPrintSheet={(flag) => setFlagToPrint(flag)}
          currentPersona={currentPersona}
          onNavigateToModule={onNavigateToModule}
          currentRole={currentRole}
          onRoleChange={setCurrentRole}
          onOpenPresentation={(flag) => {
            setPresentingFlag(flag);
            setActiveTab('presentation');
            setSelectedFlagForAction(null);
          }}
        />
      )}

      {flagToPrint && (
        <RedFlagPrintSheet redFlag={flagToPrint} onClose={() => setFlagToPrint(null)} />
      )}

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 cursor-pointer"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-w-2xl max-h-[90vh] bg-white rounded-lg p-2 overflow-hidden shadow-2xl">
            <img
              crossOrigin="anonymous"
              src={previewPhoto}
              alt="Evidence zoom"
              className="max-h-[80vh] w-auto mx-auto object-contain rounded"
            />
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-3 right-3 bg-slate-900/80 text-white rounded-full p-1.5 hover:bg-black"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
