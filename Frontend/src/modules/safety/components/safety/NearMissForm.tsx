import React, { useState } from 'react';
import { NearMissReport } from '../../types';
import { Check, X } from 'lucide-react';
import { CameraModal } from '../../../../ui';
import { nearMissPresets } from '../../../../lib/safetyPresets';
import SafetyPhotoCaptureGrid from './SafetyPhotoCaptureGrid';

interface NearMissFormProps {
  onAddNearMiss: (nm: Partial<NearMissReport>) => Promise<void>;
  onCancel: () => void;
  onSuccess?: () => void;
  isCoordinatorRole?: boolean;
}

export default function NearMissForm({ onAddNearMiss, onCancel, onSuccess, isCoordinatorRole = false }: NearMissFormProps) {
  // Initiator Fields (Attachment 2: Near-miss Incident Report left zone)
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [incidentTime, setIncidentTime] = useState('18:30');
  const [incidentType, setIncidentType] = useState<'F' | 'PD' | 'E' | 'Other'>('Other');
  const [deptPlant, setDeptPlant] = useState('MF1- Between L3& L4');
  const [reportedBy, setReportedBy] = useState('Nagraj');
  const [personInvolved, setPersonInvolved] = useState('Nagraj');
  const [ticketNo, setTicketNo] = useState('');
  const [exactLocation, setExactLocation] = useState('Between L3& L4');
  const [briefDescription, setBriefDescription] = useState('');
  const [immediateActionTaken, setImmediateActionTaken] = useState('');
  const [isRestricted, setIsRestricted] = useState(false);

  // Compulsory Before & After Photo Proofs (Replicating Kaizen standard)
  const [photoBefore, setPhotoBefore] = useState(nearMissPresets.genericBefore);
  const [photoAfter, setPhotoAfter] = useState(nearMissPresets.genericAfter);
  const [cameraTarget, setCameraTarget] = useState<'before' | 'after' | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const loadPreset = (type: 'trolley' | 'hoist') => {
    if (type === 'trolley') {
      setPhotoBefore(nearMissPresets.trolleyFloorPatchBefore);
      setPhotoAfter(nearMissPresets.trolleyFloorPatchAfter);
      setIncidentDate('2026-02-17');
      setIncidentTime('18:30');
      setIncidentType('Other');
      setDeptPlant('MF1- Between L3& L4');
      setReportedBy('Nagraj (Manager)');
      setPersonInvolved('Nagraj');
      setTicketNo('OP-4091');
      setExactLocation('Between L3& L4 Gangway');
      setBriefDescription('During changeover, the trolley got stuck in a floor patch, causing the fixture to fall down. The operator jumped back just in time to avoid foot crushing.');
      setImmediateActionTaken('Stop line temporarily, cleared the fallen fixture, taped off floor pothole area with yellow warning cones.');
    } else {
      setPhotoBefore(nearMissPresets.hoistSlingBefore);
      setPhotoAfter(nearMissPresets.hoistSlingAfter);
      setIncidentDate('2026-03-05');
      setIncidentTime('10:15');
      setIncidentType('PD');
      setDeptPlant('Machining Bay 2');
      setReportedBy('Vikram Shinde');
      setPersonInvolved('Ramesh S');
      setTicketNo('TC-8821');
      setExactLocation('Loading dock crane hoist #2');
      setBriefDescription('Overhead crane hoist swung within 20cm of operator helmet during pallet lifting due to unbalanced sling hook tension.');
      setImmediateActionTaken('Lowered pallet to ground immediately. Verified rigging tackle and re-centered the balance load.');
    }
    setError(null);
  };

  const submitNearMissPayload = async (saveAsDraft: boolean) => {
    if (!reportedBy.trim()) {
      setError('Please enter Incident Reported By (Name / Manager).');
      return;
    }
    if (!exactLocation.trim()) {
      setError('Please enter the Exact Location where incident happened.');
      return;
    }
    if (!briefDescription.trim()) {
      setError('Please provide a Brief Description of the Near-Miss Incident.');
      return;
    }

    if (!saveAsDraft) {
      const isBeforePhotoMissing = !photoBefore || photoBefore === nearMissPresets.genericBefore;
      const isAfterPhotoMissing = !photoAfter || photoAfter === nearMissPresets.genericAfter;

      if (isBeforePhotoMissing && isAfterPhotoMissing) {
        setError('Both BEFORE (Incident) and AFTER (Containment) visual photos are required (Kaizen standard). Please upload or take photos, or use a quick demo preset.');
        return;
      }
      if (isBeforePhotoMissing) {
        setError('The BEFORE status photo is required to document the near-miss hazard. Please upload or capture photo.');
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
      const descriptionWithAction =
        !isCoordinatorRole && immediateActionTaken.trim()
          ? `${briefDescription.trim()} (Containment taken: ${immediateActionTaken.trim()})`
          : briefDescription;

      await onAddNearMiss({
        incidentDate,
        incidentTime,
        incidentType,
        deptPlant,
        incidentReportedBy: reportedBy,
        personInvolvedName: personInvolved,
        ticketNo,
        exactLocation,
        briefDescription: descriptionWithAction,
        photoBefore,
        photoAfter: isCoordinatorRole ? photoAfter : undefined,
        isRestricted,
        reviewStatus: saveAsDraft ? 'Draft' : 'Pending Committee Review',
        ...(isCoordinatorRole
          ? {
              correctiveActionTaken: immediateActionTaken ? `Immediate action: ${immediateActionTaken}` : undefined,
              status: 'Open',
            }
          : {}),
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit Near-Miss Report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitNearMissPayload(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden max-w-5xl mx-auto my-6">
      
      {/* Title Header (Kaizen Look & Feel) */}
      <div className="bg-slate-900 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
              Submodule 2: Initiator Portal
            </span>
            <span className="text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
              Anyone in Organisation
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-wide mt-1 flex items-center space-x-2">
            <span>NEAR-MISS INCIDENT REPORT SHEET</span>
          </h2>
        </div>
        
        {/* Test Preset Buttons */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Demo Presets:</span>
          <button
            type="button"
            onClick={() => loadPreset('trolley')}
            className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition cursor-pointer"
          >
            🛒 Trolley Floor Patch
          </button>
          <button
            type="button"
            onClick={() => loadPreset('hoist')}
            className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition cursor-pointer"
          >
            ⚡ Crane Hoist Close Call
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



        {/* Metadata Grid (4-Column Layout) */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Incident Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={incidentDate}
              onChange={(e) => setIncidentDate(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Incident Time (hrs:mm) <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={incidentTime}
              onChange={(e) => setIncidentTime(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Incident Type <span className="text-red-500">*</span>
            </label>
            <select
              value={incidentType}
              onChange={(e) => setIncidentType(e.target.value as any)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
            >
              <option value="Other">Other / General Near Miss</option>
              <option value="F">F - Fire / Fatal Hazard</option>
              <option value="PD">PD - Property Damage</option>
              <option value="E">E - Environmental Spillage</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Dept / Plant Location <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={deptPlant}
              onChange={(e) => setDeptPlant(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. MF1- Between L3& L4"
              required
            />
          </div>
        </div>

        {/* Personnel Grid (3 Columns) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Incident Reported By <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="Name of Manager / Initiator"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Person Involved (If Any)
            </label>
            <input
              type="text"
              value={personInvolved}
              onChange={(e) => setPersonInvolved(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="Name of worker involved"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">
              Ticket / Employee No.
            </label>
            <input
              type="text"
              value={ticketNo}
              onChange={(e) => setTicketNo(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
              placeholder="e.g. TS262 / OP-4091"
            />
          </div>
        </div>

        {/* Exact Location & Description (Kaizen 2-Column Split) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Brief Description */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-orange-900 uppercase tracking-wider flex items-center space-x-1.5">
                <span>BRIEF DESCRIPTION OF NEAR-MISS INCIDENT</span>
                <span className="text-red-500">*</span>
              </label>
              <span className="text-xs font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                What Happened
              </span>
            </div>
            <textarea
              value={briefDescription}
              onChange={(e) => setBriefDescription(e.target.value)}
              rows={4}
              className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="e.g. During changeover, the trolley got stuck in a floor patch, causing the fixture to fall down. Worker narrowly avoided foot injury..."
              required
            />
          </div>

          {/* Exact Location & Immediate Action */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Exact Location Where Incident Happened <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={exactLocation}
                onChange={(e) => setExactLocation(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
                placeholder="e.g. Between L3 & L4 gangway near column #12"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                Immediate Action Taken at Time of Event
              </label>
              <textarea
                value={immediateActionTaken}
                onChange={(e) => setImmediateActionTaken(e.target.value)}
                rows={2}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. Cleared fallen part, barricaded damaged floor zone..."
              />
            </div>
          </div>

        </div>

        <SafetyPhotoCaptureGrid
          title="📸 BEFORE & AFTER VISUAL PROOF DOCUMENTATION"
          showCompulsoryBadge
          beforeLabel="Photo: BEFORE (Incident Scene)"
          afterLabel="Photo: AFTER (Containment)"
          beforeAlt="Near Miss Incident Scene"
          afterAlt="Containment / Safe State"
          photoBefore={photoBefore}
          photoAfter={photoAfter}
          defaultBefore={nearMissPresets.genericBefore}
          defaultAfter={nearMissPresets.genericAfter}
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
              onClick={() => submitNearMissPayload(true)}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 active:bg-orange-800 rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Near-Miss Report'}</span>
            </button>
          </div>
        </div>

      </form>

      {/* Live Device Camera Modal */}
      {cameraTarget && (
        <CameraModal
          isOpen={true}
          title={`Capture ${cameraTarget === 'before' ? 'BEFORE (Incident Scene)' : 'AFTER (Containment)'} Photo`}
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
