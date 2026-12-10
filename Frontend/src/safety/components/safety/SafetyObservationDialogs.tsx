import React, { useState, useEffect } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { SafetyObservation } from '../../types';
import RiskAssessmentMatrix from './RiskAssessmentMatrix';

interface RaiseModalProps {
  open: boolean;
  onClose: () => void;
  onAddObservation: (data: Partial<SafetyObservation>) => Promise<void>;
}

export function SafetyObservationRaiseDialog({ open, onClose, onAddObservation }: RaiseModalProps) {
  const [newDate, setNewDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
  );
  const [newShift, setNewShift] = useState<'A' | 'B' | 'C' | 'General'>('A');
  const [newRaisedBy, setNewRaisedBy] = useState('');
  const [newMinifactory, setNewMinifactory] = useState('MF1');
  const [newLine, setNewLine] = useState('');
  const [newStation, setNewStation] = useState('');
  const [newLegend, setNewLegend] = useState<'Unsafe condition' | 'Unsafe act'>('Unsafe condition');
  const [newBeforeCondition, setNewBeforeCondition] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const handleRaiseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRaisedBy.trim() || !newStation.trim() || !newBeforeCondition.trim()) {
      alert('Please fill Raised by, Station, and Before condition fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      await onAddObservation({
        date: newDate,
        shift: newShift,
        raisedBy: newRaisedBy,
        minifactory: newMinifactory,
        line: newLine || 'General Line',
        station: newStation,
        legend: newLegend,
        beforeCondition: newBeforeCondition,
        photoBefore: '',
        status: 'Open',
      });
      onClose();
      setNewRaisedBy('');
      setNewLine('');
      setNewStation('');
      setNewBeforeCondition('');
      alert('Safety Observation successfully logged! Sent to Safety Coordinator for review and Category/CAPA assignment.');
    } catch (err) {
      console.error(err);
      alert('Failed to save observation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-xl overflow-hidden my-8 animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Raise Safety Observation</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleRaiseSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="text"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shift</label>
              <select
                value={newShift}
                onChange={(e) => setNewShift(e.target.value as any)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="A">Shift A</option>
                <option value="B">Shift B</option>
                <option value="C">Shift C</option>
                <option value="General">General Shift</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Raised by (Your Name / Ticket No) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Sagar Fadtare (Technician)"
              value={newRaisedBy}
              onChange={(e) => setNewRaisedBy(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Minifactory</label>
              <select
                value={newMinifactory}
                onChange={(e) => setNewMinifactory(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="MF1">MF1 (Chassis &amp; Assembly)</option>
                <option value="MF2">MF2 (Machining &amp; Powertrain)</option>
                <option value="MF3">MF3 (Electronics &amp; Final)</option>
                <option value="Engineering">Engineering &amp; Labs</option>
                <option value="Warehouse">Warehouse &amp; Logistics</option>
                <option value="Facilities">Plant Facilities</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Line / Area</label>
              <input
                type="text"
                placeholder="e.g. Line 2, Testing Bay"
                value={newLine}
                onChange={(e) => setNewLine(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Station / Exact Spot <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Drinking water point, Stn 04"
                value={newStation}
                onChange={(e) => setNewStation(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Legend</label>
              <div className="flex items-center space-x-2 pt-1">
                <label className="flex items-center space-x-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    checked={newLegend === 'Unsafe condition'}
                    onChange={() => setNewLegend('Unsafe condition')}
                    className="text-amber-600 focus:ring-amber-500"
                  />
                  <span>Unsafe condition</span>
                </label>
                <label className="flex items-center space-x-1.5 text-xs text-slate-700 cursor-pointer ml-3">
                  <input
                    type="radio"
                    checked={newLegend === 'Unsafe act'}
                    onChange={() => setNewLegend('Unsafe act')}
                    className="text-rose-600 focus:ring-rose-500"
                  />
                  <span>Unsafe act</span>
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Before Condition Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Explain exactly what you observed (e.g. While feeding water chances of fallen on air filter unit...)"
              value={newBeforeCondition}
              onChange={(e) => setNewBeforeCondition(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 focus:ring-2 focus:ring-amber-500"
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
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Observation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CoordinatorModalProps {
  item: SafetyObservation | null;
  onClose: () => void;
  onUpdateObservation: (id: string, data: Partial<SafetyObservation>) => Promise<void>;
}

export function SafetyObservationCoordinatorDialog({ item, onClose, onUpdateObservation }: CoordinatorModalProps) {
  const [coordCategory, setCoordCategory] = useState<'A' | 'B' | 'C'>('B');
  const [coordICA, setCoordICA] = useState('');
  const [coordTargetDate, setCoordTargetDate] = useState('');
  const [coordICAStatus, setCoordICAStatus] = useState<'Open' | 'Closed'>('Open');
  const [coordWhy1, setCoordWhy1] = useState('');
  const [coordWhy2, setCoordWhy2] = useState('');
  const [coordWhy3, setCoordWhy3] = useState('');
  const [coordWhy4, setCoordWhy4] = useState('');
  const [coordWhy5, setCoordWhy5] = useState('');
  const [coordRootCause, setCoordRootCause] = useState('');
  const [coordPCA, setCoordPCA] = useState('');
  const [coordResponsibility, setCoordResponsibility] = useState('');
  const [coordDueDate, setCoordDueDate] = useState('');
  const [coordClosingDate, setCoordClosingDate] = useState('');
  const [coordStatus, setCoordStatus] = useState<'Open' | 'In-Progress' | 'Closed'>('Open');
  const [coordHospArea, setCoordHospArea] = useState('');
  const [coordHospStatus, setCoordHospStatus] = useState<'Open' | 'Closed' | 'NA'>('Open');
  const [coordName, setCoordName] = useState('Safety Coordinator');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setCoordCategory(item.category || 'B');
    setCoordICA(item.ica || '');
    setCoordTargetDate(item.targetDate || '');
    setCoordICAStatus(item.icaStatus || 'Open');
    setCoordWhy1(item.why1 || '');
    setCoordWhy2(item.why2 || '');
    setCoordWhy3(item.why3 || '');
    setCoordWhy4(item.why4 || '');
    setCoordWhy5(item.why5 || '');
    setCoordRootCause(item.rootCause || '');
    setCoordPCA(item.pca || '');
    setCoordResponsibility(item.responsibility || '');
    setCoordDueDate(item.dueDate || '');
    setCoordClosingDate(item.closingDate || '');
    setCoordStatus(item.status || 'Open');
    setCoordHospArea(item.horizontalDeploymentArea || '');
    setCoordHospStatus(item.horizontalDeploymentStatus || 'Open');
    setCoordName(item.coordinatorName || 'Safety Coordinator');
  }, [item]);

  if (!item) return null;

  const handleCoordinatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onUpdateObservation(item.id, {
        category: coordCategory,
        ica: coordICA,
        targetDate: coordTargetDate,
        icaStatus: coordICAStatus,
        why1: coordWhy1,
        why2: coordWhy2,
        why3: coordWhy3,
        why4: coordWhy4,
        why5: coordWhy5,
        rootCause: coordRootCause,
        pca: coordPCA,
        responsibility: coordResponsibility,
        dueDate: coordDueDate,
        closingDate: coordClosingDate,
        status: coordStatus,
        horizontalDeploymentArea: coordHospArea,
        horizontalDeploymentStatus: coordHospStatus,
        coordinatorName: coordName,
      });
      onClose();
      alert('Safety Coordinator review and 5-Why CAPA successfully updated!');
    } catch (err) {
      console.error(err);
      alert('Failed to update coordinator assessment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-fade-in max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-500/10">
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-amber-700" />
            <div>
              <span className="text-xs font-bold text-amber-800 uppercase tracking-widest font-mono">
                Stage 2 · Safety Coordinator Assessment
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Observation #{item.srNo} · {item.station}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCoordinatorSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-1">
            <div className="font-bold text-slate-900 flex items-center justify-between">
              <span>Initial Finding (Raised by: {item.raisedBy} on {item.date})</span>
              <span className="font-mono text-slate-500">{item.minifactory} · {item.station}</span>
            </div>
            <div className="text-slate-700 mt-1 italic">"{item.beforeCondition}"</div>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-100 pb-1">
              1. Classification &amp; Immediate Corrective Action (ICA)
            </h4>
            <RiskAssessmentMatrix
              compact
              initialLikelihood={coordCategory === 'A' ? 4 : coordCategory === 'B' ? 3 : 2}
              initialSeverity={coordCategory === 'A' ? 4 : coordCategory === 'B' ? 3 : 2}
              onSelectPriority={(res) => setCoordCategory(res.category)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category A, B, C <span className="text-rose-500">*</span>
                </label>
                <select
                  value={coordCategory}
                  onChange={(e) => setCoordCategory(e.target.value as any)}
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                >
                  <option value="A">Category A (High Risk / Stop Work / Imminent Hazard)</option>
                  <option value="B">Category B (Medium Risk / Unsafe Condition)</option>
                  <option value="C">Category C (Low Risk / Housekeeping / Awareness)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ICA Target Date</label>
                <input
                  type="text"
                  placeholder="e.g. 14-Oct-26"
                  value={coordTargetDate}
                  onChange={(e) => setCoordTargetDate(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ICA Status</label>
                <select
                  value={coordICAStatus}
                  onChange={(e) => setCoordICAStatus(e.target.value as any)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ICA (Immediate Containment / Corrective Action)
              </label>
              <input
                type="text"
                placeholder="e.g. Installed temporary drip tray and rerouted dispenser overflow pipe"
                value={coordICA}
                onChange={(e) => setCoordICA(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-100 pb-1 flex items-center justify-between">
              <span>2. 5-Why Root Cause Analysis</span>
              <span className="text-xs text-slate-500 font-normal">Iterative root cause drill-down</span>
            </h4>
            <div className="space-y-2">
              {[
                { label: 'Why 1:', val: coordWhy1, set: setCoordWhy1, ph: 'Why did this occur?' },
                { label: 'Why 2:', val: coordWhy2, set: setCoordWhy2, ph: 'Why?' },
                { label: 'Why 3:', val: coordWhy3, set: setCoordWhy3, ph: 'Why?' },
                { label: 'Why 4:', val: coordWhy4, set: setCoordWhy4, ph: 'Why?' },
                { label: 'Why 5:', val: coordWhy5, set: setCoordWhy5, ph: 'Why (systemic cause)?' },
              ].map((w) => (
                <div key={w.label} className="flex items-center space-x-2 text-xs">
                  <span className="w-14 font-mono font-bold text-slate-500 shrink-0">{w.label}</span>
                  <input
                    type="text"
                    placeholder={w.ph}
                    value={w.val}
                    onChange={(e) => w.set(e.target.value)}
                    className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Root Cause (Final Synthesis)</label>
              <textarea
                rows={2}
                placeholder="Synthesized systemic root cause..."
                value={coordRootCause}
                onChange={(e) => setCoordRootCause(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-100 pb-1">
              3. Permanent Corrective Action (PCA) &amp; Horizontal Closure
            </h4>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">PCA (Permanent Corrective Action)</label>
              <textarea
                rows={2}
                placeholder="e.g. Fabricated permanent 1.8m acrylic splash barrier and standardized clearance rule..."
                value={coordPCA}
                onChange={(e) => setCoordPCA(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Responsibility</label>
                <input
                  type="text"
                  placeholder="e.g. Manoj Shinde"
                  value={coordResponsibility}
                  onChange={(e) => setCoordResponsibility(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                <input
                  type="text"
                  placeholder="e.g. 20-Oct-26"
                  value={coordDueDate}
                  onChange={(e) => setCoordDueDate(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Closing Date</label>
                <input
                  type="text"
                  placeholder="e.g. 19-Oct-26"
                  value={coordClosingDate}
                  onChange={(e) => setCoordClosingDate(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Overall Status</label>
                <select
                  value={coordStatus}
                  onChange={(e) => setCoordStatus(e.target.value as any)}
                  className="w-full text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                >
                  <option value="Open">Open</option>
                  <option value="In-Progress">In-Progress</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Horizontal Deployment Area</label>
                <input
                  type="text"
                  placeholder="e.g. All MF1, MF2, MF3 water points"
                  value={coordHospArea}
                  onChange={(e) => setCoordHospArea(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deployment Status</label>
                <select
                  value={coordHospStatus}
                  onChange={(e) => setCoordHospStatus(e.target.value as any)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                  <option value="NA">Not Applicable (NA)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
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
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              {isSubmitting ? 'Saving...' : 'Save Coordinator Assessment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SafetyObservationDetailDialog({
  item,
  onClose,
}: {
  item: SafetyObservation | null;
  onClose: () => void;
}) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden my-8 animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-base font-bold text-slate-900">Safety Observation #{item.srNo} · Details</h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div><span className="text-slate-500 font-mono">Date:</span> <strong className="text-slate-800">{item.date} (Shift {item.shift})</strong></div>
            <div><span className="text-slate-500 font-mono">Raised By:</span> <strong className="text-slate-800">{item.raisedBy}</strong></div>
            <div><span className="text-slate-500 font-mono">Minifactory &amp; Line:</span> <strong className="text-slate-800">{item.minifactory} / {item.line || 'N/A'}</strong></div>
            <div><span className="text-slate-500 font-mono">Station:</span> <strong className="text-slate-800">{item.station}</strong></div>
            <div><span className="text-slate-500 font-mono">Legend:</span> <strong className="text-slate-800">{item.legend}</strong></div>
            <div><span className="text-slate-500 font-mono">Category:</span> <strong className="text-slate-800">{item.category ? `Category ${item.category}` : 'Pending Assignment'}</strong></div>
          </div>

          <div>
            <span className="font-bold text-slate-700 block mb-1">Before Condition:</span>
            <div className="bg-slate-100 p-3 rounded-lg text-slate-800">{item.beforeCondition}</div>
          </div>

          <div>
            <span className="font-bold text-slate-700 block mb-1">Immediate Corrective Action (ICA):</span>
            <div className="bg-slate-100 p-3 rounded-lg text-slate-800">{item.ica || 'Pending coordinator review'}</div>
          </div>

          {item.rootCause && (
            <div>
              <span className="font-bold text-slate-700 block mb-1">Root Cause (5-Why):</span>
              <div className="bg-slate-100 p-3 rounded-lg text-slate-800">{item.rootCause}</div>
            </div>
          )}

          {item.pca && (
            <div>
              <span className="font-bold text-slate-700 block mb-1">Permanent Action (PCA):</span>
              <div className="bg-slate-100 p-3 rounded-lg text-slate-800">{item.pca}</div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div><span className="text-slate-500">Responsibility:</span> <strong>{item.responsibility || '—'}</strong></div>
            <div><span className="text-slate-500">Closing Date:</span> <strong>{item.closingDate || 'Open'}</strong></div>
            <div><span className="text-slate-500">Deployment Area:</span> <strong>{item.horizontalDeploymentArea || '—'}</strong></div>
            <div><span className="text-slate-500">Status:</span> <strong>{item.status}</strong></div>
          </div>

          {(item.photoBefore || item.photoAfter) && (
            <div className="pt-3 border-t border-slate-200">
              <span className="font-bold text-slate-800 block mb-2 font-mono uppercase tracking-wider text-xs">
                Visual Proof Documentation (Before &amp; After):
              </span>
              <div className="grid grid-cols-2 gap-3">
                {item.photoBefore && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-red-700 font-mono uppercase block">Before Status (Hazard)</span>
                    <div className="border border-red-200 rounded-lg overflow-hidden aspect-video bg-red-50/30 flex items-center justify-center p-1">
                      <img src={item.photoBefore} alt="Before Hazard" className="max-h-full max-w-full object-contain rounded" />
                    </div>
                  </div>
                )}
                {item.photoAfter && (
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-emerald-700 font-mono uppercase block">After Improvement (Safe)</span>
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
