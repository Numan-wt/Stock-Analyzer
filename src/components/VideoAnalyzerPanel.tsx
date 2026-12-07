import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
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
  AudioLines,
  CheckCircle2,
  Languages,
  Link2,
  Loader2,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { AnalystRecommendation, PricePoint, StockSeries } from '../types/dashboard';
import { formatPrice, getActionStyle } from '../utils/formatters';

export interface AnalyzedVideoPayload {
  recommendation: AnalystRecommendation;
  stockSeries: StockSeries;
  priceSource: string;
  originalTranscript: string;
  englishTranslation: string;
  detectedLanguage: string;
  transcriptionMethod: string;
  whisperUsed: boolean;
  transcriptionError?: string;
  elapsedMs?: number;
  resolvedFromChannel?: boolean;
  channelRecentVideos?: { videoId: string; title: string; published: string; url: string }[];
  sanityChecks: { status: 'pass' | 'warn'; label: string; detail: string }[];
}

interface VideoAnalyzerPanelProps {
  onVideoAnalyzed: (payload: AnalyzedVideoPayload) => void;
  externalAnalyzeRequest?: { url: string; nonce: number } | null;
}

function formatDisplayDate(isoDate: string): string {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  return `${String(parts[2]).padStart(2, '0')} ${MONTHS[parts[1] - 1]}`;
}

