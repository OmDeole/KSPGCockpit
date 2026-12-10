import React, { useState } from 'react';
import { AccidentReport } from '../../types';
import { Check, X } from 'lucide-react';
import { CameraModal } from '../../../../ui';
import { accidentPresets } from '../../../../lib/safetyPresets';
import AccidentDoctorClinicalSection from './AccidentDoctorClinicalSection';
import SafetyPhotoCaptureGrid from './SafetyPhotoCaptureGrid';

interface AccidentDoctorFormProps {
  onAddAccident: (acc: Partial<AccidentReport>) => Promise<void>;
  onCancel: () => void;
  onSuccess?: () => void;
}

export default function AccidentDoctorForm({ onAddAccident, onCancel, onSuccess }: AccidentDoctorFormProps) {
  // Section 1: General & Incident Details (Attachment 3 Page 01)
  const [division, setDivision] = useState('Pierburg');
  const [department, setDepartment] = useState('Pierburg (Module line 1)');
  const [accidentDate, setAccidentDate] = useState(new Date().toISOString().split('T')[0]);
  const [accidentTime, setAccidentTime] = useState('20:40');
  const [accidentRepDate, setAccidentRepDate] = useState(new Date().toISOString().split('T')[0]);
  const [leadingActivity, setLeadingActivity] = useState<string[]>(['M/c. Operation']);
  const [otherActivity, setOtherActivity] = useState('');
  const [exactSite, setExactSite] = useState('PIERBURG - MODULE LINE 1');
  const [briefDescription, setBriefDescription] = useState('CUT INJURY ON LEFT HAND THUMB');
  const [immediateActions, setImmediateActions] = useState('Send to 1st aid in company dispensary');

  // Section 2: Injured Person Particulars
  const [injuredName, setInjuredName] = useState('PRINCE YADAV');
  const [ticketNo, setTicketNo] = useState('TS262');
  const [ageYrs, setAgeYrs] = useState('24/M');
  const [shift, setShift] = useState<'1st' | '2nd' | '3rd' | 'General'>('2nd');
  const [agency, setAgency] = useState('Cut injury on left hand thumb');
  const [dutyStartTime, setDutyStartTime] = useState('16:00');
  const [witnessName1, setWitnessName1] = useState('Vishwajit Patil');
  const [witnessName2, setWitnessName2] = useState('Mr. Nitesh Patil');
  const [managerName, setManagerName] = useState('Gunaji Parab');

  // Section 3: MEDICAL OFFICER / DOCTOR CLINICAL SECTION (Compulsory filled by Doctor)
  const [bodyPartInjured, setBodyPartInjured] = useState('LEFT HAND THUMB');
  const [natureOfInjury, setNatureOfInjury] = useState('CUT INJURY');
  const [treatmentGiven, setTreatmentGiven] = useState('CLEANING & DRESSING');
  const [injuredSentHospital, setInjuredSentHospital] = useState('N/A (Treated at Plant OHC)');
  const [resumedDutyDate, setResumedDutyDate] = useState('JOINED AFTER OPD, SAME SHIFT');
  const [mandaysLost, setMandaysLost] = useState<number>(0);
  const [medicalOfficerName, setMedicalOfficerName] = useState('Dr. Arjun Choudhary');

  // Compulsory Before & After Photo Proofs (Replicating Kaizen standard)
  const [photoBefore, setPhotoBefore] = useState(accidentPresets.genericBefore);
  const [photoAfter, setPhotoAfter] = useState(accidentPresets.genericAfter);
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

  const toggleActivity = (activity: string) => {
    setLeadingActivity(prev => 
      prev.includes(activity) ? prev.filter(a => a !== activity) : [...prev, activity]
    );
  };

  const loadPreset = (type: 'thumb' | 'ankle') => {
    if (type === 'thumb') {
      setPhotoBefore(accidentPresets.thumbCutBefore);
      setPhotoAfter(accidentPresets.thumbCutAfter);
      setDivision('Pierburg');
      setDepartment('Pierburg (Module line 1)');
      setAccidentDate('2025-01-11');
      setAccidentTime('20:40');
      setAccidentRepDate('2025-01-11');
      setLeadingActivity(['M/c. Operation']);
      setExactSite('PIERBURG - MODULE LINE 1');
      setBriefDescription('CUT INJURY ON LEFT HAND THUMB. While deburring aluminum casing, sharp edge slipped into glove thumb seam.');
      setImmediateActions('Send to 1st aid in company dispensary. Replaced deburring tool.');
      setInjuredName('PRINCE YADAV');
      setTicketNo('TS262');
      setAgeYrs('24/M');
      setShift('2nd');
      setAgency('Cut injury on left hand thumb');
      setDutyStartTime('16:00');
      setWitnessName1('Vishwajit Patil');
      setWitnessName2('Mr. Nitesh Patil');
      setManagerName('Gunaji Parab');
      setBodyPartInjured('LEFT HAND THUMB');
      setNatureOfInjury('CUT INJURY');
      setTreatmentGiven('CLEANING & DRESSING');
      setInjuredSentHospital('N/A (Treated at Plant OHC)');
      setResumedDutyDate('JOINED AFTER OPD, SAME SHIFT');
      setMandaysLost(0);
      setMedicalOfficerName('Dr. Arjun Choudhary');
    } else {
      setPhotoBefore(accidentPresets.ankleSprainBefore);
      setPhotoAfter(accidentPresets.ankleSprainAfter);
      setDivision('Pierburg');
      setDepartment('Machining Cell 3');
      setAccidentDate('2025-02-14');
      setAccidentTime('14:20');
      setAccidentRepDate('2025-02-14');
      setLeadingActivity(['Matl. Handling']);
      setExactSite('MACHINING CELL 3 GANGWAY');
      setBriefDescription('Right ankle twisted when walking across puddle of hydraulic coolant during tote box transfer.');
      setImmediateActions('First aid applied. Cold ice pack compression administered. Absorbent granules spread on coolant spill.');
      setInjuredName('RAJESH KADAM');
      setTicketNo('MK104');
      setAgeYrs('32/M');
      setShift('1st');
      setAgency('Slip and ankle twist on oily surface');
      setDutyStartTime('07:00');
      setWitnessName1('Suresh More');
      setWitnessName2('Pramod Shinde');
      setManagerName('Amey Kanjale');
      setBodyPartInjured('RIGHT ANKLE');
      setNatureOfInjury('SOFT TISSUE SPRAIN');
      setTreatmentGiven('ICE COMPRESSION, ANALGESIC OINTMENT, CREPE BANDAGE');
      setInjuredSentHospital('City Ortho Clinic (X-Ray cleared)');
      setResumedDutyDate('2025-02-16');
      setMandaysLost(1);
      setMedicalOfficerName('Dr. Meena Rao');
    }
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!injuredName.trim()) {
      setError('Please enter Name of Injured Person.');
      return;
    }
    if (!medicalOfficerName.trim()) {
      setError('Please enter Name of Medical Officer / Doctor submitting this report.');
      return;
    }
    if (!natureOfInjury.trim() || !bodyPartInjured.trim()) {
      setError('Medical details (Nature of Injury & Body Part Injured) are compulsory.');
      return;
    }

    const isBeforePhotoMissing = !photoBefore || photoBefore === accidentPresets.genericBefore;
    const isAfterPhotoMissing = !photoAfter || photoAfter === accidentPresets.genericAfter;

    if (isBeforePhotoMissing && isAfterPhotoMissing) {
      setError('Both BEFORE (Injury/Site) and AFTER (Medical Treatment) visual photos are required (Kaizen standard). Please upload or take photos, or use a quick demo preset.');
      return;
    }
    if (isBeforePhotoMissing) {
      setError('The BEFORE status photo is required to document the injury/site. Please upload or capture photo.');
      return;
    }
    if (isAfterPhotoMissing) {
      setError('The AFTER / medical treatment photo is required. Please upload or capture photo.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const shiftMapped: 'FIRST SHIFT' | 'SECOND SHIFT' | 'THIRD SHIFT' | 'GENERAL SHIFT' = 
      shift === '1st' ? 'FIRST SHIFT' :
      shift === '2nd' ? 'SECOND SHIFT' :
      shift === '3rd' ? 'THIRD SHIFT' : 'GENERAL SHIFT';

    try {
      await onAddAccident({
        division,
        department,
        accidentDate,
        accidentTime,
        accidentRepDate,
        leadingActivity,
        leadingActivityOther: otherActivity,
        briefDescription,
        immediateCorrectiveActions: immediateActions,
        nameOfInjured: injuredName,
        ticketNo,
        divDepartment: department,
        ageGender: ageYrs,
        shift: shiftMapped,
        agency,
        exactSite,
        dutyStartTime,
        witnesses: [
          { name: witnessName1, address: 'Talegaon', ticketNo: '696', sign: 'Yes' },
          { name: witnessName2, address: 'Kanhe', ticketNo: '6330', sign: 'Yes' }
        ],
        managerName,
        plantHeadName: 'Plant Head (Pune)',
        bodyPartInjured,
        natureOfInjury,
        treatmentGivenOHC: treatmentGiven,
        injuredSentHospital,
        resumedDutyDate,
        mandaysLost: Number(mandaysLost) || 0,
        medicalOfficerName,
        medicalReportDate: accidentRepDate,
        photoBefore,
        photoAfter,
        status: 'Reported by Doctor',
        ishikawaCauses: {
          ppe: [],
          environmental: [],
          machineEquipment: [],
          injuredPerson: [],
          management: [],
          jobProcedure: []
        },
        why1: '',
        why2: '',
        why3: '',
        why4: '',
        why5: '',
        rootCauseDescription: '',
        correctiveActions: [],
        investigators: []
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err?.message || 'Failed to submit Accident Report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden max-w-5xl mx-auto my-6">
      
      {/* Title Header (Kaizen Look & Feel) */}
      <div className="bg-slate-900 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
              Submodule 3: Doctor Initiation Portal
            </span>
            <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono uppercase tracking-wider">
              OHC Medical Officer
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-wide mt-1 flex items-center space-x-2">
            <span>KSPG / EHS ACCIDENT REPORT (Page 01 of 02)</span>
          </h2>
        </div>
        
        {/* Test Preset Buttons */}
        <div className="flex items-center space-x-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Demo Presets:</span>
          <button
            type="button"
            onClick={() => loadPreset('thumb')}
            className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition cursor-pointer"
          >
            🩹 Thumb Cut (Pierburg)
          </button>
          <button
            type="button"
            onClick={() => loadPreset('ankle')}
            className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-slate-700 transition cursor-pointer"
          >
            🦶 Ankle Sprain (Machining)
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



        {/* SECTION 1: INCIDENT METADATA */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono block">
            1. Accident General Information (Page 01 Header)
          </span>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Division</label>
              <input
                type="text"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Department Occurred</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Accident Date</label>
              <input
                type="date"
                value={accidentDate}
                onChange={(e) => setAccidentDate(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Accident Time (hh:mm)</label>
              <input
                type="time"
                value={accidentTime}
                onChange={(e) => setAccidentTime(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-slate-800"
                required
              />
            </div>
          </div>

          {/* Leading Activity Checkboxes (Attachment 3 Page 01 format) */}
          <div className="pt-2 border-t border-slate-200">
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 font-mono">
              Leading Activity:
            </label>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
              {['M/c. Operation', 'Matl. Handling', 'Maintenance', 'Office work', 'Driving', 'Other'].map(act => (
                <label key={act} className="flex items-center space-x-2 cursor-pointer bg-white px-3 py-1.5 border border-slate-200 rounded-lg hover:border-slate-400">
                  <input
                    type="checkbox"
                    checked={leadingActivity.includes(act)}
                    onChange={() => toggleActivity(act)}
                    className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4"
                  />
                  <span>{act}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 2: INJURED PERSON & INCIDENT DETAILS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Injured Person Info */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono block">
              2. Injured Person Details
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Name of Injured *</label>
                <input
                  type="text"
                  value={injuredName}
                  onChange={(e) => setInjuredName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Ticket No. *</label>
                <input
                  type="text"
                  value={ticketNo}
                  onChange={(e) => setTicketNo(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Age / Gender</label>
                <input
                  type="text"
                  value={ageYrs}
                  onChange={(e) => setAgeYrs(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium"
                  placeholder="e.g. 24/M"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Shift</label>
                <select
                  value={shift}
                  onChange={(e) => setShift(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-sm font-medium"
                >
                  <option value="1st">1st Shift</option>
                  <option value="2nd">2nd Shift</option>
                  <option value="3rd">3rd Shift</option>
                  <option value="General">General</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Duty Start Time</label>
                <input
                  type="time"
                  value={dutyStartTime}
                  onChange={(e) => setDutyStartTime(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-sm font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Agency (What caused injury?)</label>
              <input
                type="text"
                value={agency}
                onChange={(e) => setAgency(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium"
                placeholder="e.g. Cut injury on left hand thumb from casing flash"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Exact Site of Accident</label>
              <input
                type="text"
                value={exactSite}
                onChange={(e) => setExactSite(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium"
              />
            </div>
          </div>

          {/* Description & Immediate Action */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono block">
              3. Description &amp; Immediate Action
            </span>

            <div>
              <label className="block text-xs font-bold text-rose-900 uppercase tracking-wider mb-1">
                Brief Description of Accident <span className="text-red-500">*</span>
              </label>
              <textarea
                value={briefDescription}
                onChange={(e) => setBriefDescription(e.target.value)}
                rows={3}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                placeholder="Explain what happened, when, and how it happened..."
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                Immediate Corrective Actions Initiated / Taken
              </label>
              <textarea
                value={immediateActions}
                onChange={(e) => setImmediateActions(e.target.value)}
                rows={2}
                className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. Sent to 1st aid in company dispensary. Machine stopped..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Witness 1</label>
                <input
                  type="text"
                  value={witnessName1}
                  onChange={(e) => setWitnessName1(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  placeholder="Witness Name"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1 font-mono">Witness 2</label>
                <input
                  type="text"
                  value={witnessName2}
                  onChange={(e) => setWitnessName2(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  placeholder="Witness Name"
                />
              </div>
            </div>
          </div>

        </div>

        <AccidentDoctorClinicalSection
          bodyPartInjured={bodyPartInjured}
          setBodyPartInjured={setBodyPartInjured}
          natureOfInjury={natureOfInjury}
          setNatureOfInjury={setNatureOfInjury}
          treatmentGiven={treatmentGiven}
          setTreatmentGiven={setTreatmentGiven}
          injuredSentHospital={injuredSentHospital}
          setInjuredSentHospital={setInjuredSentHospital}
          resumedDutyDate={resumedDutyDate}
          setResumedDutyDate={setResumedDutyDate}
          mandaysLost={mandaysLost}
          setMandaysLost={setMandaysLost}
          medicalOfficerName={medicalOfficerName}
          setMedicalOfficerName={setMedicalOfficerName}
        />

        <SafetyPhotoCaptureGrid
          title="📸 BEFORE & AFTER VISUAL PROOF DOCUMENTATION"
          showCompulsoryBadge
          beforeLabel="Photo: BEFORE (Injury / Incident Site)"
          afterLabel="Photo: AFTER (Medical Treatment / Guard)"
          beforeAlt="Accident Injury / Site Before"
          afterAlt="Medical Treatment After"
          photoBefore={photoBefore}
          photoAfter={photoAfter}
          defaultBefore={accidentPresets.genericBefore}
          defaultAfter={accidentPresets.genericAfter}
          onOpenCamera={setCameraTarget}
          onPhotoUpload={handlePhotoUpload}
        />

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-slate-200 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            Cancel &amp; Return to Register
          </button>
          
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-xl shadow-md transition flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Routing to Safety Coordinator...' : 'Submit Doctor Accident Report'}</span>
            </button>
          </div>
        </div>

      </form>

      {/* Live Device Camera Modal */}
      {cameraTarget && (
        <CameraModal
          isOpen={true}
          title={`Capture ${cameraTarget === 'before' ? 'BEFORE (Injury / Incident)' : 'AFTER (Treatment / Safe)'} Photo`}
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
