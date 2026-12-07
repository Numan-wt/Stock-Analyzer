import React from 'react';
import { Activity, Clock, Sparkles, TrendingUp } from 'lucide-react';

interface HeaderProps {
  activeSection: string;
}

const NAV_ITEMS = [
  { id: 'video-analyzer', label: 'Video Transcriber' },
  { id: 'main-chart', label: 'Price & Arrow Chart' },
  { id: 'seven-day-timeline', label: 'Last 7 Days' },
  { id: 'analyst-clips', label: 'Analyst Clips' },
  { id: 'thirty-day-tracker', label: '30-Day Tracker' },
  { id: 'analyst-scorecard', label: 'Scorecard' },
];

export const Header: React.FC<HeaderProps> = ({ activeSection }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm shadow-emerald-600/20">
            <TrendingUp className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-slate-900">StockLens AI</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                <Sparkles className="h-2.5 w-2.5" />
                Light Terminal
              </span>
            </div>
            <p className="text-xs text-slate-500">
              YouTube Stock Analyst Intelligence, Whisper Transcriber &amp; 30-Day Tracker
            </p>
          </div>
        </div>

        {/* Single-Page Section Navigation */}
        <nav className="hidden xl:flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-200'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Last Updated & Status */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <Activity className="h-3.5 w-3.5 text-emerald-600" />
            <span className="font-medium text-slate-700">Whisper + Chart Ready</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-slate-500">Updated:</span>
            <span className="font-mono-num font-semibold text-slate-900">02 Dec 2026</span>
          </div>
        </div>
      </div>
    </header>
  );
};
