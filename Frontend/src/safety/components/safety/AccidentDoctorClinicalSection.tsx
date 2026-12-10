import React from 'react';
import { HeartPulse } from 'lucide-react';

interface AccidentDoctorClinicalSectionProps {
  bodyPartInjured: string;
  setBodyPartInjured: (v: string) => void;
  natureOfInjury: string;
  setNatureOfInjury: (v: string) => void;
  treatmentGiven: string;
  setTreatmentGiven: (v: string) => void;
  injuredSentHospital: string;
  setInjuredSentHospital: (v: string) => void;
  resumedDutyDate: string;
  setResumedDutyDate: (v: string) => void;
  mandaysLost: number;
  setMandaysLost: (v: number) => void;
  medicalOfficerName: string;
  setMedicalOfficerName: (v: string) => void;
}

export default function AccidentDoctorClinicalSection({
  bodyPartInjured,
  setBodyPartInjured,
  natureOfInjury,
  setNatureOfInjury,
  treatmentGiven,
  setTreatmentGiven,
  injuredSentHospital,
  setInjuredSentHospital,
  resumedDutyDate,
  setResumedDutyDate,
  mandaysLost,
  setMandaysLost,
  medicalOfficerName,
  setMedicalOfficerName,
}: AccidentDoctorClinicalSectionProps) {
  return (
    <div className="border-2 border-indigo-200 bg-indigo-50/40 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-indigo-200 pb-2">
        <div className="flex items-center space-x-2">
          <HeartPulse className="w-5 h-5 text-indigo-600" />
          <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
            THIS SECTION TO BE FILLED BY MEDICAL OFFICER (Doctor / OHC)
          </h3>
        </div>
        <span className="text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider">
          Doctor Verified
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            Body Part Injured <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={bodyPartInjured}
            onChange={(e) => setBodyPartInjured(e.target.value)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm font-bold text-indigo-950"
            placeholder="e.g. LEFT HAND THUMB"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            Nature of Injury <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={natureOfInjury}
            onChange={(e) => setNatureOfInjury(e.target.value)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm font-bold text-indigo-950"
            placeholder="e.g. CUT INJURY, SPRAIN, BURN"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            What Treatment Given at O.H.C.
          </label>
          <input
            type="text"
            value={treatmentGiven}
            onChange={(e) => setTreatmentGiven(e.target.value)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm"
            placeholder="e.g. CLEANING & DRESSING, TETANUS"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-1">
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            Injured Sent to Hospital?
          </label>
          <input
            type="text"
            value={injuredSentHospital}
            onChange={(e) => setInjuredSentHospital(e.target.value)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm"
            placeholder="Hospital Name or N/A"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            Resumed Duty Date
          </label>
          <input
            type="text"
            value={resumedDutyDate}
            onChange={(e) => setResumedDutyDate(e.target.value)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm"
            placeholder="e.g. JOINED SAME SHIFT"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            Mandays Lost
          </label>
          <input
            type="number"
            min="0"
            value={mandaysLost}
            onChange={(e) => setMandaysLost(parseInt(e.target.value) || 0)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm font-bold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1 font-mono">
            Doctor Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={medicalOfficerName}
            onChange={(e) => setMedicalOfficerName(e.target.value)}
            className="w-full bg-white border border-indigo-300 rounded-lg px-3 py-1.5 text-sm font-bold text-indigo-950"
            placeholder="Dr. Arjun Choudhary"
            required
          />
        </div>
      </div>
    </div>
  );
}