function diffDays(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

function addDays(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function buildRecommendationFromApi(data: {
  videoId: string;
  youtubeUrl: string;
  videoTitle: string;
  analystName: string;
  channelName: string;
  publishDate: string;
  chartAnchorDate: string;
  isDateVerified: boolean;
  stockId: string;
  stockName: string;
  symbol: string;
  unitPrefix: string;
  priceSeries: PricePoint[];
  priceSource: string;
  originalTranscript: string;
  englishTranslation: string;
  detectedLanguage: string;
  transcriptionMethod: string;
  whisperUsed: boolean;
  transcriptionError?: string;
  elapsedMs?: number;
  resolvedFromChannel?: boolean;
  channelRecentVideos?: { videoId: string; title: string; published: string; url: string }[];
  signal: {
    action: 'BULLISH' | 'BEARISH' | 'HOLD';
    actionLabel: string;
    entryPrice: number;
    targetPrice: number | null;
    stopLoss: number | null;
    breakoutLevel?: number;
    analysisBasis: 'Technical' | 'Fundamental' | 'Techno-Fundamental';
    aiSummary: string;
    transcriptHighlights: string[];
  };
  sanityChecks: { status: 'pass' | 'warn'; label: string; detail: string }[];
  requiresManualVerification: boolean;
}): AnalyzedVideoPayload {
  const prices = data.priceSeries;
  const latestPoint = prices[prices.length - 1];
  const latestDate = latestPoint?.date ?? data.chartAnchorDate;
  const daysElapsed = Math.max(0, diffDays(data.chartAnchorDate, latestDate));

  // Give every analyzed input video its own isolated series ID so preloaded tabs stay intact
  const isolatedStockId = `live-${data.videoId}`;
  const shortAnchor = formatDisplayDate(data.chartAnchorDate);

  const findPrice = (iso: string) => prices.find((p) => p.date >= iso)?.close ?? null;
  const day1Price = daysElapsed >= 1 ? findPrice(addDays(data.chartAnchorDate, 1)) : null;
  const day7Price = daysElapsed >= 7 ? findPrice(addDays(data.chartAnchorDate, 7)) : null;
  const day15Price = daysElapsed >= 15 ? findPrice(addDays(data.chartAnchorDate, 15)) : null;
  const day30Price = daysElapsed >= 30 ? findPrice(addDays(data.chartAnchorDate, 30)) : null;

  const entryPrice = data.signal.entryPrice || latestPoint?.close || 100;
  const evalEndPrice = day30Price ?? latestPoint?.close ?? entryPrice;
  const rawPct = ((evalEndPrice - entryPrice) / entryPrice) * 100;
  const returnPct = Number((data.signal.action === 'BEARISH' ? -rawPct : rawPct).toFixed(2));

  const fmt = (val: number | null) => {
    if (val === null || val === undefined) return 'Not specified';
    return `${data.unitPrefix}${val.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;
  };

  let evaluationStatus: AnalystRecommendation['evaluationStatus'] = 'Evaluation Pending';
  if (daysElapsed >= 30) {
    evaluationStatus = returnPct >= 0 ? '30D Completed (Positive)' : '30D Completed (Negative)';
  }

  const rec: AnalystRecommendation = {
    id: `rec-live-${data.videoId}-${Date.now()}`,
    stockId: isolatedStockId,
    stockName: data.stockName,
    symbol: data.symbol,
    youtubeUrl: data.youtubeUrl,
    youtubeId: data.videoId,
    videoTitle: data.videoTitle,
    analystName: data.analystName,
    channelName: data.channelName,
    chartDate: data.chartAnchorDate,
    publishedDateLabel: data.isDateVerified
      ? formatDisplayDate(data.publishDate) + ' ' + data.publishDate.slice(0, 4)
      : 'Date not verified',
    publishedTimeLabel: data.isDateVerified ? 'YouTube Verified' : 'Fallback Anchor',
    isDateVerified: data.isDateVerified,
    dateVerificationNote: data.isDateVerified
      ? undefined
      : 'Publication date not verified; anchored for chart visualization.',
    action: data.signal.action,
    actionLabel: data.signal.actionLabel,
    entryPrice,
    entryLabel: fmt(entryPrice),
    breakoutLevel: data.signal.breakoutLevel,
    targetPrice: data.requiresManualVerification ? null : data.signal.targetPrice,
    targetLabel:
      data.signal.targetPrice !== null
        ? `${fmt(data.signal.targetPrice)}${data.requiresManualVerification ? ' (Verify)' : ''}`
        : 'Not mentioned',
    stopLoss: data.requiresManualVerification ? null : data.signal.stopLoss,
    stopLossLabel:
      data.signal.stopLoss !== null
        ? `${fmt(data.signal.stopLoss)}${data.requiresManualVerification ? ' (Verify)' : ''}`
        : 'Not mentioned',
    requiresManualVerification: data.requiresManualVerification,
    verificationReason: data.requiresManualVerification
      ? data.sanityChecks
          .filter((c) => c.status === 'warn')
          .map((c) => c.detail)
          .join(' ')
      : undefined,
    transcriptHighlights: data.signal.transcriptHighlights,
    aiSummary: data.signal.aiSummary,
    analysisBasis: data.signal.analysisBasis,
    originalTranscript: data.originalTranscript,
    englishTranslation: data.englishTranslation,
    detectedLanguage: data.detectedLanguage,
    transcriptionMethod: data.transcriptionMethod,
    whisperUsed: data.whisperUsed,
    priceSource: data.priceSource,
    sanityChecks: data.sanityChecks,
    day1Price,
    day7Price,
    day15Price,
    day30Price,
    latestPrice: latestPoint?.close ?? entryPrice,
    returnPct,
    targetHit: daysElapsed >= 30 ? 'No' : 'Pending',
    stopLossHit: daysElapsed >= 30 ? 'No' : 'Pending',
    evaluationStatus,
    daysElapsed,
  };

  const stockSeries: StockSeries = {
    stockId: isolatedStockId,
    name: `${data.stockName} (${shortAnchor})`,
    symbol: data.symbol,
    unitPrefix: data.unitPrefix,
    prices,
  };

  return {
    recommendation: rec,
    stockSeries,
    priceSource: data.priceSource,
    originalTranscript: data.originalTranscript,
    englishTranslation: data.englishTranslation,
    detectedLanguage: data.detectedLanguage,
    transcriptionMethod: data.transcriptionMethod,
    whisperUsed: data.whisperUsed,
    transcriptionError: data.transcriptionError,
    elapsedMs: data.elapsedMs,
    resolvedFromChannel: data.resolvedFromChannel,
    channelRecentVideos: data.channelRecentVideos,
    sanityChecks: data.sanityChecks,
  };
}

/** Dedicated self-contained graph rendered for the current searched video / stock */
const DedicatedVideoPlot: React.FC<{ payload: AnalyzedVideoPayload }> = ({ payload }) => {
  const { recommendation: rec, stockSeries } = payload;

  const { chartData, yDomain, perfEndIso } = useMemo(() => {
    const prices = stockSeries.prices;
    const anchor = rec.chartDate;
    const startWindow = addDays(anchor, -45);
    const endWindow = addDays(anchor, 45);
    const latestIso = prices[prices.length - 1]?.date ?? anchor;
    const plus30 = addDays(anchor, 30);
    const pEnd = plus30 < latestIso ? plus30 : latestIso;

    let sliced = prices.filter((p) => p.date >= startWindow && p.date <= endWindow);
    if (sliced.length < 10) {
      sliced = prices.slice(-60);
    }

    const mapped = sliced.map((pt) => ({
      ...pt,
      perfClose: pt.date >= anchor && pt.date <= pEnd ? pt.close : null,
      arrowPrice: pt.date === anchor ? pt.close : null,
    }));

    const vals = mapped.map((m) => m.close);
    if (!rec.requiresManualVerification) {
      if (rec.targetPrice !== null) vals.push(rec.targetPrice);
      if (rec.stopLoss !== null) vals.push(rec.stopLoss);
    }
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = Math.max((max - min) * 0.18, max * 0.015);
    return {
      chartData: mapped,
      yDomain: [Number((min - pad).toFixed(2)), Number((max + pad).toFixed(2))] as [number, number],
      perfEndIso: pEnd,
    };
  }, [stockSeries.prices, rec]);

  const style = getActionStyle(rec.action);

  const renderVideoArrow = (props: unknown) => {
    const p = props as { cx?: number; cy?: number; payload?: { arrowPrice: number | null } };
    if (p.cx === undefined || p.cy === undefined || p.payload?.arrowPrice == null) return <g />;
    const { cx, cy } = p;
    const isBull = rec.action === 'BULLISH';
    const isBear = rec.action === 'BEARISH';
    return (
      <g>
        <circle cx={cx} cy={cy} r={11} fill={style.color} fillOpacity={0.18} />
        <circle cx={cx} cy={cy} r={4.5} fill={style.color} stroke="#ffffff" strokeWidth={1.8} />
        {isBull && (
          <polygon
            points={`${cx},${cy + 5} ${cx - 6},${cy + 16} ${cx + 6},${cy + 16}`}
            fill={style.color}
            stroke="#ffffff"
            strokeWidth={1}
          />
        )}
        {isBear && (
          <polygon
            points={`${cx},${cy - 5} ${cx - 6},${cy - 16} ${cx + 6},${cy - 16}`}
            fill={style.color}
            stroke="#ffffff"
            strokeWidth={1}
          />
        )}
        {!isBull && !isBear && (
          <polygon
            points={`${cx},${cy - 8} ${cx + 7},${cy} ${cx},${cy + 8} ${cx - 7},${cy}`}
            fill={style.color}
            stroke="#ffffff"
            strokeWidth={1}
          />
        )}
      </g>
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-bold text-slate-900">
          {rec.stockName}
          {rec.isDateVerified ? ` (${rec.publishedDateLabel})` : ''}
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${style.bgClass}`}
        >
          {style.arrowSymbol} {rec.actionLabel}
        </span>
      </div>
      <div className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 14, right: 12, left: 0, bottom: 4 }}>
            <defs>
              <linearGradient id={`miniGrad-${rec.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={style.color} stopOpacity={0.22} />
                <stop offset="95%" stopColor={style.color} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="date"
              tickFormatter={(val: string) => formatDisplayDate(val)}
              tick={{ fill: '#64748b', fontSize: 10 }}
              minTickGap={24}
            />
            <YAxis
              domain={yDomain}
              width={54}
              tick={{ fill: '#64748b', fontSize: 10 }}
              tickFormatter={(v: number) => (v >= 1000 ? v.toLocaleString('en-IN') : v.toFixed(1))}
            />
            <Tooltip
              formatter={(value: unknown) => [
                formatPrice(Number(value), stockSeries.unitPrefix),
                'Price',
              ]}
              labelFormatter={(label: string) => `Date: ${label}`}
            />
            <ReferenceArea x1={rec.chartDate} x2={perfEndIso} fill="#0284c7" fillOpacity={0.08} />
            <ReferenceLine
              x={rec.chartDate}
              stroke="#0284c7"
              strokeDasharray="3 3"
              label={{
                value: formatDisplayDate(rec.chartDate),
                position: 'top',
                fill: '#0369a1',
                fontSize: 10,
                fontWeight: 700,
              }}
            />
            {!rec.requiresManualVerification && rec.targetPrice !== null && (
              <ReferenceLine
                y={rec.targetPrice}
                stroke="#059669"
                strokeDasharray="4 4"
                label={{
                  value: `Tgt ${rec.targetLabel}`,
                  position: 'insideTopRight',
                  fill: '#047857',
                  fontSize: 10,
                }}
              />
            )}
            {!rec.requiresManualVerification && rec.stopLoss !== null && (
              <ReferenceLine
                y={rec.stopLoss}
                stroke="#e11d48"
                strokeDasharray="4 4"
                label={{
                  value: `SL ${rec.stopLossLabel}`,
                  position: 'insideBottomRight',
                  fill: '#be123c',
                  fontSize: 10,
                }}
              />
            )}
            <Area
              type="monotone"
              dataKey="close"
              stroke="#475569"
              strokeWidth={1.8}
              fill={`url(#miniGrad-${rec.id})`}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="perfClose"
              stroke="#0284c7"
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Scatter dataKey="arrowPrice" shape={renderVideoArrow} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const VideoAnalyzerPanel: React.FC<VideoAnalyzerPanelProps> = ({
  onVideoAnalyzed,
  externalAnalyzeRequest,
}) => {
  const [videoUrl, setVideoUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastResult, setLastResult] = useState<AnalyzedVideoPayload | null>(null);

  const runAnalysis = async (opts?: { overrideUrl?: string }) => {
    const targetInput = (opts?.overrideUrl ?? videoUrl).trim();
    if (!targetInput) {
      setErrorMsg('Please paste a YouTube video URL or enter a Stock / NIFTY name.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg('');

    try {
      const response = await fetch('/api/analyze-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoUrl: targetInput,
        }),
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error || 'Failed to analyze video');
      }

      const payload = buildRecommendationFromApi(json);
      setLastResult(payload);
      onVideoAnalyzed(payload);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not reach transcription backend. Make sure `npm run server` is running.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    if (externalAnalyzeRequest?.url) {
      setVideoUrl(externalAnalyzeRequest.url);
      runAnalysis({ overrideUrl: externalAnalyzeRequest.url });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAnalyzeRequest?.nonce]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis();
  };

  return (
    <section
      id="video-analyzer"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <AudioLines className="h-3.5 w-3.5" />
            Live Video Transcriber &amp; Translator
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700 ring-1 ring-sky-200">
            <Languages className="h-3.5 w-3.5" />
            YouTube Captions + Stock Plotter
          </span>
        </div>
        <h2 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
          Analyze Any Analyst Video &amp; Plot Its Stock Graph
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Paste any YouTube URL or enter a Stock / NIFTY name and click Go to plot its price graph.
        </p>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-10">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            YouTube Video URL or Stock / NIFTY Name
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Paste YouTube video/channel URL or enter Stock / NIFTY name (e.g., NIFTY 50, Reliance, TCS)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div className="flex flex-col justify-end lg:col-span-2">
          <button
            type="submit"
            disabled={isAnalyzing}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Go
              </>
            ) : (
              'Go'
            )}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Current Video / Stock Result + Dedicated Plot (no previous search history) */}
      {lastResult && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                <TrendingUp className="h-3 w-3" />
                Graph Plotted: {lastResult.stockSeries.name}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                Method: {lastResult.transcriptionMethod}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                Prices: {lastResult.priceSource}
              </span>
            </div>

            <span className="font-mono-num text-xs font-semibold text-slate-600">
              Lang: {lastResult.detectedLanguage.toUpperCase()}
              {lastResult.elapsedMs !== undefined &&
                ` · ${(lastResult.elapsedMs / 1000).toFixed(2)}s`}
            </span>
          </div>

          {lastResult.resolvedFromChannel &&
            lastResult.channelRecentVideos &&
            lastResult.channelRecentVideos.length > 0 && (
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-800">
                  Channel Link Resolved · Pick Any Recent Video
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {lastResult.channelRecentVideos.map((cv) => (
                    <button
                      key={cv.videoId}
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => {
                        setVideoUrl(cv.url);
                        runAnalysis({ overrideUrl: cv.url });
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition cursor-pointer ${
                        cv.videoId === lastResult.recommendation.youtubeId
                          ? 'border-emerald-500 bg-emerald-600 text-white font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50'
                      }`}
                    >
                      <span className="line-clamp-1 max-w-[260px]">
                        {cv.published ? `[${cv.published}] ` : ''}
                        {cv.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

          {lastResult.transcriptionError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong>Fallback Notice:</strong> {lastResult.transcriptionError}
              </span>
            </div>
          )}

          {/* Dedicated Plot for this Input Video / Stock */}
          <DedicatedVideoPlot payload={lastResult} />

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Original Audio / Caption Transcript
              </div>
              <p className="max-h-36 overflow-y-auto text-xs leading-relaxed text-slate-700">
                {lastResult.originalTranscript || 'No transcript text available.'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-700">
                <Languages className="h-3.5 w-3.5" />
                Translated English Text
              </div>
              <p className="max-h-36 overflow-y-auto text-xs leading-relaxed text-slate-800">
                {lastResult.englishTranslation || 'No translated text available.'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Signal &amp; Level Checks
              </div>
              <ul className="space-y-2">
                {lastResult.sanityChecks.map((chk, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs">
                    {chk.status === 'pass' ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">{chk.label}</div>
                      <div className="text-[11px] text-slate-600">{chk.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
