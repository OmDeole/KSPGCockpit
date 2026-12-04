import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Gauge,
  Plus,
  Search,
  Download,
  UploadCloud,
  FileSpreadsheet,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  XCircle,
  X,
  Check,
  Sliders,
  Lock,
  Layers
} from 'lucide-react';
import { LineCapacityConfigState, LineCapacityMasterItem } from '../../types';
import lineCapacityService, {
  LineCapacityMasterDTO,
  LineCapacityUploadResponse,
  dtoToLineCapacityConfig,
  dtoToLineCapacityMaster,
} from '../../services/lineCapacityService';
import fgHeaderService, { FGHeaderDTO } from '../../services/fgHeaderService';
import { ApiError } from '../../services/api';

interface LineCapacityMasterManagerProps {
  capacityMasters?: LineCapacityMasterItem[];
  onUpdateCapacityMasters?: (items: LineCapacityMasterItem[]) => void;
  capacityConfig?: LineCapacityConfigState;
  onUpdateCapacityConfig?: (cfg: LineCapacityConfigState) => void;
  canManage?: boolean;
}

function downloadBlobFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const LineCapacityMasterManager: React.FC<LineCapacityMasterManagerProps> = ({
  onUpdateCapacityMasters,
  capacityConfig,
  onUpdateCapacityConfig,
  canManage = true,
}) => {
  const [apiData, setApiData] = useState<LineCapacityMasterDTO[]>([]);
  const [allRecords, setAllRecords] = useState<LineCapacityMasterDTO[]>([]);
  const [fgOptions, setFgOptions] = useState<FGHeaderDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [lineFilter, setLineFilter] = useState<string>('ALL');

  // Inline row editing state (keyed by fg_code)
  const [inlineEditFg, setInlineEditFg] = useState<string | null>(null);
  const [inlineOutput, setInlineOutput] = useState<string>('');
  const [inlineEfficiency, setInlineEfficiency] = useState<string>('');

  // Per-line batch efficiency editing
  const [lineEfficiencyInputs, setLineEfficiencyInputs] = useState<Record<string, string>>({});
  const [applyingLine, setApplyingLine] = useState<string | null>(null);

  // Global config quick bar state
  const [defaultEffPctInput, setDefaultEffPctInput] = useState<string>(
    String(capacityConfig?.defaultEfficiencyPct ?? 80)
  );
  const [hoursPerShiftInput, setHoursPerShiftInput] = useState<string>(
    String(capacityConfig?.hoursPerShift ?? 7.5)
  );
  const [shiftsPerDayInput, setShiftsPerDayInput] = useState<string>(
    String(capacityConfig?.shiftsPerDay ?? 3)
  );
  const [savingConfig, setSavingConfig] = useState(false);

  // Add Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    fg_code: '',
    max_output_per_hr: '100',
    efficiency: '',
  });

  // CSV Upload Modal
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<LineCapacityUploadResponse | null>(null);

  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(null), 8000);
      return () => clearTimeout(t);
    }
  }, [error]);

  const fetchAllAndSync = useCallback(async () => {
    try {
      const all = await lineCapacityService.listAll();
      setAllRecords(all);
      if (onUpdateCapacityMasters) {
        onUpdateCapacityMasters(all.map(dtoToLineCapacityMaster));
      }
    } catch {
      // Non-fatal background sync
    }
  }, [onUpdateCapacityMasters]);

  const fetchConfig = useCallback(async () => {
    try {
      const cfgDto = await lineCapacityService.getConfig();
      const mapped = dtoToLineCapacityConfig(cfgDto);
      setDefaultEffPctInput(String(mapped.defaultEfficiencyPct));
      setHoursPerShiftInput(String(mapped.hoursPerShift));
      setShiftsPerDayInput(String(mapped.shiftsPerDay));
      if (onUpdateCapacityConfig) {
        onUpdateCapacityConfig(mapped);
      }
    } catch {
      // Non-fatal
    }
  }, [onUpdateCapacityConfig]);

  const fetchRates = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const filters: Record<string, string> = { page: String(page) };
        if (searchTerm.trim()) filters.search = searchTerm.trim();
        if (lineFilter !== 'ALL') filters.line = lineFilter;

        const res = await lineCapacityService.list(filters);
        setApiData(res.results);
        setTotalCount(res.count);
        setCurrentPage(res.current_page || page);
        setTotalPages(res.total_pages || 1);
      } catch (err: unknown) {
        const apiErr = err as ApiError;
        setError(apiErr?.message || 'Failed to load line capacity master records.');
      } finally {
        setLoading(false);
      }
    },
    [searchTerm, lineFilter]
  );

  useEffect(() => {
    fetchRates(1);
  }, [fetchRates]);

  useEffect(() => {
    fetchAllAndSync();
    fetchConfig();
    fgHeaderService
      .listAll()
      .then(setFgOptions)
      .catch(() => {});
  }, [fetchAllAndSync, fetchConfig]);

  const uniqueLines = useMemo(() => {
    const set = new Set<string>();
    allRecords.forEach((r) => {
      if (r.line) set.add(r.line);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [allRecords]);

  // Per-line aggregated stats for the Per-Line Efficiency card strip
  const lineSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        line: string;
        count: number;
        effSum: number;
        fgCodes: string[];
        customCount: number;
      }
    >();
    allRecords.forEach((r) => {
      const lineKey = r.line || 'Unassigned';
      const entry = map.get(lineKey) || {
        line: lineKey,
        count: 0,
        effSum: 0,
        fgCodes: [],
        customCount: 0,
      };
      entry.count += 1;
      entry.effSum += Number(r.effective_efficiency || 80);
      entry.fgCodes.push(r.fg_code);
      if (r.efficiency !== null && r.efficiency !== undefined) {
        entry.customCount += 1;
      }
      map.set(lineKey, entry);
    });
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        avgEfficiency: item.count > 0 ? Math.round((item.effSum / item.count) * 10) / 10 : 80,
      }))
      .sort((a, b) => a.line.localeCompare(b.line, undefined, { numeric: true }));
  }, [allRecords]);

  const availableFgsToAdd = useMemo(() => {
    const existingSet = new Set(allRecords.map((r) => r.fg_code));
    return fgOptions.filter((fg) => !existingSet.has(fg.fg_code));
  }, [fgOptions, allRecords]);

  const startInlineEdit = (row: LineCapacityMasterDTO) => {
    if (!canManage) return;
    setInlineEditFg(row.fg_code);
    setInlineOutput(String(row.max_output_per_hr));
    setInlineEfficiency(
      row.efficiency !== null && row.efficiency !== undefined ? String(row.efficiency) : ''
    );
  };

  const cancelInlineEdit = () => {
    setInlineEditFg(null);
    setInlineOutput('');
    setInlineEfficiency('');
  };

  const saveInlineEdit = async (fgCode: string) => {
    if (!canManage) return;
    const parsedOut = Number(inlineOutput);
    if (!Number.isFinite(parsedOut) || parsedOut <= 0) {
      setError('Output/Hr must be a number greater than 0.');
      return;
    }

    let parsedEff: number | null = null;
    if (inlineEfficiency.trim() !== '') {
      const effNum = Number(inlineEfficiency);
      if (!Number.isFinite(effNum) || effNum <= 0 || effNum > 100) {
        setError('Line Efficiency (%) must be between 0 (exclusive) and 100, or blank for default.');
        return;
      }
      parsedEff = effNum;
    }

    setSaving(true);
    setError(null);
    try {
      await lineCapacityService.update(fgCode, {
        max_output_per_hr: parsedOut,
        efficiency: parsedEff,
        reason: `Inline edit for ${fgCode} from Line Capacity Master`,
      });
      setSuccessMsg(`Updated capacity rate for ${fgCode}.`);
      cancelInlineEdit();
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || `Failed to update ${fgCode}.`);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyLineEfficiency = async (line: string, fgCodes: string[], resetToDefault = false) => {
    if (!canManage || fgCodes.length === 0) return;

    let targetEff: number | null = null;
    if (!resetToDefault) {
      const rawVal = (lineEfficiencyInputs[line] || '').trim();
      const numVal = Number(rawVal);
      if (!rawVal || !Number.isFinite(numVal) || numVal <= 0 || numVal > 100) {
        setError(`Enter a valid efficiency % (1–100) for ${line}.`);
        return;
      }
      targetEff = numVal;
    }

    setApplyingLine(line);
    setError(null);
    try {
      await Promise.all(
        fgCodes.map((fgCode) =>
          lineCapacityService.update(fgCode, {
            efficiency: targetEff,
            reason: resetToDefault
              ? `Reset efficiency to plant default for ${line}`
              : `Applied ${targetEff}% per-line efficiency for ${line}`,
          })
        )
      );
      setSuccessMsg(
        resetToDefault
          ? `Reset ${fgCodes.length} FG(s) on ${line} to plant default efficiency.`
          : `Applied ${targetEff}% efficiency across ${fgCodes.length} FG(s) on ${line}.`
      );
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || `Failed to update efficiency for ${line}.`);
    } finally {
      setApplyingLine(null);
    }
  };

  const handleSaveGlobalConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    const effPct = Number(defaultEffPctInput);
    const hrs = Number(hoursPerShiftInput);
    const shifts = Number(shiftsPerDayInput);

    if (!Number.isFinite(effPct) || effPct <= 0 || effPct > 100) {
      setError('Default Efficiency % must be between 1 and 100.');
      return;
    }
    if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 24) {
      setError('Hours per shift must be between 0.5 and 24.');
      return;
    }
    if (!Number.isInteger(shifts) || shifts < 1 || shifts > 4) {
      setError('Shifts per day must be an integer between 1 and 4.');
      return;
    }

    setSavingConfig(true);
    setError(null);
    try {
      const updated = await lineCapacityService.updateConfig({
        default_efficiency: Math.round((effPct / 100) * 10000) / 10000,
        hours_per_shift: hrs,
        shifts_per_day: shifts,
        reason: 'Updated global shift & default efficiency configuration from Master screen',
      });
      if (onUpdateCapacityConfig) {
        onUpdateCapacityConfig(dtoToLineCapacityConfig(updated));
      }
      setSuccessMsg('Updated global efficiency & shift configuration.');
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to update configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;

    if (!addForm.fg_code.trim()) {
      setError('Please select a Finished Good.');
      return;
    }
    const maxOut = Number(addForm.max_output_per_hr);
    if (!Number.isFinite(maxOut) || maxOut <= 0) {
      setError('Output/Hr must be greater than 0.');
      return;
    }

    let effVal: number | null = null;
    if (addForm.efficiency.trim() !== '') {
      const parsedEff = Number(addForm.efficiency);
      if (!Number.isFinite(parsedEff) || parsedEff <= 0 || parsedEff > 100) {
        setError('Efficiency (%) must be between 1 and 100, or left blank for default.');
        return;
      }
      effVal = parsedEff;
    }

    setSaving(true);
    setError(null);
    try {
      await lineCapacityService.create({
        fg_code: addForm.fg_code.trim(),
        max_output_per_hr: maxOut,
        efficiency: effVal,
      });
      setSuccessMsg(`Added capacity rate for ${addForm.fg_code}.`);
      setIsAddModalOpen(false);
      setAddForm({ fg_code: '', max_output_per_hr: '100', efficiency: '' });
      await Promise.all([fetchRates(1), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to add capacity record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: LineCapacityMasterDTO) => {
    if (!canManage) return;
    if (!window.confirm(`Delete capacity rate for ${row.fg_code} (${row.fg_description})?`)) {
      return;
    }
    setError(null);
    try {
      await lineCapacityService.delete(row.fg_code);
      setSuccessMsg(`Deleted capacity record for ${row.fg_code}.`);
      await Promise.all([fetchRates(currentPage), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || `Failed to delete ${row.fg_code}.`);
    }
  };

  const handleUploadCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !uploadFile) return;

    setUploading(true);
    setError(null);
    try {
      const res = await lineCapacityService.uploadCSV(uploadFile);
      setUploadResult(res);
      setSuccessMsg(`Imported ${res.imported_rows} line capacity record(s).`);
      await Promise.all([fetchRates(1), fetchAllAndSync()]);
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to upload line capacity CSV.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    setError(null);
    try {
      const blob = await lineCapacityService.downloadTemplate();
      downloadBlobFile(blob, 'line_capacity_master_template.csv');
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to download CSV template.');
    }
  };

  const handleExportCSV = async () => {
    setError(null);
    try {
      const filters: Record<string, string> = {};
      if (searchTerm.trim()) filters.search = searchTerm.trim();
      if (lineFilter !== 'ALL') filters.line = lineFilter;
      const blob = await lineCapacityService.exportCSV(filters);
      downloadBlobFile(
        blob,
        `line_capacity_master_${new Date().toISOString().slice(0, 10)}.csv`
      );
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to export CSV.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Read-Only Notice for Non-Production Roles */}
      {!canManage && (
        <div className="flex items-center gap-2.5 bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl text-xs font-medium">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Read-only view: switch to the <strong>Production &amp; Shop Floor</strong> persona to edit FG rates, per-line efficiencies, shift settings, or upload CSVs.
          </span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Gauge className="w-6 h-6 text-emerald-600" />
            Line Capacity Master
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure FG output/hr rates and efficiency %. Lines &amp; mini-factories are synced from BOM FG Headers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              fetchRates(currentPage);
              fetchAllAndSync();
              fetchConfig();
            }}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            id="download-capacity-template"
            onClick={handleDownloadTemplate}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Template
          </button>

          <button
            id="export-capacity-csv"
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-500" />
            Export CSV
          </button>

          {canManage && (
            <button
              id="upload-capacity-csv"
              onClick={() => {
                setUploadFile(null);
                setUploadResult(null);
                setIsUploadModalOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors shadow-sm"
            >
              <UploadCloud className="w-4 h-4 text-emerald-600" />
              Upload CSV
            </button>
          )}

          {canManage && (
            <button
              id="add-capacity-rate-btn"
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add FG Rate
            </button>
          )}
        </div>
      </div>

      {/* Global Shift & Default Efficiency Bar */}
      <form
        onSubmit={handleSaveGlobalConfig}
        className="bg-slate-900 text-slate-100 p-4 rounded-xl border border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-2.5">
          <Sliders className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <div className="text-sm font-bold text-white">Plant Shift &amp; Fallback Defaults</div>
            <div className="text-xs text-slate-400">
              Used when an FG has blank efficiency (default 80%) and to convert hours into shifts/day.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            <span>Default Eff %:</span>
            <input
              type="number"
              step="0.5"
              min="1"
              max="100"
              disabled={!canManage}
              value={defaultEffPctInput}
              onChange={(e) => setDefaultEffPctInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            <span>Hrs / Shift:</span>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              disabled={!canManage}
              value={hoursPerShiftInput}
              onChange={(e) => setHoursPerShiftInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            <span>Shifts / Day:</span>
            <input
              type="number"
              step="1"
              min="1"
              max="4"
              disabled={!canManage}
              value={shiftsPerDayInput}
              onChange={(e) => setShiftsPerDayInput(e.target.value)}
              className="w-16 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            />
          </label>

          {canManage && (
            <button
              type="submit"
              disabled={savingConfig}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {savingConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Save Defaults
            </button>
          )}
        </div>
      </form>

      {/* Per-Line Efficiency Strip */}
      {lineSummaries.length > 0 && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-600" />
              Per-Line Efficiency Controls ({lineSummaries.length} Lines)
            </div>
            <span className="text-xs text-slate-400">
              Click a line to filter or apply a uniform efficiency % across all FGs on that line
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {lineSummaries.map((ls) => {
              const isSelected = lineFilter === ls.line;
              const isApplying = applyingLine === ls.line;
              return (
                <div
                  key={ls.line}
                  className={`p-3 rounded-lg border transition-all ${
                    isSelected
                      ? 'border-emerald-400 bg-emerald-50/50 ring-1 ring-emerald-200'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <button
                      type="button"
                      onClick={() => setLineFilter(isSelected ? 'ALL' : ls.line)}
                      className="text-sm font-bold text-slate-900 hover:text-emerald-700 text-left truncate"
                    >
                      {ls.line}
                    </button>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 shrink-0">
                      {ls.count} FG{ls.count !== 1 ? 's' : ''} • Avg {ls.avgEfficiency}%
                    </span>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        step="0.5"
                        placeholder={`${ls.avgEfficiency}%`}
                        value={lineEfficiencyInputs[ls.line] ?? ''}
                        onChange={(e) =>
                          setLineEfficiencyInputs((prev) => ({
                            ...prev,
                            [ls.line]: e.target.value,
                          }))
                        }
                        className="w-20 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={() => handleApplyLineEfficiency(ls.line, ls.fgCodes, false)}
                        className="px-2 py-1 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors disabled:opacity-50"
                      >
                        {isApplying ? '...' : 'Apply'}
                      </button>
                      {ls.customCount > 0 && (
                        <button
                          type="button"
                          disabled={isApplying}
                          onClick={() => handleApplyLineEfficiency(ls.line, ls.fgCodes, true)}
                          className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded transition-colors disabled:opacity-50"
                          title="Reset all FGs on this line to plant default efficiency"
                        >
                          Default
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Line Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="capacity-search-input"
              type="text"
              placeholder="Search FG code, description, line, mini-factory..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            id="capacity-line-filter"
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Lines ({uniqueLines.length})</option>
            {uniqueLines.map((ln) => (
              <option key={ln} value={ln}>
                {ln}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
          <span>
            Showing <strong className="text-slate-900">{apiData.length}</strong> of{' '}
            <strong className="text-slate-900">{totalCount}</strong> capacity records
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4">Line</th>
                <th className="py-3 px-4">Mini Factory</th>
                <th className="py-3 px-4">FG Code (Part no.)</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4 text-right">Output / Hr</th>
                <th className="py-3 px-4 text-right">Line Efficiency %</th>
                <th className="py-3 px-4 text-right">Effective Output / Hr</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading && apiData.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                      <span>Loading line capacity records...</span>
                    </div>
                  </td>
                </tr>
              ) : apiData.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <AlertCircle className="w-8 h-8 text-slate-300" />
                      <p className="font-medium text-slate-700">No line capacity records found</p>
                      <p className="text-xs text-slate-400">
                        Download the CSV template, upload capacities, or add an FG rate manually.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                apiData.map((row) => {
                  const isEditing = inlineEditFg === row.fg_code;
                  const isDefaultEff = row.efficiency === null || row.efficiency === undefined;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800">
                          {row.line || 'Unassigned'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {row.mini_factory || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {row.fg_code}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{row.fg_description}</td>
                      <td className="py-3 px-4 text-right font-mono">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={inlineOutput}
                            onChange={(e) => setInlineOutput(e.target.value)}
                            className="w-24 px-2 py-1 text-right text-xs font-mono border border-emerald-400 rounded focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        ) : (
                          <span className="font-bold text-slate-900">
                            {Number(row.max_output_per_hr).toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            max="100"
                            placeholder={`Default (${defaultEffPctInput}%)`}
                            value={inlineEfficiency}
                            onChange={(e) => setInlineEfficiency(e.target.value)}
                            className="w-28 px-2 py-1 text-right text-xs font-mono border border-emerald-400 rounded focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                        ) : isDefaultEff ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                            Default ({row.effective_efficiency}%)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {row.efficiency}%
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                        {Number(row.effective_output_per_hr).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {canManage ? (
                          isEditing ? (
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => saveInlineEdit(row.fg_code)}
                                disabled={saving}
                                className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                                title="Save"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={cancelInlineEdit}
                                disabled={saving}
                                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                                title="Cancel"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => startInlineEdit(row)}
                                className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                title="Inline Edit Rate & Efficiency"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(row)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete Rate"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )
                        ) : (
                          <span className="text-xs text-slate-400">Read-only</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50 text-xs text-slate-600">
            <div>
              Page <strong className="text-slate-900">{currentPage}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong> ({totalCount} total)
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchRates(currentPage - 1)}
                disabled={currentPage <= 1 || loading}
                className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                onClick={() => fetchRates(currentPage + 1)}
                disabled={currentPage >= totalPages || loading}
                className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add FG Rate Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Gauge className="w-5 h-5 text-emerald-600" />
                Add FG Line Capacity Rate
              </h2>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

              <form onSubmit={handleCreateRecord} className="space-y-4">
              {fgOptions.length === 0 ? (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-bold">No BOM FG Headers found in database.</div>
                  <div>
                    Create FG Headers via BOM / FG Header Master first, or use{' '}
                    <strong>Upload CSV</strong> which automatically registers missing FG Headers.
                  </div>
                </div>
              ) : availableFgsToAdd.length === 0 ? (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  All existing BOM FG Headers already have Line Capacity records configured. You can edit them inline in the table or upload a CSV to add new parts.
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Finished Good (from BOM FG Headers) *
                </label>
                <select
                  required
                  disabled={availableFgsToAdd.length === 0}
                  value={addForm.fg_code}
                  onChange={(e) => setAddForm((prev) => ({ ...prev, fg_code: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
                >
                  <option value="">
                    {availableFgsToAdd.length === 0
                      ? 'No unassigned FG Headers available'
                      : 'Select Finished Good...'}
                  </option>
                  {availableFgsToAdd.map((fg) => (
                    <option key={fg.fg_code} value={fg.fg_code}>
                      {fg.fg_code} — {fg.fg_description} {fg.line ? `(${fg.line})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Output / Hr (100%) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={addForm.max_output_per_hr}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, max_output_per_hr: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Efficiency % (blank = {defaultEffPctInput}%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="100"
                    placeholder={`${defaultEffPctInput} (default)`}
                    value={addForm.efficiency}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, efficiency: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Upload Line Capacity CSV</h3>
                  <p className="text-xs text-slate-500">
                    Bulk upsert FG hourly outputs, efficiencies, and line mappings
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadCSV} className="mt-4 space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Columns: <strong>Lines, Part no., Description, Output/Hr, Line Efficiency</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="text-emerald-700 hover:text-emerald-900 font-semibold underline shrink-0 ml-2"
                >
                  Download Template
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select CSV File
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 border border-slate-200 rounded-lg p-1.5"
                />
              </div>

              {uploadResult && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="font-bold text-slate-800">
                    Batch #{uploadResult.batch_id}: Imported {uploadResult.imported_rows} /{' '}
                    {uploadResult.total_rows} rows ({uploadResult.error_rows} errors)
                  </div>
                  {uploadResult.auto_created_fg_headers && uploadResult.auto_created_fg_headers.length > 0 && (
                    <div className="text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                      Auto-registered {uploadResult.auto_created_fg_headers.length} missing FG Header(s):{' '}
                      <span className="font-mono font-semibold">
                        {uploadResult.auto_created_fg_headers.slice(0, 6).join(', ')}
                        {uploadResult.auto_created_fg_headers.length > 6 ? '…' : ''}
                      </span>
                    </div>
                  )}
                  {uploadResult.errors.length > 0 && (
                    <ul className="list-disc list-inside text-rose-700 max-h-28 overflow-y-auto">
                      {uploadResult.errors.map((errItem, idx) => (
                        <li key={idx}>
                          Row {errItem.row_index} ({errItem.fg_code || 'N/A'}): {errItem.reason}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={uploading || !uploadFile}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
                >
                  {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Upload &amp; Import
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

