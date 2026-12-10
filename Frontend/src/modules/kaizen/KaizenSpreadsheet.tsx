import React, { useState } from 'react';
import { Kaizen } from '../../types';
import { Search, Download, Eye, ShieldCheck, Maximize2, UserCheck, Trophy } from 'lucide-react';
import { formatIndianRupees } from '../../utils';
import KaizenImpactModal from './KaizenImpactModal';
import KaizenPresentationMode from './KaizenPresentationMode';
import { KaizenSpreadsheetReviewModal, KaizenCftVoteModal } from './components/spreadsheet/KaizenSpreadsheetModals';
import { KaizenSpreadsheetMobileCards } from './components/spreadsheet/KaizenSpreadsheetMobileCards';

interface KaizenSpreadsheetProps {
  kaizens: Kaizen[];
  onSelectKaizen: (k: Kaizen) => void;
  onUpdateKaizen?: (id: string, updatedFields: Partial<Kaizen>) => void;
}

export default function KaizenSpreadsheet({ kaizens, onSelectKaizen, onUpdateKaizen }: KaizenSpreadsheetProps) {
  const [search, setSearch] = useState('');
  const [filterMinifactory, setFilterMinifactory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterClassification, setFilterClassification] = useState('All');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [impactModalKaizen, setImpactModalKaizen] = useState<Kaizen | null>(null);
  const [presentationKaizen, setPresentationKaizen] = useState<Kaizen | null>(null);
  const [committeeReviewKaizen, setCommitteeReviewKaizen] = useState<Kaizen | null>(null);
  const [cftVoteKaizen, setCftVoteKaizen] = useState<Kaizen | null>(null);

  const [reviewClassification, setReviewClassification] = useState<'Kaizen' | 'Good Point' | 'Pending' | 'None'>('Kaizen');
  const [reviewStatus, setReviewStatus] = useState<'Pending' | 'Approved' | 'Good Point' | 'Rejected'>('Approved');
  const [reviewCostSave, setReviewCostSave] = useState<number>(0);
  const [reviewRemark, setReviewRemark] = useState('');
  const [reviewBenefits, setReviewBenefits] = useState({
    p: true, q: true, c: false, d: false, s: false, m: false
  });
  const [reviewSavedMessage, setReviewSavedMessage] = useState(false);

  const [selectedVoter, setSelectedVoter] = useState('Amit Mehta (Kaizen & Quality Lead)');
  const [voteRank, setVoteRank] = useState<1 | 2 | 3>(1);
  const [voteSavedMessage, setVoteSavedMessage] = useState(false);

  const openCommitteeReviewModal = (k: Kaizen) => {
    setCommitteeReviewKaizen(k);
    setReviewClassification(k.classification || 'Kaizen');
    setReviewStatus(k.status || 'Approved');
    setReviewCostSave(k.costSave || 0);
    setReviewRemark(k.remark || '');
    setReviewBenefits(k.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
    setReviewSavedMessage(false);
  };

  const handleSaveCommitteeReview = () => {
    if (!committeeReviewKaizen || !onUpdateKaizen) return;
    onUpdateKaizen(committeeReviewKaizen.id, {
      classification: reviewClassification,
      status: reviewStatus,
      costSave: Number(reviewCostSave),
      remark: reviewRemark,
      benefits: reviewBenefits
    });
    setReviewSavedMessage(true);
    setTimeout(() => {
      setReviewSavedMessage(false);
      setCommitteeReviewKaizen(null);
    }, 1200);
  };

  const handleCastCftVote = () => {
    if (!cftVoteKaizen || !onUpdateKaizen) return;
    const currentVotes = cftVoteKaizen.cftVotes || [];
    const existingIndex = currentVotes.findIndex(v => v.voterName === selectedVoter);
    const updatedVotes = [...currentVotes];
    if (existingIndex >= 0) {
      updatedVotes[existingIndex] = { voterName: selectedVoter, rank: voteRank };
    } else {
      updatedVotes.push({ voterName: selectedVoter, rank: voteRank });
    }

    onUpdateKaizen(cftVoteKaizen.id, { cftVotes: updatedVotes });
    setVoteSavedMessage(true);
    setTimeout(() => {
      setVoteSavedMessage(false);
      setCftVoteKaizen(null);
    }, 1200);
  };

  const filteredKaizens = kaizens.filter(k => {
    const q = search.toLowerCase();
    const matchesSearch =
      (k.title || '').toLowerCase().includes(q) ||
      (k.srNo || '').toLowerCase().includes(q) ||
      (k.ideaBy || '').toLowerCase().includes(q) ||
      (k.problemBefore || '').toLowerCase().includes(q);

    const matchesMinifactory = filterMinifactory === 'All' || k.minifactory === filterMinifactory;
    const matchesStatus = filterStatus === 'All' || k.status === filterStatus;
    const matchesClassification = filterClassification === 'All' || k.classification === filterClassification;

    return matchesSearch && matchesMinifactory && matchesStatus && matchesClassification;
  });

  const getPQCDSMString = (benefits: Kaizen['benefits']) => {
    if (!benefits) return '-';
    return Object.entries(benefits)
      .filter(([_, active]) => active)
      .map(([key]) => key.toUpperCase())
      .join(', ') || 'None';
  };

  const handleExportCSV = () => {
    const headers = [
      'Kaizen SR. No', 'Month', 'Suggestion date', 'Idea / Kaizen', 'Problem/ Before Status',
      'Counter Measure/ After Improvement', 'Location', 'Station', 'Responsibility',
      'Closing target date', 'Idea Implemented date', 'Manufactory', 'Cost save',
      'Benefits in PQCDSM', 'IDEA By', 'Implemented -By', 'Status', 'Kaizen / Good Point', 'Remark'
    ];

    const rows = filteredKaizens.map(k => [
      k.srNo, k.month, k.suggestionDate, `"${k.title.replace(/"/g, '""')}"`,
      `"${k.problemBefore.replace(/"/g, '""')}"`, `"${k.counterMeasureAfter.replace(/"/g, '""')}"`,
      k.location, k.machine, k.implementedBy || k.ideaBy, k.closingTargetDate, k.implementedDate,
      k.minifactory, k.costSave, getPQCDSMString(k.benefits), k.ideaBy, k.implementedBy,
      k.status, k.classification, `"${k.remark.replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,'
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kaizen_Tracking_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-slate-800 focus:bg-white transition"
            placeholder="Search Serial No, title, operators, problem details..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div>
            <select
              value={filterMinifactory}
              onChange={(e) => setFilterMinifactory(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="All">🏭 All Minifactories</option>
              <option value="MF1">MF1</option>
              <option value="MF2">MF2</option>
              <option value="MF3">MF3</option>
              <option value="Machining">Machining</option>
            </select>
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="All">🚦 All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Good Point">Good Point</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div>
            <select
              value={filterClassification}
              onChange={(e) => setFilterClassification(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="All">🏆 All Decisions</option>
              <option value="Kaizen">Kaizen Only</option>
              <option value="Good Point">Good Point Only</option>
              <option value="Pending">Pending Review</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-xs font-bold transition shadow-xs cursor-pointer ml-auto md:ml-0"
          >
            <Download className="w-3.5 h-3.5 text-slate-300" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-250 rounded-2xl shadow-sm overflow-hidden">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-sans min-w-[1950px]">
            <thead>
              <tr className="bg-[#3b82f6] text-white border-b border-slate-300 font-semibold tracking-wider">
                <th className="px-3 py-2.5 border-r border-slate-300 w-[240px] bg-amber-400 text-slate-950 font-black text-center sticky left-0 z-10 shadow-xs">
                  ⚡ Tabular Actions (Blowup / Slides / Review / Award)
                </th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Kaizen SR. No</th>
                <th className="px-2 py-2.5 border-r border-slate-300 w-[60px]">Month</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[90px]">Suggestion date</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[160px]">Idea / Kaizen</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[200px]">Problem/ Before Status</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[200px]">Counter Measure / After</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Location</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Station</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Responsibility</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[90px]">Closing target date</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[90px]">Implemented date</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[110px]">Manufactory</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Cost save (₹)</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Benefits (PQCDSM)</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">IDEA By</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[100px]">Implemented-By</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[80px]">Status</th>
                <th className="px-3 py-2.5 border-r border-slate-300 bg-[#fef08a] text-amber-900 font-extrabold w-[110px]">Kaizen / Good Point</th>
                <th className="px-3 py-2.5 border-r border-slate-300 w-[140px]">5M / Safety / PFD Impact</th>
                <th className="px-3 py-2.5 w-[160px]">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredKaizens.length === 0 ? (
                <tr>
                  <td colSpan={21} className="px-6 py-12 text-center text-slate-400 font-medium text-xs bg-slate-50">
                    No matching Kaizen entries found in database records.
                  </td>
                </tr>
              ) : (
                filteredKaizens.map((k) => (
                  <tr
                    key={k.id}
                    onClick={() => onSelectKaizen(k)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors group"
                  >
                    <td
                      className="px-2 py-2 border-r border-slate-200 text-center bg-white group-hover:bg-slate-50 sticky left-0 z-10 shadow-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          type="button"
                          onClick={() => onSelectKaizen(k)}
                          title="Open Blowup Inspection Form"
                          className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-bold transition flex items-center space-x-1 border border-slate-800 cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-amber-400" />
                          <span>Blowup</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPresentationKaizen(k)}
                          title="Launch Fullscreen Presentation Mode"
                          className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-xs font-bold transition flex items-center space-x-1 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Slides</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openCommitteeReviewModal(k)}
                          title="Conduct Committee Review & Decision"
                          className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-md text-xs font-black transition flex items-center space-x-1 cursor-pointer"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>Review</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCftVoteKaizen(k)}
                          title="Cast CFT Monthly Best Award Vote"
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-extrabold transition flex items-center space-x-1 cursor-pointer"
                        >
                          <Trophy className="w-3 h-3 text-amber-300" />
                          <span>Vote</span>
                        </button>
                      </div>
                    </td>

                    <td className="px-3 py-2 border-r border-slate-200 font-mono font-bold text-slate-900 bg-slate-50/50">
                      {k.srNo}
                    </td>
                    <td className="px-2 py-2 border-r border-slate-200 text-slate-500 font-medium">{k.month}</td>
                    <td className="px-3 py-2 border-r border-slate-200 font-mono text-slate-600">{k.suggestionDate}</td>
                    <td className="px-3 py-2 border-r border-slate-200 font-bold text-slate-800">{k.title}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-600 line-clamp-2 min-h-[40px] whitespace-pre-wrap leading-tight">
                      {k.problemBefore}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-600 line-clamp-2 min-h-[40px] whitespace-pre-wrap leading-tight">
                      {k.counterMeasureAfter}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-600 font-medium">{k.location}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-600">{k.machine}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700 truncate max-w-[100px]">
                      {k.implementedBy || k.ideaBy}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200 font-mono text-slate-500">{k.closingTargetDate}</td>
                    <td className="px-3 py-2 border-r border-slate-200 font-mono text-slate-500">{k.implementedDate}</td>
                    <td className="px-3 py-2 border-r border-slate-200 font-semibold text-slate-700">{k.minifactory}</td>
                    <td className="px-3 py-2 border-r border-slate-200 font-mono font-bold text-slate-900 text-right pr-4">
                      {k.costSave > 0 ? formatIndianRupees(k.costSave) : '-'}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200">
                      <span className="bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded text-xs font-black font-mono">
                        {getPQCDSMString(k.benefits)}
                      </span>
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-500 font-medium">{k.ideaBy}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-500 truncate max-w-[100px]">{k.implementedBy}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-xs text-xs font-extrabold uppercase font-mono ${
                        k.status === 'Approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : k.status === 'Good Point'
                          ? 'bg-emerald-50 text-emerald-700'
                          : k.status === 'Rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {k.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200 bg-[#fef9c3] font-bold text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-black uppercase font-mono tracking-wide ${
                        k.classification === 'Kaizen'
                          ? 'bg-emerald-600 text-white'
                          : k.classification === 'Good Point'
                          ? 'bg-amber-500 text-white'
                          : k.classification === 'None'
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}>
                        {k.classification}
                      </span>
                    </td>
                    <td
                      className="px-2 py-2 border-r border-slate-200 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setImpactModalKaizen(k)}
                        className={`w-full px-2 py-1 rounded-lg text-xs font-mono font-extrabold uppercase transition border flex items-center justify-center space-x-1 cursor-pointer ${
                          k.impactAssessment?.overallClosureStatus === 'Fully Closed'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                            : k.impactAssessment?.overallClosureStatus === 'Actions Allocated'
                            ? 'bg-indigo-100 text-indigo-800 border-indigo-300 hover:bg-indigo-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3 text-amber-500" />
                        <span>
                          {k.impactAssessment?.overallClosureStatus === 'Fully Closed'
                            ? '✓ Fully Closed'
                            : k.impactAssessment?.overallClosureStatus || '⚡ 5M Impacts'}
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-slate-500 italic max-w-[160px] truncate">{k.remark || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <KaizenSpreadsheetMobileCards
          filteredKaizens={filteredKaizens}
          expandedRowId={expandedRowId}
          setExpandedRowId={setExpandedRowId}
          getPQCDSMString={getPQCDSMString}
          onSelectKaizen={onSelectKaizen}
          onOpenPresentation={(k) => setPresentationKaizen(k)}
          onOpenCommitteeReview={openCommitteeReviewModal}
          onOpenCftVote={(k) => setCftVoteKaizen(k)}
        />
      </div>

      {presentationKaizen && (
        <KaizenPresentationMode
          kaizen={presentationKaizen}
          allKaizens={filteredKaizens}
          onClose={() => setPresentationKaizen(null)}
          onUpdateKaizen={(id, updatedFields) => {
            if (onUpdateKaizen) onUpdateKaizen(id, updatedFields);
          }}
          onSelectKaizen={(id) => {
            const found = kaizens.find(item => item.id === id);
            if (found) setPresentationKaizen(found);
          }}
        />
      )}

      {committeeReviewKaizen && (
        <KaizenSpreadsheetReviewModal
          kaizen={committeeReviewKaizen}
          reviewClassification={reviewClassification}
          setReviewClassification={setReviewClassification}
          reviewStatus={reviewStatus}
          setReviewStatus={setReviewStatus}
          reviewCostSave={reviewCostSave}
          setReviewCostSave={setReviewCostSave}
          reviewBenefits={reviewBenefits}
          setReviewBenefits={setReviewBenefits}
          reviewRemark={reviewRemark}
          setReviewRemark={setReviewRemark}
          reviewSavedMessage={reviewSavedMessage}
          onOpenImpactModal={() => setImpactModalKaizen(committeeReviewKaizen)}
          onClose={() => setCommitteeReviewKaizen(null)}
          onSave={handleSaveCommitteeReview}
        />
      )}

      {cftVoteKaizen && (
        <KaizenCftVoteModal
          kaizen={cftVoteKaizen}
          selectedVoter={selectedVoter}
          setSelectedVoter={setSelectedVoter}
          voteRank={voteRank}
          setVoteRank={setVoteRank}
          voteSavedMessage={voteSavedMessage}
          onClose={() => setCftVoteKaizen(null)}
          onVote={handleCastCftVote}
        />
      )}

      {impactModalKaizen && (
        <KaizenImpactModal
          kaizen={impactModalKaizen}
          mode="closure"
          onClose={() => setImpactModalKaizen(null)}
          onUpdateKaizen={(id, updatedFields) => {
            if (onUpdateKaizen) onUpdateKaizen(id, updatedFields);
          }}
        />
      )}
    </div>
  );
}
