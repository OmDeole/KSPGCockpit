import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { NearMissReport } from '../../types';

export function NearMissRaiseDialog({
  open,
  onClose,
  onAddNearMiss,
}: {
  open: boolean;
  onClose: () => void;
  onAddNearMiss: (data: Partial<NearMissReport>) => Promise<void>;
}) {
  const [incidentDate, setIncidentDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
  );
  const [incidentTime, setIncidentTime] = useState(() => new Date().toTimeString().substring(0, 5));
  const [incidentType, setIncidentType] = useState<'F' | 'PD' | 'E' | 'Other'>('Other');
  const [deptPlant, setDeptPlant] = useState('MF1- Between L3& L4');
  const [incidentReportedBy, setIncidentReportedBy] = useState('');
  const [personInvolvedName, setPersonInvolvedName] = useState('');
  const [ticketNo, setTicketNo] = useState('');
  const [exactLocation, setExactLocation] = useState('');
  const [briefDescription, setBriefDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const handleRaiseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentReportedBy.trim() || !deptPlant.trim() || !exactLocation.trim() || !briefDescription.trim()) {
      alert('Please fill Incident Reported by, Dept/Plant, Exact Location, and Brief Description.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onAddNearMiss({
        incidentDate,
        incidentTime,
        incidentType,
        deptPlant,
        incidentReportedBy,
        personInvolvedName: personInvolvedName || incidentReportedBy,
        ticketNo,
        exactLocation,
        briefDescription,
        status: 'Open',
      });
      onClose();
      setIncidentReportedBy('');
      setPersonInvolvedName('');
      setTicketNo('');
      setExactLocation('');
      setBriefDescription('');
      alert('Near-miss report successfully logged! Forwarded to Safety Coordinator for Investigation and Corrective Action.');
    } catch (err) {
      console.error(err);
      alert('Failed to log Near Miss.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden my-8 animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-orange-50">
          <div>
            <span className="text-xs font-bold text-orange-800 uppercase tracking-widest font-mono">
              Near-miss Incident Report
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">Raise Near-Miss Incident</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleRaiseSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Incident Date</label>
              <input
                type="text"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Incident Time</label>
              <input
                type="text"
                value={incidentTime}
                onChange={(e) => setIncidentTime(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Incident Type</label>
              <select
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value as any)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="F">F (Fire / Fall)</option>
                <option value="PD">PD (Property Damage)</option>
                <option value="E">E (Environmental)</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Dept./ Plant where incident occurred <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. MF1- Between L3& L4"
              value={deptPlant}
              onChange={(e) => setDeptPlant(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Incident Reported by (Name of Manager / Initiator) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Nagraj"
                value={incidentReportedBy}
                onChange={(e) => setIncidentReportedBy(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Person involved in incident &amp; Dept
              </label>
              <input
                type="text"
                placeholder="e.g. Nagraj (Production)"
                value={personInvolvedName}
                onChange={(e) => setPersonInvolvedName(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ticket No. of Person</label>
              <input
                type="text"
                placeholder="e.g. TK-9402"
                value={ticketNo}
                onChange={(e) => setTicketNo(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exact Location where incident happened <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Between L3& L4"
                value={exactLocation}
                onChange={(e) => setExactLocation(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brief Description of Incident <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. During changeover, the trolley got stuck in a floor patch, causing the fixture to fall down..."
              value={briefDescription}
              onChange={(e) => setBriefDescription(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-3"
              required
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              {isSubmitting ? 'Logging...' : 'Submit Near Miss'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NearMissCoordinatorDialog({
  item,
  onClose,
  onUpdateNearMiss,
}: {
  item: NearMissReport | null;
  onClose: () => void;
  onUpdateNearMiss: (id: string, data: Partial<NearMissReport>) => Promise<void>;
}) {
  const [coordCause, setCoordCause] = useState('');
  const [coordActionRec, setCoordActionRec] = useState('');
  const [coordTargetDate, setCoordTargetDate] = useState('');
  const [coordResp, setCoordResp] = useState('');
  const [coordActionTaken, setCoordActionTaken] = useState('');
  const [coordHorizDeploy, setCoordHorizDeploy] = useState('');
  const [coordClosingDate, setCoordClosingDate] = useState('');
  const [coordStatus, setCoordStatus] = useState<'Open' | 'In-Progress' | 'Closed'>('Open');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setCoordCause(item.causeOfIncident || '');
    setCoordActionRec(item.correctiveActionRecommended || '');
    setCoordTargetDate(item.actionTargetDate || '');
    setCoordResp(item.respForAction || '');
    setCoordActionTaken(item.correctiveActionTaken || '');
    setCoordHorizDeploy(item.horizontalDeploymentIdentify || 'NA');
    setCoordClosingDate(item.closingDate || '');
    setCoordStatus(item.status || 'Open');
  }, [item]);

  if (!item) return null;

  const handleCoordinatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onUpdateNearMiss(item.id, {
        causeOfIncident: coordCause,
        correctiveActionRecommended: coordActionRec,
        actionTargetDate: coordTargetDate,
        respForAction: coordResp,
        correctiveActionTaken: coordActionTaken,
        horizontalDeploymentIdentify: coordHorizDeploy,
        closingDate: coordClosingDate,
        status: coordStatus,
      });
      onClose();
      alert('Near-miss investigation & CAPA updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to update coordinator assessment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-100/50">
          <div>
            <span className="text-xs font-bold text-amber-900 uppercase tracking-widest font-mono">
              Safety Coordinator Action
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Near Miss #{item.srNo} · Investigation &amp; CAPA
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCoordinatorSubmit} className="p-6 space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1">
            <div><strong>Reported:</strong> {item.incidentReportedBy} ({item.deptPlant})</div>
            <div><strong>Description:</strong> {item.briefDescription}</div>
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-950 mb-1">
              Investigation* · Cause of Incident
            </label>
            <textarea
              rows={2}
              placeholder="e.g. 1) Due to floor patch&#10;2) Fixture not locked"
              value={coordCause}
              onChange={(e) => setCoordCause(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-emerald-950 mb-1">
              Corrective Action Recommended
            </label>
            <textarea
              rows={2}
              placeholder="e.g. 1) Need to fill patch&#10;2) Awareness to all team member"
              value={coordActionRec}
              onChange={(e) => setCoordActionRec(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Action Target Date (dd-mmm-yy)</label>
              <input
                type="text"
                placeholder="e.g. 1) 10/03/2026 2) 18/02/2026"
                value={coordTargetDate}
                onChange={(e) => setCoordTargetDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Resp. for Action</label>
              <input
                type="text"
                placeholder="e.g. Amol Patil / Ramesh S"
                value={coordResp}
                onChange={(e) => setCoordResp(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Corrective Action Taken</label>
            <input
              type="text"
              placeholder="e.g. 1) Patch filled with polymer mortar"
              value={coordActionTaken}
              onChange={(e) => setCoordActionTaken(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Horizontal Deployment Identify</label>
              <input
                type="text"
                placeholder="e.g. NA or All plant lines"
                value={coordHorizDeploy}
                onChange={(e) => setCoordHorizDeploy(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Closing Date</label>
              <input
                type="text"
                placeholder="e.g. 3-May-26"
                value={coordClosingDate}
                onChange={(e) => setCoordClosingDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={coordStatus}
                onChange={(e) => setCoordStatus(e.target.value as any)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold"
              >
                <option value="Open">Open</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              {isSubmitting ? 'Saving...' : 'Save Investigation & Actions'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NearMissDetailDialog({
  item,
  onClose,
}: {
  item: NearMissReport | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden my-8 animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-base font-bold text-slate-900">Near Miss Incident #{item.srNo}</h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div><span className="text-slate-500">Date &amp; Time:</span> <strong>{item.incidentDate} at {item.incidentTime}</strong></div>
            <div><span className="text-slate-500">Type:</span> <strong>{item.incidentType}</strong></div>
            <div><span className="text-slate-500">Dept/Plant:</span> <strong>{item.deptPlant}</strong></div>
            <div><span className="text-slate-500">Location:</span> <strong>{item.exactLocation}</strong></div>
            <div><span className="text-slate-500">Reported By:</span> <strong>{item.incidentReportedBy}</strong></div>
            <div><span className="text-slate-500">Person Involved:</span> <strong>{item.personInvolvedName || 'N/A'} ({item.ticketNo || '—'})</strong></div>
          </div>

          <div>
            <span className="font-bold text-slate-700 block mb-1">Brief Description:</span>
            <div className="bg-slate-100 p-3 rounded-lg text-slate-800">{item.briefDescription}</div>
          </div>

          <div>
            <span className="font-bold text-slate-700 block mb-1">Cause of Incident:</span>
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-amber-900 whitespace-pre-line">
              {item.causeOfIncident || 'Pending Investigation'}
            </div>
          </div>

          <div>
            <span className="font-bold text-slate-700 block mb-1">Corrective Action Recommended &amp; Taken:</span>
            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg text-emerald-950 whitespace-pre-line">
              {item.correctiveActionRecommended || 'Pending recommendation'}
              {item.correctiveActionTaken && (
                <div className="mt-2 pt-2 border-t border-emerald-200">
                  <strong>Action Taken:</strong> {item.correctiveActionTaken}
                </div>
              )}
            </div>
          </div>

          {(item.photoBefore || item.photoAfter) && (
            <div className="pt-3 border-t border-slate-200">
              <span className="font-bold text-slate-800 block mb-2 font-mono uppercase tracking-wider text-xs">
                Visual Proof Documentation (Before &amp; After):
              </span>
              <div className="grid grid-cols-2 gap-3">
                {item.photoBefore && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-orange-700 font-mono uppercase block">Before Status (Near Miss Scene)</span>
                    <div className="border border-orange-200 rounded-lg overflow-hidden aspect-video bg-orange-50/30 flex items-center justify-center p-1">
                      <img src={item.photoBefore} alt="Before Near Miss" className="max-h-full max-w-full object-contain rounded" />
                    </div>
                  </div>
                )}
                {item.photoAfter && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-emerald-700 font-mono uppercase block">After Containment (Workplace Safe)</span>
                    <div className="border border-emerald-200 rounded-lg overflow-hidden aspect-video bg-emerald-50/30 flex items-center justify-center p-1">
                      <img src={item.photoAfter} alt="After Containment" className="max-h-full max-w-full object-contain rounded" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
