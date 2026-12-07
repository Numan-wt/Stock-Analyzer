import React from 'react';
import { CalendarClock, ExternalLink, MousePointerClick, Youtube } from 'lucide-react';
import { AnalystRecommendation } from '../types/dashboard';
import { getActionStyle } from '../utils/formatters';

interface SevenDayTimelineProps {
  recommendations: AnalystRecommendation[];
  selectedRecId: string;
  onFocusRecommendation: (rec: AnalystRecommendation) => void;
}

export const SevenDayTimeline: React.FC<SevenDayTimelineProps> = ({
  recommendations,
  selectedRecId,
  onFocusRecommendation,
}) => {
  const last7DaysClips = recommendations
    .filter((r) => r.chartDate >= '2026-11-26' && r.chartDate <= '2026-12-02')
    .sort((a, b) => a.chartDate.localeCompare(b.chartDate));

  return (
    <section
      id="seven-day-timeline"
      className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Last 7 Days Analyst Video Timeline
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Chronological feed (26 Nov – 02 Dec 2026 · Simulated Demo Clips). Click any row to
            highlight its exact date arrow on the main chart.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
          <MousePointerClick className="h-3.5 w-3.5 text-emerald-600" />
          Click row to highlight chart arrow
        </span>
      </div>

      <div className="relative space-y-2.5 before:absolute before:bottom-3 before:left-5 before:top-3 before:hidden before:w-px before:bg-slate-200 sm:before:block">
        {last7DaysClips.map((clip) => {
          const style = getActionStyle(clip.action);
          const isSelected = clip.id === selectedRecId;

          return (
            <div
              key={clip.id}
              onClick={() => onFocusRecommendation(clip)}
              className={`relative flex flex-col gap-3 rounded-xl border p-3.5 transition-all cursor-pointer sm:ml-10 sm:flex-row sm:items-center sm:justify-between ${
                isSelected
                  ? 'border-emerald-400 bg-emerald-50/70 shadow-sm'
                  : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div
                className="hidden sm:flex absolute -left-[35px] top-1/2 -translate-y-1/2 h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-bold shadow-sm"
                style={{ backgroundColor: style.color, color: '#ffffff' }}
                title={style.label}
              >
                {style.arrowSymbol}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-[92px]">
                  <div className="font-mono-num text-xs font-bold text-slate-900">
                    {clip.publishedDateLabel}
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-500">
                    {clip.publishedTimeLabel}
                  </div>
                </div>

                <div className="hidden h-7 w-px bg-slate-200 md:block" />

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{clip.stockName}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${style.bgClass}`}
                    >
                      <span>{style.arrowSymbol}</span>
                      {clip.actionLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    Analyst: <span className="font-medium text-slate-800">{clip.analystName}</span>{' '}
                    · <span className="text-slate-500">{clip.videoTitle}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:shrink-0">
                <div className="flex items-center gap-3 text-xs">
                  <div>
                    <span className="text-slate-500">Tgt: </span>
                    <span className="font-mono-num font-semibold text-emerald-700">
                      {clip.targetLabel}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">SL: </span>
                    <span className="font-mono-num font-semibold text-rose-700">
                      {clip.stopLossLabel}
                    </span>
                  </div>
                </div>

                <a
                  href={clip.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-rose-300 hover:text-rose-700"
                >
                  <Youtube className="h-3.5 w-3.5 text-rose-600" />
                  Clip
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
