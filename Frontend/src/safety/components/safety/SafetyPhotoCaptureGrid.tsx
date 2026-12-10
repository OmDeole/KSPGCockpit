import React from 'react';
import { Camera, Upload } from 'lucide-react';

interface SafetyPhotoCaptureGridProps {
  title: string;
  showCompulsoryBadge?: boolean;
  beforeLabel: string;
  afterLabel: string;
  beforeAlt: string;
  afterAlt: string;
  photoBefore: string;
  photoAfter: string;
  defaultBefore: string;
  defaultAfter: string;
  onOpenCamera: (target: 'before' | 'after') => void;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>, target: 'before' | 'after') => void;
}

export default function SafetyPhotoCaptureGrid({
  title,
  showCompulsoryBadge = false,
  beforeLabel,
  afterLabel,
  beforeAlt,
  afterAlt,
  photoBefore,
  photoAfter,
  defaultBefore,
  defaultAfter,
  onOpenCamera,
  onPhotoUpload,
}: SafetyPhotoCaptureGridProps) {
  const renderSlot = (
    target: 'before' | 'after',
    label: string,
    alt: string,
    src: string,
    defaultSrc: string
  ) => {
    const attached = Boolean(src && src !== defaultSrc);
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-700 uppercase font-mono">{label}</span>
            {attached ? (
              <span className="text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 rounded font-mono">
                ✓ Attached
              </span>
            ) : (
              <span className="text-xs font-bold bg-red-100 text-red-800 border border-red-300 px-1.5 py-0.5 rounded font-mono animate-pulse">
                ⚠️ Required *
              </span>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => onOpenCamera(target)}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-800 flex items-center space-x-1 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Take Photo</span>
            </button>
            <label className="cursor-pointer text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onPhotoUpload(e, target)}
                className="hidden"
              />
            </label>
          </div>
        </div>
        <div
          className={`bg-white border rounded-xl overflow-hidden aspect-video relative flex items-center justify-center p-2 group shadow-inner transition ${
            attached ? 'border-emerald-300 ring-2 ring-emerald-500/10' : 'border-red-300 bg-red-50/20'
          }`}
        >
          <img src={src} alt={alt} className="max-h-full max-w-full object-contain rounded" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all gap-2">
            <button
              type="button"
              onClick={() => onOpenCamera(target)}
              className="text-xs text-white font-bold bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg border border-white/20 cursor-pointer"
            >
              Take Photo
            </button>
            <label className="cursor-pointer text-xs text-white font-bold bg-slate-900/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-white/20">
              Upload Photo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onPhotoUpload(e, target)}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-2 gap-2">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
          <span>{title}</span>
          <span className="text-red-500 font-bold text-sm">*</span>
        </h3>
        {showCompulsoryBadge && (
          <span className="text-xs font-bold text-red-700 bg-red-100 border border-red-200 px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider shrink-0">
            Compulsory Photos Required
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderSlot('before', beforeLabel, beforeAlt, photoBefore, defaultBefore)}
        {renderSlot('after', afterLabel, afterAlt, photoAfter, defaultAfter)}
      </div>
    </div>
  );
}
