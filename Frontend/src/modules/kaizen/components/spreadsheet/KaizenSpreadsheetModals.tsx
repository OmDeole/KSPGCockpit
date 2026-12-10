import React from 'react';
import { Save, Trophy, UserCheck, X } from 'lucide-react';
import { Kaizen } from '../../../../types';
import { formatIndianRupees } from '../../../../utils';

export function KaizenSpreadsheetReviewModal({
  kaizen,
  reviewClassification,
  setReviewClassification,
  reviewStatus,
  setReviewStatus,
  reviewCostSave,
  setReviewCostSave,
  reviewBenefits,
  setReviewBenefits,
  reviewRemark,
  setReviewRemark,
  reviewSavedMessage,
  onOpenImpactModal,
  onClose,
  onSave
}: {
  kaizen: Kaizen;
  reviewClassification: 'Kaizen' | 'Good Point' | 'Pending' | 'None';
  setReviewClassification: (v: 'Kaizen' | 'Good Point' | 'Pending' | 'None') => void;
  reviewStatus: 'Pending' | 'Approved' | 'Good Point' | 'Rejected';
  setReviewStatus: (v: 'Pending' | 'Approved' | 'Good Point' | 'Rejected') => void;
  reviewCostSave: number;
  setReviewCostSave: (v: number) => void;
  reviewBenefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  setReviewBenefits: React.Dispatch<React.SetStateAction<{ p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean }>>;
  reviewRemark: string;
  setReviewRemark: (v: string) => void;
  reviewSavedMessage: boolean;
  onOpenImpactModal: () => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              Committee Review & Audit ({kaizen.srNo})
            </span>
            <h3 className="text-base font-bold text-slate-100 leading-snug">
              {kaizen.title}
            </h3>
          </div>
        </div>

        <div className="space-y-4 text-xs font-sans">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400 uppercase font-bold">
                Kaizen Classification
              </label>
              <select
                value={reviewClassification}
                onChange={(e) => setReviewClassification(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-100"
              >
                <option value="Kaizen">🏆 Kaizen (High Benefit)</option>
                <option value="Good Point">💡 Good Point (Standard)</option>
                <option value="Pending">⏳ Pending Review</option>
                <option value="None">❌ None / Rejected</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-mono text-slate-400 uppercase font-bold">
                Approval Status
              </label>
              <select
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-100"
              >
                <option value="Approved">✅ Approved</option>
                <option value="Good Point">💡 Good Point</option>
                <option value="Pending">⏳ Pending</option>
                <option value="Rejected">❌ Rejected</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              Audited Annual Cost Savings (₹)
            </label>
            <input
              type="number"
              value={reviewCostSave}
              onChange={(e) => setReviewCostSave(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-400"
              placeholder="e.g. 85000"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              PQCDSM Benefit Areas
            </label>
            <div className="grid grid-cols-6 gap-1.5 font-mono">
              {(['p', 'q', 'c', 'd', 's', 'm'] as const).map(key => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setReviewBenefits({ ...reviewBenefits, [key]: !reviewBenefits[key] })}
                  className={`py-2 rounded-lg text-center font-black uppercase transition border ${
                    reviewBenefits[key]
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-xs'
                      : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              Committee Remark & Guidance
            </label>
            <textarea
              rows={2}
              value={reviewRemark}
              onChange={(e) => setReviewRemark(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
              placeholder="Enter audit notes or feedback..."
            />
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-slate-300 font-bold block">5M & Safety Impact Assessment</span>
            </div>
            <button
              type="button"
              onClick={onOpenImpactModal}
              className="px-3 py-1.5 bg-amber-500 text-slate-950 rounded-lg text-xs font-black uppercase hover:bg-amber-400 transition"
            >
              Configure
            </button>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end space-x-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition flex items-center space-x-1.5 shadow-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{reviewSavedMessage ? '✓ Decision Saved!' : 'Save Decision'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function KaizenCftVoteModal({
  kaizen,
  selectedVoter,
  setSelectedVoter,
  voteRank,
  setVoteRank,
  voteSavedMessage,
  onClose,
  onVote
}: {
  kaizen: Kaizen;
  selectedVoter: string;
  setSelectedVoter: (v: string) => void;
  voteRank: 1 | 2 | 3;
  setVoteRank: (v: 1 | 2 | 3) => void;
  voteSavedMessage: boolean;
  onClose: () => void;
  onVote: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest">
              CFT Monthly Best Kaizen Award Vote
            </span>
            <h3 className="text-base font-bold text-slate-100 leading-snug">
              {kaizen.title}
            </h3>
          </div>
        </div>

        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1">
          <div className="flex justify-between text-slate-400">
            <span>Logged By:</span>
            <strong className="text-slate-200">{kaizen.ideaBy}</strong>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Minifactory:</span>
            <strong className="text-slate-200">{kaizen.minifactory}</strong>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Annual Cost Saving:</span>
            <strong className="text-emerald-400 font-mono">{formatIndianRupees(kaizen.costSave)}</strong>
          </div>
        </div>

        <div className="space-y-4 text-xs font-sans">
          <div className="space-y-1">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              Select CFT Voting Member
            </label>
            <select
              value={selectedVoter}
              onChange={(e) => setSelectedVoter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-100"
            >
              <option value="Amit Mehta (Kaizen & Quality Lead)">Amit Mehta (Kaizen & Quality Lead)</option>
              <option value="Rajesh Patil (Plant Supervisor)">Rajesh Patil (Plant Supervisor)</option>
              <option value="Sunita Rao (Quality Lead)">Sunita Rao (Quality Lead)</option>
              <option value="Arjun Mehra (Automation Lead)">Arjun Mehra (Automation Lead)</option>
              <option value="Vijay Deshmukh (Area Leader)">Vijay Deshmukh (Area Leader)</option>
              <option value="Sanjay Patil (Safety Specialist)">Sanjay Patil (Safety Specialist)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-slate-400 uppercase font-bold">
              Assign Rank / Points for this Kaizen
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setVoteRank(1)}
                className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center space-y-1 transition cursor-pointer ${
                  voteRank === 1
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 ring-2 ring-amber-400/50'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span className="text-lg">🥇</span>
                <span className="text-xs font-extrabold">1st Rank</span>
                <span className="text-xs font-mono text-amber-400">3 Points</span>
              </button>

              <button
                type="button"
                onClick={() => setVoteRank(2)}
                className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center space-y-1 transition cursor-pointer ${
                  voteRank === 2
                    ? 'bg-slate-300/20 border-slate-200 text-slate-100 ring-2 ring-slate-200/50'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span className="text-lg">🥈</span>
                <span className="text-xs font-extrabold">2nd Rank</span>
                <span className="text-xs font-mono text-slate-300">2 Points</span>
              </button>

              <button
                type="button"
                onClick={() => setVoteRank(3)}
                className={`p-3 rounded-xl border text-center font-bold flex flex-col items-center space-y-1 transition cursor-pointer ${
                  voteRank === 3
                    ? 'bg-amber-700/20 border-amber-600 text-amber-400 ring-2 ring-amber-600/50'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span className="text-lg">🥉</span>
                <span className="text-xs font-extrabold">3rd Rank</span>
                <span className="text-xs font-mono text-amber-600">1 Point</span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end space-x-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onVote}
            className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs transition flex items-center space-x-1.5 shadow-md cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>{voteSavedMessage ? '✓ Vote Logged!' : 'Submit Vote'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
