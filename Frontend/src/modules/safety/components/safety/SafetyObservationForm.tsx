import React, { useState } from 'react';
import { SafetyObservation } from '../../types';
import { Check, X } from 'lucide-react';
import { CameraModal } from '../../../../ui';
import { safetyPresets } from '../../../../lib/safetyPresets';
import SafetyPhotoCaptureGrid from './SafetyPhotoCaptureGrid';

interface SafetyObservationFormProps {
  onAddObservation: (obs: Partial<SafetyObservation>) => Promise<void>;
  onCancel: () => void;
  onSuccess?: () => void;
  isCoordinatorRole?: boolean;
}

export default function SafetyObservationForm({ onAddObservation, onCancel, onSuccess, isCoordinatorRole = false }: SafetyObservationFormProps) {
  // Initiator Fields (Attachment 1: till Before Condition)
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [shift, setShift] = useState<'A' | 'B' | 'C' | 'General'>('A');
  const [raisedBy, setRaisedBy] = useState('');
  const [minifactory, setMinifactory] = useState('MF3');
  const [line, setLine] = useState('');
  const [station, setStation] = useState('');
  const [legend, setLegend] = useState<'Unsafe condition' | 'Unsafe act'>('Unsafe condition');
  const [beforeCondition, setBeforeCondition] = useState('');
  const [suggestedControl, setSuggestedControl] = useState('');
  const [isRestricted, setIsRestricted] = useState(false);

  // Compulsory Before & After Photo Proofs (Replicating Kaizen standard)
  const [photoBefore, setPhotoBefore] = useState(safetyPresets.genericBefore);
  const [photoAfter, setPhotoAfter] = useState(safetyPresets.genericAfter);
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // File Upload Handlers (Real FileReader support)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          if (target === 'before') setPhotoBefore(reader.result);
          else setPhotoAfter(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const loadPreset = (type: 'water' | 'fumes') => {
    if (type === 'water') {
      setPhotoBefore(safetyPresets.waterNearElectricalBefore);
      setPhotoAfter(safetyPresets.waterNearElectricalAfter);
      setDate('2026-10-12');
      setShift('A');
      setRaisedBy('Sagar Fadtare');
      setMinifactory('MF3');
      setLine('Sub-Assembly L2');
      setStation('Drinking water point');
      setLegend('Unsafe condition');
      setBeforeCondition('While feeding water chances of falling on air filter and electrical control unit. Slippery wet puddle creating slip hazard.');
      setSuggestedControl('Relocate water dispensing line and install drip deflection trough with dedicated drain hose.');
    } else {
      setPhotoBefore(safetyPresets.fumesInShopBefore);
      setPhotoAfter(safetyPresets.fumesInShopAfter);
      setDate('2026-10-12');
      setShift('A');
      setRaisedBy('Ajay Alam');
      setMinifactory('Engineering');
      setLine('Testing Lab');
      setStation('Testing room');
      setLegend('Unsafe condition');
      setBeforeCondition('Air fumes spread in shop during test is running. Workers experiencing burning sensation in eyes and headache.');
      setSuggestedControl('Mount sealed flexible exhaust extraction hood over test bench with activated carbon filtration.');
    }
    setError(null);
  };

  const submitObservationPayload = async (saveAsDraft: boolean) => {
    if (!raisedBy.trim()) {
      setError('Please enter your Name (Raised By).');
      return;
    }
    if (!station.trim()) {
      setError('Please enter Station or Location where hazard was observed.');
      return;
    }
    if (!beforeCondition.trim()) {
      setError('Please describe the Unsafe Condition or Act in detail.');
      return;
    }

    if (!saveAsDraft) {
      const isBeforePhotoMissing = !photoBefore || photoBefore === safetyPresets.genericBefore;
      const isAfterPhotoMissing = !photoAfter || photoAfter === safetyPresets.genericAfter;

      if (isBeforePhotoMissing && isAfterPhotoMissing) {
        setError('Both BEFORE and AFTER visual photos are required (Kaizen standard). Please upload or take photos, or use a quick demo preset.');
        return;
      }
      if (isBeforePhotoMissing) {
        setError('The BEFORE status photo is required to document the hazard. Please upload or capture photo.');
        return;
      }
      if (isAfterPhotoMissing) {
        setError('The AFTER / containment photo is required. Please upload or capture photo.');
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const descriptionWithControl =
        !isCoordinatorRole && suggestedControl.trim()
          ? `${beforeCondition.trim()} (Suggested control: ${suggestedControl.trim()})`
          : beforeCondition;

      await onAddObservation({
        date,
        shift,
        raisedBy,
        minifactory,
        line,
        station,
        legend,
        beforeCondition: descriptionWithControl,
        photoBefore,
        photoAfter: isCoordinatorRole ? photoAfter : undefined,
        isRestricted,
        reviewStatus: saveAsDraft ? 'Draft' : 'Pending Committee Review',
        ...(isCoordinatorRole
          ? {
              ica: suggestedControl ? `Immediate control suggested: ${suggestedControl}` : undefined,
              icaStatus: 'Open',
              status: 'Open',
            }
          : {}),
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit Safety Observation. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitObservationPayload(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden max-w-5xl mx-auto my-6">
      
      {/* Title Header */}
      <div className="bg-slate-900 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 gap-3">
        <div>
          <span className="text-xs font-bold text-amber-400 font-mono uppercase tracking-wider">
            Submodule 01
          </span>
          <h2 className="text-lg font-bold text-white tracking-wide">
            SAFETY OBSERVATION SHEET
          </h2>
        </div>
        
        {/* Preset Buttons */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Presets:</span>
          <button
            type="button"
            onClick={() => loadPreset('water')}
            className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition cursor-pointer"
          >
            💧 Water Near Electrical
          </button>
          <button
            type="button"
            onClick={() => loadPreset('fumes')}
            className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition cursor-pointer"
          >
            💨 Air Fumes in Shop
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">

        {/* Error Messages */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 text-sm text-red-800 rounded-r-lg font-medium flex items-center justify-between">
            <span>⚠️ {error}</span>
            <button type="button" onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Metadata Grid (Kaizen Style 4-Column Layout) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Shift <span className="text-red-500">*</span>
            </label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value as any)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
            >
              <option value="A">Shift A (Morning)</option>
              <option value="B">Shift B (Evening)</option>
              <option value="C">Shift C (Night)</option>
              <option value="General">General Shift</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Raised By (Initiator) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={raisedBy}
              onChange={(e) => setRaisedBy(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. Sagar Fadtare / Operator"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Legend / Type <span className="text-red-500">*</span>
            </label>
            <select
              value={legend}
              onChange={(e) => setLegend(e.target.value as any)}
              className={`w-full border rounded-lg px-3 py-1.5 text-sm font-bold focus:outline-none focus:ring-1 focus:ring-slate-800 ${
                legend === 'Unsafe condition' ? 'bg-amber-50 text-amber-900 border-amber-300' : 'bg-rose-50 text-rose-900 border-rose-300'
              }`}
            >
              <option value="Unsafe condition">⚠️ Unsafe condition (Physical hazard)</option>
              <option value="Unsafe act">🚫 Unsafe act (Behavioral breach)</option>
            </select>
          </div>
        </div>

        {/* Location Info (3 Columns) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Minifactory / Department <span className="text-red-500">*</span>
            </label>
            <select
              value={minifactory}
              onChange={(e) => setMinifactory(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
            >
              <option value="MF1">MF1 (Vacuum & Oil Pump)</option>
              <option value="MF2">MF2 (EGR Products)</option>
              <option value="MF3">MF3 (BPV Products)</option>
              <option value="Machining">Machining Division</option>
              <option value="Engineering">Central Engineering</option>
              <option value="Stores">Warehouse & Logistics</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Line / Area
            </label>
            <input
              type="text"
              value={line}
              onChange={(e) => setLine(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. Line 3, Sub-Assembly"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Station / Specific Location <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={station}
              onChange={(e) => setStation(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. Drinking water point, Press #4"
              required
            />
          </div>
        </div>

        {/* Problem / Before Condition vs Suggested Action (Kaizen 2-Column Split) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Before Condition */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-red-800 uppercase tracking-wider flex items-center space-x-1.5">
                <span>BEFORE CONDITION</span>
                <span className="text-red-500">*</span>
              </label>
            </div>
            <textarea
              value={beforeCondition}
              onChange={(e) => setBeforeCondition(e.target.value)}
              rows={4}
              className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              placeholder="Enter before condition..."
              required
            />
          </div>

          {/* Suggested Immediate Safeguard */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center space-x-1.5">
                <span>IMMEDIATE ACTION / SAFEGUARD</span>
              </label>
            </div>
            <textarea
              value={suggestedControl}
              onChange={(e) => setSuggestedControl(e.target.value)}
              rows={4}
              className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Enter immediate action..."
            />
          </div>

        </div>

        <SafetyPhotoCaptureGrid
          title="📸 BEFORE & AFTER PHOTOS"
          beforeLabel="Photo: BEFORE Condition"
          afterLabel="Photo: AFTER / Contained"
          beforeAlt="Hazard Before Condition"
          afterAlt="Rectified After Condition"
          photoBefore={photoBefore}
          photoAfter={photoAfter}
          defaultBefore={safetyPresets.genericBefore}
          defaultAfter={safetyPresets.genericAfter}
          onOpenCamera={setCameraTarget}
          onPhotoUpload={handlePhotoUpload}
        />

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-slate-200 gap-3">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Cancel &amp; Return to Register
            </button>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isRestricted}
                onChange={(e) => setIsRestricted(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Restrict visibility (confidential)</span>
            </label>
          </div>
          
          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => submitObservationPayload(true)}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:bg-amber-800 rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Safety Observation'}</span>
            </button>
          </div>
        </div>

      </form>

      {/* Live Device Camera Modal */}
      {cameraTarget && (
        <CameraModal
          isOpen={true}
          title={`Capture ${cameraTarget === 'before' ? 'BEFORE (Hazard)' : 'AFTER (Safe)'} Photo`}
          onCapture={(dataUrl) => {
            if (cameraTarget === 'before') setPhotoBefore(dataUrl);
            else setPhotoAfter(dataUrl);
            setCameraTarget(null);
          }}
          onClose={() => setCameraTarget(null)}
        />
      )}

    </div>
  );
}
