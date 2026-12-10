import React, { useState } from 'react';
import { Stethoscope, X } from 'lucide-react';
import { AccidentReport, AccidentWitness } from '../../types';

export function AccidentDoctorModal({
  open,
  onClose,
  onAddAccident,
}: {
  open: boolean;
  onClose: () => void;
  onAddAccident: (data: Partial<AccidentReport>) => Promise<void>;
}) {
  const [docDivision, setDocDivision] = useState('Pierburg');
  const [docAccidentDate, setDocAccidentDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [docAccidentRepDate] = useState(() =>
    new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [docDepartment, setDocDepartment] = useState('Pierburg (Module line 1)');
  const [docAccidentTime, setDocAccidentTime] = useState('08:40 PM');
  const [docLeadingActivities, setDocLeadingActivities] = useState<string[]>(['M/c. Operation']);
  const [docBriefDescription, setDocBriefDescription] = useState('CUT INJURY ON LEFT HAND THUMB');
  const [docImmediateActions] = useState('Send to 1st aid in company dispensary');

  const [docInjuredName, setDocInjuredName] = useState('');
  const [docTicketNo, setDocTicketNo] = useState('');
  const [docDivDept] = useState('PIERBURG');
  const [docAgeGender, setDocAgeGender] = useState('25/M');
  const [docShift, setDocShift] = useState<'FIRST SHIFT' | 'SECOND SHIFT' | 'THIRD SHIFT' | 'GENERAL SHIFT'>('SECOND SHIFT');
  const [docAgency, setDocAgency] = useState('Cut injury on left hand thumb');
  const [docExactSite, setDocExactSite] = useState('PIERBURG - MODULE LINE 1');
  const [docDutyStartTime, setDocDutyStartTime] = useState('04:00 PM');
  const [docResAddress] = useState('Talegaon, Pune');

  const [docWitness1Name] = useState('Vishwajit Patil');
  const [docWitness1Address] = useState('Talegoan');
  const [docWitness1Ticket] = useState('696');
  const [docWitness2Name] = useState('Mr.Nitesh Patil');
  const [docWitness2Address] = useState('Kanhe');
  const [docWitness2Ticket] = useState('6330');

  const [docManagerName] = useState('Sunil More');
  const [docManagerExtn] = useState('4210');
  const [docPlantHeadName] = useState('Rajesh Kulkarni');

  const [docBodyPartInjured, setDocBodyPartInjured] = useState('LEFT HAND THUMB');
  const [docNatureOfInjury, setDocNatureOfInjury] = useState('CUT INJURY');
  const [docTreatmentGivenOHC, setDocTreatmentGivenOHC] = useState('CLEANING & DRESSING');
  const [docHospitalSent, setDocHospitalSent] = useState('N/A (Dispensary OHC First-Aid)');
  const [docResumedDutyDate, setDocResumedDutyDate] = useState('JOINED AFTER OPD, SAME SHIFT');
  const [docMandaysLost, setDocMandaysLost] = useState<number>(0);
  const [docDoctorName, setDocDoctorName] = useState('Dr. ARJUN CHOUDHARY');
  const [docDoctorSign, setDocDoctorSign] = useState('Dr. A. Choudhary (MBBS / EHS Physician)');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  const toggleLeadingActivity = (act: string) => {
    setDocLeadingActivities((prev) => (prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]));
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docInjuredName.trim() || !docBriefDescription.trim() || !docDoctorName.trim()) {
      alert('Please fill Name of Injured, Brief Description, and Doctor Name.');
      return;
    }
    setIsSubmitting(true);
    try {
      const witnesses: AccidentWitness[] = [];
      if (docWitness1Name.trim()) {
        witnesses.push({ name: docWitness1Name, address: docWitness1Address, ticketNo: docWitness1Ticket, sign: 'Signed' });
      }
      if (docWitness2Name.trim()) {
        witnesses.push({ name: docWitness2Name, address: docWitness2Address, ticketNo: docWitness2Ticket, sign: 'Signed' });
      }

      await onAddAccident({
        division: docDivision,
        accidentDate: docAccidentDate,
        accidentRepDate: docAccidentRepDate,
        department: docDepartment,
        accidentTime: docAccidentTime,
        leadingActivity: docLeadingActivities,
        leadingActivityOther: '',
        briefDescription: docBriefDescription,
        immediateCorrectiveActions: docImmediateActions,
        nameOfInjured: docInjuredName,
        ticketNo: docTicketNo,
        divDepartment: docDivDept,
        ageGender: docAgeGender,
        shift: docShift,
        agency: docAgency,
        exactSite: docExactSite,
        dutyStartTime: docDutyStartTime,
        resAddressInjured: docResAddress,
        witnesses,
        managerName: docManagerName,
        managerExtn: docManagerExtn,
        plantHeadName: docPlantHeadName,
        bodyPartInjured: docBodyPartInjured,
        natureOfInjury: docNatureOfInjury,
        treatmentGivenOHC: docTreatmentGivenOHC,
        injuredSentHospital: docHospitalSent,
        resumedDutyDate: docResumedDutyDate,
        mandaysLost: docMandaysLost,
        medicalOfficerName: docDoctorName,
        medicalOfficerSign: docDoctorSign,
        medicalReportDate: docAccidentRepDate,
        status: 'Reported by Doctor',
        ishikawaCauses: {
          ppe: ['Operator not wear handgloves'],
          environmental: [],
          machineEquipment: ['Sharp edge/oily/odd size material'],
          injuredPerson: ['Operator Negligence'],
          management: [],
          jobProcedure: [],
        },
        why1: 'Operator suffered an injury while operating machinery without full protective gear.',
        why2: 'Protective gear was not worn at the active workstation.',
        why3: 'Operator found gloves cumbersome during high-precision manipulation.',
        why4: 'Station SOP did not enforce ergonomic light-dexterity safety gloves.',
        why5: 'Task risk assessment lacked ergonomic dexterity evaluation.',
        rootCauseDescription: 'Absence of ergonomic dexterity-rated safety gloves and lack of supervisor enforcement.',
      });

      onClose();
      setDocInjuredName('');
      setDocTicketNo('');
      alert('Accident Report successfully submitted by Medical Officer! Forwarded to Safety Coordinator for 5-Why Investigation and Corrective Actions.');
    } catch (err) {
      console.error(err);
      alert('Failed to submit accident report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-fade-in max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-rose-50">
          <div className="flex items-center space-x-2.5">
            <Stethoscope className="w-5 h-5 text-rose-600" />
            <div>
              <span className="text-xs font-bold text-rose-800 uppercase tracking-widest font-mono">
                KSPG/EHS ACCIDENT REPORT · Page 01
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Raise Accident Report (Raised by Doctor / Process Owner)
              </h3>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleDoctorSubmit} className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
          <div className="space-y-3">
            <h4 className="font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-100 pb-1">
              1. Incident &amp; Shift Information (Within 08 Hrs of Accident)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Division</label>
                <input type="text" value={docDivision} onChange={(e) => setDocDivision(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5" required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Accident Date</label>
                <input type="text" value={docAccidentDate} onChange={(e) => setDocAccidentDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-mono" required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Accident Time</label>
                <input type="text" value={docAccidentTime} onChange={(e) => setDocAccidentTime(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-mono" required />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Department where accident occurred</label>
                <input type="text" value={docDepartment} onChange={(e) => setDocDepartment(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5" required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Exact Site of Accident</label>
                <input type="text" value={docExactSite} onChange={(e) => setDocExactSite(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5" required />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">Leading Activity</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {['M/c. Operation', 'Matl. Handling', 'Maintenance', 'Office work', 'Driving', 'Other'].map((act) => (
                  <label key={act} className="flex items-center space-x-1.5 cursor-pointer">
                    <input type="checkbox" checked={docLeadingActivities.includes(act)} onChange={() => toggleLeadingActivity(act)} className="rounded text-rose-600 focus:ring-rose-500" />
                    <span>{act}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Brief Description of Accident (Explain What happened, When &amp; How it happened?) <span className="text-rose-500">*</span>
              </label>
              <textarea rows={2} value={docBriefDescription} onChange={(e) => setDocBriefDescription(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5" required />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-bold uppercase tracking-wider text-slate-900 font-mono border-b border-slate-100 pb-1">
              2. Injured Person Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Name of Injured <span className="text-rose-500">*</span></label>
                <input type="text" placeholder="e.g. PRINCE YADAV" value={docInjuredName} onChange={(e) => setDocInjuredName(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5" required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ticket No. <span className="text-rose-500">*</span></label>
                <input type="text" placeholder="e.g. TS262" value={docTicketNo} onChange={(e) => setDocTicketNo(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-mono" required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Age / Gender</label>
                <input type="text" placeholder="e.g. 24/M" value={docAgeGender} onChange={(e) => setDocAgeGender(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Shift</label>
                <select value={docShift} onChange={(e) => setDocShift(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                  <option value="FIRST SHIFT">FIRST SHIFT</option>
                  <option value="SECOND SHIFT">SECOND SHIFT</option>
                  <option value="THIRD SHIFT">THIRD SHIFT</option>
                  <option value="GENERAL SHIFT">GENERAL SHIFT</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Duty Start Time</label>
                <input type="text" value={docDutyStartTime} onChange={(e) => setDocDutyStartTime(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Agency (Caused Injury)</label>
                <input type="text" value={docAgency} onChange={(e) => setDocAgency(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5" />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t-2 border-rose-300 bg-rose-50/50 p-4 rounded-xl">
            <div className="flex items-center space-x-2 text-rose-900 font-bold border-b border-rose-200 pb-1">
              <Stethoscope className="w-4 h-4 text-rose-600" />
              <span className="uppercase tracking-wider font-mono">3. This Section TO BE FILLED BY MEDICAL OFFICER (Doctor)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-rose-950 mb-1">Body Part Injured <span className="text-rose-500">*</span></label>
                <input type="text" placeholder="e.g. LEFT HAND THUMB" value={docBodyPartInjured} onChange={(e) => setDocBodyPartInjured(e.target.value)} className="w-full bg-white border border-rose-300 rounded-lg px-3 py-1.5 font-bold uppercase" required />
              </div>
              <div>
                <label className="block font-semibold text-rose-950 mb-1">Nature of Injury <span className="text-rose-500">*</span></label>
                <input type="text" placeholder="e.g. CUT INJURY, LACERATION, CONTUSION" value={docNatureOfInjury} onChange={(e) => setDocNatureOfInjury(e.target.value)} className="w-full bg-white border border-rose-300 rounded-lg px-3 py-1.5 font-bold uppercase" required />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">What Treatment given at O.H.C. (Dispensary) <span className="text-rose-500">*</span></label>
              <input type="text" placeholder="e.g. CLEANING & DRESSING, TETANUS TOXOID" value={docTreatmentGivenOHC} onChange={(e) => setDocTreatmentGivenOHC(e.target.value)} className="w-full bg-white border border-rose-300 rounded-lg px-3 py-1.5" required />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Injured Sent to which Hospital</label>
                <input type="text" value={docHospitalSent} onChange={(e) => setDocHospitalSent(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Resumed Duty Date</label>
                <input type="text" value={docResumedDutyDate} onChange={(e) => setDocResumedDutyDate(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mandays Lost</label>
                <input type="number" min={0} value={docMandaysLost} onChange={(e) => setDocMandaysLost(Number(e.target.value) || 0)} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-mono font-bold" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block font-semibold text-rose-950 mb-1">Name of Medical Officer (Doctor) <span className="text-rose-500">*</span></label>
                <input type="text" placeholder="e.g. Dr. ARJUN CHOUDHARY" value={docDoctorName} onChange={(e) => setDocDoctorName(e.target.value)} className="w-full bg-white border border-rose-300 rounded-lg px-3 py-1.5 font-bold" required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Doctor Signature / Credential</label>
                <input type="text" value={docDoctorSign} onChange={(e) => setDocDoctorSign(e.target.value)} className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 italic" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold transition shadow-sm">
              {isSubmitting ? 'Submitting Form...' : 'Submit Doctor Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
