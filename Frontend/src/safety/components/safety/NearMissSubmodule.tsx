import React, { useState, useMemo } from 'react';
import { NearMissReport } from '../../types';
import { Plus, Search, Download, Printer, Eye, Edit3 } from 'lucide-react';
import { NearMissRaiseDialog, NearMissCoordinatorDialog, NearMissDetailDialog } from './NearMissDialogs';

interface NearMissSubmoduleProps {
  nearMisses: NearMissReport[];
  onAddNearMiss: (data: Partial<NearMissReport>) => Promise<void>;
  onUpdateNearMiss: (id: string, data: Partial<NearMissReport>) => Promise<void>;
  isCoordinatorRole?: boolean;
  canRaise?: boolean;
  onNavigateRaise?: () => void;
}

export default function NearMissSubmodule({
  nearMisses,
  onAddNearMiss,
  onUpdateNearMiss,
  isCoordinatorRole = true,
  canRaise = true,
  onNavigateRaise,
}: NearMissSubmoduleProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const [isRaiseModalOpen, setIsRaiseModalOpen] = useState(false);
  const [coordinatorModalItem, setCoordinatorModalItem] = useState<NearMissReport | null>(null);
  const [viewDetailItem, setViewDetailItem] = useState<NearMissReport | null>(null);

  const handleOpenCoordinatorModal = (nm: NearMissReport) => {
    setCoordinatorModalItem(nm);
  };

  // Filter Near Misses
  const filteredNearMisses = useMemo(() => {
    return nearMisses.filter(item => {
      const matchesSearch = !searchTerm ||
        String(item.srNo).includes(searchTerm) ||
        item.incidentReportedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.deptPlant.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.exactLocation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.briefDescription.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = typeFilter === 'All' ? true : item.incidentType === typeFilter;
      const matchesStatus = statusFilter === 'All' ? true : item.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [nearMisses, searchTerm, typeFilter, statusFilter]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Sr. No.', 'Incident Date', 'Incident Time', 'Incident type', 'Dept./ Plant',
      'Incident Reported by', 'Person involved & Dept', 'Ticket No.', 'Exact Location',
      'Brief Description', 'Cause of Incident', 'Corrective Action Recommended',
      'Action Target Date', 'Resp. for Action', 'Corrective Action Taken',
      'Horizontal deployment identify', 'Closing date'
    ];
    const rows = filteredNearMisses.map(nm => [
      nm.srNo,
      `"${nm.incidentDate}"`,
      `"${nm.incidentTime}"`,
      `"${nm.incidentType}"`,
      `"${nm.deptPlant}"`,
      `"${nm.incidentReportedBy}"`,
      `"${nm.personInvolvedName || ''}"`,
      `"${nm.ticketNo || ''}"`,
      `"${nm.exactLocation}"`,
      `"${nm.briefDescription.replace(/"/g, '""')}"`,
      `"${(nm.causeOfIncident || '').replace(/"/g, '""')}"`,
      `"${(nm.correctiveActionRecommended || '').replace(/"/g, '""')}"`,
      `"${nm.actionTargetDate || ''}"`,
      `"${(nm.respForAction || '').replace(/"/g, '""')}"`,
      `"${(nm.correctiveActionTaken || '').replace(/"/g, '""')}"`,
      `"${nm.horizontalDeploymentIdentify || ''}"`,
      `"${nm.closingDate || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Near_Miss_Incident_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-orange-700 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded-full font-mono">
                Submodule 02 · Near-miss Incident Register
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-mono">Attachment 2 Format</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Near-miss Incident Report System
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleExportCSV}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Print</span>
            </button>
            {canRaise && (
              <button
                onClick={() => onNavigateRaise ? onNavigateRaise() : setIsRaiseModalOpen(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Raise Near Miss Report</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by ticket, reporter, dept, description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600">
            <span>Incident Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Types</option>
              <option value="F">F (Fire / Fall)</option>
              <option value="PD">PD (Property Damage)</option>
              <option value="E">E (Environmental)</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open (Pending Coordinator)</option>
              <option value="In-Progress">In-Progress</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 font-mono">
          Total Near-misses: <strong className="text-slate-800">{filteredNearMisses.length}</strong>
        </div>
      </div>

      {/* Near Miss Table matching Attachment 2 Exact Layout */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              {/* Top Colored Category Headers (from Attachment 2) */}
              <tr className="font-bold text-xs uppercase tracking-wider text-center border-b border-slate-300">
                <th colSpan={10} className="px-3 py-2 bg-[#fbd4b4] text-red-900 border-r border-slate-300">
                  Near-miss Incident Report
                </th>
                <th colSpan={1} className="px-3 py-2 bg-[#ffff99] text-amber-950 border-r border-slate-300">
                  Investigation*
                </th>
                <th colSpan={4} className="px-3 py-2 bg-[#c6efce] text-emerald-950 border-r border-slate-300">
                  Corrective Action
                </th>
                <th colSpan={2} className="px-3 py-2 bg-[#b6dde8] text-cyan-950 border-r border-slate-300">
                  Horizontal deployment
                </th>
                <th className="px-3 py-2 bg-slate-200 text-slate-800">
                  Action
                </th>
              </tr>
              {/* Detailed Columns */}
              <tr className="bg-slate-100 text-slate-800 font-semibold text-xs border-b border-slate-300 divide-x divide-slate-300/70">
                <th className="px-3 py-2 whitespace-nowrap">Sr. No.</th>
                <th className="px-3 py-2 whitespace-nowrap">Incident Date<br/><span className="text-xs font-normal text-slate-500">(dd-mmm-yy)</span></th>
                <th className="px-3 py-2 whitespace-nowrap">Incident Time<br/><span className="text-xs font-normal text-slate-500">(hrs:mm)</span></th>
                <th className="px-3 py-2 whitespace-nowrap">Incident type<br/><span className="text-xs font-normal text-slate-500">F/PD/E/Other</span></th>
                <th className="px-3 py-2 min-w-[140px]">Dept./ Plant where incident occurred.</th>
                <th className="px-3 py-2 whitespace-nowrap">Incident Reported by<br/><span className="text-xs font-normal text-slate-500">(Name of Manager)</span></th>
                <th className="px-3 py-2 min-w-[140px]">Name of Person involved in Near-Miss incident, if any &amp; his Dept.</th>
                <th className="px-3 py-2 whitespace-nowrap">Ticket No. of the person involved</th>
                <th className="px-3 py-2 min-w-[140px]">Exact Location where incident happened</th>
                <th className="px-4 py-2 min-w-[260px]">Brief Description of Incident</th>
                
                {/* Investigation (Yellow) */}
                <th className="px-3 py-2 min-w-[180px] bg-[#ffffe0]">Cause of Incident</th>

                {/* Corrective Action (Green) */}
                <th className="px-3 py-2 min-w-[200px] bg-[#e2f0d9]">Corrective Action Recommended</th>
                <th className="px-3 py-2 whitespace-nowrap bg-[#e2f0d9]">Action Target Date<br/><span className="text-xs font-normal text-slate-500">(dd-mmm-yy)</span></th>
                <th className="px-3 py-2 min-w-[130px] bg-[#e2f0d9]">Resp. for Action</th>
                <th className="px-3 py-2 min-w-[180px] bg-[#e2f0d9]">Corrective Action Taken</th>

                {/* Horizontal Deployment (Teal) */}
                <th className="px-3 py-2 min-w-[140px] bg-[#deebf7]">Horizontal deployment identify</th>
                <th className="px-3 py-2 whitespace-nowrap bg-[#deebf7]">Closing date</th>

                <th className="px-3 py-2 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredNearMisses.length === 0 ? (
                <tr>
                  <td colSpan={18} className="px-4 py-8 text-center text-slate-400">
                    No near-miss records found matching filter.
                  </td>
                </tr>
              ) : (
                filteredNearMisses.map((nm) => {
                  const isPendingCoord = !nm.causeOfIncident || !nm.correctiveActionRecommended;
                  return (
                    <tr 
                      key={nm.id}
                      className={`hover:bg-slate-50 transition-colors divide-x divide-slate-100 ${
                        isPendingCoord ? 'bg-orange-50/10' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5 font-bold font-mono text-slate-800 text-center whitespace-nowrap">
                        {nm.srNo}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-700">
                        {nm.incidentDate}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600">
                        {nm.incidentTime}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-center">
                        <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                          nm.incidentType === 'F' ? 'bg-rose-100 text-rose-800' :
                          nm.incidentType === 'PD' ? 'bg-amber-100 text-amber-800' :
                          nm.incidentType === 'E' ? 'bg-emerald-100 text-emerald-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {nm.incidentType}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-800 font-medium">
                        {nm.deptPlant}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-900 font-medium">
                        {nm.incidentReportedBy}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {nm.personInvolvedName || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600">
                        {nm.ticketNo || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-800 font-medium">
                        {nm.exactLocation}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 leading-snug">
                        {nm.briefDescription}
                      </td>

                      {/* Coordinator Sections */}
                      <td className="px-3 py-2.5 text-slate-700 whitespace-pre-line bg-amber-50/20">
                        {nm.causeOfIncident || <span className="text-amber-700 italic text-xs">Pending Investigation</span>}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-pre-line bg-emerald-50/20">
                        {nm.correctiveActionRecommended || <span className="text-slate-400 italic">—</span>}
                      </td>
                      <td className="px-3 py-2.5 whitespace-pre-line font-mono text-slate-600 bg-emerald-50/20">
                        {nm.actionTargetDate || '—'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-pre-line text-slate-900 font-medium bg-emerald-50/20">
                        {nm.respForAction || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 whitespace-pre-line bg-emerald-50/20">
                        {nm.correctiveActionTaken || <span className="text-slate-400 italic">—</span>}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 bg-sky-50/20">
                        {nm.horizontalDeploymentIdentify || 'NA'}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-600 bg-sky-50/20">
                        {nm.closingDate || '—'}
                      </td>

                      <td className="px-3 py-2.5 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => setViewDetailItem(nm)}
                            className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded"
                            title="Inspect details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isCoordinatorRole && (
                            <button
                              onClick={() => handleOpenCoordinatorModal(nm)}
                              className="flex items-center space-x-1 px-2 py-1 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 rounded font-semibold text-xs"
                              title="Fill Investigation & Actions"
                            >
                              <Edit3 className="w-3 h-3 text-orange-700" />
                              <span>Coordinator</span>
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

      <NearMissRaiseDialog
        open={isRaiseModalOpen}
        onClose={() => setIsRaiseModalOpen(false)}
        onAddNearMiss={onAddNearMiss}
      />

      {isCoordinatorRole && (
        <NearMissCoordinatorDialog
          item={coordinatorModalItem}
          onClose={() => setCoordinatorModalItem(null)}
          onUpdateNearMiss={onUpdateNearMiss}
        />
      )}

      <NearMissDetailDialog item={viewDetailItem} onClose={() => setViewDetailItem(null)} />
    </div>
  );
}
