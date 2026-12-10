import React, { useMemo, useState } from 'react';
import { Edit3, Printer, ShieldAlert, Stethoscope } from 'lucide-react';
import { AccidentReport } from '../../types';
import AccidentFishboneDiagram from './AccidentFishboneDiagram';
import AccidentReportPrintView from './AccidentReportPrintView';
import { AccidentDoctorModal } from './AccidentDoctorModal';
import { AccidentCoordinatorModal } from './AccidentCoordinatorModal';

interface AccidentSubmoduleProps {
  accidents: AccidentReport[];
  onAddAccident: (data: Partial<AccidentReport>) => Promise<void>;
  onUpdateAccident: (id: string, data: Partial<AccidentReport>) => Promise<void>;
  isCoordinatorRole?: boolean;
  isDoctorRole?: boolean;
  onNavigateRaise?: () => void;
}

export default function AccidentSubmodule({
  accidents,
  onAddAccident,
  onUpdateAccident,
  isCoordinatorRole = false,
  isDoctorRole = false,
  onNavigateRaise,
}: AccidentSubmoduleProps) {
  const [searchTerm] = useState('');
  const [statusFilter] = useState('All');

  const [isDoctorRaiseModalOpen, setIsDoctorRaiseModalOpen] = useState(false);
  const [coordinatorModalItem, setCoordinatorModalItem] = useState<AccidentReport | null>(null);
  const [printModalReport, setPrintModalReport] = useState<AccidentReport | null>(null);

  const filteredAccidents = useMemo(() => {
    return accidents.filter((acc) => {
      const matchesSearch =
        !searchTerm ||
        acc.recordNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.nameOfInjured.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.briefDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.medicalOfficerName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All' ? true : acc.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [accidents, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full font-mono">
                Submodule 03 · KSPG/EHS Official Form
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-mono">2-Page Compliance Standard</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">Accident Reporting &amp; 5-Why Investigation</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isDoctorRole ? (
              <button
                onClick={() => (onNavigateRaise ? onNavigateRaise() : setIsDoctorRaiseModalOpen(true))}
                className="flex items-center space-x-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Stethoscope className="w-4 h-4" />
                <span>Raise Accident Report (Doctor)</span>
              </button>
            ) : (
              <span className="px-3 py-1.5 bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-mono font-semibold flex items-center space-x-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-rose-600" />
                <span>Doctor (OHC) Role Only to Raise</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredAccidents.map((acc) => {
          const isPendingCoord = acc.status === 'Reported by Doctor' || !acc.rootCauseDescription;
          return (
            <div
              key={acc.id}
              className={`bg-white border rounded-2xl p-5 shadow-xs transition-all ${
                isPendingCoord ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-start space-x-3.5">
                  <div
                    className={`p-2.5 rounded-xl font-bold text-sm font-mono shrink-0 ${
                      acc.mandaysLost > 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {acc.recordNo}
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 text-base">{acc.nameOfInjured}</span>
                      <span className="text-xs text-slate-500 font-mono">({acc.ticketNo} · {acc.divDepartment})</span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          acc.status === 'Closed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : acc.status === 'Reported by Doctor'
                              ? 'bg-rose-100 text-rose-800 animate-pulse'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {acc.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      <strong>Accident Date:</strong> {acc.accidentDate} at {acc.accidentTime} (Shift: {acc.shift}) ·{' '}
                      <strong>Site:</strong> {acc.exactSite || acc.department}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => setPrintModalReport(acc)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition"
                    title="View & Print Official 2-Page Form"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-600" />
                    <span>View Official 2-Page Form</span>
                  </button>

                  {isCoordinatorRole && (
                    <button
                      onClick={() => setCoordinatorModalItem(acc)}
                      className="flex items-center space-x-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg text-xs font-bold transition"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-rose-700" />
                      <span>Coordinator Investigation &amp; 5-Why</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center space-x-1.5 text-slate-900 font-bold border-b border-slate-200 pb-1">
                    <Stethoscope className="w-4 h-4 text-rose-600" />
                    <span>Medical Officer (Doctor) Assessment</span>
                    {acc.medicalRedacted && (
                      <span className="ml-auto text-xs font-medium text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                        Safety Review Subset Only
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div><span className="text-slate-500">Body Part:</span> <strong className="text-rose-950 uppercase">{acc.bodyPartInjured}</strong></div>
                    <div><span className="text-slate-500">Nature:</span> <strong className="text-rose-950 uppercase">{acc.natureOfInjury}</strong></div>
                    <div>
                      <span className="text-slate-500">Treatment at OHC:</span>{' '}
                      <strong className={acc.medicalRedacted ? 'text-slate-500 italic' : 'text-slate-800'}>
                        {acc.medicalRedacted ? 'Restricted (Medical Officer & Coordinator)' : acc.treatmentGivenOHC}
                      </strong>
                    </div>
                    <div><span className="text-slate-500">Mandays Lost:</span> <strong className="font-mono text-slate-800">{acc.mandaysLost}</strong></div>
                  </div>
                  <div className="text-xs pt-1 border-t border-slate-200/60 flex justify-between text-slate-500 font-mono">
                    <span>Medical Officer: {acc.medicalOfficerName}</span>
                    <span>Resumed: {acc.resumedDutyDate}</span>
                  </div>
                </div>

                <div className="bg-amber-50/40 border border-amber-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center space-x-1.5 text-amber-950 font-bold border-b border-amber-200 pb-1">
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    <span>Safety Coordinator 5-Why RCA &amp; Corrective Action</span>
                  </div>
                  {acc.rootCauseDescription ? (
                    <div className="space-y-1.5 text-xs">
                      <div>
                        <strong className="text-amber-900">Root Cause (5-Why):</strong>
                        <div className="text-slate-800 italic mt-0.5">{acc.rootCauseDescription}</div>
                      </div>
                      <div className="pt-1 text-slate-600">
                        <strong>Corrective Actions:</strong> {acc.correctiveActions?.length || 0} active/completed actions logged.
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-700 italic py-2">
                      Pending coordinator 5-Why root cause breakdown and action assignment.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <AccidentFishboneDiagram
                  causes={acc.ishikawaCauses}
                  problemTitle={acc.briefDescription || acc.natureOfInjury}
                />
              </div>

              {(acc.photoBefore || acc.photoAfter) && (
                <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
                  {acc.photoBefore && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-rose-700 font-mono uppercase block">📸 Before (Incident / Injury)</span>
                      <div className="border border-rose-200 rounded-lg overflow-hidden h-28 bg-rose-50/20 flex items-center justify-center p-1">
                        <img src={acc.photoBefore} alt="Before Incident" className="max-h-full max-w-full object-contain rounded" />
                      </div>
                    </div>
                  )}
                  {acc.photoAfter && (
                    <div className="space-y-1">
                      <span className="text-xs font-bold text-emerald-700 font-mono uppercase block">📸 After (Treatment / Safeguard)</span>
                      <div className="border border-emerald-200 rounded-lg overflow-hidden h-28 bg-emerald-50/20 flex items-center justify-center p-1">
                        <img src={acc.photoAfter} alt="After Treatment" className="max-h-full max-w-full object-contain rounded" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isDoctorRole && (
        <AccidentDoctorModal
          open={isDoctorRaiseModalOpen}
          onClose={() => setIsDoctorRaiseModalOpen(false)}
          onAddAccident={onAddAccident}
        />
      )}

      {isCoordinatorRole && (
        <AccidentCoordinatorModal
          item={coordinatorModalItem}
          onClose={() => setCoordinatorModalItem(null)}
          onUpdateAccident={onUpdateAccident}
        />
      )}

      {printModalReport && (
        <AccidentReportPrintView report={printModalReport} onClose={() => setPrintModalReport(null)} />
      )}
    </div>
  );
}
