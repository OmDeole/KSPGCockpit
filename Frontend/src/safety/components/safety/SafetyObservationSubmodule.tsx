import React, { useState, useMemo } from 'react';
import { SafetyObservation } from '../../types';
import { Plus, Search, Download, Printer, Eye, Edit3 } from 'lucide-react';
import {
  SafetyObservationRaiseDialog,
  SafetyObservationCoordinatorDialog,
  SafetyObservationDetailDialog,
} from './SafetyObservationDialogs';

interface SafetyObservationSubmoduleProps {
  observations: SafetyObservation[];
  onAddObservation: (data: Partial<SafetyObservation>) => Promise<void>;
  onUpdateObservation: (id: string, data: Partial<SafetyObservation>) => Promise<void>;
  isCoordinatorRole?: boolean;
  canRaise?: boolean;
  onNavigateRaise?: () => void;
}

export default function SafetyObservationSubmodule({
  observations,
  onAddObservation,
  onUpdateObservation,
  isCoordinatorRole = true,
  canRaise = true,
  onNavigateRaise,
}: SafetyObservationSubmoduleProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'A' | 'B' | 'C' | 'Uncategorized'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'In-Progress' | 'Closed' | 'PendingCoordinator'>('All');
  const [shiftFilter, setShiftFilter] = useState<string>('All');

  const [isRaiseModalOpen, setIsRaiseModalOpen] = useState(false);
  const [coordinatorModalItem, setCoordinatorModalItem] = useState<SafetyObservation | null>(null);
  const [viewDetailItem, setViewDetailItem] = useState<SafetyObservation | null>(null);

  const handleOpenCoordinatorModal = (obs: SafetyObservation) => {
    setCoordinatorModalItem(obs);
  };

  // Filter observations
  const filteredObservations = useMemo(() => {
    return observations.filter(item => {
      const matchesSearch = !searchTerm ||
        String(item.srNo).includes(searchTerm) ||
        item.raisedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.station.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.beforeCondition.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.responsibility && item.responsibility.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesCategory = 
        categoryFilter === 'All' ? true :
        categoryFilter === 'Uncategorized' ? !item.category :
        item.category === categoryFilter;

      const matchesStatus = 
        statusFilter === 'All' ? true :
        statusFilter === 'PendingCoordinator' ? !item.category || item.status === 'Open' :
        item.status === statusFilter;

      const matchesShift = shiftFilter === 'All' ? true : item.shift === shiftFilter;

      return matchesSearch && matchesCategory && matchesStatus && matchesShift;
    });
  }, [observations, searchTerm, categoryFilter, statusFilter, shiftFilter]);

  // Quick stats
  const totalCount = observations.length;
  const pendingCoordCount = observations.filter(o => !o.category || !o.ica).length;
  const openCount = observations.filter(o => o.status === 'Open' || o.status === 'In-Progress').length;
  const closedCount = observations.filter(o => o.status === 'Closed').length;

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Sr no', 'Date', 'Shift', 'Raised by', 'Minifactory', 'Line', 'Station',
      'Legend', 'Before condition', 'Category A,B,C', 'ICA', 'Target date',
      'ICA Status', 'Why1', 'Why2', 'Why3', 'Why4', 'Why5', 'Root cause',
      'PCA', 'Responsibility', 'Due date', 'Closing Date', 'Δ time to closure',
      'Status', 'Horizontal deployment area', 'Deployment Status'
    ];
    const rows = filteredObservations.map(o => [
      o.srNo,
      `"${o.date || ''}"`,
      o.shift,
      `"${o.raisedBy || ''}"`,
      `"${o.minifactory || ''}"`,
      `"${o.line || ''}"`,
      `"${o.station || ''}"`,
      `"${o.legend || ''}"`,
      `"${(o.beforeCondition || '').replace(/"/g, '""')}"`,
      o.category || '',
      `"${(o.ica || '').replace(/"/g, '""')}"`,
      o.targetDate || '',
      o.icaStatus || '',
      `"${(o.why1 || '').replace(/"/g, '""')}"`,
      `"${(o.why2 || '').replace(/"/g, '""')}"`,
      `"${(o.why3 || '').replace(/"/g, '""')}"`,
      `"${(o.why4 || '').replace(/"/g, '""')}"`,
      `"${(o.why5 || '').replace(/"/g, '""')}"`,
      `"${(o.rootCause || '').replace(/"/g, '""')}"`,
      `"${(o.pca || '').replace(/"/g, '""')}"`,
      `"${o.responsibility || ''}"`,
      o.dueDate || '',
      o.closingDate || '',
      o.deltaTimeToClosure || '',
      o.status || '',
      `"${o.horizontalDeploymentArea || ''}"`,
      o.horizontalDeploymentStatus || ''
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Safety_Observations_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Submodule Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-amber-700 font-mono uppercase tracking-wider">
            Submodule 01
          </span>
          <h2 className="text-lg font-bold text-slate-900">
            Safety Observation Register
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Print</span>
          </button>
          {canRaise && (
            <button
              onClick={() => onNavigateRaise ? onNavigateRaise() : setIsRaiseModalOpen(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Raise Safety Observation</span>
            </button>
          )}
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Observations</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">{totalCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Pending Coordinator</div>
          <div className="text-2xl font-bold text-amber-600 mt-1 font-mono tabular-nums">{pendingCoordCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Open / In-Progress</div>
          <div className="text-2xl font-bold text-rose-600 mt-1 font-mono tabular-nums">{openCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Closed</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1 font-mono tabular-nums">{closedCount}</div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Sr no, station, initiator, finding..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600">
            <span>Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Categories</option>
              <option value="A">Cat A (High / Imminent)</option>
              <option value="B">Cat B (Medium Risk)</option>
              <option value="C">Cat C (Low / Awareness)</option>
              <option value="Uncategorized">Pending Coordinator</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="PendingCoordinator">Pending Coordinator</option>
              <option value="Open">Open</option>
              <option value="In-Progress">In-Progress</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600">
            <span>Shift:</span>
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Shifts</option>
              <option value="A">Shift A</option>
              <option value="B">Shift B</option>
              <option value="C">Shift C</option>
              <option value="General">General</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-mono">
          Showing <span className="font-bold text-slate-800">{filteredObservations.length}</span> of {observations.length} records
        </div>
      </div>

      {/* Authentic Spreadsheet Table matching Attachment 1 */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              {/* Group Header Row matching spreadsheet colors */}
              <tr className="bg-emerald-100 text-emerald-950 border-b border-emerald-300 font-bold uppercase tracking-wider text-xs">
                <th colSpan={9} className="px-3 py-2 border-r border-emerald-300 bg-[#dbe8cf]">
                  Initiator Section (Till Before Condition)
                </th>
                <th colSpan={17} className="px-3 py-2 bg-[#d1e2c4]">
                  Safety Coordinator Section (From Category Onward)
                </th>
                <th className="px-3 py-2 bg-[#c2d9b2] text-center">Action</th>
              </tr>
              {/* Main Column Headers */}
              <tr className="bg-[#e2ebd7] text-slate-800 font-semibold text-xs border-b border-slate-300 divide-x divide-slate-300/60">
                <th className="px-3 py-2 whitespace-nowrap">Sr no</th>
                <th className="px-3 py-2 whitespace-nowrap">Date</th>
                <th className="px-3 py-2 whitespace-nowrap">Shift</th>
                <th className="px-3 py-2 whitespace-nowrap">Raised by</th>
                <th className="px-3 py-2 whitespace-nowrap">Minifactory</th>
                <th className="px-3 py-2 whitespace-nowrap">Line</th>
                <th className="px-3 py-2 whitespace-nowrap">Station</th>
                <th className="px-3 py-2 whitespace-nowrap">Legend</th>
                <th className="px-4 py-2 min-w-[240px]">Before condition</th>
                
                {/* Coordinator columns */}
                <th className="px-3 py-2 whitespace-nowrap font-bold text-amber-900 bg-[#d9e8cd]">Category A,B,C</th>
                <th className="px-3 py-2 min-w-[180px]">ICA</th>
                <th className="px-3 py-2 whitespace-nowrap">Target date</th>
                <th className="px-3 py-2 whitespace-nowrap">ICA Status</th>
                <th className="px-3 py-2 min-w-[150px]">Why 1</th>
                <th className="px-3 py-2 min-w-[150px]">Why 2</th>
                <th className="px-3 py-2 min-w-[150px]">Why 3</th>
                <th className="px-3 py-2 min-w-[150px]">Why 4</th>
                <th className="px-3 py-2 min-w-[150px]">Why 5</th>
                <th className="px-3 py-2 min-w-[180px] font-bold text-slate-900">Root cause</th>
                <th className="px-3 py-2 min-w-[180px]">PCA</th>
                <th className="px-3 py-2 whitespace-nowrap">Responsibility</th>
                <th className="px-3 py-2 whitespace-nowrap">Due date</th>
                <th className="px-3 py-2 whitespace-nowrap">Closing Date</th>
                <th className="px-3 py-2 whitespace-nowrap">Δ time (Days)</th>
                <th className="px-3 py-2 whitespace-nowrap font-bold text-slate-900">Status</th>
                <th className="px-3 py-2 min-w-[160px]">Horizontal deployment area</th>
                <th className="px-3 py-2 text-center whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredObservations.length === 0 ? (
                <tr>
                  <td colSpan={27} className="px-4 py-8 text-center text-slate-400">
                    No safety observations match the selected criteria. Click "Raise Safety Observation" to submit a new finding.
                  </td>
                </tr>
              ) : (
                filteredObservations.map((obs) => {
                  const isPendingCoord = !obs.category || !obs.ica;
                  return (
                    <tr 
                      key={obs.id} 
                      className={`hover:bg-slate-50 transition-colors divide-x divide-slate-100 ${
                        isPendingCoord ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5 font-bold font-mono text-slate-800 whitespace-nowrap">
                        {obs.srNo}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-700">
                        {obs.date}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-700">
                        Shift {obs.shift}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-medium text-slate-900">
                        {obs.raisedBy}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-medium text-slate-700">
                        {obs.minifactory}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                        {obs.line || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-medium text-slate-800">
                        {obs.station}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          obs.legend === 'Unsafe act' 
                            ? 'bg-rose-100 text-rose-800' 
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {obs.legend}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 leading-snug">
                        {obs.beforeCondition}
                      </td>

                      {/* Coordinator Columns */}
                      <td className="px-3 py-2.5 whitespace-nowrap text-center">
                        {obs.category ? (
                          <span className={`inline-block px-2 py-0.5 rounded font-black font-mono text-xs ${
                            obs.category === 'A' ? 'bg-rose-600 text-white' :
                            obs.category === 'B' ? 'bg-amber-500 text-white' :
                            'bg-blue-500 text-white'
                          }`}>
                            Cat {obs.category}
                          </span>
                        ) : (
                          <span className="text-xs text-amber-600 font-semibold italic">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {obs.ica || <span className="text-slate-400 italic">—</span>}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600">
                        {obs.targetDate || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {obs.icaStatus ? (
                          <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                            obs.icaStatus === 'Closed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {obs.icaStatus}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[150px] truncate" title={obs.why1}>
                        {obs.why1 || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[150px] truncate" title={obs.why2}>
                        {obs.why2 || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[150px] truncate" title={obs.why3}>
                        {obs.why3 || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[150px] truncate" title={obs.why4}>
                        {obs.why4 || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 max-w-[150px] truncate" title={obs.why5}>
                        {obs.why5 || '—'}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800" title={obs.rootCause}>
                        {obs.rootCause || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700" title={obs.pca}>
                        {obs.pca || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-medium text-slate-900">
                        {obs.responsibility || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600">
                        {obs.dueDate || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600">
                        {obs.closingDate || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-center text-slate-700">
                        {obs.deltaTimeToClosure !== undefined && obs.deltaTimeToClosure !== '' ? `${obs.deltaTimeToClosure} d` : '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          obs.status === 'Closed' ? 'bg-emerald-100 text-emerald-800' :
                          obs.status === 'In-Progress' ? 'bg-blue-100 text-blue-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {obs.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {obs.horizontalDeploymentArea || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => setViewDetailItem(obs)}
                            className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer"
                            title="Inspect details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isCoordinatorRole && (
                            <button
                              onClick={() => handleOpenCoordinatorModal(obs)}
                              className="flex items-center space-x-1 px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded font-semibold text-xs cursor-pointer"
                              title="Safety Coordinator Fill / Edit"
                            >
                              <Edit3 className="w-3 h-3 text-amber-700" />
                              <span>Coordinator Action</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <SafetyObservationRaiseDialog
        open={isRaiseModalOpen}
        onClose={() => setIsRaiseModalOpen(false)}
        onAddObservation={onAddObservation}
      />

      {isCoordinatorRole && (
        <SafetyObservationCoordinatorDialog
          item={coordinatorModalItem}
          onClose={() => setCoordinatorModalItem(null)}
          onUpdateObservation={onUpdateObservation}
        />
      )}

      <SafetyObservationDetailDialog item={viewDetailItem} onClose={() => setViewDetailItem(null)} />
    </div>
  );
}
