import React, { useState, useEffect } from 'react';
import { Plus, ShieldAlert, X } from 'lucide-react';
import { AccidentCorrectiveAction, AccidentReport } from '../../types';
import AccidentFishboneDiagram, { IshikawaCausesData } from './AccidentFishboneDiagram';

export function AccidentCoordinatorModal({
  item,
  onClose,
  onUpdateAccident,
}: {
  item: AccidentReport | null;
  onClose: () => void;
  onUpdateAccident: (id: string, data: Partial<AccidentReport>) => Promise<void>;
}) {
  const [coordInvestDate, setCoordInvestDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [coordPpeCauses, setCoordPpeCauses] = useState<string[]>([]);
  const [coordEnvCauses, setCoordEnvCauses] = useState<string[]>([]);
  const [coordMachCauses, setCoordMachCauses] = useState<string[]>([]);
  const [coordInjuredCauses, setCoordInjuredCauses] = useState<string[]>([]);
  const [coordMgmtCauses, setCoordMgmtCauses] = useState<string[]>([]);
  const [coordJobProcCauses, setCoordJobProcCauses] = useState<string[]>([]);
  const [coordWhy1, setCoordWhy1] = useState('');
  const [coordWhy2, setCoordWhy2] = useState('');
  const [coordWhy3, setCoordWhy3] = useState('');
  const [coordWhy4, setCoordWhy4] = useState('');
  const [coordWhy5, setCoordWhy5] = useState('');
  const [coordRootCauseDesc, setCoordRootCauseDesc] = useState('');
  const [coordActions, setCoordActions] = useState<AccidentCorrectiveAction[]>([
    { srNo: 1, correctiveAction: 'One point lesson display on station.', responsibility: 'Gunaji', targetDate: '11-02-2025', status: 'Completed' },
    { srNo: 2, correctiveAction: 'Given awarness & trainning to all team member to wear handgloves', responsibility: 'Gunaji', targetDate: '11-02-2025', status: 'Completed' },
  ]);
  const [coordInvestigators, setCoordInvestigators] = useState<string>(
    'Gunaji Parab\nPrince Yadav, Vishwajit Patil\nAmey Kanjale, Santosh Wankhede'
  );
  const [coordStatus, setCoordStatus] = useState<'Reported by Doctor' | 'Under Coordinator Investigation' | 'Actions In-Progress' | 'Closed'>('Closed');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setCoordInvestDate(
      item.investigationDate || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    );
    setCoordPpeCauses(item.ishikawaCauses?.ppe || []);
    setCoordEnvCauses(item.ishikawaCauses?.environmental || []);
    setCoordMachCauses(item.ishikawaCauses?.machineEquipment || []);
    setCoordInjuredCauses(item.ishikawaCauses?.injuredPerson || []);
    setCoordMgmtCauses(item.ishikawaCauses?.management || []);
    setCoordJobProcCauses(item.ishikawaCauses?.jobProcedure || []);
    setCoordWhy1(item.why1 || '');
    setCoordWhy2(item.why2 || '');
    setCoordWhy3(item.why3 || '');
    setCoordWhy4(item.why4 || '');
    setCoordWhy5(item.why5 || '');
    setCoordRootCauseDesc(item.rootCauseDescription || '');
    setCoordActions(
      item.correctiveActions && item.correctiveActions.length > 0
        ? item.correctiveActions
        : [{ srNo: 1, correctiveAction: 'One point lesson display on station.', responsibility: 'Area Supervisor', targetDate: 'Next Shift', status: 'Completed' }]
    );
    setCoordInvestigators(item.investigators ? item.investigators.join('\n') : 'Gunaji Parab\nPrince Yadav');
    setCoordStatus(item.status || 'Under Coordinator Investigation');
  }, [item]);

  if (!item) return null;

  const toggleFishboneItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setter((prev) => (prev.includes(val) ? prev.filter((i) => i !== val) : [...prev, val]));
  };

  const handleToggleFishboneCategory = (category: keyof IshikawaCausesData, val: string) => {
    if (category === 'ppe') toggleFishboneItem(setCoordPpeCauses, val);
    else if (category === 'environmental') toggleFishboneItem(setCoordEnvCauses, val);
    else if (category === 'machineEquipment') toggleFishboneItem(setCoordMachCauses, val);
    else if (category === 'injuredPerson') toggleFishboneItem(setCoordInjuredCauses, val);
    else if (category === 'management') toggleFishboneItem(setCoordMgmtCauses, val);
    else if (category === 'jobProcedure') toggleFishboneItem(setCoordJobProcCauses, val);
  };

  const handleAddActionRow = () => {
    setCoordActions((prev) => [
      ...prev,
      { srNo: prev.length + 1, correctiveAction: '', responsibility: '', targetDate: new Date().toLocaleDateString('en-GB'), status: 'Pending' },
    ]);
  };

  const handleUpdateActionRow = (idx: number, field: keyof AccidentCorrectiveAction, val: any) => {
    setCoordActions((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const handleDeleteActionRow = (idx: number) => {
    setCoordActions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCoordinatorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const investigatorsList = coordInvestigators
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await onUpdateAccident(item.id, {
        investigationDate: coordInvestDate,
        ishikawaCauses: {
          ppe: coordPpeCauses,
          environmental: coordEnvCauses,
          machineEquipment: coordMachCauses,
          injuredPerson: coordInjuredCauses,
          management: coordMgmtCauses,
          jobProcedure: coordJobProcCauses,
        },
        why1: coordWhy1,
        why2: coordWhy2,
        why3: coordWhy3,
        why4: coordWhy4,
        why5: coordWhy5,
        rootCauseDescription: coordRootCauseDesc,
        correctiveActions: coordActions,
        investigators: investigatorsList,
        status: coordStatus,
        closingDate: coordStatus === 'Closed' ? new Date().toLocaleDateString('en-GB') : '',
      });

      onClose();
      alert('Coordinator Investigation, 5-Why RCA, and Corrective Actions updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to update coordinator investigation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-fade-in max-h-[94vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-50">
          <div className="flex items-center space-x-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-700" />
            <div>
              <span className="text-xs font-bold text-amber-800 uppercase tracking-widest font-mono">
                KSPG/EHS Page 02 · Safety Coordinator Investigation
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Accident #{item.recordNo} · {item.nameOfInjured}
              </h3>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleCoordinatorSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700 space-y-1">
            <div><strong>Injured:</strong> {item.nameOfInjured} ({item.divDepartment}) · <strong>Date:</strong> {item.accidentDate}</div>
            <div><strong>Doctor Findings:</strong> {item.natureOfInjury} on {item.bodyPartInjured} (Reported by {item.medicalOfficerName})</div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-100 pb-1">
              1. Cause(s) of the Incident — Interactive Fishbone Diagram (Click circle to blacken)
            </h4>
            <AccidentFishboneDiagram
              interactive
              problemTitle={item.briefDescription || item.natureOfInjury}
              causes={{
                ppe: coordPpeCauses,
                environmental: coordEnvCauses,
                machineEquipment: coordMachCauses,
                injuredPerson: coordInjuredCauses,
                management: coordMgmtCauses,
                jobProcedure: coordJobProcCauses,
              }}
              onToggleCause={handleToggleFishboneCategory}
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200 bg-amber-500/5 p-4 rounded-xl border border-amber-200">
            <div className="flex items-center justify-between border-b border-amber-200 pb-1">
              <h4 className="font-bold uppercase tracking-wider text-amber-950 font-mono">
                2. Describe the Causes (What went wrong?) · 5-Why Analysis
              </h4>
              <span className="text-xs text-amber-800 font-medium">Mandatory 5-Why Drilldown</span>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Why 1:', val: coordWhy1, set: setCoordWhy1, ph: 'Why did the physical event happen?', req: true },
                { label: 'Why 2:', val: coordWhy2, set: setCoordWhy2, ph: 'Why?', req: true },
                { label: 'Why 3:', val: coordWhy3, set: setCoordWhy3, ph: 'Why?', req: false },
                { label: 'Why 4:', val: coordWhy4, set: setCoordWhy4, ph: 'Why?', req: false },
                { label: 'Why 5:', val: coordWhy5, set: setCoordWhy5, ph: 'Why (Systemic root cause)?', req: false },
              ].map((w) => (
                <div key={w.label} className="flex items-center space-x-2">
                  <span className="w-16 font-mono font-bold text-slate-600 shrink-0">{w.label}</span>
                  <input
                    type="text"
                    placeholder={w.ph}
                    value={w.val}
                    onChange={(e) => w.set(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5"
                    required={w.req}
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Root Cause Synthesis (Final Conclusion)</label>
              <textarea
                rows={2}
                placeholder="Synthesized systemic explanation of what went wrong..."
                value={coordRootCauseDesc}
                onChange={(e) => setCoordRootCauseDesc(e.target.value)}
                className="w-full bg-white border border-amber-300 rounded-lg p-2.5 font-medium"
                required
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-1">
              <h4 className="font-bold uppercase tracking-wider text-slate-900 font-mono">3. Corrective Action(s)</h4>
              <button
                type="button"
                onClick={handleAddActionRow}
                className="flex items-center space-x-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Action Row</span>
              </button>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 font-semibold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-2 py-1.5 w-10 text-center">Sr.</th>
                    <th className="px-3 py-1.5">Corrective Action</th>
                    <th className="px-3 py-1.5 w-36">Responsibility</th>
                    <th className="px-3 py-1.5 w-32">Target Date</th>
                    <th className="px-2 py-1.5 w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {coordActions.map((act, idx) => (
                    <tr key={idx}>
                      <td className="px-2 py-1.5 text-center font-mono font-bold">{idx + 1}</td>
                      <td className="px-2 py-1.5">
                        <input type="text" value={act.correctiveAction} onChange={(e) => handleUpdateActionRow(idx, 'correctiveAction', e.target.value)} placeholder="e.g. One point lesson display on station." className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs" required />
                      </td>
                      <td className="px-2 py-1.5">
                        <input type="text" value={act.responsibility} onChange={(e) => handleUpdateActionRow(idx, 'responsibility', e.target.value)} placeholder="e.g. Gunaji" className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs" required />
                      </td>
                      <td className="px-2 py-1.5">
                        <input type="text" value={act.targetDate} onChange={(e) => handleUpdateActionRow(idx, 'targetDate', e.target.value)} placeholder="e.g. 11-02-2025" className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs font-mono" required />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <button type="button" onClick={() => handleDeleteActionRow(idx)} className="text-slate-400 hover:text-rose-600 p-1">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Investigation Done By (Names, 1 per line)</label>
              <textarea rows={3} value={coordInvestigators} onChange={(e) => setCoordInvestigators(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-medium" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Overall Accident Closure Status</label>
              <select value={coordStatus} onChange={(e) => setCoordStatus(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-bold">
                <option value="Reported by Doctor">Reported by Doctor</option>
                <option value="Under Coordinator Investigation">Under Coordinator Investigation</option>
                <option value="Actions In-Progress">Actions In-Progress</option>
                <option value="Closed">Closed (Investigation &amp; CAPA Verified)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition shadow-sm">
              {isSubmitting ? 'Saving Investigation...' : 'Save 5-Why Investigation & CAPA'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
