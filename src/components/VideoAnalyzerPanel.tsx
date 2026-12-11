import React, { useEffect, useMemo, useRef, useState } from 'react';
import { put } from '@vercel/blob/client';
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
  FileVideo,
  Languages,
  Link2,
  Loader2,
  Play,
  ShieldCheck,
  TrendingUp,
  Upload,
  Volume2,
} from 'lucide-react';
import { AnalystRecommendation, PricePoint, StockSeries } from '../types/dashboard';
import { formatPrice, getActionStyle } from '../utils/formatters';

export interface TranscriptWord {
  text: string;
  start: number;
  end: number;
}

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  originalText: string;
  englishText: string;
  words?: TranscriptWord[];
  englishWords?: TranscriptWord[];
  wordTimingsEstimated?: boolean;
  englishWordTimingsEstimated?: boolean;
}

type ActiveWordPosition = {
  segmentIndex: number;
  wordIndex: number;
  start: number;
};

const ENGLISH_HIGHLIGHT_DELAY_SECONDS = 1;

function findActiveWord(
  segments: TranscriptSegment[],
  currentTime: number,
  field: 'words' | 'englishWords'
): ActiveWordPosition | null {
  let activeWord: ActiveWordPosition | null = null;

  segments.forEach((segment, segmentIndex) => {
    const words = segment[field] || [];
    words.forEach((word, wordIndex) => {
      if (
        currentTime >= word.start &&
        currentTime < word.end &&
        (!activeWord || word.start >= activeWord.start)
      ) {
        activeWord = { segmentIndex, wordIndex, start: word.start };
      }
    });
  });

  return activeWord;
}

export interface AnalyzedVideoPayload {
  recommendation: AnalystRecommendation;
  stockSeries: StockSeries;
  priceSource: string;
  marketDataAvailable: boolean;
  priceError?: string | null;
  originalTranscript: string;
  englishTranslation: string;
  detectedLanguage: string;
  transcriptionMethod: string;
  transcriptSource?: string;
  transcriptSegments?: TranscriptSegment[];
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
  marketDataAvailable?: boolean;
  priceError?: string | null;
  originalTranscript: string;
  englishTranslation: string;
  detectedLanguage: string;
  transcriptionMethod: string;
  transcriptSource?: string;
  transcriptSegments?: TranscriptSegment[];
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
    marketDataAvailable: data.marketDataAvailable ?? prices.length > 0,
    priceError: data.priceError ?? null,
    originalTranscript: data.originalTranscript,
    englishTranslation: data.englishTranslation,
    detectedLanguage: data.detectedLanguage,
    transcriptionMethod: data.transcriptSource || data.transcriptionMethod,
    transcriptSource: data.transcriptSource || data.transcriptionMethod,
    transcriptSegments: Array.isArray(data.transcriptSegments) ? data.transcriptSegments : [],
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
  const hasMarketData = payload.marketDataAvailable && stockSeries.prices.length > 0;

  const { chartData, yDomain, perfEndIso } = useMemo(() => {
    const prices = stockSeries.prices;
    if (prices.length === 0) {
      return {
        chartData: [],
        yDomain: [0, 100] as [number, number],
        perfEndIso: rec.chartDate,
      };
    }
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
      {!hasMarketData ? (
        <div className="flex h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50/70 px-4 text-center">
          <AlertTriangle className="mb-2 h-6 w-6 text-amber-600" />
          <div className="text-xs font-bold text-amber-950">
            Market Data Unavailable for {rec.stockName} ({stockSeries.symbol})
          </div>
          <p className="mt-1 max-w-md text-[11px] text-amber-800">
            {payload.priceError ||
              'Live Yahoo Finance historical prices could not be retrieved after retries.'}
          </p>
        </div>
      ) : (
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
      )}
    </div>
  );
};

interface YTPlayerInstance {
  destroy?: () => void;
  getCurrentTime?: () => number;
  seekTo?: (seconds: number, allowSeekAhead?: boolean) => void;
  playVideo?: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });
  return ytApiPromise;
}

