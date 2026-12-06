import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Crown,
  Flame,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { FiveSAudit, FiveSLeaderboardData } from '../../types';

interface FiveSLeaderboardProps {
  audits: FiveSAudit[];
  onSelectAudit?: (audit: FiveSAudit) => void;
}

export default function FiveSLeaderboard({
  audits,
  onSelectAudit,
}: FiveSLeaderboardProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [data, setData] = useState<FiveSLeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const qs = selectedMonth
      ? `?month=${encodeURIComponent(selectedMonth)}`
      : '';
    apiRequest<FiveSLeaderboardData>(`/api/fives/leaderboard${qs}`)
      .then((res) => {
        if (!active) return;
        setData(res);
      })
      .catch((err: any) => {
        if (!active) return;
        setError(err?.message || 'Failed to load zone championship rankings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedMonth, audits]);

  const champion = data?.champion ?? null;
  const rankings = data?.rankings ?? [];
  const maturityLadder = data?.maturityLadder ?? [];

  const handleOpenAudit = (auditId: string) => {
    if (!onSelectAudit) return;
    const local = audits.find((a) => a.id === auditId);
    if (local) {
      onSelectAudit(local);
      return;
    }
    apiRequest<FiveSAudit>(`/api/fivesaudits/${auditId}`)
      .then((fullAudit) => onSelectAudit(fullAudit))
      .catch(() => {});
  };

  return (
    <div className="space-y-6">
      {/* Month selector bar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 text-xs font-mono">
          <Trophy className="w-4 h-4 text-amber-500" />
          <span className="font-black text-slate-800 uppercase">
            Monthly Zone Championship ({data?.selectedMonthLabel || 'Loading...'})
          </span>
        </div>
        <div className="flex items-center space-x-2 text-xs">
          <Calendar className="w-3.5 h-3.5 text-slate-500" />
          <label className="text-[11px] font-mono font-bold text-slate-500 uppercase">
            Audit Month:
          </label>
          <select
            value={selectedMonth || data?.selectedMonth || ''}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-slate-800"
          >
            {(data?.availableMonths ?? []).map((m) => (
              <option key={m.month} value={m.month}>
                {m.label} ({m.month})
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs font-bold text-rose-700 flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Golden Broom Rolling Trophy Showcase */}
      {champion && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 p-8 text-slate-950 shadow-2xl border-4 border-amber-300">
          <div className="absolute top-0 right-0 p-8 opacity-15 pointer-events-none">
            <Trophy className="w-56 h-56" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center flex-wrap gap-2">
                <span className="bg-slate-950 text-amber-300 px-3 py-1 rounded-full text-xs font-black uppercase font-mono tracking-wider flex items-center gap-1.5 shadow">
                  <Crown className="w-4 h-4 fill-amber-300" />
                  GOLDEN BROOM ROLLING TROPHY WINNER
                </span>
                <span className="text-xs font-bold text-amber-950 font-mono uppercase">
                  {data?.selectedMonthLabel} CHAMPION
                </span>
              </div>

              <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-slate-950">
                {champion.zoneName || champion.areaName}
              </h2>

              <p className="text-xs font-medium text-amber-950 leading-relaxed">
                Area: <strong>{champion.areaName}</strong> · Maturity:{' '}
                <strong>{champion.maturity.level}</strong> ({champion.auditsCount}{' '}
                audit{champion.auditsCount === 1 ? '' : 's'} in {data?.selectedMonth})
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-mono font-bold">
                <span className="bg-white/80 px-3 py-1.5 rounded-xl shadow-sm">
                  Lead Auditor: {champion.leadAuditor}
                </span>
                <span className="bg-white/80 px-3 py-1.5 rounded-xl shadow-sm">
                  Latest Audit: {champion.latestAuditDate}
                </span>
                <span className="bg-slate-950 text-amber-300 px-3 py-1.5 rounded-xl shadow-sm inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {champion.streakMonths}-Month Winning Streak
                  </span>
                </span>
              </div>
            </div>

            <div className="bg-slate-950 text-white p-6 rounded-2xl border border-amber-400/50 shadow-2xl text-center shrink-0 min-w-[210px]">
              <span className="text-[10px] font-mono text-amber-400 uppercase font-black tracking-widest block">
                CHAMPIONSHIP SCORE
              </span>
              <span className="text-5xl font-black font-mono text-amber-300 block my-1">
                {champion.score}%
              </span>
              <span className="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-black px-2.5 py-0.5 rounded-full uppercase">
                Grade {champion.grade} · {champion.maturity.level}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Table & Maturity Ladder Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Shopfloor 5S Zone Leaderboard Rankings
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked dynamically per month from persisted 25-point database audits.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">
              {rankings.length} Zones Ranked
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs font-mono text-slate-400">
              Computing monthly zone rankings from PostgreSQL...
            </div>
          ) : rankings.length === 0 ? (
            <div className="p-8 text-center text-xs font-mono text-slate-400">
              No 5S audits recorded for {data?.selectedMonthLabel || 'this month'}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {rankings.map((entry) => {
                const isFirst = entry.rank === 1;
                const isSecond = entry.rank === 2;
                const isThird = entry.rank === 3;

                return (
                  <div
                    key={entry.zoneKey}
                    className="p-4 hover:bg-slate-50/80 transition flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center space-x-4 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl font-mono text-xs font-black flex items-center justify-center shrink-0 ${
                          isFirst
                            ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 shadow-md'
                            : isSecond
                            ? 'bg-slate-200 text-slate-800'
                            : isThird
                            ? 'bg-amber-700/20 text-amber-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        #{entry.rank}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <h4 className="font-bold text-xs text-slate-800 truncate">
                            {entry.zoneName}
                          </h4>
                          {entry.streakMonths > 0 && (
                            <span className="text-[9px] font-mono font-black bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                              {entry.streakMonths}mo streak
                            </span>
                          )}
                          <span className="text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">
                            {entry.maturity.level}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          Area: {entry.areaName} · Auditor: {entry.leadAuditor} ·{' '}
                          {entry.latestAuditDate} ({entry.auditsCount} audit
                          {entry.auditsCount === 1 ? '' : 's'})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 shrink-0">
                      <div className="hidden sm:block w-28">
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              entry.score >= 85
                                ? 'bg-emerald-500'
                                : entry.score >= 65
                                ? 'bg-blue-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${entry.score}%` }}
                          />
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-sm font-black font-mono text-slate-800 block">
                          {entry.score}%
                        </span>
                        <span
                          className={`text-[9px] font-mono font-bold uppercase ${
                            entry.status === 'Excellent'
                              ? 'text-emerald-600'
                              : entry.status === 'Good'
                              ? 'text-blue-600'
                              : 'text-rose-600'
                          }`}
                        >
                          Grade {entry.grade} · {entry.status}
                        </span>
                      </div>

                      {onSelectAudit && entry.latestAuditId && (
                        <button
                          type="button"
                          onClick={() => handleOpenAudit(entry.latestAuditId)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs"
                          title="View Latest Audit Certificate"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: 5S Lean Maturity Stages */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-tight font-mono flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              5S Lean Maturation Ladder
            </h3>
            <p className="text-[11px] text-slate-500">
              Milestones computed from database audit scores.
            </p>
          </div>

          <div className="space-y-2.5">
            {maturityLadder.map((m) => {
              const isChampTier =
                champion?.maturity.levelNumber === m.levelNumber;
              return (
                <div
                  key={m.levelNumber}
                  className={`p-3 rounded-2xl border text-xs space-y-1 ${
                    isChampTier
                      ? 'bg-amber-50/70 border-amber-300 text-amber-950 ring-1 ring-amber-200'
                      : m.levelNumber >= 3
                      ? 'bg-blue-50/40 border-blue-100 text-slate-800'
                      : 'bg-slate-50 border-slate-100 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-black text-xs">{m.level}</span>
                    <span className="font-bold text-[10px] text-slate-500">
                      {m.scoreRange}
                    </span>
                  </div>
                  <p className="text-[11px] leading-tight text-slate-600">
                    {m.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
