import React from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart3, Radio, TrendingUp } from 'lucide-react';
import { MARKET_OVERVIEW_CARDS } from '../data/mockData';

interface MarketOverviewProps {
  onSelectStock: (stockId: string) => void;
}

export const MarketOverview: React.FC<MarketOverviewProps> = ({ onSelectStock }) => {
  const handleCardClick = (id: string) => {
    if (id === 'nifty50') onSelectStock('NIFTY');
    if (id === 'banknifty') onSelectStock('BANKNIFTY');
  };

  return (
    <section id="market-overview" className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
            Market Overview
          </h2>
        </div>
        <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
          Simulated Demonstration Data · NSE / BSE Snapshot
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {MARKET_OVERVIEW_CARDS.map((card) => {
          const isClickable = card.id === 'nifty50' || card.id === 'banknifty';
          const isPos = card.sentiment === 'positive';
          const isNeg = card.sentiment === 'negative';

          return (
            <div
              key={card.id}
              onClick={() => isClickable && handleCardClick(card.id)}
              className={`group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all ${
                isClickable
                  ? 'cursor-pointer hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-950/5'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                {isPos && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                )}
                {isNeg && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  </span>
                )}
                {!isPos && !isNeg && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <Radio className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>

              <div className="mt-2 font-mono-num text-xl font-bold tracking-tight text-slate-900">
                {card.value}
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span
                  className={`font-mono-num text-xs font-semibold ${
                    isPos ? 'text-emerald-600' : isNeg ? 'text-rose-600' : 'text-amber-600'
                  }`}
                >
                  {card.changeText}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                <span>{card.subtext}</span>
                {isClickable && (
                  <span className="inline-flex items-center gap-0.5 font-medium text-emerald-600 opacity-0 transition-opacity group-hover:opacity-100">
                    <TrendingUp className="h-3 w-3" />
                    Chart
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
