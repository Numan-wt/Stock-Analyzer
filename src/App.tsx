import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { AnalyzedVideoPayload, VideoAnalyzerPanel } from './components/VideoAnalyzerPanel';
import { StockArrowChart } from './components/StockArrowChart';
import { YouTubeClipsSection } from './components/YouTubeClipsSection';
import { SevenDayTimeline } from './components/SevenDayTimeline';
import { ThirtyDayPerformance } from './components/ThirtyDayPerformance';
import { AnalystScorecard } from './components/AnalystScorecard';
import {
  ANALYST_RECOMMENDATIONS,
  COMPANY_OVERVIEWS,
  STOCK_SERIES_MAP,
  TODAY_ISO,
} from './data/mockData';
import {
  AnalystRecommendation,
  CompanyOverview,
  DateRangeKey,
  StockSeries,
} from './types/dashboard';

function daysBetween(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function App() {
  const [recommendations, setRecommendations] =
    useState<AnalystRecommendation[]>(ANALYST_RECOMMENDATIONS);
  const [stockSeriesMap, setStockSeriesMap] =
    useState<Record<string, StockSeries>>(STOCK_SERIES_MAP);
  const [companyOverviewsMap, setCompanyOverviewsMap] =
    useState<Record<string, CompanyOverview>>(COMPANY_OVERVIEWS);

  const [selectedStockId, setSelectedStockId] = useState<string>('NIFTY');
  const [selectedRecId, setSelectedRecId] = useState<string>('rec-nifty-21nov');
  const [dateRange, setDateRange] = useState<DateRangeKey>('30D');
  const [activeSection, setActiveSection] = useState<string>('video-analyzer');
  const [externalAnalyzeRequest, setExternalAnalyzeRequest] = useState<{
    url: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    const sectionIds = [
      'video-analyzer',
      'main-chart',
      'seven-day-timeline',
      'analyst-clips',
      'thirty-day-tracker',
      'analyst-scorecard',
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const pickRangeForDate = (chartDate: string, latestDate: string): DateRangeKey => {
    const ageDays = daysBetween(chartDate, latestDate);
    if (ageDays > 90) return '1Y';
    if (ageDays >= 30) return '90D';
    if (ageDays >= 7) return '30D';
    return '30D';
  };

  const handleSelectStock = (stockId: string) => {
    setSelectedStockId(stockId);
    const matching = recommendations.filter((r) => r.stockId === stockId);
    if (matching.length > 0) {
      const preferred =
        matching.find((r) => Boolean(r.transcriptionMethod)) ??
        matching.find((r) => r.isPrimarySample) ??
        [...matching].sort((a, b) => b.chartDate.localeCompare(a.chartDate))[0];
      setSelectedRecId(preferred.id);

      const series = stockSeriesMap[stockId];
      const latestIso = series?.prices[series.prices.length - 1]?.date ?? TODAY_ISO;
      const ageDays = daysBetween(preferred.chartDate, latestIso);
      if (ageDays > 90) setDateRange('1Y');
      else if (ageDays >= 30 && (dateRange === '7D' || dateRange === '30D')) setDateRange('90D');
      else if (ageDays >= 7 && dateRange === '7D') setDateRange('30D');
    }
  };

  const handleFocusRecommendation = (rec: AnalystRecommendation) => {
    setSelectedStockId(rec.stockId);
    setSelectedRecId(rec.id);

    const series = stockSeriesMap[rec.stockId];
    const latestIso = series?.prices[series.prices.length - 1]?.date ?? TODAY_ISO;
    const ageDays = daysBetween(rec.chartDate, latestIso);
    if (ageDays > 90) {
      setDateRange('1Y');
    } else if (ageDays >= 30) {
      if (dateRange === '7D' || dateRange === '30D') setDateRange('90D');
    } else if (ageDays >= 7) {
      if (dateRange === '7D') setDateRange('30D');
    }

    const chartEl = document.getElementById('main-chart');
    if (chartEl) {
      chartEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTranscribeClip = (youtubeUrl: string) => {
    setExternalAnalyzeRequest({ url: youtubeUrl, nonce: Date.now() });
    const el = document.getElementById('video-analyzer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleVideoAnalyzed = (payload: AnalyzedVideoPayload) => {
    const { recommendation, stockSeries } = payload;

    // Keep only the current searched video/stock (replace previous live search history)
    setStockSeriesMap((prev) => {
      const cleaned = Object.fromEntries(
        Object.entries(prev).filter(([key]) => !key.startsWith('live-'))
      );
      return {
        ...cleaned,
        [stockSeries.stockId]: stockSeries,
      };
    });

    setCompanyOverviewsMap((prev) => {
      const cleaned = Object.fromEntries(
        Object.entries(prev).filter(([key]) => !key.startsWith('live-'))
      );
      if (cleaned[stockSeries.stockId]) return cleaned;
      const latest = stockSeries.prices[stockSeries.prices.length - 1];
      const previous = stockSeries.prices[stockSeries.prices.length - 2] ?? latest;
      const chg =
        latest && previous?.close ? ((latest.close - previous.close) / previous.close) * 100 : 0;
      return {
        ...cleaned,
        [stockSeries.stockId]: {
          stockId: stockSeries.stockId,
          name: stockSeries.name,
          symbol: stockSeries.symbol,
          exchange: 'NSE / BSE',
          sector: 'Analyzed Video Security',
          industry: 'Live Extracted Ticker',
          badgeText: stockSeries.symbol.slice(0, 3),
          badgeColor: 'from-sky-500 to-indigo-600',
          currentPrice: latest?.close ?? recommendation.entryPrice,
          changePct: Number(chg.toFixed(2)),
          businessOverview: `Dynamically added from "${recommendation.videoTitle}". Graph status: ${payload.priceSource}.`,
          fundamentals: {
            marketCap: 'Live Ticker',
            peRatio: '—',
            roeOrYield: '—',
            debtToEquity: '—',
            revenueGrowth: '—',
          },
          technicals: {
            rsi14: `${latest?.rsi14 ?? '—'}`,
            dma10:
              latest?.dma10 !== undefined
                ? `${stockSeries.unitPrefix}${latest.dma10}`
                : 'Unavailable',
            dma50: '—',
            trendSignal: recommendation.actionLabel,
            supportResistance: `Tgt: ${recommendation.targetLabel} · SL: ${recommendation.stopLossLabel}`,
          },
        },
      };
    });

    setRecommendations((prev) => [
      recommendation,
      ...prev.filter((r) => !r.id.startsWith('rec-live-')),
    ]);
    setSelectedStockId(stockSeries.stockId);
    setSelectedRecId(recommendation.id);

    const latestIso =
      stockSeries.prices[stockSeries.prices.length - 1]?.date ?? recommendation.chartDate;
    setDateRange(pickRangeForDate(recommendation.chartDate, latestIso));
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-slate-900">
      <Header activeSection={activeSection} />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
        <VideoAnalyzerPanel
          onVideoAnalyzed={handleVideoAnalyzed}
          externalAnalyzeRequest={externalAnalyzeRequest}
        />

        <StockArrowChart
          selectedStockId={selectedStockId}
          onSelectStock={handleSelectStock}
          selectedRecId={selectedRecId}
          onSelectRec={setSelectedRecId}
          dateRange={dateRange}
          onChangeDateRange={setDateRange}
          recommendations={recommendations}
          stockSeriesMap={stockSeriesMap}
          companyOverviewsMap={companyOverviewsMap}
        />

        <SevenDayTimeline
          recommendations={recommendations}
          selectedRecId={selectedRecId}
          onFocusRecommendation={handleFocusRecommendation}
        />

        <YouTubeClipsSection
          recommendations={recommendations}
          stockSeriesMap={stockSeriesMap}
          selectedRecId={selectedRecId}
          onFocusRecommendation={handleFocusRecommendation}
          onTranscribeClip={handleTranscribeClip}
        />

        <ThirtyDayPerformance
          recommendations={recommendations}
          stockSeriesMap={stockSeriesMap}
          selectedRecId={selectedRecId}
          onFocusRecommendation={handleFocusRecommendation}
        />

        <AnalystScorecard />
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span>
            <strong className="text-slate-800">StockLens AI</strong> · Light Financial Intelligence
            Dashboard
          </span>
          <span>
            Supports YouTube Captions + OpenAI Whisper API audio transcription/translation &amp;
            automated signal checks. Not financial advice.
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
