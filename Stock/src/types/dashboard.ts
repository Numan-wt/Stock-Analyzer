export type RecommendationAction = 'BULLISH' | 'BEARISH' | 'HOLD';

export type DateRangeKey = '7D' | '30D' | '90D' | '1Y';

export type EvaluationStatus =
  | 'Target Hit'
  | 'Stop-Loss Hit'
  | '30D Completed (Positive)'
  | '30D Completed (Negative)'
  | 'Evaluation Pending';

export interface PricePoint {
  date: string; // YYYY-MM-DD
  displayDate: string; // e.g., "21 Nov"
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  dma10?: number;
  rsi14?: number;
}

export interface AnalystRecommendation {
  id: string;
  stockId: string;
  stockName: string;
  symbol: string;
  youtubeUrl: string;
  youtubeId: string;
  videoTitle: string;
  analystName: string;
  channelName: string;
  /** Exact YYYY-MM-DD anchor date placed on the price chart */
  chartDate: string;
  /** Human-readable date label; "Date not verified" when unknown */
  publishedDateLabel: string;
  publishedTimeLabel: string;
  isDateVerified: boolean;
  dateVerificationNote?: string;
  action: RecommendationAction;
  actionLabel: string;
  entryPrice: number;
  entryLabel: string;
  breakoutLevel?: number;
  targetPrice: number | null;
  targetLabel: string;
  stopLoss: number | null;
  stopLossLabel: string;
  requiresManualVerification?: boolean;
  verificationReason?: string;
  transcriptHighlights: string[];
  aiSummary: string;
  analysisBasis: 'Technical' | 'Fundamental' | 'Techno-Fundamental';
  isPrimarySample?: boolean;
  isSimulatedClip?: boolean;
  /** Live transcription, translation & verification fields */
  originalTranscript?: string;
  englishTranslation?: string;
  detectedLanguage?: string;
  transcriptionMethod?: string;
  whisperUsed?: boolean;
  priceSource?: string;
  sanityChecks?: {
    status: 'pass' | 'warn';
    label: string;
    detail: string;
  }[];
  /** Evaluation metrics (populated from simulated historical price series) */
  day1Price: number | null;
  day7Price: number | null;
  day15Price: number | null;
  day30Price: number | null;
  latestPrice: number;
  returnPct: number;
  targetHit: 'Yes' | 'No' | 'Flagged' | 'Pending';
  stopLossHit: 'Yes' | 'No' | 'Flagged' | 'Pending';
  evaluationStatus: EvaluationStatus;
  daysElapsed: number;
}

export interface CompanyOverview {
  stockId: string;
  name: string;
  symbol: string;
  exchange: string;
  sector: string;
  industry: string;
  badgeText: string;
  badgeColor: string;
  currentPrice: number;
  changePct: number;
  businessOverview: string;
  fundamentals: {
    marketCap: string;
    peRatio: string;
    roeOrYield: string;
    debtToEquity: string;
    revenueGrowth: string;
  };
  technicals: {
    rsi14: string;
    dma10: string;
    dma50: string;
    trendSignal: string;
    supportResistance: string;
  };
}

export interface StockSeries {
  stockId: string;
  name: string;
  symbol: string;
  unitPrefix: string;
  prices: PricePoint[];
}

export interface MarketOverviewMetric {
  id: string;
  label: string;
  value: string;
  changeText: string;
  subtext: string;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface AnalystScorecardEntry {
  analystName: string;
  channelName: string;
  specialty: string;
  totalCalls: number;
  targetHitRate: number;
  avgReturnPct: number;
  successful: number;
  failed: number;
  pending: number;
}

