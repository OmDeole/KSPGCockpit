import React from 'react';
import { ShieldAlert, Camera, ZoomIn, PackageCheck } from 'lucide-react';
import { RedFlag } from '../../../../types';

interface ZoomTarget {
  url: string;
  title: string;
  subtitle?: string;
}

export function RedFlagSlide1Initiator({
  redFlag,
  onZoomPhoto
}: {
  redFlag: RedFlag;
  onZoomPhoto: (target: ZoomTarget) => void;
}) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-sm grid grid-cols-2 md:grid-cols-4 gap-4 text-sm font-mono">
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">1A. Raised By (Initiator)</span>
          <span className="font-bold text-slate-900 text-base">{redFlag.raisedBy}</span>
          <span className="text-xs text-rose-700 block mt-0.5">Dept: {redFlag.raisedByDepartment}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">1B. Raised On (Target Person)</span>
          <span className="font-bold text-slate-900 text-base">{redFlag.targetPerson || redFlag.targetDepartment}</span>
          <span className="text-xs text-amber-700 block mt-0.5">Target: {redFlag.targetDepartment}</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">Plant Location &amp; Machine</span>
          <span className="font-bold text-slate-900 text-base">{redFlag.stationName}</span>
          <span className="text-xs text-slate-600 block mt-0.5">{redFlag.lineAreaName} ({redFlag.mfName})</span>
        </div>
        <div>
          <span className="text-slate-500 block text-xs uppercase font-bold">Defect Classification &amp; 5M</span>
          <span className="font-bold text-slate-900 text-base">{redFlag.redFlagType}</span>
          <span className="text-xs text-indigo-700 block mt-0.5">5M: {redFlag.category5M || 'Method'} · {redFlag.severity || 'Major'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-rose-800 font-mono flex items-center space-x-2 border-b border-slate-200 pb-3">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <span>Point-of-Defect / Anomaly Statement</span>
            </h3>
            <p className="mt-4 text-base sm:text-lg font-medium text-slate-900 leading-relaxed bg-rose-50/50 p-5 rounded-xl border border-rose-100">
              {redFlag.redFlagDescription || 'No anomaly description logged.'}
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs font-mono space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500 font-bold uppercase">Timestamp (T0):</span>
              <span className="font-bold text-rose-700">{redFlag.raisedTimestamp || redFlag.raisedDate || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-bold uppercase">Occurrence Frequency:</span>
              <span className="font-bold text-slate-800">{redFlag.repetitiveOccurrence || 'First Time'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-sm font-black uppercase text-rose-700 font-mono flex items-center gap-2">
              <Camera className="w-4 h-4 text-rose-600" />
              <span>Point-of-Defect Photo (Before Status - T0)</span>
            </span>
            {redFlag.evidencePhoto && (
              <button
                type="button"
                onClick={() => onZoomPhoto({
                  url: redFlag.evidencePhoto,
                  title: `Point-of-Defect Evidence [${redFlag.redFlagNo}]`,
                  subtitle: `Raised by ${redFlag.raisedBy} (${redFlag.raisedByDepartment}) on ${redFlag.raisedDate}`
                })}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 transition cursor-pointer flex items-center gap-1 text-xs font-mono font-bold"
                title="Zoom Photo"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Zoom</span>
              </button>
            )}
          </div>

          <div className="aspect-video bg-rose-50/30 rounded-xl overflow-hidden border border-rose-200 flex items-center justify-center relative group">
            {redFlag.evidencePhoto ? (
              <img
                crossOrigin="anonymous"
                src={redFlag.evidencePhoto}
                alt="Defect"
                className="w-full h-full object-contain cursor-pointer transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                  const parent = (e.target as HTMLElement).parentElement;
                  if (parent && !parent.querySelector('.offline-fallback')) {
                    const fallback = document.createElement('span');
                    fallback.className = 'offline-fallback text-xs text-slate-400 font-mono text-center px-1';
                    fallback.textContent = '📷 Defect Photo (Offline)';
                    parent.appendChild(fallback);
                  }
                }}
                onClick={() => onZoomPhoto({
                  url: redFlag.evidencePhoto,
                  title: `Point-of-Defect Evidence [${redFlag.redFlagNo}]`,
                  subtitle: `Raised by ${redFlag.raisedBy} (${redFlag.raisedByDepartment})`
                })}
              />
            ) : (
              <span className="text-xs text-slate-400 font-mono">No Point-of-Defect Photo Uploaded</span>
            )}
          </div>

          <div className="text-xs text-slate-500 font-mono flex justify-between items-center pt-1">
            <span>* Compulsory visual evidence at detection</span>
            <span className="text-rose-700 font-bold">Uploaded by Initiator</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RedFlagSlide2Containment({
  redFlag,
  onZoomPhoto
}: {
  redFlag: RedFlag;
  onZoomPhoto: (target: ZoomTarget) => void;
}) {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-amber-700" />
            <span className="text-xs font-black uppercase text-amber-950 font-mono tracking-wide">
              Stage 2 Execution by Target Person: {redFlag.targetPerson || redFlag.targetDepartment}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-slate-900 text-white px-4 py-2 rounded-xl text-center font-mono">
            <span className="text-xs text-slate-400 block uppercase">Time Gap (T0➔T1)</span>
            <span className="text-base font-black text-amber-400">
              {redFlag.containmentTimeGap || '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-rose-700 uppercase font-mono flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-600" />
              1. Initiator: Point of Defect (T0)
            </span>
            <span className="text-xs font-mono text-slate-500">
              {redFlag.raisedTimestamp || redFlag.raisedDate}
            </span>
          </div>
          <div className="aspect-video bg-rose-50/40 rounded-xl overflow-hidden border border-rose-200 flex items-center justify-center">
            {redFlag.evidencePhoto ? (
              <img
                crossOrigin="anonymous"
                src={redFlag.evidencePhoto}
                alt="T0 Defect"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                  const parent = (e.target as HTMLElement).parentElement;
                  if (parent && !parent.querySelector('.offline-fallback')) {
                    const fallback = document.createElement('span');
                    fallback.className = 'offline-fallback text-xs text-slate-400 font-mono text-center px-1';
                    fallback.textContent = '📷 Defect Photo (Offline)';
                    parent.appendChild(fallback);
                  }
                }}
              />
            ) : (
              <span className="text-xs text-slate-400">No Photo</span>
            )}
          </div>
        </div>

        <div className="bg-white border-2 border-emerald-300 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
            <span className="text-xs font-bold text-emerald-700 uppercase font-mono flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              2. Target Person: Containment Photo (T1)
            </span>
            {redFlag.countermeasurePhoto && (
              <button
                type="button"
                onClick={() => onZoomPhoto({
                  url: redFlag.countermeasurePhoto!,
                  title: `Target Containment Proof [${redFlag.redFlagNo}]`,
                  subtitle: `Executed by ${redFlag.actionTakenBy || redFlag.targetPerson}`
                })}
                className="p-1.5 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-emerald-700 transition cursor-pointer flex items-center gap-1 text-xs font-mono font-bold"
              >
                <ZoomIn className="w-4 h-4" />
                <span>Zoom</span>
              </button>
            )}
          </div>
          <div className="aspect-video bg-emerald-50/40 rounded-xl overflow-hidden border border-emerald-200 flex items-center justify-center">
            {redFlag.countermeasurePhoto || redFlag.closureEvidence ? (
              <img
                crossOrigin="anonymous"
                src={redFlag.countermeasurePhoto || redFlag.closureEvidence}
                alt="T1 Containment"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                  const parent = (e.target as HTMLElement).parentElement;
                  if (parent && !parent.querySelector('.offline-fallback')) {
                    const fallback = document.createElement('span');
                    fallback.className = 'offline-fallback text-xs text-slate-400 font-mono text-center px-1';
                    fallback.textContent = '📷 Containment Photo (Offline)';
                    parent.appendChild(fallback);
                  }
                }}
              />
            ) : (
              <span className="text-xs text-amber-700 font-bold font-mono">Pending Target Person T1 Photo</span>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-xs font-black uppercase text-slate-900 font-mono tracking-wider border-b border-slate-200 pb-2">
          Immediate 4D Quarantine &amp; Sorting Controls Data
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-rose-50/60 p-3.5 rounded-xl border border-rose-200">
            <span className="text-xs font-mono uppercase text-rose-800 font-bold block">Quarantined WIP</span>
            <span className="text-2xl font-black font-mono text-rose-700 block mt-1">{redFlag.suspectQtyQuarantined || 0} pcs</span>
            <span className="text-xs text-rose-700 mt-0.5 block">Held in Red Bay</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-xs font-mono uppercase text-slate-500 font-bold block">Quarantine Tag No</span>
            <span className="text-base font-bold font-mono text-slate-900 block mt-1">{redFlag.quarantineTagNo || `QT-${redFlag.redFlagNo}`}</span>
            <span className="text-xs text-slate-500 mt-0.5 block">{redFlag.quarantineLocation || '—'}</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-xs font-mono uppercase text-slate-500 font-bold block">100% Sorting Count</span>
            <span className="text-base font-bold font-mono text-slate-900 block mt-1">
              {redFlag.sortingQtyInspected || (redFlag.suspectQtyQuarantined ? redFlag.suspectQtyQuarantined * 3 : 0)} pcs
            </span>
            <span className="text-xs text-emerald-700 font-mono font-bold mt-0.5 block">
              {redFlag.sortingQtyOk || 0} OK · {redFlag.sortingQtyRejected || 0} Scrap
            </span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <span className="text-xs font-mono uppercase text-slate-500 font-bold block">Action Taken By</span>
            <span className="text-base font-bold text-slate-900 block mt-1">{redFlag.actionTakenBy || redFlag.targetPerson}</span>
            <span className="text-xs text-slate-500 mt-0.5 block font-mono">Date: {redFlag.actionTakenDate || redFlag.raisedDate}</span>
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1">
          <span className="text-xs font-mono uppercase font-bold text-slate-500 block">
            Immediate Containment Description:
          </span>
          <p className="text-sm font-medium text-slate-900 leading-relaxed">
            {redFlag.containmentAction || redFlag.immediateActionTaken || 'Immediate machine stop, batch quarantine, and parameter check performed.'}
          </p>
        </div>
      </div>
    </div>
  );
}
