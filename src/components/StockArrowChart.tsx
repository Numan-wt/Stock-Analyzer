
import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Languages,
  RotateCcw,
  Target,
  TrendingDown,
  TrendingUp,
  User,
  Youtube,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AnalystRecommendation,
  CompanyOverview,
  DateRangeKey,
  PricePoint,
  StockSeries,
} from '../types/dashboard';
import { TODAY_ISO } from '../data/mockData';
import { formatPrice, getActionStyle } from '../utils/formatters';
import { CompanyOverviewCard } from './CompanyOverviewCard';

interface StockArrowChartProps {
  selectedStockId: string;
  onSelectStock: (stockId: string) => void;
  selectedRecId: string;
  onSelectRec: (recId: string) => void;
  dateRange: DateRangeKey;
  onChangeDateRange: (range: DateRangeKey) => void;
  recommendations: AnalystRecommendation[];
  stockSeriesMap: Record<string, StockSeries>;
  companyOverviewsMap: Record<string, CompanyOverview>;
}

interface ChartDatum extends PricePoint {
  perfClose: number | null;
  arrowPrice: number | null;
  recommendation?: AnalystRecommendation;
}

const DATE_RANGES: { key: DateRangeKey; label: string; days: number }[] = [
  { key: '7D', label: '7 Days', days: 7 },
  { key: '30D', label: '30 Days', days: 30 },
  { key: '90D', label: '90 Days', days: 90 },
  { key: '1Y', label: '1 Year', days: 365 },
];

function addDaysIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export const StockArrowChart: React.FC<StockArrowChartProps> = ({
  selectedStockId,
  onSelectStock,
  selectedRecId,
  onSelectRec,
  dateRange,
  onChangeDateRange,
  recommendations,
  stockSeriesMap,
  companyOverviewsMap,
}) => {
  const [showDma10, setShowDma10] = useState(true);
  const [hoveredArrow, setHoveredArrow] = useState<{
    rec: AnalystRecommendation;
    x: number;
    y: number;
  } | null>(null);
  const [zoomWindow, setZoomWindow] = useState<{ start: number; end: number } | null>(null);

  const series = stockSeriesMap[selectedStockId] ?? Object.values(stockSeriesMap)[0];
  const seriesLatestIso = series.prices[series.prices.length - 1]?.date ?? TODAY_ISO;

  const stockRecs = useMemo(
    () => recommendations.filter((r) => r.stockId === selectedStockId),
    [recommendations, selectedStockId]
  );

  const selectedRec = useMemo(
    () =>
      stockRecs.find((r) => r.id === selectedRecId) ??
      stockRecs[0] ??
      recommendations[0],
    [stockRecs, selectedRecId, recommendations]
  );

  const rangeConfig = DATE_RANGES.find((d) => d.key === dateRange) ?? DATE_RANGES[1];
  const cutoffIso = useMemo(() => {
    const baseCutoff = addDaysIso(seriesLatestIso, -(rangeConfig.days - 1));
    if (
      dateRange === '1Y' &&
      selectedRec &&
      selectedRec.stockId === selectedStockId &&
      selectedRec.chartDate < baseCutoff
    ) {
      return addDaysIso(selectedRec.chartDate, -7);
    }
    return baseCutoff;
  }, [seriesLatestIso, rangeConfig.days, dateRange, selectedRec, selectedStockId]);

  const visibleRecs = useMemo(
    () => stockRecs.filter((r) => r.chartDate >= cutoffIso && r.chartDate <= seriesLatestIso),
    [stockRecs, cutoffIso, seriesLatestIso]
  );

  const perfEndIso = useMemo(() => {
    if (!selectedRec) return seriesLatestIso;
    const plus30 = addDaysIso(selectedRec.chartDate, 30);
    return plus30 < seriesLatestIso ? plus30 : seriesLatestIso;
  }, [selectedRec, seriesLatestIso]);

  const chartData: ChartDatum[] = useMemo(() => {
    const recByDate = new Map<string, AnalystRecommendation>();
    for (const rec of visibleRecs) {
      recByDate.set(rec.chartDate, rec);
    }

    return series.prices
      .filter((pt) => pt.date >= cutoffIso)
      .map((pt) => {
        const rec = recByDate.get(pt.date);
        const inPerfWindow =
          selectedRec &&
          selectedRec.stockId === selectedStockId &&
          pt.date >= selectedRec.chartDate &&
          pt.date <= perfEndIso;

        return {
          ...pt,
          perfClose: inPerfWindow ? pt.close : null,
          arrowPrice: rec ? pt.close : null,
          recommendation: rec,
        };
      });
  }, [series.prices, cutoffIso, visibleRecs, selectedRec, selectedStockId, perfEndIso]);

  useEffect(() => {
    setZoomWindow(null);
    setHoveredArrow(null);
  }, [selectedStockId, dateRange]);

  const effectiveStart = zoomWindow ? zoomWindow.start : 0;
  const effectiveEnd = zoomWindow ? zoomWindow.end : Math.max(0, chartData.length - 1);

  const handleZoomIn = () => {
    if (chartData.length <= 6) return;
    const span = effectiveEnd - effectiveStart;
    if (span <= 5) return;
    const step = Math.max(1, Math.floor(span * 0.2));
    setZoomWindow({
      start: Math.min(effectiveStart + step, effectiveEnd - 4),
      end: Math.max(effectiveEnd - step, effectiveStart + 4),
    });
  };

  const handleZoomOut = () => {
    if (!zoomWindow) return;
    const span = effectiveEnd - effectiveStart;
    const step = Math.max(2, Math.floor(span * 0.3));
    const nextStart = Math.max(0, effectiveStart - step);
    const nextEnd = Math.min(chartData.length - 1, effectiveEnd + step);
    if (nextStart === 0 && nextEnd === chartData.length - 1) {
      setZoomWindow(null);
    } else {
      setZoomWindow({ start: nextStart, end: nextEnd });
    }
  };

  const yDomain = useMemo<[number, number]>(() => {
    const slice = chartData.slice(effectiveStart, effectiveEnd + 1);
    const vals: number[] = [];
    for (const pt of slice) {
      vals.push(pt.close);
      if (showDma10 && pt.dma10) vals.push(pt.dma10);
    }
    if (
      selectedRec &&
      selectedRec.stockId === selectedStockId &&
      !selectedRec.requiresManualVerification
    ) {
      if (selectedRec.targetPrice !== null) vals.push(selectedRec.targetPrice);
      if (selectedRec.stopLoss !== null) vals.push(selectedRec.stopLoss);
      if (selectedRec.breakoutLevel) vals.push(selectedRec.breakoutLevel);
    }
    if (vals.length === 0) return [0, 100];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = Math.max((max - min) * 0.16, max * 0.012);
    return [Number((min - pad).toFixed(2)), Number((max + pad).toFixed(2))];
  }, [chartData, effectiveStart, effectiveEnd, showDma10, selectedRec, selectedStockId]);

  const latestPoint = series.prices[series.prices.length - 1];
  const prevPoint = series.prices[series.prices.length - 2] ?? latestPoint;
  const dayDeltaPct =
    latestPoint && prevPoint && prevPoint.close
      ? ((latestPoint.close - prevPoint.close) / prevPoint.close) * 100
      : 0;

  const renderArrowShape = (props: unknown) => {
    const p = props as { cx?: number; cy?: number; payload?: ChartDatum };
    const cx = p.cx;
    const cy = p.cy;
    const rec = p.payload?.recommendation;
    if (cx === undefined || cy === undefined || !rec) return <g />;

    const isSelected = selectedRec?.id === rec.id;
    const isBull = rec.action === 'BULLISH';
    const isBear = rec.action === 'BEARISH';
    const color = isBull ? '#059669' : isBear ? '#e11d48' : '#d97706';
    const glowFill = isBull
      ? 'rgba(5,150,105,0.16)'
      : isBear
        ? 'rgba(225,29,72,0.16)'
        : 'rgba(217,119,6,0.16)';

    const shortDate = rec.isDateVerified ? rec.publishedDateLabel.slice(0, 6) : '22 Nov*';
    const labelYOffset = isBull ? 38 : -40;

    return (
      <g
        className="cursor-pointer"
        onMouseEnter={() => setHoveredArrow({ rec, x: cx, y: cy })}
        onMouseLeave={() => setHoveredArrow(null)}
        onClick={(e) => {
          e.stopPropagation();
          onSelectRec(rec.id);
        }}
      >
        {isSelected && (
          <circle
            cx={cx}
            cy={cy}
            r={16}
            fill="none"
            stroke={color}
            strokeWidth={2}
            className="arrow-pulse-ring"
          />
        )}

        <circle cx={cx} cy={cy} r={isSelected ? 10 : 7} fill={glowFill} />
        <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="#ffffff" strokeWidth={1.8} />

        {isBull && (
          <g>
            <line
              x1={cx}
              y1={cy + 26}
              x2={cx}
              y2={cy + 9}
              stroke={color}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <polygon
              points={`${cx},${cy + 5} ${cx - 6.5},${cy + 15} ${cx + 6.5},${cy + 15}`}
              fill={color}
              stroke="#ffffff"
              strokeWidth={1}
            />
          </g>
        )}

        {isBear && (
          <g>
            <line
              x1={cx}
              y1={cy - 26}
              x2={cx}
              y2={cy - 9}
              stroke={color}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <polygon
              points={`${cx},${cy - 5} ${cx - 6.5},${cy - 15} ${cx + 6.5},${cy - 15}`}
              fill={color}
              stroke="#ffffff"
              strokeWidth={1}
            />
          </g>
        )}

        {!isBull && !isBear && (
          <g>
            <line
              x1={cx}
              y1={cy + 24}
              x2={cx}
              y2={cy + 10}
              stroke={color}
              strokeWidth={2}
              strokeDasharray="2 2"
            />
            <polygon
              points={`${cx},${cy - 9} ${cx + 8},${cy} ${cx},${cy + 9} ${cx - 8},${cy}`}
              fill={color}
              stroke="#ffffff"
              strokeWidth={1.2}
            />
          </g>
        )}

        <g transform={`translate(${cx}, ${cy + labelYOffset})`}>
          <rect
            x={-26}
            y={-10}
            width={52}
            height={18}
            rx={5}
            fill={isSelected ? color : '#ffffff'}
            stroke={color}
            strokeWidth={1.2}
          />
          <text
            x={0}
            y={2.5}
            textAnchor="middle"
            fill={isSelected ? '#ffffff' : '#0f172a'}
            fontSize={9.5}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {shortDate}
          </text>
        </g>
      </g>
    );
  };

  const stockTabs = Object.values(stockSeriesMap);
  const selectedActionStyle = selectedRec ? getActionStyle(selectedRec.action) : null;
  const company = companyOverviewsMap[selectedStockId] ?? {
    stockId: selectedStockId,
    name: series.name,
    symbol: series.symbol,
    exchange: 'NSE / BSE',
    sector: 'Equity / Market Security',
    industry: 'Dynamically Tracked from Video',
    badgeText: series.symbol.slice(0, 3),
    badgeColor: 'from-emerald-500 to-sky-600',
    currentPrice: latestPoint?.close ?? selectedRec?.entryPrice ?? 0,
    changePct: Number(dayDeltaPct.toFixed(2)),
    businessOverview: `Dynamic chart and recommendation tracking generated for ${series.name} (${series.symbol}).`,
    fundamentals: {
      marketCap: 'Live / N/A',
      peRatio: '—',
      roeOrYield: '—',
      debtToEquity: '—',
      revenueGrowth: '—',
    },
    technicals: {
      rsi14: `${latestPoint?.rsi14 ?? '—'}`,
      dma10: latestPoint?.dma10 ? formatPrice(latestPoint.dma10, series.unitPrefix) : 'Unavailable',
      dma50: '—',
      trendSignal: selectedRec?.actionLabel ?? 'Tracked',
      supportResistance: `Tgt: ${selectedRec?.targetLabel ?? '—'}`,
    },
  };

  return (
    <section id="main-chart" className="scroll-mt-20 space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm">
        {/* Top Row: Stock Tabs & Date Range Selector */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {stockTabs.map((s) => {
              const active = s.stockId === selectedStockId;
              const recCount = recommendations.filter((r) => r.stockId === s.stockId).length;
              return (
                <button
                  key={s.stockId}
                  type="button"
                  onClick={() => onSelectStock(s.stockId)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                  <span>{s.name}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] ${active ? 'bg-emerald-700 text-emerald-50' : 'bg-slate-200/80 text-slate-600'
                      }`}
                  >
                    {recCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {DATE_RANGES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => onChangeDateRange(r.key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${dateRange === r.key
                      ? 'bg-white text-sky-700 shadow-xs ring-1 ring-sky-200'
                      : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={handleZoomIn}
                title="Zoom In"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
                title="Zoom Out"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomWindow(null)}
                title="Reset Zoom"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowDma10((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${showDma10
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
                }`}
            >
              10-DMA {showDma10 ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* Selected Ticker Status Bar + Legend */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{series.name}</h2>
            <span className="font-mono-num text-xl font-extrabold text-slate-900">
              {latestPoint ? formatPrice(latestPoint.close, series.unitPrefix) : 'Market Data Unavailable'}
            </span>
            <span
              className={`font-mono-num text-xs font-semibold ${dayDeltaPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
            >
              {dayDeltaPct >= 0 ? '+' : ''}
              {dayDeltaPct.toFixed(2)}%
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {visibleRecs.length} Arrow{visibleRecs.length === 1 ? '' : 's'} in {rangeConfig.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="font-bold text-emerald-600">▲</span> Bullish / Buy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="font-bold text-rose-600">▼</span> Bearish / Sell
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="font-bold text-amber-600">◆</span> Hold / Neutral
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 bg-sky-600" /> 30D Tracking Window
            </span>
          </div>
        </div>

        {selectedRec?.requiresManualVerification && selectedRec.stockId === selectedStockId && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Manual Verification Flagged:</strong>{' '}
                {selectedRec.verificationReason ||
                  'Date or extracted Target/Stop-Loss values require human verification.'}
              </span>
            </div>
          </div>
        )}

        {/* Interactive Chart Canvas */}
        {series.prices.length === 0 ? (
          <div className="mt-4 flex h-[410px] flex-col items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-6 text-center">
            <AlertTriangle className="mb-2 h-8 w-8 text-amber-600" />
            <div className="text-sm font-bold text-amber-950">
              Market Data Unavailable for {series.name} ({series.symbol})
            </div>
            <p className="mt-1 max-w-md text-xs text-amber-800">
              Live Yahoo Finance historical price data could not be loaded. Simulated fallback charts have been disabled to avoid misleading price data.
            </p>
          </div>
        ) : (
        <div className="relative mt-4 h-[410px] w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2 sm:p-3">
          {visibleRecs.length === 0 && (
            <div className="pointer-events-none absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-xs text-slate-700 shadow-sm">
              No analyst videos in the {rangeConfig.label} window for {series.name}. Switch to{' '}
              <strong className="text-sky-700">30 Days</strong>,{' '}
              <strong className="text-sky-700">90 Days</strong>, or{' '}
              <strong className="text-sky-700">1 Year</strong> to view historical arrows.
            </div>
          )}

          {hoveredArrow && (
            <div
              className="pointer-events-auto absolute z-30 w-[335px] max-w-[92vw] rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-2xl shadow-slate-900/15 backdrop-blur-md"
              style={{
                left: Math.min(Math.max(hoveredArrow.x - 165, 12), 620),
                top: hoveredArrow.y > 190 ? Math.max(8, hoveredArrow.y - 235) : hoveredArrow.y + 30,
              }}
              onMouseEnter={() => setHoveredArrow(hoveredArrow)}
              onMouseLeave={() => setHoveredArrow(null)}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${getActionStyle(hoveredArrow.rec.action).bgClass
                    }`}
                >
                  <span>{getActionStyle(hoveredArrow.rec.action).arrowSymbol}</span>
                  {hoveredArrow.rec.actionLabel}
                </span>
                <span className="font-mono-num text-[11px] font-medium text-slate-500">
                  {hoveredArrow.rec.isDateVerified
                    ? `${hoveredArrow.rec.publishedDateLabel} · ${hoveredArrow.rec.publishedTimeLabel}`
                    : 'Date not verified'}
                </span>
              </div>

              <h4 className="mt-2 line-clamp-2 text-xs font-bold leading-snug text-slate-900">
                {hoveredArrow.rec.videoTitle}
              </h4>

              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-600">
                <User className="h-3 w-3 text-sky-600" />
                <span className="font-semibold text-slate-800">{hoveredArrow.rec.analystName}</span>
                <span className="text-slate-400">·</span>
                <span>{hoveredArrow.rec.stockName}</span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px]">
                <div>
                  <div className="text-slate-500">Entry</div>
                  <div className="font-mono-num font-semibold text-slate-900">
                    {hoveredArrow.rec.entryLabel}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Target</div>
                  <div className="font-mono-num font-semibold text-emerald-700">
                    {hoveredArrow.rec.targetLabel}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Stop-Loss</div>
                  <div className="font-mono-num font-semibold text-rose-700">
                    {hoveredArrow.rec.stopLossLabel}
                  </div>
                </div>
              </div>

              <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-slate-600">
                {hoveredArrow.rec.aiSummary}
              </p>

              <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                <a
                  href={hoveredArrow.rec.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900"
                >
                  <Youtube className="h-3.5 w-3.5 text-rose-600" />
                  Watch YouTube Clip
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span className="text-[10px] text-slate-400">Click arrow to lock levels</span>
              </div>
            </div>
          )}

          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 24, right: 20, left: 6, bottom: 8 }}>
              <defs>
                <linearGradient id="stockPriceGradientLight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />

              <XAxis
                dataKey="date"
                tickFormatter={(val: string) => {
                  const found = chartData.find((d) => d.date === val);
                  return found ? found.displayDate : val;
                }}
                stroke="#94a3b8"
                tick={{ fill: '#475569', fontSize: 11 }}
                minTickGap={26}
              />

              <YAxis
                domain={yDomain}
                stroke="#94a3b8"
                tick={{ fill: '#475569', fontSize: 11 }}
                width={66}
                tickFormatter={(val: number) =>
                  val >= 1000 ? val.toLocaleString('en-IN') : val.toFixed(1)
                }
              />

              {!hoveredArrow && (
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as ChartDatum;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 text-xs shadow-lg backdrop-blur-md">
                        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-1.5">
                          <span className="font-semibold text-slate-900">{pt.displayDate}</span>
                          <span className="font-mono-num text-[11px] text-slate-500">{pt.date}</span>
                        </div>
                        <div className="mt-1.5 space-y-1">
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-500">Price:</span>
                            <span className="font-mono-num font-bold text-emerald-700">
                              {formatPrice(pt.close, series.unitPrefix)}
                            </span>
                          </div>
                          {pt.dma10 !== undefined && (
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-500">10-DMA:</span>
                              <span className="font-mono-num text-indigo-600">
                                {formatPrice(pt.dma10, series.unitPrefix)}
                              </span>
                            </div>
                          )}
                          {pt.rsi14 !== undefined && (
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-500">RSI (14):</span>
                              <span className="font-mono-num text-slate-700">{pt.rsi14}</span>
                            </div>
                          )}
                          {pt.recommendation && (
                            <div className="mt-1.5 rounded bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
                              Arrow: {pt.recommendation.actionLabel}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }}
                />
              )}

              {selectedRec &&
                selectedRec.stockId === selectedStockId &&
                selectedRec.chartDate >= cutoffIso && (
                  <ReferenceArea
                    x1={selectedRec.chartDate}
                    x2={perfEndIso}
                    fill="#0284c7"
                    fillOpacity={0.07}
                    strokeOpacity={0}
                  />
                )}

              {selectedRec &&
                selectedRec.stockId === selectedStockId &&
                selectedRec.chartDate >= cutoffIso && (
                  <ReferenceLine
                    x={selectedRec.chartDate}
                    stroke="#0284c7"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: selectedRec.isDateVerified
                        ? `Rec: ${selectedRec.publishedDateLabel.slice(0, 6)}`
                        : 'Demo Anchor: 22 Nov',
                      position: 'top',
                      fill: '#0369a1',
                      fontSize: 10.5,
                      fontWeight: 700,
                    }}
                  />
                )}

              {selectedRec &&
                selectedRec.stockId === selectedStockId &&
                !selectedRec.requiresManualVerification &&
                selectedRec.targetPrice !== null && (
                  <ReferenceLine
                    y={selectedRec.targetPrice}
                    stroke="#059669"
                    strokeDasharray="5 4"
                    strokeWidth={1.5}
                    label={{
                      value: `Target ${selectedRec.targetLabel}`,
                      position: 'insideTopRight',
                      fill: '#047857',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                )}

              {selectedRec &&
                selectedRec.stockId === selectedStockId &&
                selectedRec.breakoutLevel && (
                  <ReferenceLine
                    y={selectedRec.breakoutLevel}
                    stroke="#0284c7"
                    strokeDasharray="2 4"
                    strokeWidth={1.3}
                    label={{
                      value: `Breakout ${formatPrice(selectedRec.breakoutLevel, series.unitPrefix)}`,
                      position: 'insideTopLeft',
                      fill: '#0369a1',
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  />
                )}

              {selectedRec &&
                selectedRec.stockId === selectedStockId &&
                !selectedRec.requiresManualVerification &&
                selectedRec.stopLoss !== null && (
                  <ReferenceLine
                    y={selectedRec.stopLoss}
                    stroke="#e11d48"
                    strokeDasharray="5 4"
                    strokeWidth={1.5}
                    label={{
                      value: `Stop-Loss ${selectedRec.stopLossLabel}`,
                      position: 'insideBottomRight',
                      fill: '#be123c',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                )}

              <Area
                type="monotone"
                dataKey="close"
                stroke="#475569"
                strokeWidth={2}
                fill="url(#stockPriceGradientLight)"
                isAnimationActive={false}
              />

              {showDma10 && (
                <Line
                  type="monotone"
                  dataKey="dma10"
                  stroke="#6366f1"
                  strokeWidth={1.4}
                  strokeDasharray="3 3"
                  dot={false}
                  isAnimationActive={false}
                />
              )}

              <Line
                type="monotone"
                dataKey="perfClose"
                stroke="#0284c7"
                strokeWidth={3}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />

              <Scatter dataKey="arrowPrice" shape={renderArrowShape} isAnimationActive={false} />

              <Brush
                dataKey="displayDate"
                height={24}
                stroke="#cbd5e1"
                fill="#f8fafc"
                travellerWidth={8}
                startIndex={effectiveStart}
                endIndex={effectiveEnd}
                onChange={(e) => {
                  if (
                    e &&
                    typeof e.startIndex === 'number' &&
                    typeof e.endIndex === 'number' &&
                    (e.startIndex !== effectiveStart || e.endIndex !== effectiveEnd)
                  ) {
                    setZoomWindow({ start: e.startIndex, end: e.endIndex });
                  }
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        )}
      </div>

      {/* Selected Arrow Recommendation Card + Company Overview Card */}
      {selectedRec && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200">
                    <Eye className="h-3 w-3" />
                    Selected Chart Arrow
                  </span>
                  {selectedActionStyle && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold ${selectedActionStyle.bgClass}`}
                    >
                      <span>{selectedActionStyle.arrowSymbol}</span>
                      {selectedRec.actionLabel}
                    </span>
                  )}
                  {selectedRec.isPrimarySample && (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                      Provided Sample Video
                    </span>
                  )}
                  {selectedRec.transcriptionMethod && (
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                      {selectedRec.transcriptionMethod}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-bold text-slate-900 leading-snug">
                  {selectedRec.videoTitle}
                </h3>
              </div>

              <a
                href={selectedRec.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Youtube className="h-4 w-4 text-rose-600" />
                Open YouTube Video
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-sky-600" />
                <strong className="text-slate-900">{selectedRec.analystName}</strong>
                <span className="text-slate-400">({selectedRec.channelName})</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                {selectedRec.isDateVerified ? (
                  <span>
                    Published:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRec.publishedDateLabel} · {selectedRec.publishedTimeLabel}
                    </strong>
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700">
                    Date not verified (Demo chart anchor: 22 Nov)
                  </span>
                )}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Entry Price</div>
                <div className="mt-1 font-mono-num text-sm font-bold text-slate-900">
                  {selectedRec.entryLabel}
                </div>
                {selectedRec.breakoutLevel && (
                  <div className="mt-0.5 font-mono-num text-[10px] text-sky-700">
                    Breakout: {formatPrice(selectedRec.breakoutLevel, series.unitPrefix)}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Target className="h-3 w-3 text-emerald-600" />
                  Target Price
                </div>
                <div
                  className={`mt-1 font-mono-num text-sm font-bold ${selectedRec.requiresManualVerification ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                >
                  {selectedRec.targetLabel}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Stop-Loss</div>
                <div
                  className={`mt-1 font-mono-num text-sm font-bold ${selectedRec.requiresManualVerification ? 'text-amber-700' : 'text-rose-700'
                    }`}
                >
                  {selectedRec.stopLossLabel}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Return Since Call</div>
                <div
                  className={`mt-1 inline-flex items-center gap-1 font-mono-num text-sm font-bold ${selectedRec.returnPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                >
                  {selectedRec.returnPct >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {selectedRec.returnPct >= 0 ? '+' : ''}
                  {selectedRec.returnPct.toFixed(2)}%
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">
                  {selectedRec.evaluationStatus}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                AI Transcript Extraction Summary
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {selectedRec.aiSummary}
              </p>
              {selectedRec.transcriptHighlights.length > 0 && (
                <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {selectedRec.transcriptHighlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-700">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {selectedRec.englishTranslation && (
              <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-sky-800">
                  <Languages className="h-3.5 w-3.5" />
                  Translated English Transcript ({selectedRec.detectedLanguage?.toUpperCase()})
                </div>
                <p className="max-h-24 overflow-y-auto text-[11px] leading-relaxed text-slate-700">
                  {selectedRec.englishTranslation}
                </p>
              </div>
            )}

            {selectedRec.sanityChecks && selectedRec.sanityChecks.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {selectedRec.sanityChecks.map((chk, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 rounded-xl border p-2.5 text-[11px] ${chk.status === 'pass'
                        ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                      }`}
                  >
                    {chk.status === 'pass' ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <div className="font-semibold">{chk.label}</div>
                      <div className="text-[10.5px] opacity-90">{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedRec.verificationReason && !selectedRec.sanityChecks && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <span className="font-semibold">Manual Verification Alert: </span>
                  {selectedRec.verificationReason}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <CompanyOverviewCard company={company} selectedRec={selectedRec} />
          </div>
        </div>
      )}
    </section>
  );
};
