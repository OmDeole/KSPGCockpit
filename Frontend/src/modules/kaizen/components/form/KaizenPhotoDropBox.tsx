import React from 'react';
import { Camera, Check, Clipboard, Upload } from 'lucide-react';

interface KaizenPhotoDropBoxProps {
  target: 'before' | 'after';
  headerLabel: string;
  emptyTitle: string;
  altText: string;
  photoUrl: string | null;
  hoveredTarget: 'before' | 'after' | null;
  focusedTarget: 'before' | 'after' | null;
  pasteFeedback: { target: 'before' | 'after'; message: string; type: 'success' | 'info' } | null;
  onHoverChange: (target: 'before' | 'after' | null) => void;
  onFocusChange: (target: 'before' | 'after' | null) => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onPasteClick: () => void;
  onOpenCamera: () => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function KaizenPhotoDropBox({
  target,
  headerLabel,
  emptyTitle,
  altText,
  photoUrl,
  hoveredTarget,
  focusedTarget,
  pasteFeedback,
  onHoverChange,
  onFocusChange,
  onPaste,
  onPasteClick,
  onOpenCamera,
  onUpload,
}: KaizenPhotoDropBoxProps) {
  const isHighlighted = focusedTarget === target || hoveredTarget === target;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold text-slate-600 uppercase font-mono">{headerLabel}</span>
          {photoUrl ? (
            <span className="text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.5 rounded font-mono">
              ✓ Attached
            </span>
          ) : (
            <span className="text-xs font-bold bg-red-100 text-red-800 border border-red-300 px-1.5 py-0.5 rounded font-mono animate-pulse">
              ⚠️ Required *
            </span>
          )}
        </div>
        {isHighlighted && (
          <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded animate-fade-in flex items-center gap-1">
            <Clipboard className="w-3 h-3" /> Ready for Ctrl+V
          </span>
        )}
      </div>

      <div
        id={`photo-box-${target}`}
        tabIndex={0}
        onMouseEnter={() => onHoverChange(target)}
        onMouseLeave={() => onHoverChange(null)}
        onFocus={() => onFocusChange(target)}
        onBlur={() => onFocusChange(null)}
        onPaste={onPaste}
        className={`bg-white border-2 border-dashed rounded-xl overflow-hidden aspect-video relative flex items-center justify-center p-2 group shadow-inner transition outline-none cursor-pointer ${
          isHighlighted
            ? 'border-indigo-500 ring-4 ring-indigo-500/20 bg-indigo-50/20'
            : photoUrl
              ? 'border-emerald-300 ring-2 ring-emerald-500/10'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400'
        }`}
      >
        {pasteFeedback && pasteFeedback.target === target && (
          <div className={`absolute top-2 left-2 right-2 z-30 text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-1.5 transition-all ${
            pasteFeedback.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-100'
          }`}>
            <Check className="w-3.5 h-3.5" />
            <span>{pasteFeedback.message}</span>
          </div>
        )}

        {photoUrl ? (
          <>
            <img
              src={photoUrl}
              alt={altText}
              className="max-h-full max-w-full object-contain rounded"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex flex-wrap items-center justify-center gap-2 p-3 transition-all backdrop-blur-[1px]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPasteClick();
                }}
                className="text-xs text-white font-bold bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1 shadow"
                title="Paste new image from clipboard (Ctrl+V)"
              >
                <Clipboard className="w-3.5 h-3.5" /> Paste (Ctrl+V)
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCamera();
                }}
                className="text-xs text-white font-bold bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1 shadow"
              >
                <Camera className="w-3.5 h-3.5" /> Retake Photo
              </button>
              <label
                onClick={(e) => e.stopPropagation()}
                className="cursor-pointer text-xs text-white font-bold bg-slate-900/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1 shadow"
              >
                <Upload className="w-3.5 h-3.5" /> Replace Photo
                <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
              </label>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2.5 text-slate-400 w-full h-full p-2 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 group-hover:bg-indigo-50 group-hover:border-indigo-200 transition">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">{emptyTitle}</p>
              <p className="text-xs text-slate-400">
                Paste copied image with <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded border border-indigo-200">Ctrl+V</span> or choose:
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPasteClick();
                }}
                className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition"
                title="Paste image directly from clipboard (Ctrl+V)"
              >
                <Clipboard className="w-3.5 h-3.5 text-indigo-600" /> Paste (Ctrl+V)
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCamera();
                }}
                className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition"
              >
                <Camera className="w-3.5 h-3.5" /> Camera
              </button>
              <label
                onClick={(e) => e.stopPropagation()}
                className="cursor-pointer text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition"
              >
                <Upload className="w-3.5 h-3.5" /> Upload
                <input type="file" accept="image/*" onChange={onUpload} className="hidden" />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
