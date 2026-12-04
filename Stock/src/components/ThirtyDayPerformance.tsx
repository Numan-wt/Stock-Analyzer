import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  LineChart,
  XCircle,
} from 'lucide-react';
import { AnalystRecommendation, StockSeries } from '../types/dashboard';
import { formatPrice, getActionStyle } from '../utils/formatters';

interface ThirtyDayPerformanceProps {
  recommendations: AnalystRecommendation[];
  stockSeriesMap: Record<string, StockSeries>;
  selectedRecId: string;
  onFocusRecommendation: (rec: AnalystRecommendation) => void;
}

export const ThirtyDayPerformance: React.FC<ThirtyDayPerformanceProps> = ({
  recommendations,
  stockSeriesMap,
  selectedRecId,
  onFocusRecommendation,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'PENDING'>('ALL');

  const filtered = recommendations
    .filter((rec) => {
      if (statusFilter === 'COMPLETED') return rec.daysElapsed >= 30;
      if (statusFilter === 'PENDING') return rec.daysElapsed < 30;
      return true;
    })
    .sort((a, b) => b.chartDate.localeCompare(a.chartDate));

  return (
    <section
      id="thirty-day-tracker"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LineChart className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              30-Day Post-Recommendation Performance Tracker
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Tracks Day 1, Day 7, Day 15, and Day 30 price checkpoints after each video date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500">
            Simulated / Live Hybrid Prices
          </span>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
            {[
              { key: 'ALL', label: 'All' },
              { key: 'COMPLETED', label: '30D Completed' },
              { key: 'PENDING', label: 'Evaluation Pending' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key as 'ALL' | 'COMPLETED' | 'PENDING')}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.key
                    ? 'bg-white text-sky-700 shadow-xs ring-1 ring-sky-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1060px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-3.5 py-3 font-semibold">Stock &amp; Call</th>
              <th className="px-3 py-3 font-semibold">Rec. Date</th>
              <th className="px-3 py-3 font-semibold">Entry</th>
              <th className="px-3 py-3 font-semibold">Day 1</th>
              <th className="px-3 py-3 font-semibold">Day 7</th>
              <th className="px-3 py-3 font-semibold">Day 15</th>
              <th className="px-3 py-3 font-semibold">Day 30 / Latest</th>
              <th className="px-3 py-3 font-semibold">30D Progress</th>
              <th className="px-3 py-3 font-semibold">Return</th>
              <th className="px-3 py-3 font-semibold">Tgt / SL Hit</th>
              <th className="px-3 py-3 font-semibold">30-Day Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((rec) => {
              const style = getActionStyle(rec.action);
              const unit = stockSeriesMap[rec.stockId]?.unitPrefix ?? '';
              const isSelected = rec.id === selectedRecId;
              const progressPct = Math.min(100, Math.max(0, Math.round((rec.daysElapsed / 30) * 100)));

              return (
                <tr
                  key={rec.id}
                  onClick={() => onFocusRecommendation(rec)}
                  className={`transition-colors cursor-pointer ${
                    isSelected ? 'bg-emerald-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold ${style.bgClass}`}
                      >
                        {style.arrowSymbol}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900">{rec.stockName}</div>
                        <div className="text-[11px] text-slate-500">{rec.analystName}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-3 font-mono-num">
                    <div
                      className={
                        rec.isDateVerified ? 'text-slate-800' : 'font-semibold text-amber-700'
                      }
                    >
                      {rec.publishedDateLabel}
                    </div>
                    {!rec.isDateVerified && (
                      <div className="text-[10px] text-slate-500">Anchor: 22 Nov</div>
                    )}
                  </td>

                  <td className="px-3 py-3 font-mono-num font-semibold text-slate-900">
                    {rec.entryLabel}
                  </td>

                  <td className="px-3 py-3 font-mono-num text-slate-600">
                    {rec.day1Price !== null ? formatPrice(rec.day1Price, unit) : 'Pending'}
                  </td>

                  <td className="px-3 py-3 font-mono-num text-slate-600">
                    {rec.day7Price !== null ? formatPrice(rec.day7Price, unit) : 'Pending'}
                  </td>

                  <td className="px-3 py-3 font-mono-num text-slate-600">
                    {rec.day15Price !== null ? formatPrice(rec.day15Price, unit) : 'Pending'}
                  </td>

                  <td className="px-3 py-3 font-mono-num">
                    {rec.day30Price !== null ? (
                      <span className="font-semibold text-slate-900">
                        {formatPrice(rec.day30Price, unit)}
                      </span>
                    ) : (
                      <div>
                        <span className="font-semibold text-sky-700">
                          {formatPrice(rec.latestPrice, unit)}
                        </span>
                        <span className="block text-[10px] text-slate-500">Latest</span>
                      </div>
                    )}
                  </td>

                  <td className="px-3 py-3 min-w-[130px]">
                    <div className="mb-1 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="font-mono-num">Day {Math.min(rec.daysElapsed, 30)}/30</span>
                      <span className="font-mono-num">{progressPct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          rec.daysElapsed >= 30 ? 'bg-emerald-500' : 'bg-sky-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </td>

                  <td className="px-3 py-3 font-mono-num font-bold">
                    <span className={rec.returnPct >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                      {rec.returnPct >= 0 ? '+' : ''}
                      {rec.returnPct.toFixed(2)}%
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    {rec.requiresManualVerification ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" />
                        Verify Levels
                      </span>
                    ) : (
                      <div className="space-y-0.5 text-[11px]">
                        <div>
                          <span className="text-slate-500">Tgt: </span>
                          <span
                            className={
                              rec.targetHit === 'Yes'
                                ? 'font-semibold text-emerald-700'
                                : 'text-slate-600'
                            }
                          >
                            {rec.targetHit}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500">SL: </span>
                          <span
                            className={
                              rec.stopLossHit === 'Yes'
                                ? 'font-semibold text-rose-700'
                                : 'text-slate-600'
                            }
                          >
                            {rec.stopLossHit}
                          </span>
                        </div>
                      </div>
                    )}
                  </td>

                  <td className="px-3 py-3">
                    {rec.evaluationStatus === 'Target Hit' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Target Hit
                      </span>
                    )}
                    {rec.evaluationStatus === 'Stop-Loss Hit' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                        <XCircle className="h-3.5 w-3.5" />
                        Stop-Loss Hit
                      </span>
                    )}
                    {rec.evaluationStatus === 'Evaluation Pending' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                        <Clock3 className="h-3.5 w-3.5" />
                        Evaluation Pending
                      </span>
                    )}
                    {(rec.evaluationStatus === '30D Completed (Positive)' ||
                      rec.evaluationStatus === '30D Completed (Negative)') && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                        {rec.evaluationStatus}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
