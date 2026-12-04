import React from 'react';
import { Building2, Cpu, Layers, ShieldAlert, TrendingUp } from 'lucide-react';
import { AnalystRecommendation, CompanyOverview } from '../types/dashboard';
import { formatPrice } from '../utils/formatters';

interface CompanyOverviewCardProps {
  company: CompanyOverview;
  selectedRec: AnalystRecommendation | null;
}

export const CompanyOverviewCard: React.FC<CompanyOverviewCardProps> = ({
  company,
  selectedRec,
}) => {
  const isPositive = company.changePct >= 0;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${company.badgeColor} font-mono-num text-sm font-extrabold text-white shadow-sm`}
            >
              {company.badgeText}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{company.name}</h3>
                <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-slate-700">
                  {company.symbol}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {company.sector} · {company.industry}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono-num text-base font-bold text-slate-900">
              {formatPrice(company.currentPrice, company.stockId.includes('NIFTY') ? '' : '₹')}
            </div>
            <div
              className={`font-mono-num text-xs font-semibold ${
                isPositive ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {isPositive ? '+' : ''}
              {company.changePct.toFixed(2)}%
            </div>
          </div>
        </div>

        {/* Analysis Style Pill */}
        {selectedRec && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600">
              <Cpu className="h-3.5 w-3.5 text-sky-600" />
              Analyst Thesis Basis:
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                selectedRec.analysisBasis === 'Technical'
                  ? 'bg-sky-100 text-sky-800'
                  : selectedRec.analysisBasis === 'Fundamental'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {selectedRec.analysisBasis} Analysis
            </span>
          </div>
        )}

        {/* Business Overview */}
        <div className="mt-4">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <Building2 className="h-3.5 w-3.5 text-slate-400" />
            Business &amp; Context Overview
          </div>
          <p className="text-xs leading-relaxed text-slate-600">{company.businessOverview}</p>
        </div>

        {/* Fundamentals & Technicals 2-column snapshot */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Fundamental Snapshot */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
              <Layers className="h-3.5 w-3.5" />
              Fundamental Snapshot
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Market Cap</dt>
                <dd className="font-mono-num font-semibold text-slate-800">
                  {company.fundamentals.marketCap}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">P/E Ratio</dt>
                <dd className="font-mono-num font-semibold text-slate-800">
                  {company.fundamentals.peRatio}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">ROE / Yield</dt>
                <dd className="font-mono-num font-semibold text-slate-800">
                  {company.fundamentals.roeOrYield}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Growth</dt>
                <dd className="font-mono-num font-semibold text-emerald-700">
                  {company.fundamentals.revenueGrowth}
                </dd>
              </div>
            </dl>
          </div>

          {/* Technical Indicators */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" />
              Technical Indicators
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">RSI (14)</dt>
                <dd className="font-mono-num font-semibold text-slate-800">
                  {company.technicals.rsi14}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">10-DMA</dt>
                <dd className="font-mono-num font-semibold text-slate-800">
                  {company.technicals.dma10}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">50-DMA</dt>
                <dd className="font-mono-num font-semibold text-slate-800">
                  {company.technicals.dma50}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Signal</dt>
                <dd className="font-semibold text-amber-700">{company.technicals.trendSignal}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {selectedRec?.requiresManualVerification && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>Manual Verification Flag:</strong> Extracted target/stop-loss levels or
            publication date require human review against actual market price.
          </span>
        </div>
      )}
    </div>
  );
};
