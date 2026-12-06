import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Factory,
  Gauge,
  Layers,
  Loader2,
  Lock,
  RefreshCw,
  Settings2,
  Sun,
  TrendingUp,
  X,
  XCircle
} from 'lucide-react';
import {
  CapacityCriticality,
  CapacityForecastResult,
  LineCapacitySummary,
  LineCapacityWeekResult,
  WeekDefinition,
} from '../../types';
import { MonthSelect, TodayButton } from '../PeriodControls';

interface OperationalLineCapacityViewProps {
  capacityResult: LineCapacityWeekResult;
  capacityForecast?: CapacityForecastResult;
  weeks: WeekDefinition[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  selectedWeekId: string;
  onSelectWeek: (weekId: string) => void;
  onToday?: () => void;
  canManage?: boolean;
  loading?: boolean;
  togglingLine?: string | null;
  error?: string | null;
  onClearError?: () => void;
  onToggleSunday: (lineName: string, enabled: boolean) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
  onNavigateToMaster?: () => void;
}

const CRITICALITY_STYLES: Record<
  CapacityCriticality,
  {
    card: string;
    badge: string;
    bar: string;
    label: string;
  }
> = {
  CRITICAL: {
    card: 'border-rose-300 bg-rose-50/35 ring-1 ring-rose-200',
    badge: 'bg-rose-600 text-white border-rose-700',
    bar: 'bg-rose-600',
    label: 'CRITICAL',
  },
  MEDIUM: {
    card: 'border-amber-300 bg-amber-50/30 ring-1 ring-amber-200',
    badge: 'bg-amber-500 text-white border-amber-600',
    bar: 'bg-amber-500',
    label: 'MEDIUM',
  },
  LOW: {
    card: 'border-emerald-200 bg-white',
    badge: 'bg-emerald-600 text-white border-emerald-700',
    bar: 'bg-emerald-500',
    label: 'LOW',
  },
};

export const OperationalLineCapacityView: React.FC<OperationalLineCapacityViewProps> = ({
  capacityResult,
  capacityForecast,
  weeks,
  selectedMonth,
  onSelectMonth,
  selectedWeekId,
  onSelectWeek,
  onToday,
  canManage = false,
  loading = false,
  togglingLine = null,
  error = null,
  onClearError,
  onToggleSunday,
  onRefresh,
  onNavigateToMaster,
}) => {
  const [selectedMiniFactory, setSelectedMiniFactory] = useState<string>('ALL');
  const [expandedLines, setExpandedLines] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<'ALL' | CapacityCriticality>('ALL');

  const monthWeeks = useMemo(
    () => weeks.filter((w) => w.month === selectedMonth).sort((a, b) => a.weekNo - b.weekNo),
    [weeks, selectedMonth]
  );

  const shiftsLimitPerDay = capacityResult.config.shiftsPerDay || 3;

  const miniFactories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; overLimit: number }>();
    capacityResult.lines.forEach((line) => {
      const mf = line.miniFactory || 'Pumps_Division';
      const entry = map.get(mf) || { name: mf, count: 0, overLimit: 0 };
      entry.count += 1;
      if (line.requiredShiftsPerDay > shiftsLimitPerDay) {
        entry.overLimit += 1;
      }
      map.set(mf, entry);
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [capacityResult.lines, shiftsLimitPerDay]);

  const activeMiniFactory =
    selectedMiniFactory === 'ALL' ||
    miniFactories.some((mf) => mf.name === selectedMiniFactory)
      ? selectedMiniFactory
      : 'ALL';

  const visibleLines = useMemo(() => {
    return capacityResult.lines.filter((line) => {
      const matchesMf =
        activeMiniFactory === 'ALL' || (line.miniFactory || 'Pumps_Division') === activeMiniFactory;
      const matchesStatus = statusFilter === 'ALL' || line.criticality === statusFilter;
      return matchesMf && matchesStatus;
    });
  }, [capacityResult.lines, activeMiniFactory, statusFilter]);

  const overThreeShiftsLines = useMemo(
    () =>
      capacityResult.lines.filter((line) => line.requiredShiftsPerDay > shiftsLimitPerDay),
    [capacityResult.lines, shiftsLimitPerDay]
  );

  const hasDefinedWeeks = capacityResult.hasDefinedWeeks ?? monthWeeks.length > 0;
  const hasNoCapacityMaster =
    capacityResult.capacityMasterCount !== undefined && capacityResult.capacityMasterCount === 0;

  const toggleExpandLine = (lineName: string) => {
    setExpandedLines((prev) => ({ ...prev, [lineName]: !prev[lineName] }));
  };

  return (
    <div className="space-y-4">
      {/* Error Alert */}
      {error && (
        <div className="flex items-center justify-between bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          {onClearError && (
            <button onClick={onClearError} className="text-rose-600 hover:text-rose-800">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Hardening Empty-State Warnings: Missing Capacity Master / Undefined Weeks */}
      {(hasNoCapacityMaster || !hasDefinedWeeks) && (
        <div className="space-y-2">
          {hasNoCapacityMaster && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 border border-amber-300 text-amber-950 px-4 py-3 rounded-xl text-xs shadow-xs">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <span className="font-bold">No Line Capacity Master rates uploaded yet.</span>{' '}
                  <span>
                    Upload your FG Output/Hr &amp; Efficiency CSV (or add rates manually) to calculate real shift utilization.
                  </span>
                </div>
              </div>
              {onNavigateToMaster && (
                <button
                  type="button"
                  onClick={onNavigateToMaster}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shrink-0 cursor-pointer"
                >
                  Open Capacity Master
                </button>
              )}
            </div>
          )}

          {!hasDefinedWeeks && (
            <div className="flex items-center gap-2.5 bg-slate-100 border border-slate-300 text-slate-800 px-4 py-2.5 rounded-xl text-xs">
              <Calendar className="w-4 h-4 text-slate-600 shrink-0" />
              <div>
                <span className="font-bold">No calendar week definitions found for {selectedMonth}.</span>{' '}
                <span>
                  Using a default 7-day fallback window ({capacityResult.week.startDate} to {capacityResult.week.endDate}). Define weeks in Monthly Calendar before toggling Sunday shifts.
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Critical Over-3-Shifts Banner */}
      {overThreeShiftsLines.length > 0 && (
        <div
          id="capacity-critical-banner"
          className="bg-gradient-to-r from-rose-700 to-red-600 text-white p-4 rounded-xl shadow-md border border-rose-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white/15 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                <span>
                  CRITICAL CAPACITY OVERLOAD: {overThreeShiftsLines.length} Line
                  {overThreeShiftsLines.length > 1 ? 's Exceed' : ' Exceeds'} {shiftsLimitPerDay} Shifts/Day
                </span>
              </div>
              <p className="text-xs text-rose-100 mt-1 leading-relaxed">
                {overThreeShiftsLines
                  .map(
                    (l) =>
                      `${l.line} (${l.requiredShiftsPerDay.toFixed(2)} shifts/day, ${l.utilizationPct.toFixed(1)}%)`
                  )
                  .join(' • ')}{' '}
                — Enable Sunday operation for {capacityResult.week.weekLabel} or shift FG backlog to restore feasibility.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'CRITICAL' ? 'ALL' : 'CRITICAL')}
            className="px-3 py-1.5 rounded-lg bg-white text-rose-700 font-bold text-xs hover:bg-rose-50 transition-colors shrink-0 self-start lg:self-center"
          >
            {statusFilter === 'CRITICAL' ? 'Show All Lines' : `Filter Critical (${overThreeShiftsLines.length})`}
          </button>
        </div>
      )}

      {/* Header & Period Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              Operational Line Capacity &amp; Shift Heatmap
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Weekly assembly load vs. available hours ({capacityResult.config.hoursPerShift}h/shift ×{' '}
              {capacityResult.config.shiftsPerDay} shifts/day, fallback eff{' '}
              {capacityResult.config.defaultEfficiencyPct}%). Sundays excluded unless toggled ON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                onClick={() => onRefresh()}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-300 hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            {onNavigateToMaster && (
              <button
                type="button"
                onClick={onNavigateToMaster}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Capacity Master
              </button>
            )}
          </div>
        </div>

        {/* Month + Week Selector Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>
            {onToday && <TodayButton onClick={onToday} />}

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {monthWeeks.map((w) => {
                const isSelected = w.id === capacityResult.week.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWeek(w.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    W{w.weekNo} ({w.startDate.slice(5)}..{w.endDate.slice(5)})
                  </button>
                );
              })}
            </div>
          </div>

          {!canManage && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              <Lock className="w-3 h-3 text-amber-600" />
              <span>View-only (Production role required for Sunday toggles)</span>
            </div>
          )}
        </div>
      </div>

      {/* Forward Capacity Forecast Warning Strip (2.5+ Warning, >3 Critical) */}
      {capacityForecast && capacityForecast.upcomingWeeks.length > 0 && (() => {
        const scopedAlerts = capacityForecast.alerts.filter(
          (a) => activeMiniFactory === 'ALL' || (a.miniFactory || 'Pumps_Division') === activeMiniFactory
        );
        const upcomingLabel = capacityForecast.upcomingWeeks
          .map((w) => `W${w.weekNo}`)
          .join(', ');
        const critCount = scopedAlerts.filter((a) => a.severity === 'CRITICAL').length;
        const warnCount = scopedAlerts.filter((a) => a.severity === 'WARNING').length;

        if (scopedAlerts.length === 0) {
          return (
            <div
              id="capacity-forecast-strip"
              className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-xs"
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">
                  Forward Capacity Forecast ({upcomingLabel}):
                </span>
                <span>
                  All upcoming weeks are projected below{' '}
                  {capacityForecast.warningThresholdShiftsPerDay} shifts/day.
                </span>
              </div>
            </div>
          );
        }

        return (
          <div
            id="capacity-forecast-strip"
            className={`rounded-xl border px-4 py-3 shadow-xs space-y-2 ${
              critCount > 0
                ? 'bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50 border-rose-300'
                : 'bg-amber-50/80 border-amber-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp
                  className={`w-4 h-4 shrink-0 ${critCount > 0 ? 'text-rose-600' : 'text-amber-600'}`}
                />
                <span className="text-xs font-extrabold text-slate-900">
                  Upcoming Capacity Forecast Alert ({upcomingLabel})
                </span>
                {critCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white">
                    {critCount} Critical (&gt;{capacityForecast.criticalThresholdShiftsPerDay} s/d)
                  </span>
                )}
                {warnCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                    {warnCount} Warning (&ge;{capacityForecast.warningThresholdShiftsPerDay} s/d)
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-600">
                Click a flagged week pill to inspect that week&apos;s load &amp; Sunday schedule
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scopedAlerts.map((alert) => {
                const isCrit = alert.severity === 'CRITICAL';
                const topDriver = alert.topFGs[0];
                return (
                  <button
                    key={`${alert.line}-${alert.weekId}`}
                    type="button"
                    onClick={() => onSelectWeek(alert.weekId)}
                    title={`${alert.line} in W${alert.weekNo} (${alert.startDate}..${alert.endDate}): ${alert.plannedUnits.toLocaleString()} planned pcs, ${alert.requiredHours.toFixed(1)}h / ${alert.availableHours.toFixed(1)}h (${alert.utilizationPct.toFixed(0)}%)${topDriver ? ` • Top FG: ${topDriver.fgCode} (${topDriver.plannedQty.toLocaleString()})` : ''}`}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      isCrit
                        ? 'bg-white border-rose-300 text-rose-900 hover:bg-rose-100/80 shadow-2xs'
                        : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100/80 shadow-2xs'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isCrit ? 'bg-rose-600' : 'bg-amber-500'}`}
                    />
                    <span className="font-bold">{alert.line}</span>
                    <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-mono text-[10px]">
                      W{alert.weekNo}
                    </span>
                    <span
                      className={`font-mono font-extrabold ${
                        isCrit ? 'text-rose-700' : 'text-amber-800'
                      }`}
                    >
                      {alert.requiredShiftsPerDay.toFixed(2)} s/d
                    </span>
                    <span className="text-[10px] text-slate-500">
                      ({alert.utilizationPct.toFixed(0)}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Active Production Lines</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
            {capacityResult.totals.totalLines}
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-[11px] font-semibold">
            <span className="text-emerald-700">{capacityResult.totals.lowLinesCount} Low</span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-700">{capacityResult.totals.mediumLinesCount} Med</span>
            <span className="text-slate-300">•</span>
            <span className="text-rose-700">{capacityResult.totals.criticalLinesCount} Crit</span>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Weekly Gross Demand</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
            {capacityResult.totals.totalGrossTarget.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5">
            FGs across {capacityResult.week.weekLabel}
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Required / Available Hours</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
            {capacityResult.totals.totalRequiredHours.toLocaleString()}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {capacityResult.totals.totalAvailableHours.toLocaleString()} h
            </span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 font-mono">
            Overall Load: {capacityResult.totals.overallUtilizationPct}% ({capacityResult.totals.totalRequiredShifts} /{' '}
            {capacityResult.totals.totalAvailableShifts} shifts)
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border shadow-sm ${
            overThreeShiftsLines.length > 0
              ? 'bg-rose-50 border-rose-300'
              : 'bg-emerald-50/60 border-emerald-200'
          }`}
        >
          <div className="text-xs font-medium text-slate-600">
            Lines Over {shiftsLimitPerDay} Shifts / Day
          </div>
          <div
            className={`text-2xl font-extrabold font-mono mt-1 ${
              overThreeShiftsLines.length > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {overThreeShiftsLines.length}
          </div>
          <div className="text-[11px] text-slate-600 mt-1.5">
            {overThreeShiftsLines.length > 0
              ? 'Requires Sunday shift or load leveling'
              : 'All lines within 3-shift capacity'}
          </div>
        </div>
      </div>

      {/* Mini-Factory Tabs & Criticality Filter */}
      <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Mini-Factory Tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeMiniFactory === 'ALL'}
            onClick={() => setSelectedMiniFactory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeMiniFactory === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Factory className="w-3.5 h-3.5" />
            <span>All Mini-Factories ({capacityResult.lines.length})</span>
          </button>

          {miniFactories.map((mf) => {
            const active = activeMiniFactory === mf.name;
            return (
              <button
                key={mf.name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedMiniFactory(mf.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{mf.name.replace(/_/g, ' ')}</span>
                <span className="font-mono text-[10px] opacity-80">({mf.count})</span>
                {mf.overLimit > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                    {mf.overLimit}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
          {(['ALL', 'CRITICAL', 'MEDIUM', 'LOW'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'ALL' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Line Cards Grid */}
      {visibleLines.length === 0 ? (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500 space-y-2">
          <Gauge className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">
            {hasNoCapacityMaster
              ? 'No Line Capacity Master uploaded yet'
              : 'No production lines match this filter'}
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {hasNoCapacityMaster
              ? 'Upload a Capacity CSV or add FG output/hr rates in Line Capacity Master along with a Monthly Plan to view shift utilization.'
              : 'Upload a Monthly Plan for this month or clear your Mini-Factory / Status filters to see active lines.'}
          </p>
          {hasNoCapacityMaster && onNavigateToMaster && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onNavigateToMaster}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Upload Capacity CSV
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleLines.map((line: LineCapacitySummary) => {
            const style = CRITICALITY_STYLES[line.criticality];
            const isOverThree = line.requiredShiftsPerDay > shiftsLimitPerDay;
            const isExpanded = !!expandedLines[line.line];
            const isToggling = togglingLine === line.line;
            const cappedBarWidth = Math.min(100, Math.max(0, line.utilizationPct));

            return (
              <div
                key={line.line}
                className={`rounded-xl border p-4 shadow-sm transition-all space-y-3 ${style.card}`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-extrabold text-slate-900">{line.line}</h3>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {(line.miniFactory || 'Pumps_Division').replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border ${style.badge}`}
                      >
                        {style.label}
                        {isOverThree ? ` • >${shiftsLimitPerDay} SHIFTS/DAY` : ''}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                      <span>{line.fgItems.length} FG(s) assigned</span>
                      <span>•</span>
                      <span>
                        {line.materialLostDays > 0 ? (
                          <span className="font-semibold text-rose-700">
                            {line.scheduledWorkingDaysCount}d → {line.workingDaysCount}d effective (-{line.materialLostDays}d material delay)
                          </span>
                        ) : (
                          <>
                            {line.workingDaysCount} working day{line.workingDaysCount !== 1 ? 's' : ''}
                          </>
                        )}{' '}
                        ({line.sundayEnabled ? 'Sunday ON' : 'Sundays excluded'})
                      </span>
                    </div>
                  </div>

                  {/* Per-Line, Per-Week Sunday Toggle */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!canManage || isToggling || !hasDefinedWeeks || line.line === 'Unassigned'}
                      onClick={() => onToggleSunday(line.line, !line.sundayEnabled)}
                      title={
                        !hasDefinedWeeks
                          ? 'Define calendar weeks for this month before toggling Sunday operation'
                          : line.line === 'Unassigned'
                          ? 'Assign an FG Header & Line before toggling Sunday operation'
                          : canManage
                          ? `Toggle Sunday operation for ${line.line} in W${line.weekNo}`
                          : 'Production role required to toggle Sunday operation'
                      }
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        line.sundayEnabled
                          ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isToggling ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sun className={`w-3.5 h-3.5 ${line.sundayEnabled ? 'text-amber-300' : 'text-slate-400'}`} />
                      )}
                      <span>Sunday: {line.sundayEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                    <span className="text-[10px] text-slate-400">Saved per week (W{line.weekNo})</span>
                  </div>
                </div>

                {/* Utilization Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">Capacity Utilization</span>
                    <span
                      className={`font-mono font-extrabold ${
                        line.utilizationPct > 100
                          ? 'text-rose-700'
                          : line.utilizationPct >= 85
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {line.utilizationPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${style.bar}`}
                      style={{ width: `${cappedBarWidth}%` }}
                    />
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200/80">
                    <div className="text-[11px] text-slate-500">Balance to Build</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {line.totalBalanceQty.toLocaleString()} pcs
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">
                      Gross {line.totalGrossTarget.toLocaleString()}
                      {line.totalActualProd > 0 ? ` • -${line.totalActualProd.toLocaleString()} 101` : ''}
                      {line.totalPriorBacklog > 0 ? ` (+${line.totalPriorBacklog.toLocaleString()} bklg)` : ''}
                    </div>
                  </div>

                  <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200/80">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      Hours (Req / Avail)
                    </div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {line.totalRequiredHours.toFixed(1)} / {line.availableHours.toFixed(1)}h
                    </div>
                    <div
                      className={`text-[10px] font-mono font-semibold ${
                        line.spareHours < 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {line.spareHours < 0
                        ? `${Math.abs(line.spareHours).toFixed(1)}h overload`
                        : `+${line.spareHours.toFixed(1)}h spare`}
                    </div>
                  </div>

                  <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200/80">
                    <div className="text-[11px] text-slate-500">Weekly Shifts</div>
                    <div className="font-mono font-bold text-slate-900 mt-0.5">
                      {line.totalRequiredShifts.toFixed(2)} / {line.availableShifts}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      @ {line.hoursPerShift}h / shift
                    </div>
                  </div>

                  <div
                    className={`p-2.5 rounded-lg border ${
                      isOverThree
                        ? 'bg-rose-100/80 border-rose-300'
                        : 'bg-white/90 border-slate-200/80'
                    }`}
                  >
                    <div className="text-[11px] text-slate-600">Shifts / Day</div>
                    <div
                      className={`font-mono font-extrabold mt-0.5 ${
                        isOverThree ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {line.requiredShiftsPerDay.toFixed(2)} / {line.shiftsPerDay}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {isOverThree ? 'Exceeds daily max' : 'Within daily shifts'}
                    </div>
                  </div>
                </div>

                {/* Late-Material Shortage Delay Banner */}
                {line.materialLostDays > 0 && (
                  <div className="flex items-start gap-2 text-xs text-rose-900 bg-rose-100/80 border border-rose-300 px-3 py-2 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div>
                        <strong>{line.materialLostDays} working day{line.materialLostDays !== 1 ? 's' : ''} lost</strong>{' '}
                        due to material shortage ({line.scheduledWorkingDaysCount}d → {line.workingDaysCount}d)
                      </div>
                      {line.materialBottleneckCode && (
                        <div className="text-[11px] text-rose-800">
                          Bottleneck:{' '}
                          <strong className="font-mono">{line.materialBottleneckCode}</strong>
                          {line.materialBottleneckDesc ? ` (${line.materialBottleneckDesc})` : ''}
                          {line.materialReadyDate ? ` • Material ready: ${line.materialReadyDate}` : ' • No delivery ETA in week'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Missing FG Header Warning */}
                {(line.missingHeaderFGs || []).length > 0 && (
                  <div className="flex items-center justify-between gap-2 text-xs text-amber-900 bg-amber-100/80 border border-amber-300 px-3 py-1.5 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        No FG Header / Line mapping for:{' '}
                        <strong className="font-mono">{(line.missingHeaderFGs || []).join(', ')}</strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Missing Rates Warning */}
                {line.missingCapacityFGs.length > 0 && (
                  <div className="flex items-center gap-2 text-xs text-rose-800 bg-rose-100/70 border border-rose-200 px-3 py-1.5 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>
                      Missing Output/Hr master rate for:{' '}
                      <strong className="font-mono">{line.missingCapacityFGs.join(', ')}</strong>
                    </span>
                  </div>
                )}

                {/* Daily Shift Strip */}
                {line.dailySchedule.length > 0 && (
                  <div className="grid grid-cols-7 gap-1 pt-1">
                    {line.dailySchedule.map((slot) => {
                      const slotOver = slot.isWorkingDay && slot.allocatedShifts > slot.availableShifts;
                      const isMaterialStarved =
                        !slot.isWorkingDay &&
                        (!slot.isSunday || line.sundayEnabled) &&
                        line.materialLostDays > 0;
                      return (
                        <div
                          key={slot.date}
                          className={`p-1.5 rounded text-center border text-[10px] ${
                            isMaterialStarved
                              ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold'
                              : !slot.isWorkingDay
                              ? 'bg-slate-100 border-slate-200 text-slate-400'
                              : slotOver
                              ? 'bg-rose-100 border-rose-300 text-rose-800 font-bold'
                              : slot.utilizationPct >= 85
                              ? 'bg-amber-50 border-amber-200 text-amber-800 font-semibold'
                              : 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                          }`}
                          title={
                            isMaterialStarved
                              ? `${slot.date} (${slot.dayOfWeek}): Lost due to material shortage (${line.materialBottleneckCode || 'RM'})`
                              : `${slot.date} (${slot.dayOfWeek}): ${slot.allocatedHours}h / ${slot.availableHours}h`
                          }
                        >
                          <div className="font-bold">{slot.dayOfWeek}</div>
                          <div className="font-mono text-[9px] opacity-80">{slot.date.slice(8)}</div>
                          <div className="font-mono mt-0.5">
                            {isMaterialStarved
                              ? 'NO RM'
                              : slot.isWorkingDay
                              ? `${slot.allocatedShifts.toFixed(1)}s`
                              : 'OFF'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Expandable FG Load Breakdown */}
                <div className="pt-2 border-t border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => toggleExpandLine(line.line)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-indigo-700"
                  >
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      FG Load Breakdown ({line.fgItems.length} part{line.fgItems.length !== 1 ? 's' : ''})
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {isExpanded && (
                    <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-2.5">FG Code</th>
                            <th className="py-2 px-2.5">Description</th>
                            <th className="py-2 px-2.5 text-right">Gross</th>
                            <th className="py-2 px-2.5 text-right">101 Actual</th>
                            <th className="py-2 px-2.5 text-right">Balance Qty</th>
                            <th className="py-2 px-2.5 text-right">Eff Output/Hr</th>
                            <th className="py-2 px-2.5 text-right">Req Hrs</th>
                            <th className="py-2 px-2.5 text-right">Req Shifts</th>
                            <th className="py-2 px-2.5">RM Delay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {line.fgItems.map((fg) => (
                            <tr key={fg.fgCode} className="hover:bg-slate-50">
                              <td className="py-2 px-2.5 font-mono font-bold text-slate-900">
                                {fg.fgCode}
                              </td>
                              <td className="py-2 px-2.5 text-slate-700">{fg.fgDescription}</td>
                              <td className="py-2 px-2.5 text-right font-mono text-slate-500">
                                {fg.grossTarget.toLocaleString()}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono text-emerald-700">
                                {fg.actualProd.toLocaleString()}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900">
                                {fg.balanceQty.toLocaleString()}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono">
                                {fg.hasMissingRate ? (
                                  <span className="text-rose-600 font-bold">Missing Rate</span>
                                ) : (
                                  <span title={`Max ${fg.maxOutputPerHr}/hr @ ${fg.efficiencyPct}%`}>
                                    {fg.effectiveOutputPerHr}/hr ({fg.efficiencyPct}%)
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono font-semibold text-slate-900">
                                {fg.requiredHours.toFixed(2)}h
                              </td>
                              <td className="py-2 px-2.5 text-right font-mono text-slate-700">
                                {fg.requiredShifts.toFixed(2)}
                              </td>
                              <td className="py-2 px-2.5 text-xs">
                                {fg.materialLostDays > 0 ? (
                                  <span
                                    className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold font-mono"
                                    title={fg.bottleneckComponentDesc || fg.bottleneckComponentCode}
                                  >
                                    -{fg.materialLostDays}d ({fg.bottleneckComponentCode || 'RM'})
                                  </span>
                                ) : (
                                  <span className="text-emerald-700 font-medium">OK</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Low (&lt;85%)
          </span>
          <span className="inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Medium (85%–100%)
          </span>
          <span className="inline-flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Critical (&gt;100% / &gt;{shiftsLimitPerDay} shifts/day)
          </span>
        </div>
        <div>
          Formula: Required Hours = Gross Target ÷ (Output/Hr × Efficiency); Shifts = Hours ÷ {capacityResult.config.hoursPerShift}h
        </div>
      </div>
    </div>
  );
};

