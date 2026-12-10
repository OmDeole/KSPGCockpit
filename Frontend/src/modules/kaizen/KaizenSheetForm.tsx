import React from 'react';
import { Kaizen } from '../../types';
import { Clock, Save, Send } from 'lucide-react';
import { CameraModal } from '../../ui';
import { useKaizenSheetForm } from './hooks/useKaizenSheetForm';
import { formatSavedTimestamp } from './components/form/kaizenFormUtils';
import { KaizenPhotoDropBox } from './components/form/KaizenPhotoDropBox';
import { KaizenBenefitsMatrix } from './components/form/KaizenBenefitsMatrix';

interface KaizenSheetFormProps {
  initialData?: Kaizen | null;
  onAddKaizen?: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSaveDraft?: (draft: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSubmitKaizen?: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onCancel: () => void;
}

export default function KaizenSheetForm({
  initialData,
  onAddKaizen,
  onSaveDraft,
  onSubmitKaizen,
  onCancel
}: KaizenSheetFormProps) {
  const f = useKaizenSheetForm({ initialData, onAddKaizen, onSaveDraft, onSubmitKaizen });

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden max-w-5xl mx-auto my-6">
      <div className="bg-slate-900 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-white tracking-wide">
              {f.draftId ? 'EDIT KAIZEN DRAFT' : 'KAIZEN SHEET (Continuous Improvement)'}
            </h2>
            {f.draftSrNo && (
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {f.draftSrNo}
              </span>
            )}
          </div>
          <div className="flex items-center space-x-3 mt-0.5">
            <p className="text-xs text-slate-400 font-mono">
              {f.draftId ? 'Update draft or complete all fields for final submission' : 'Submit Daily Improvements & Estimate Operational Impact'}
            </p>
            {f.lastSavedTime && (
              <span className="text-xs text-emerald-400 font-mono flex items-center space-x-1">
                <Clock className="w-3 h-3 inline" />
                <span>Last saved: {formatSavedTimestamp(f.lastSavedTime)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={f.handleSubmit} className="p-6 space-y-6">
        {f.error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 text-sm text-red-800 rounded-r-lg font-medium">
            ⚠️ {f.error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-150 rounded-xl">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Minifactory</label>
            <select
              value={f.minifactory}
              onChange={(e) => f.setMinifactory(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-slate-800"
            >
              <option value="">Select Mini-Factory...</option>
              <option value="MF1">MF1 (Vacuum & Oil Pump)</option>
              <option value="MF2">MF2 (EGR Products)</option>
              <option value="MF3">MF3 (BPV Products)</option>
              <option value="Machining">Machining</option>
              <option value="Logistic">Logistic</option>
              <option value="Quality">Quality</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Area/Zone</label>
            <input
              type="text"
              value={f.area}
              onChange={(e) => f.setArea(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. Line A"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Location</label>
            <input
              type="text"
              value={f.location}
              onChange={(e) => f.setLocation(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. Bay 4 West"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Machine/Station</label>
            <input
              type="text"
              value={f.machine}
              onChange={(e) => f.setMachine(e.target.value)}
              className="w-full bg-white border border-slate-250 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. Press #3"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Improvement Idea Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={f.title}
            onChange={(e) => f.setTitle(e.target.value)}
            className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-800"
            placeholder="e.g. Quick-Connect Pneumatic Fittings Upgrade"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-red-800 uppercase tracking-wider">
                Problem / Before Status <span className="text-red-500">*</span>
              </label>
              <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">Issue</span>
            </div>
            <textarea
              value={f.problemBefore}
              onChange={(e) => f.setProblemBefore(e.target.value)}
              rows={4}
              className="w-full bg-white border border-slate-250 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Describe the problem, inefficiencies, hazards, or standard process limits clearly..."
            />
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                Counter Measure / After Improvement <span className="text-red-500">*</span>
              </label>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">Solution</span>
            </div>
            <textarea
              value={f.counterMeasureAfter}
              onChange={(e) => f.setCounterMeasureAfter(e.target.value)}
              rows={4}
              className="w-full bg-white border border-slate-250 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Describe what modification was built, engineered, cleaned, or re-organized..."
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-2 gap-2">
            <div className="flex items-center space-x-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                <span>📸 BEFORE & AFTER VISUAL PROOF DOCUMENTATION</span>
                <span className="text-red-500 font-bold text-sm">*</span>
              </h3>
            </div>
            <span className="text-xs font-bold text-red-700 bg-red-100 border border-red-200 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider">
              Compulsory Photos Required
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <KaizenPhotoDropBox
              target="before"
              headerLabel="Photos : BEFORE Status"
              emptyTitle="No before photo attached"
              altText="Status Before"
              photoUrl={f.photoBefore}
              hoveredTarget={f.hoveredPhotoTarget}
              focusedTarget={f.focusedPhotoTarget}
              pasteFeedback={f.pasteFeedback}
              onHoverChange={f.setHoveredPhotoTarget}
              onFocusChange={f.setFocusedPhotoTarget}
              onPaste={(e) => f.handlePasteImage(e, 'before')}
              onPasteClick={() => f.handlePasteClipboardClick('before')}
              onOpenCamera={() => f.setCameraTarget('before')}
              onUpload={(e) => f.handlePhotoUpload(e, 'before')}
            />
            <KaizenPhotoDropBox
              target="after"
              headerLabel="Photos : AFTER Improvement"
              emptyTitle="No after photo attached"
              altText="Status After"
              photoUrl={f.photoAfter}
              hoveredTarget={f.hoveredPhotoTarget}
              focusedTarget={f.focusedPhotoTarget}
              pasteFeedback={f.pasteFeedback}
              onHoverChange={f.setHoveredPhotoTarget}
              onFocusChange={f.setFocusedPhotoTarget}
              onPaste={(e) => f.handlePasteImage(e, 'after')}
              onPasteClick={() => f.handlePasteClipboardClick('after')}
              onOpenCamera={() => f.setCameraTarget('after')}
              onUpload={(e) => f.handlePhotoUpload(e, 'after')}
            />
          </div>
        </div>

        <KaizenBenefitsMatrix
          benefits={f.benefits}
          toggleBenefit={f.toggleBenefit}
          costSave={f.costSave}
          setCostSave={f.setCostSave}
          benefitsReasons={f.benefitsReasons}
        />

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Result / Outcomes <span className="text-slate-400 font-normal italic">(Expected or measured status change)</span>
          </label>
          <textarea
            value={f.result}
            onChange={(e) => f.setResult(e.target.value)}
            rows={3}
            className="w-full border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
            placeholder="Describe the overall measured results, time saved, worker safety feelings, or scrap reduction..."
          />
        </div>

        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200 pb-2 mb-4">
            ✍️ TEAM MEMBERS, CREATION, AND TARGET CLOSING TIMELINES
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-600 uppercase tracking-wider mb-1">Prepared By (Idea By)</label>
              <input
                type="text"
                value={f.ideaBy}
                onChange={(e) => {
                  f.setIdeaBy(e.target.value);
                  f.setPreparedBy(e.target.value);
                }}
                className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-slate-800"
                placeholder="e.g. Originator Name"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 uppercase tracking-wider mb-1">Implemented By</label>
              <input
                type="text"
                value={f.implementedBy}
                onChange={(e) => f.setImplementedBy(e.target.value)}
                className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-slate-800"
                placeholder="Name or Department"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 uppercase tracking-wider mb-1">Suggestion / Logging Date</label>
              <input
                type="date"
                value={f.suggestionDate}
                onChange={(e) => f.setSuggestionDate(e.target.value)}
                className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 uppercase tracking-wider mb-1">Closing Target Date</label>
              <input
                type="date"
                value={f.closingTargetDate}
                onChange={(e) => f.setClosingTargetDate(e.target.value)}
                className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 uppercase tracking-wider mb-1">Actual Implemented Date</label>
              <input
                type="date"
                value={f.implementedDate}
                onChange={(e) => f.setImplementedDate(e.target.value)}
                className="w-full bg-white border border-slate-250 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-slate-800 font-mono"
              />
            </div>
            <div className="flex items-end">
              <div className="text-xs text-slate-500 leading-normal font-mono">
                * Review committee members can finalize approvals, edit remarks, and decide "Kaizen" vs "Good Point" classification status in the committee portal.
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5 border-t border-slate-100">
          <div className="text-xs text-slate-500 font-mono flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>Drafts save automatically with timestamps. Final submission requires all mandatory fields.</span>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={f.handleSaveDraftClick}
              className="px-5 py-2.5 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 text-amber-800 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-600/20 flex items-center space-x-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Kaizen Sheet</span>
            </button>
          </div>
        </div>
      </form>

      <CameraModal
        isOpen={f.cameraTarget !== null}
        onClose={() => f.setCameraTarget(null)}
        onCapture={f.handleCameraCapture}
        title={`Take ${f.cameraTarget === 'before' ? 'Before' : 'After'} Photo`}
      />
    </div>
  );
}
