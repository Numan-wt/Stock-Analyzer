import React from 'react';
import { Award, CheckCircle2, Clock, Percent, Target, XCircle } from 'lucide-react';
import { ANALYST_SCORECARDS } from '../data/mockData';

export const AnalystScorecard: React.FC = () => {
  const totals = ANALYST_SCORECARDS.reduce(
    (acc, item) => ({
      total: acc.total + item.totalCalls,
      successful: acc.successful + item.successful,
      failed: acc.failed + item.failed,
      pending: acc.pending + item.pending,
      weightedReturn: acc.weightedReturn + item.avgReturnPct * item.totalCalls,
    }),
    { total: 0, successful: 0, failed: 0, pending: 0, weightedReturn: 0 }
  );

  const completedCount = totals.successful + totals.failed;
  const hitRate = completedCount > 0 ? (totals.successful / completedCount) * 100 : 0;
  const avgReturn = totals.total > 0 ? totals.weightedReturn / totals.total : 0;

  const summaryStats = [
    {
      label: 'Total Recommendations',
      value: String(totals.total),
      icon: Target,
      color: 'text-sky-600',
      bg: 'bg-sky-50',
    },
    {
      label: 'Target Hit Rate',
      value: `${hitRate.toFixed(1)}%`,
      icon: Award,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Average 30D Return',
      value: `+${avgReturn.toFixed(2)}%`,
      icon: Percent,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Successful Calls',
      value: String(totals.successful),
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Failed (SL Hit)',
      value: String(totals.failed),
      icon: XCircle,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
    },
    {
      label: 'Pending Evaluations',
      value: String(totals.pending),
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
  ];

  return (
    <section
      id="analyst-scorecard"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Analyst Performance Scorecard
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Aggregated accuracy, 30-day average return, and pending evaluations across tracked
            analysts.
          </p>
        </div>

        <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
          Sample Data Only · Demonstration Scorecard
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {summaryStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">{stat.label}</span>
                <span className={`rounded-lg p-1.5 ${stat.bg} ${stat.color}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 font-mono-num text-xl font-bold text-slate-900">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Analyst / Channel</th>
              <th className="px-3 py-2.5 font-semibold">Focus</th>
              <th className="px-3 py-2.5 font-semibold">Total Calls</th>
              <th className="px-3 py-2.5 font-semibold">Hit Rate</th>
              <th className="px-3 py-2.5 font-semibold">Avg Return</th>
              <th className="px-3 py-2.5 font-semibold">Successful</th>
              <th className="px-3 py-2.5 font-semibold">Failed</th>
              <th className="px-3 py-2.5 font-semibold">Pending</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ANALYST_SCORECARDS.map((row) => (
              <tr key={row.analystName} className="hover:bg-slate-50">
                <td className="px-4 py-2.5">
                  <div className="font-semibold text-slate-900">{row.analystName}</div>
                  <div className="text-[11px] text-slate-500">{row.channelName}</div>
                </td>
                <td className="px-3 py-2.5 text-slate-600">{row.specialty}</td>
                <td className="px-3 py-2.5 font-mono-num font-semibold text-slate-900">
                  {row.totalCalls}
                </td>
                <td className="px-3 py-2.5 font-mono-num font-semibold text-emerald-700">
                  {row.targetHitRate.toFixed(1)}%
                </td>
                <td className="px-3 py-2.5 font-mono-num font-semibold text-emerald-600">
                  +{row.avgReturnPct.toFixed(2)}%
                </td>
                <td className="px-3 py-2.5 font-mono-num text-emerald-700">{row.successful}</td>
                <td className="px-3 py-2.5 font-mono-num text-rose-700">{row.failed}</td>
                <td className="px-3 py-2.5 font-mono-num text-amber-700">{row.pending}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
