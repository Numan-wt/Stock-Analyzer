import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  ReferenceDot,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  AudioLines,
  Calendar,
  Crosshair,
  ExternalLink,
  Play,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { AnalystRecommendation, StockSeries } from '../types/dashboard';
import { formatPrice, getActionStyle } from '../utils/formatters';

interface YouTubeClipsSectionProps {
  recommendations: AnalystRecommendation[];
  stockSeriesMap: Record<string, StockSeries>;
  selectedRecId: string;
  onFocusRecommendation: (rec: AnalystRecommendation) => void;
  onTranscribeClip?: (youtubeUrl: string) => void;
}

function addDaysIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

const MiniClipPlot: React.FC<{
  rec: AnalystRecommendation;
  series?: StockSeries;
}> = ({ rec, series }) => {
  if (!series || series.prices.length === 0) return null;

  const startIso = addDaysIso(rec.chartDate, -10);
  const endIso = addDaysIso(rec.chartDate, 30);
  let slice = series.prices.filter((p) => p.date >= startIso && p.date <= endIso);
  if (slice.length < 4) {
    slice = series.prices.slice(-30);
  }
  const anchorPt = slice.find((p) => p.date === rec.chartDate) ?? slice[0];
  const style = getActionStyle(rec.action);

  const vals = slice.map((p) => p.close);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const pad = Math.max((max - min) * 0.15, max * 0.008);

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-2">
      <div className="mb-1 flex items-center justify-between text-[10px] text-slate-500">
        <span className="font-semibold text-slate-700">
          Price Plot ({rec.isDateVerified ? rec.publishedDateLabel : 'Anchor 22 Nov'})
        </span>
        <span className="font-mono-num font-semibold" style={{ color: style.color }}>
          {style.arrowSymbol} {formatPrice(anchorPt?.close, series.unitPrefix)}
        </span>
      </div>
      <div className="h-[72px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={slice} margin={{ top: 6, right: 6, left: 6, bottom: 2 }}>
            <defs>
              <linearGradient id={`clipGrad-${rec.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={style.color} stopOpacity={0.28} />
                <stop offset="95%" stopColor={style.color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" hide />
            <YAxis domain={[min - pad, max + pad]} hide />
            <Area
              type="monotone"
              dataKey="close"
              stroke={style.color}
              strokeWidth={1.8}
              fill={`url(#clipGrad-${rec.id})`}
              isAnimationActive={false}
            />
            {anchorPt && (
              <ReferenceDot
                x={anchorPt.date}
                y={anchorPt.close}
                r={4.5}
                fill={style.color}
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const YouTubeClipsSection: React.FC<YouTubeClipsSectionProps> = ({
  recommendations,
  stockSeriesMap,
  selectedRecId,
  onFocusRecommendation,
  onTranscribeClip,
}) => {
  const [filterMode, setFilterMode] = useState<'ALL' | 'SAMPLES' | 'RECENT'>('ALL');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const filteredClips = recommendations.filter((rec) => {
    if (filterMode === 'SAMPLES') return rec.isPrimarySample || Boolean(rec.transcriptionMethod);
    if (filterMode === 'RECENT') return rec.chartDate >= '2026-11-21' || Boolean(rec.transcriptionMethod);
    return true;
  });

  return (
    <section id="analyst-clips" className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Youtube className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              YouTube Clip AI Transcript Analysis &amp; Plots
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Every analyst clip includes its inline stock price plot, date-anchored signal arrow,
            extracted levels, and 1-click live transcription.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-xs">
          {[
            { key: 'ALL', label: `All Clips (${recommendations.length})` },
            { key: 'SAMPLES', label: 'Samples & Live Input' },
            { key: 'RECENT', label: 'Active Calls' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key as 'ALL' | 'SAMPLES' | 'RECENT')}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                filterMode === tab.key
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredClips.map((clip) => {
          const style = getActionStyle(clip.action);
          const isSelected = clip.id === selectedRecId;
          const hasImgError = imgErrors[clip.id];
          const series = stockSeriesMap[clip.stockId];

          return (
            <article
              key={clip.id}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition-all ${
                isSelected
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                  : 'border-slate-200 hover:border-slate-300 shadow-xs'
              }`}
            >
              <div>
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  {!hasImgError && !clip.youtubeId.startsWith('local-') && !clip.youtubeId.startsWith('url-') ? (
                    <img
                      src={`https://img.youtube.com/vi/${clip.youtubeId}/hqdefault.jpg`}
                      alt={clip.videoTitle}
                      className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
                      onError={() => setImgErrors((prev) => ({ ...prev, [clip.id]: true }))}
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-4 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 ring-1 ring-rose-400/50">
                        <Play className="h-5 w-5 fill-rose-400 text-rose-400" />
                      </div>
                      <span className="mt-2 font-mono-num text-xs font-semibold text-slate-200">
                        {clip.youtubeId}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/35" />

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {clip.transcriptionMethod ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                        <Sparkles className="h-2.5 w-2.5" />
                        Live Analyzed
                      </span>
                    ) : clip.isPrimarySample ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                        <Sparkles className="h-2.5 w-2.5" />
                        Sample Record
                      </span>
                    ) : (
                      <span className="rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                        Simulated Demo
                      </span>
                    )}
                    {clip.requiresManualVerification && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-950 shadow">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        Verify Levels
                      </span>
                    )}
                  </div>

                  <div className="absolute right-3 top-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold shadow-xs ${style.bgClass}`}
                    >
                      <span>{style.arrowSymbol}</span>
                      {clip.action}
                    </span>
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-white/95 px-2 py-1 font-bold text-slate-900 shadow">
                      {clip.stockName}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono-num text-[11px] font-semibold shadow ${
                        clip.isDateVerified
                          ? 'bg-white/95 text-slate-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      <Calendar className="h-3 w-3" />
                      {clip.publishedDateLabel}
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-sky-700">{clip.analystName}</span>
                    <span>{clip.channelName}</span>
                  </div>

                  <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-slate-900">
                    {clip.videoTitle}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {clip.aiSummary}
                  </p>

                  {!clip.isDateVerified && clip.dateVerificationNote && (
                    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                      {clip.dateVerificationNote}
                    </div>
                  )}

                  {/* Inline Price Plot for Every Video Card */}
                  <MiniClipPlot rec={clip} series={series} />

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs">
                    <div>
                      <div className="text-[10px] text-slate-500">Entry</div>
                      <div className="font-mono-num font-semibold text-slate-900">
                        {clip.entryLabel}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Target</div>
                      <div
                        className={`font-mono-num font-semibold ${
                          clip.requiresManualVerification ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {clip.targetLabel}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Stop-Loss</div>
                      <div
                        className={`font-mono-num font-semibold ${
                          clip.requiresManualVerification ? 'text-amber-700' : 'text-rose-700'
                        }`}
                      >
                        {clip.stopLossLabel}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onFocusRecommendation(clip)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 cursor-pointer"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Full Plot
                  </button>

                  {onTranscribeClip && !clip.transcriptionMethod && !clip.youtubeId.startsWith('local-') && (
                    <button
                      type="button"
                      onClick={() => onTranscribeClip(clip.youtubeUrl)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 cursor-pointer"
                    >
                      <AudioLines className="h-3.5 w-3.5" />
                      Transcribe
                    </button>
                  )}
                </div>

                <a
                  href={clip.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  <span>Video</span>
                  <ExternalLink className="h-3.5 w-3.5 text-rose-600" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