function formatSec(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

interface SyncedMediaTranscriptProps {
  mediaKind: 'youtube' | 'mp4' | 'mp3';
  videoId?: string;
  mediaUrl?: string | null;
  mediaLabel?: string;
  originalTranscript: string;
  englishTranslation: string;
  segments: TranscriptSegment[];
}

const SyncedMediaTranscript: React.FC<SyncedMediaTranscriptProps> = ({
  mediaKind,
  videoId,
  mediaUrl,
  mediaLabel,
  originalTranscript,
  englishTranslation,
  segments,
}) => {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [ytError, setYtError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);

  const origScrollRef = useRef<HTMLDivElement | null>(null);
  const transScrollRef = useRef<HTMLDivElement | null>(null);
  const origSegRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const transSegRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    setCurrentTime(0);
    setIsPlaying(false);
    setYtError(false);
  }, [mediaKind, videoId, mediaUrl]);

  useEffect(() => {
    if (mediaKind !== 'youtube' || !videoId) return;
    let cancelled = false;
    let pollTimer: number | null = null;

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;
      ytContainerRef.current.innerHTML = '';
      const host = document.createElement('div');
      host.className = 'h-full w-full';
      ytContainerRef.current.appendChild(host);

      ytPlayerRef.current = new window.YT.Player(host, {
        videoId,
        playerVars: { controls: 1, disablekb: 0, rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onStateChange: (ev) => {
            if (cancelled) return;
            const playing = ev.data === 1;
            setIsPlaying(playing);
            const t = ytPlayerRef.current?.getCurrentTime?.();
            if (typeof t === 'number' && Number.isFinite(t)) setCurrentTime(t);
          },
          onError: () => {
            if (!cancelled) setYtError(true);
          },
        },
      });

      pollTimer = window.setInterval(() => {
        const time = ytPlayerRef.current?.getCurrentTime?.();
        if (typeof time === 'number' && Number.isFinite(time)) setCurrentTime(time);
      }, 50);
    });

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore cleanup error
      }
      ytPlayerRef.current = null;
    };
  }, [mediaKind, videoId]);

  const seekToTime = (sec: number) => {
    const target = Math.max(0, sec);
    setCurrentTime(target);
    if (mediaKind === 'youtube' && ytPlayerRef.current?.seekTo) {
      ytPlayerRef.current.seekTo(target, true);
      ytPlayerRef.current.playVideo?.();
      setIsPlaying(true);
      return;
    }
    const el = mediaKind === 'mp4' ? videoRef.current : audioRef.current;
    if (el) {
      el.currentTime = target;
      el.play?.().catch(() => undefined);
    }
  };

  const activeSegIdx = useMemo(() => {
    if (!segments.length) return -1;
    let idx = -1;
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      if (currentTime >= seg.start && currentTime <= seg.end + 0.12) {
        return i;
      }
      if (currentTime >= seg.start) idx = i;
    }
    return currentTime > 0 ? idx : -1;
  }, [segments, currentTime]);

  const activeOriginalWord = useMemo(
    () => findActiveWord(segments, currentTime, 'words'),
    [segments, currentTime]
  );
  const activeEnglishWord = useMemo(
    () =>
      findActiveWord(
        segments,
        Math.max(0, currentTime - ENGLISH_HIGHLIGHT_DELAY_SECONDS),
        'englishWords'
      ),
    [segments, currentTime]
  );

  useEffect(() => {
    if (!autoScroll || activeSegIdx < 0) return;
    const scrollBox = (box: HTMLDivElement | null, el: HTMLDivElement | null | undefined) => {
      if (!box || !el) return;
      const top = Math.max(0, el.offsetTop - box.offsetTop - box.clientHeight / 3);
      box.scrollTo({ top, behavior: 'smooth' });
    };
    scrollBox(origScrollRef.current, origSegRefs.current[activeSegIdx]);
    scrollBox(transScrollRef.current, transSegRefs.current[activeSegIdx]);
  }, [activeSegIdx, autoScroll]);

  const hasWordTimings = useMemo(
    () => segments.some((s) => Array.isArray(s.words) && s.words.length > 0),
    [segments]
  );

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Side-by-side Left: Media Player */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 lg:col-span-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
            <Play className="h-3.5 w-3.5 text-emerald-600" />
            Synced {mediaKind === 'youtube' ? 'YouTube Player' : mediaKind === 'mp3' ? 'MP3 Audio' : 'MP4 Video'}
          </div>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
            {formatSec(currentTime)}
            {isPlaying ? ' • Playing' : ''}
          </span>
        </div>

        {mediaKind === 'youtube' && videoId ? (
          ytError ? (
            <div className="flex aspect-video items-center justify-center rounded-lg border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-800">
              YouTube playback embed was blocked for this video, but transcript timestamps below remain viewable.
            </div>
          ) : (
            <div
              ref={ytContainerRef}
              className="aspect-video w-full overflow-hidden rounded-lg bg-slate-900"
            />
          )
        ) : mediaKind === 'mp4' && mediaUrl ? (
          <video
            ref={videoRef}
            src={mediaUrl}
            controls
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            className="aspect-video w-full rounded-lg bg-slate-950"
          />
        ) : mediaKind === 'mp3' && mediaUrl ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-700">
              <Volume2 className="h-4 w-4 text-sky-600" />
              <span className="truncate">{mediaLabel || 'Uploaded Audio (.mp3)'}</span>
            </div>
            <audio
              ref={audioRef}
              src={mediaUrl}
              controls
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="w-full"
            />
          </div>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            Media player unavailable for this source.
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            {segments.length > 0
              ? `Click any ${hasWordTimings ? 'word or line' : 'line'} to seek`
              : 'Timestamped segments unavailable for this source'}
          </span>
          {segments.some((segment) => segment.wordTimingsEstimated) && (
            <span className="text-amber-700">
              Original word timings are estimated because exact timestamps are unavailable.
            </span>
          )}
          {segments.some((segment) => segment.englishWordTimingsEstimated) && (
            <span className="text-amber-700">
              Translated English word alignment is approximate.
            </span>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            Auto-scroll
          </label>
        </div>
      </div>

      {/* Side-by-side Right: Synchronized Original + Translated Transcripts */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-7">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Original Audio / Caption Transcript
          </div>
          <div
            ref={origScrollRef}
            className="max-h-64 space-y-1.5 overflow-y-auto pr-1 text-xs leading-relaxed text-slate-700"
          >
            {segments.length > 0 ? (
              segments.map((seg, idx) => {
                const isActiveSeg = idx === activeSegIdx;
                const words = Array.isArray(seg.words) && seg.words.length > 0 ? seg.words : null;
                return (
                  <div
                    key={seg.id ?? idx}
                    ref={(el) => {
                      origSegRefs.current[idx] = el;
                    }}
                    onClick={() => !words && seekToTime(seg.start)}
                    className={`rounded-md px-2 py-1 transition ${
                      words
                        ? 'hover:bg-slate-50'
                        : isActiveSeg
                          ? 'cursor-pointer bg-amber-100/90 font-medium text-slate-950 ring-1 ring-amber-300'
                          : 'cursor-pointer hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        seekToTime(seg.start);
                      }}
                      className="mr-1.5 font-mono text-[10px] text-slate-400 hover:text-sky-600"
                    >
                      [{formatSec(seg.start)}]
                    </button>
                    {words ? (
                      words.map((w, wIdx) => {
                        const isActiveWord =
                          activeOriginalWord?.segmentIndex === idx &&
                          activeOriginalWord.wordIndex === wIdx;
                        return (
                          <span
                            key={wIdx}
                            onClick={(e) => {
                              e.stopPropagation();
                              seekToTime(w.start);
                            }}
                            className={`mr-1 inline-block cursor-pointer rounded px-0.5 transition ${
                              isActiveWord
                                ? 'bg-amber-200 font-semibold text-slate-950'
                                : 'hover:bg-slate-200/70'
                            }`}
                          >
                            {w.text}
                          </span>
                        );
                      })
                    ) : (
                      <span>{seg.originalText}</span>
                    )}
                  </div>
                );
              })
            ) : (
              <p>{originalTranscript || 'No transcript text available.'}</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-700">
            <Languages className="h-3.5 w-3.5" />
            Translated English Text
          </div>
          <div
            ref={transScrollRef}
            className="max-h-64 space-y-1.5 overflow-y-auto pr-1 text-xs leading-relaxed text-slate-800"
          >
            {segments.length > 0 ? (
              segments.map((seg, idx) => {
                const isActiveSeg = idx === activeSegIdx;
                const words =
                  Array.isArray(seg.englishWords) && seg.englishWords.length > 0
                    ? seg.englishWords
                    : null;
                return (
                  <div
                    key={seg.id ?? idx}
                    ref={(el) => {
                      transSegRefs.current[idx] = el;
                    }}
                    onClick={() => seekToTime(seg.start)}
                    className={`cursor-pointer rounded-md px-2 py-1 transition ${
                      words
                        ? 'hover:bg-slate-50'
                        : isActiveSeg
                        ? 'bg-amber-100/90 font-medium text-slate-950 ring-1 ring-amber-300'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="mr-1.5 font-mono text-[10px] text-slate-400">
                      [{formatSec(seg.start)}]
                    </span>
                    {words ? (
                      words.map((w, wIdx) => {
                        const isActiveWord =
                          activeEnglishWord?.segmentIndex === idx &&
                          activeEnglishWord.wordIndex === wIdx;
                        return (
                          <span
                            key={wIdx}
                            onClick={(e) => {
                              e.stopPropagation();
                              seekToTime(w.start);
                            }}
                            className={`mr-1 inline-block cursor-pointer rounded px-0.5 transition ${
                              isActiveWord
                                ? 'bg-amber-200 font-semibold text-slate-950'
                                : 'hover:bg-slate-200/70'
                            }`}
                          >
                            {w.text}
                          </span>
                        );
                      })
                    ) : (
                      <span>{seg.englishText || seg.originalText}</span>
                    )}
                  </div>
                );
              })
            ) : (
              <p>{englishTranslation || 'No translated text available.'}</p>
            )}
          </div>
        </div>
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
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadStage, setUploadStage] = useState<string>('');
  const [selectedMp4Name, setSelectedMp4Name] = useState<string>('');
  const [mediaKind, setMediaKind] = useState<'youtube' | 'mp4' | 'mp3' | null>(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastResult, setLastResult] = useState<AnalyzedVideoPayload | null>(null);
  const mp4InputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    };
  }, [mediaPreviewUrl]);

  const parseApiPayload = (rawText: string, status: number, fallbackError: string) => {
    const trimmed = rawText.trim();
    if (status === 413) {
      throw new Error(
        'The server rejected this media upload (HTTP 413). For Vercel, configure Blob Storage direct uploads and redeploy.'
      );
    }
    if (!trimmed) {
      throw new Error(
        `Backend server returned an empty response (HTTP ${status}). Make sure the API server is running or try again.`
      );
    }
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      throw new Error(`Backend returned a non-JSON response (HTTP ${status}).`);
    }
    if (status < 200 || status >= 300) {
      throw new Error(
        typeof json.error === 'string' && json.error ? json.error : fallbackError
      );
    }
    return json as Parameters<typeof buildRecommendationFromApi>[0];
  };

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

      const rawText = await response.text();
      const json = parseApiPayload(rawText, response.status, 'Failed to analyze video');

      const payload = buildRecommendationFromApi(json);
      if (mediaPreviewUrl) {
        URL.revokeObjectURL(mediaPreviewUrl);
        setMediaPreviewUrl(null);
      }
      setSelectedMp4Name('');
      const hasPlayableYt =
        /^[a-zA-Z0-9_-]{11}$/.test(payload.recommendation.youtubeId || '') &&
        payload.transcriptionMethod !== 'Direct Stock Lookup';
      setMediaKind(hasPlayableYt ? 'youtube' : null);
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

  const handleMp4Selected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isMp3 = /\.mp3$/i.test(file.name) || file.type === 'audio/mpeg' || file.type === 'audio/mp3';
    const isMp4 = /\.mp4$/i.test(file.name) || file.type === 'video/mp4';
    if (!isMp4 && !isMp3) {
      setErrorMsg('Please select a valid .mp4 video or .mp3 audio file.');
      return;
    }

    const maxBytes = 100 * 1024 * 1024;
    if (file.size > maxBytes) {
      setErrorMsg('Media file exceeds the 100 MB upload limit.');
      return;
    }

    if (mediaPreviewUrl) {
      URL.revokeObjectURL(mediaPreviewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setMediaPreviewUrl(objectUrl);
    setMediaKind(isMp3 ? 'mp3' : 'mp4');
    setSelectedMp4Name(file.name);
    setErrorMsg('');
    setIsAnalyzing(true);
    setUploadProgress(0);
    setUploadStage(isMp3 ? 'Uploading MP3...' : 'Uploading MP4...');

    const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    if (!isLocalHost) {
      const extension = isMp3 ? 'mp3' : 'mp4';
      const pathname = `stock-video-uploads/${crypto.randomUUID()}.${extension}`;
      const multipart = file.size > 5 * 1024 * 1024;
      fetch('/api/blob-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'blob.generate-client-token',
          payload: { pathname, clientPayload: null, multipart },
        }),
      })
        .then(async (response) => {
          const rawText = await response.text();
          let tokenResponse: { clientToken?: string; error?: string };
          try {
            tokenResponse = JSON.parse(rawText) as { clientToken?: string; error?: string };
          } catch {
            throw new Error(
              `Upload authorization returned a non-JSON response (HTTP ${response.status}).`
            );
          }
          if (!response.ok) {
            throw new Error(
              tokenResponse.error || `Upload authorization failed (HTTP ${response.status}).`
            );
          }
          if (!tokenResponse.clientToken) {
            throw new Error('Upload authorization did not return a client token.');
          }
          return put(pathname, file, {
            access: 'private',
            token: tokenResponse.clientToken,
            contentType: isMp3 ? 'audio/mpeg' : 'video/mp4',
            multipart,
            onUploadProgress: ({ percentage }) => {
              const pct = Math.min(100, Math.round(percentage));
              setUploadProgress(pct);
              if (pct >= 100) {
                setUploadStage(
                  isMp3 ? 'Transcribing MP3 audio...' : 'Extracting audio & transcribing...'
                );
              }
            },
          });
        })
        .then(async (blob) => {
          const response = await fetch('/api/analyze-mp4', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              blobPathname: blob.pathname,
              fileName: file.name,
              mimeType: isMp3 ? 'audio/mpeg' : 'video/mp4',
            }),
          });
          const rawText = await response.text();
          const json = parseApiPayload(
            rawText,
            response.status,
            `${isMp3 ? 'MP3' : 'MP4'} analysis failed (HTTP ${response.status})`
          );
          const payload = buildRecommendationFromApi(json);
          setLastResult(payload);
          onVideoAnalyzed(payload);
        })
        .catch((err) => {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : `Failed to process uploaded ${isMp3 ? 'MP3' : 'MP4'} file.`
          );
        })
        .finally(() => {
          setIsAnalyzing(false);
          setUploadProgress(null);
          setUploadStage('');
        });
      return;
    }

    const formData = new FormData();
    formData.append('file', file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/analyze-mp4');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
        setUploadProgress(pct);
        if (pct >= 100) {
          setUploadStage(isMp3 ? 'Transcribing MP3 audio...' : 'Extracting audio & transcribing...');
        }
      }
    };

    xhr.onload = () => {
      try {
        const json = parseApiPayload(
          xhr.responseText || '',
          xhr.status,
          `${isMp3 ? 'MP3' : 'MP4'} analysis failed (HTTP ${xhr.status})`
        );
        const payload = buildRecommendationFromApi(json);
        setLastResult(payload);
        onVideoAnalyzed(payload);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : `Failed to process uploaded ${isMp3 ? 'MP3' : 'MP4'} file.`
        );
      } finally {
        setIsAnalyzing(false);
        setUploadProgress(null);
        setUploadStage('');
      }
    };

    xhr.onerror = () => {
      setErrorMsg(`Network error while uploading ${isMp3 ? 'MP3' : 'MP4'} file. Make sure the backend server is running.`);
      setIsAnalyzing(false);
      setUploadProgress(null);
      setUploadStage('');
    };

    xhr.send(formData);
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
        <div className="lg:col-span-8">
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
            {isAnalyzing && uploadProgress === null ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Go
              </>
            ) : (
              'Go'
            )}
          </button>
        </div>

        <div className="flex flex-col justify-end lg:col-span-2">
          <input
            ref={mp4InputRef}
            type="file"
            accept=".mp4,.mp3,video/mp4,audio/mpeg,audio/mp3"
            onChange={handleMp4Selected}
            className="hidden"
          />
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => mp4InputRef.current?.click()}
            title="Upload an .mp4 video or .mp3 audio file for Whisper transcription & stock analysis"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-60 cursor-pointer"
          >
            {isAnalyzing && uploadProgress !== null ? (
              <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
            ) : (
              <Upload className="h-4 w-4 text-sky-600" />
            )}
            Upload MP4 / MP3
          </button>
        </div>
      </form>

      {uploadProgress !== null && (
        <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <FileVideo className="h-3.5 w-3.5 text-sky-600" />
              {selectedMp4Name} · {uploadStage}
            </span>
            <span className="font-mono-num font-bold">{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-sky-200">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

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
                {lastResult.marketDataAvailable ? 'Graph Plotted:' : 'Stock Detected:'}{' '}
                {lastResult.stockSeries.name}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                Method: {lastResult.transcriptSource || lastResult.transcriptionMethod}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ${
                  lastResult.marketDataAvailable
                    ? 'bg-white text-slate-700 ring-slate-200'
                    : 'bg-amber-100 text-amber-900 ring-amber-300'
                }`}
              >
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

          {mediaKind ? (
            <div className="space-y-3">
              <SyncedMediaTranscript
                mediaKind={mediaKind}
                videoId={lastResult.recommendation.youtubeId}
                mediaUrl={mediaPreviewUrl}
                mediaLabel={selectedMp4Name}
                originalTranscript={lastResult.originalTranscript}
                englishTranslation={lastResult.englishTranslation}
                segments={lastResult.transcriptSegments || []}
              />
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Signal &amp; Level Checks
                </div>
                <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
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
          ) : (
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
          )}
        </div>
      )}
    </section>
  );
};
