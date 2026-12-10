import React, { useState, useEffect } from 'react';
import { Kaizen } from '../types';
import {
  CheckCircle2,
  AlertCircle,
  FileText,
  X,
  Compass,
  Search,
  LayoutList
} from 'lucide-react';
import KaizenPresentationMode from './KaizenPresentationMode';
import KaizenImpactModal from './KaizenImpactModal';
import PhotoZoomModal from '../shared/components/PhotoZoomModal';
import { downloadElementAsPdf } from '../lib/pdfExporter';
import { KaizenReviewTable } from './components/review/KaizenReviewTable';
import { KaizenReviewA3Sheet } from './components/review/KaizenReviewA3Sheet';
import { KaizenReviewAuditModal } from './components/review/KaizenReviewAuditModal';

interface KaizenReviewBoardProps {
  kaizens: Kaizen[];
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
}

export default function KaizenReviewBoard({ kaizens, onUpdateKaizen }: KaizenReviewBoardProps) {
  const [viewMode, setViewMode] = useState<'table' | 'a3'>('table');
  const [selectedId, setSelectedId] = useState<string>('');
  const [presentingKaizen, setPresentingKaizen] = useState<Kaizen | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterMonth, setFilterMonth] = useState<string>('All');
  const [filterMinifactory, setFilterMinifactory] = useState<string>('All');
  const [filterClassification, setFilterClassification] = useState<string>('All');

  const [fullViewPhoto, setFullViewPhoto] = useState<{
    type: 'before' | 'after';
    url: string;
    title: string;
  } | null>(null);

  const [impactModalKaizen, setImpactModalKaizen] = useState<Kaizen | null>(null);
  const [impactModalMode, setImpactModalMode] = useState<'review' | 'closure'>('review');

  const [reviewModalKaizen, setReviewModalKaizen] = useState<Kaizen | null>(null);
  const [classification, setClassification] = useState<'Kaizen' | 'Good Point' | 'Pending' | 'None'>('Pending');
  const [status, setStatus] = useState<'Pending' | 'Approved' | 'Good Point' | 'Rejected'>('Pending');
  const [remark, setRemark] = useState('');
  const [costSave, setCostSave] = useState<number>(0);
  const [approvedBy, setApprovedBy] = useState('Rajesh Patil (Supervisor)');
  const [verifiedBy, setVerifiedBy] = useState('Amit Mehta (Kaizen Lead)');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [benefits, setBenefits] = useState({ p: false, q: false, c: false, d: false, s: false, m: false });
  const [isPdfExporting, setIsPdfExporting] = useState(false);

  const selectedKaizen = kaizens.find(k => String(k.id) === String(selectedId)) || kaizens[0];

  const handleDownloadPdf = async () => {
    if (!selectedKaizen) return;
    setIsPdfExporting(true);
    await downloadElementAsPdf('a3-paper-document', {
      filename: `Kaizen_A4_Sheet_${selectedKaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a4'
    });
    setIsPdfExporting(false);
  };

  const handleDownloadA3Pdf = async () => {
    if (!selectedKaizen) return;
    setIsPdfExporting(true);
    await downloadElementAsPdf('a3-paper-document', {
      filename: `Kaizen_A3_Sheet_${selectedKaizen.srNo}.pdf`,
      orientation: 'landscape',
      format: 'a3'
    });
    setIsPdfExporting(false);
  };

  useEffect(() => {
    if (selectedKaizen && !selectedId) {
      setSelectedId(String(selectedKaizen.id));
    }
  }, [selectedKaizen, selectedId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullViewPhoto(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const uniqueMonths = Array.from(new Set(kaizens.map(k => {
    if (k.month) return k.month;
    if (k.suggestionDate) {
      const d = new Date(k.suggestionDate);
      if (!isNaN(d.getTime())) {
        return d.toLocaleString('default', { month: 'long', year: 'numeric' });
      }
    }
    return '';
  }).filter(Boolean)));

  const uniqueMinifactories = Array.from(new Set(kaizens.map(k => k.minifactory).filter(Boolean)));

  const filteredKaizens = kaizens.filter(k => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = searchQuery === '' ||
      (k.srNo || '').toLowerCase().includes(q) ||
      (k.title || '').toLowerCase().includes(q) ||
      (k.ideaBy || '').toLowerCase().includes(q) ||
      (k.location || '').toLowerCase().includes(q) ||
      (k.minifactory || '').toLowerCase().includes(q);

    const matchesStatus = filterStatus === 'All' || k.status === filterStatus;
    const kaizenMonth = k.month || '';
    const kaizenDateStr = k.suggestionDate || '';
    const matchesMonth = filterMonth === 'All' ||
      kaizenMonth.toLowerCase().includes(filterMonth.toLowerCase()) ||
      kaizenDateStr.toLowerCase().includes(filterMonth.toLowerCase());
    const matchesMinifactory = filterMinifactory === 'All' || k.minifactory === filterMinifactory;
    const matchesClassification = filterClassification === 'All' || k.classification === filterClassification;

    return matchesSearch && matchesStatus && matchesMonth && matchesMinifactory && matchesClassification;
  });

  const openReviewModal = (k: Kaizen) => {
    setReviewModalKaizen(k);
    setClassification(k.classification || 'Kaizen');
    setStatus(k.status || 'Approved');
    setRemark(k.remark || '');
    setCostSave(k.costSave || 0);
    setApprovedBy(k.approvedBy || 'Rajesh Patil (Supervisor)');
    setVerifiedBy(k.verifiedBy || 'Amit Mehta (Kaizen Lead)');
    setBenefits(k.benefits || { p: false, q: false, c: false, d: false, s: false, m: false });
    setSuccessMessage(null);
  };

  const handleSaveReviewModal = () => {
    if (!reviewModalKaizen) return;
    let targetStatus = status;
    if (status === 'Pending' && (classification === 'Kaizen' || classification === 'Good Point')) {
      targetStatus = classification === 'Good Point' ? 'Good Point' : 'Approved';
    }

    onUpdateKaizen(reviewModalKaizen.id, {
      classification,
      status: targetStatus,
      remark,
      costSave,
      approvedBy,
      verifiedBy,
      benefits
    });

    setSuccessMessage(`Decision logged for Kaizen ${reviewModalKaizen.srNo}!`);
    setTimeout(() => {
      setSuccessMessage(null);
      setReviewModalKaizen(null);
    }, 1200);
  };

  if (kaizens.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center text-slate-500 max-w-2xl mx-auto my-12 font-medium">
        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        No Kaizen reports are available to review. Switch to the Operator tab to log ideas first!
      </div>
    );
  }

  const pendingList = kaizens.filter(k => k.status === 'Pending');
  const approvedList = kaizens.filter(k => k.status === 'Approved' || k.status === 'Good Point');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 font-mono text-xs font-black uppercase px-2 py-0.5 rounded-md">
              CFT Committee Board
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Total Logged: {kaizens.length}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-black tracking-wide uppercase font-mono mt-1 text-slate-100 flex items-center space-x-2">
            <span>👥 Kaizen Committee Review & Audit Portal</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center space-x-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition flex items-center space-x-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutList className="w-4 h-4" />
              <span>Tabular Review</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('a3')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition flex items-center space-x-1.5 cursor-pointer ${
                viewMode === 'a3'
                  ? 'bg-indigo-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>A3 Paper View</span>
            </button>
          </div>

          {selectedKaizen && (
            <button
              type="button"
              onClick={() => setPresentingKaizen(selectedKaizen)}
              className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white text-xs font-bold font-mono rounded-xl transition duration-200 flex items-center space-x-1.5 border border-emerald-500 shadow-sm cursor-pointer"
            >
              <Compass className="w-4 h-4 text-emerald-200" />
              <span>PRESENTATION MODE</span>
            </button>
          )}

          <div className="flex items-center space-x-1.5 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-xs font-mono font-bold text-amber-400">
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
            <span>{pendingList.length} PENDING</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by SR No, Title, Creator name, Location..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="space-y-1">
              <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-amber-500"
              >
                <option value="All">All Statuses ({kaizens.length})</option>
                <option value="Pending">⏳ Pending ({pendingList.length})</option>
                <option value="Approved">✅ Approved ({approvedList.length})</option>
                <option value="Good Point">💡 Good Point</option>
                <option value="Rejected">❌ Rejected</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Month / Date</label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-amber-500"
              >
                <option value="All">All Months</option>
                {uniqueMonths.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Minifactory</label>
              <select
                value={filterMinifactory}
                onChange={(e) => setFilterMinifactory(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-amber-500"
              >
                <option value="All">All Minifactories</option>
                {uniqueMinifactories.map(mf => (
                  <option key={mf} value={mf}>{mf}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">Classification</label>
              <select
                value={filterClassification}
                onChange={(e) => setFilterClassification(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-amber-500"
              >
                <option value="All">All Classifications</option>
                <option value="Kaizen">🏆 Kaizen</option>
                <option value="Good Point">💡 Good Point</option>
                <option value="Pending">⏳ Pending</option>
                <option value="None">❌ None / Rejected</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs font-mono text-slate-500">
          <div>
            Showing <strong className="text-slate-900">{filteredKaizens.length}</strong> of <strong className="text-slate-900">{kaizens.length}</strong> Kaizens in committee queue
          </div>
          {(searchQuery || filterStatus !== 'All' || filterMonth !== 'All' || filterMinifactory !== 'All' || filterClassification !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterStatus('All');
                setFilterMonth('All');
                setFilterMinifactory('All');
                setFilterClassification('All');
              }}
              className="text-amber-600 hover:text-amber-700 font-bold underline cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {viewMode === 'table' && (
        <KaizenReviewTable
          filteredKaizens={filteredKaizens}
          onOpenReviewModal={openReviewModal}
          onOpenImpactModal={(k) => {
            setImpactModalKaizen(k);
            setImpactModalMode('review');
          }}
          onOpenA3Sheet={(id) => {
            setSelectedId(id);
            setViewMode('a3');
          }}
          onOpenPresentation={(k) => setPresentingKaizen(k)}
        />
      )}

      {viewMode === 'a3' && selectedKaizen && (
        <KaizenReviewA3Sheet
          kaizens={kaizens}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          selectedKaizen={selectedKaizen}
          isPdfExporting={isPdfExporting}
          onReturnToTable={() => setViewMode('table')}
          onDownloadPdf={handleDownloadPdf}
          onDownloadA3Pdf={handleDownloadA3Pdf}
          onOpenPresentation={() => setPresentingKaizen(selectedKaizen)}
          onZoomPhoto={setFullViewPhoto}
          onOpenReviewModal={() => openReviewModal(selectedKaizen)}
        />
      )}

      {reviewModalKaizen && (
        <KaizenReviewAuditModal
          kaizen={reviewModalKaizen}
          classification={classification}
          setClassification={setClassification}
          status={status}
          setStatus={setStatus}
          costSave={costSave}
          setCostSave={setCostSave}
          benefits={benefits}
          setBenefits={setBenefits}
          verifiedBy={verifiedBy}
          setVerifiedBy={setVerifiedBy}
          approvedBy={approvedBy}
          setApprovedBy={setApprovedBy}
          remark={remark}
          setRemark={setRemark}
          successMessage={successMessage}
          onOpenImpactModal={() => setImpactModalKaizen(reviewModalKaizen)}
          onClose={() => setReviewModalKaizen(null)}
          onSave={handleSaveReviewModal}
        />
      )}

      {fullViewPhoto && (
        <PhotoZoomModal
          photoUrl={fullViewPhoto.url}
          title={fullViewPhoto.title}
          onClose={() => setFullViewPhoto(null)}
        />
      )}

      {presentingKaizen && (
        <KaizenPresentationMode
          kaizen={presentingKaizen}
          allKaizens={filteredKaizens}
          onClose={() => setPresentingKaizen(null)}
          onUpdateKaizen={onUpdateKaizen}
          onSelectKaizen={(id) => {
            const found = kaizens.find(k => k.id === id);
            if (found) {
              setSelectedId(id);
              setPresentingKaizen(found);
            }
          }}
        />
      )}

      {impactModalKaizen && (
        <KaizenImpactModal
          kaizen={impactModalKaizen}
          mode={impactModalMode}
          onClose={() => setImpactModalKaizen(null)}
          onUpdateKaizen={onUpdateKaizen}
        />
      )}
    </div>
  );
}
