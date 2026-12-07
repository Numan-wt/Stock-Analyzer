import {
  AnalystRecommendation,
  AnalystScorecardEntry,
  CompanyOverview,
  MarketOverviewMetric,
  PricePoint,
  StockSeries,
} from '../types/dashboard';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDisplayDate(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]}`;
}

function addDays(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function diffDays(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

/**
 * Generates deterministic simulated daily stock price series with piecewise linear
 * anchors + realistic micro-volatility so recommendation entry/target/SL dates
 * align accurately with the chart curve.
 */
function buildAnchoredSeries(
  startIso: string,
  endIso: string,
  anchors: Record<string, number>,
  volatilityPct: number,
  seed: number,
  baseVolume: number
): PricePoint[] {
  const totalDays = diffDays(startIso, endIso);
  const anchorEntries = Object.entries(anchors)
    .map(([date, price]) => ({ idx: diffDays(startIso, date), date, price }))
    .sort((a, b) => a.idx - b.idx);

  const points: PricePoint[] = [];

  for (let i = 0; i <= totalDays; i++) {
    const date = addDays(startIso, i);

    // Find surrounding anchors
    let prev = anchorEntries[0];
    let next = anchorEntries[anchorEntries.length - 1];
    for (let k = 0; k < anchorEntries.length; k++) {
      if (anchorEntries[k].idx <= i) prev = anchorEntries[k];
      if (anchorEntries[k].idx >= i) {
        next = anchorEntries[k];
        break;
      }
    }

    let basePrice = prev.price;
    if (next.idx !== prev.idx) {
      const t = (i - prev.idx) / (next.idx - prev.idx);
      basePrice = prev.price + (next.price - prev.price) * t;
    }

    // Exact anchor match has zero noise so chart arrows sit on exact target level
    const isExactAnchor = anchors[date] !== undefined;
    const wave =
      Math.sin(i * 0.47 + seed) * 0.55 +
      Math.cos(i * 1.13 + seed * 1.7) * 0.35 +
      Math.sin(i * 2.31 + seed * 0.5) * 0.15;
    const noise = isExactAnchor ? 0 : basePrice * (volatilityPct / 100) * wave;
    const close = Number((basePrice + noise).toFixed(2));
    const spread = Math.max(close * 0.0045, 0.4);
    const open = Number((close - wave * spread * 0.4).toFixed(2));
    const high = Number((Math.max(open, close) + Math.abs(Math.cos(i + seed)) * spread).toFixed(2));
    const low = Number((Math.min(open, close) - Math.abs(Math.sin(i + seed)) * spread).toFixed(2));
    const volume = Math.round(baseVolume * (0.78 + 0.45 * Math.abs(Math.sin(i * 0.8 + seed))));

    points.push({
      date,
      displayDate: formatDisplayDate(date),
      open,
      high,
      low,
      close,
      volume,
    });
  }

  // Compute simple 10-DMA and RSI-14
  for (let i = 0; i < points.length; i++) {
    const start10 = Math.max(0, i - 9);
    const slice10 = points.slice(start10, i + 1);
    const dma10 = slice10.reduce((sum, p) => sum + p.close, 0) / slice10.length;
    points[i].dma10 = Number(dma10.toFixed(2));

    if (i >= 14) {
      let gains = 0;
      let losses = 0;
      for (let j = i - 13; j <= i; j++) {
        const delta = points[j].close - points[j - 1].close;
        if (delta >= 0) gains += delta;
        else losses += Math.abs(delta);
      }
      const rs = losses === 0 ? 100 : gains / losses;
      points[i].rsi14 = Number((100 - 100 / (1 + rs)).toFixed(1));
    } else {
      points[i].rsi14 = 52.0;
    }
  }

  return points;
}

export const TODAY_ISO = '2026-12-02';
const START_ISO = '2025-12-02';

export const STOCK_SERIES_MAP: Record<string, StockSeries> = {
  NIFTY: {
    stockId: 'NIFTY',
    name: 'NIFTY 50',
    symbol: 'NIFTY 50',
    unitPrefix: '',
    prices: buildAnchoredSeries(
      START_ISO,
      TODAY_ISO,
      {
        '2025-12-02': 23420,
        '2026-01-20': 23890,
        '2026-03-15': 23540,
        '2026-05-10': 24180,
        '2026-07-18': 24510,
        '2026-09-01': 24480,
        '2026-09-18': 24680,
        '2026-10-06': 25285,
        '2026-10-14': 25340,
        '2026-10-29': 24790,
        '2026-11-10': 25040,
        '2026-11-21': 25210,
        '2026-11-24': 25415,
        '2026-11-28': 25495,
        '2026-12-01': 25580,
        '2026-12-02': 25642.8,
      },
      0.34,
      11,
      284000000
    ),
  },
  VMM: {
    stockId: 'VMM',
    name: 'Vishal Mega Mart',
    symbol: 'VMM',
    unitPrefix: '₹',
    prices: buildAnchoredSeries(
      START_ISO,
      TODAY_ISO,
      {
        '2025-12-02': 96.4,
        '2026-02-10': 102.5,
        '2026-04-18': 108.2,
        '2026-07-05': 115.6,
        '2026-09-10': 112.1,
        '2026-10-18': 113.4,
        '2026-11-04': 104.2,
        '2026-11-16': 101.8,
        '2026-11-22': 104.6,
        '2026-11-26': 107.4,
        '2026-11-29': 109.2,
        '2026-12-02': 111.85,
      },
      0.95,
      27,
      14200000
    ),
  },
  BANKNIFTY: {
    stockId: 'BANKNIFTY',
    name: 'Bank NIFTY',
    symbol: 'BANKNIFTY',
    unitPrefix: '',
    prices: buildAnchoredSeries(
      START_ISO,
      TODAY_ISO,
      {
        '2025-12-02': 49850,
        '2026-03-01': 50740,
        '2026-06-15': 51820,
        '2026-09-12': 51940,
        '2026-10-10': 52150,
        '2026-10-30': 53480,
        '2026-11-18': 53510,
        '2026-11-27': 53820,
        '2026-11-30': 53540,
        '2026-12-02': 53410.2,
      },
      0.42,
      39,
      195000000
    ),
  },
  RELIANCE: {
    stockId: 'RELIANCE',
    name: 'Reliance Industries',
    symbol: 'RELIANCE',
    unitPrefix: '₹',
    prices: buildAnchoredSeries(
      START_ISO,
      TODAY_ISO,
      {
        '2025-12-02': 1218,
        '2026-03-10': 1255,
        '2026-06-20': 1310,
        '2026-09-15': 1285,
        '2026-10-05': 1268,
        '2026-10-20': 1228,
        '2026-11-12': 1264,
        '2026-11-30': 1288,
        '2026-12-02': 1304.5,
      },
      0.62,
      53,
      9800000
    ),
  },
  HDFCBANK: {
    stockId: 'HDFCBANK',
    name: 'HDFC Bank',
    symbol: 'HDFCBANK',
    unitPrefix: '₹',
    prices: buildAnchoredSeries(
      START_ISO,
      TODAY_ISO,
      {
        '2025-12-02': 1625,
        '2026-03-20': 1660,
        '2026-07-10': 1705,
        '2026-10-01': 1720,
        '2026-11-10': 1731,
        '2026-11-26': 1742,
        '2026-12-02': 1756.4,
      },
      0.45,
      67,
      16500000
    ),
  },
  TCS: {
    stockId: 'TCS',
    name: 'Tata Consultancy Services',
    symbol: 'TCS',
    unitPrefix: '₹',
    prices: buildAnchoredSeries(
      START_ISO,
      TODAY_ISO,
      {
        '2025-12-02': 3920,
        '2026-04-05': 4010,
        '2026-08-12': 4110,
        '2026-10-15': 4055,
        '2026-11-20': 4135,
        '2026-12-02': 4192.6,
      },
      0.48,
      81,
      3200000
    ),
  },
};

function getPriceOnDate(stockId: string, isoDate: string): number | null {
  const series = STOCK_SERIES_MAP[stockId];
  if (!series) return null;
  const pt = series.prices.find((p) => p.date === isoDate);
  return pt ? pt.close : null;
}

interface RawRecInput {
  id: string;
  stockId: string;
  stockName: string;
  symbol: string;
  youtubeUrl: string;
  youtubeId: string;
  videoTitle: string;
  analystName: string;
  channelName: string;
  chartDate: string;
  publishedDateLabel: string;
  publishedTimeLabel: string;
  isDateVerified: boolean;
  dateVerificationNote?: string;
  action: 'BULLISH' | 'BEARISH' | 'HOLD';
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
}

function hydrateRecommendation(raw: RawRecInput): AnalystRecommendation {
  const series = STOCK_SERIES_MAP[raw.stockId];
  const prices = series.prices;
  const latestPrice = prices[prices.length - 1].close;
  const daysElapsed = diffDays(raw.chartDate, TODAY_ISO);

  const day1Price = daysElapsed >= 1 ? getPriceOnDate(raw.stockId, addDays(raw.chartDate, 1)) : null;
  const day7Price = daysElapsed >= 7 ? getPriceOnDate(raw.stockId, addDays(raw.chartDate, 7)) : null;
  const day15Price = daysElapsed >= 15 ? getPriceOnDate(raw.stockId, addDays(raw.chartDate, 15)) : null;
  const day30Price = daysElapsed >= 30 ? getPriceOnDate(raw.stockId, addDays(raw.chartDate, 30)) : null;

  const evalEndPrice = day30Price ?? latestPrice;
  const rawPct = ((evalEndPrice - raw.entryPrice) / raw.entryPrice) * 100;
  // For bearish calls, positive return means price dropped as predicted
  const effectiveReturnPct = raw.action === 'BEARISH' ? -rawPct : rawPct;

  // Evaluate target & stop-loss hit within 30-day window (or up to latest date)
  const windowEndDate = daysElapsed >= 30 ? addDays(raw.chartDate, 30) : TODAY_ISO;
  const windowPoints = prices.filter((p) => p.date > raw.chartDate && p.date <= windowEndDate);

  let targetHit: AnalystRecommendation['targetHit'] = daysElapsed >= 30 ? 'No' : 'Pending';
  let stopLossHit: AnalystRecommendation['stopLossHit'] = daysElapsed >= 30 ? 'No' : 'Pending';

  if (raw.requiresManualVerification) {
    targetHit = 'Flagged';
    stopLossHit = 'Flagged';
  } else {
    let hitT = false;
    let hitSL = false;
    for (const pt of windowPoints) {
      if (raw.action === 'BULLISH' || raw.action === 'HOLD') {
        if (raw.targetPrice !== null && pt.high >= raw.targetPrice) hitT = true;
        if (raw.stopLoss !== null && pt.low <= raw.stopLoss) hitSL = true;
      } else {
        if (raw.targetPrice !== null && pt.low <= raw.targetPrice) hitT = true;
        if (raw.stopLoss !== null && pt.high >= raw.stopLoss) hitSL = true;
      }
    }
    if (hitT) targetHit = 'Yes';
    if (hitSL) stopLossHit = 'Yes';
  }

  let evaluationStatus: AnalystRecommendation['evaluationStatus'] = 'Evaluation Pending';
  if (daysElapsed >= 30) {
    if (targetHit === 'Yes') evaluationStatus = 'Target Hit';
    else if (stopLossHit === 'Yes') evaluationStatus = 'Stop-Loss Hit';
    else if (effectiveReturnPct >= 0) evaluationStatus = '30D Completed (Positive)';
    else evaluationStatus = '30D Completed (Negative)';
  }

  return {
    ...raw,
    day1Price,
    day7Price,
    day15Price,
    day30Price,
    latestPrice,
    returnPct: Number(effectiveReturnPct.toFixed(2)),
    targetHit,
    stopLossHit,
    evaluationStatus,
    daysElapsed,
  };
}

const RAW_RECOMMENDATIONS: RawRecInput[] = [
  {
    id: 'rec-nifty-21nov',
    stockId: 'NIFTY',
    stockName: 'NIFTY 50',
    symbol: 'NIFTY 50',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'NIFTY 50 Positional Bullish Trade — Breakout Above 25,400 Toward 25,850',
    analystName: 'Sample Analyst (YouTube Clip #1)',
    channelName: 'Market Pulse India · Sample Record',
    chartDate: '2026-11-21',
    publishedDateLabel: '21 Nov 2026',
    publishedTimeLabel: '09:45 IST',
    isDateVerified: true,
    dateVerificationNote: 'Supplied video date: 21 November',
    action: 'BULLISH',
    actionLabel: 'Positional Bullish Trade',
    entryPrice: 25200,
    entryLabel: '~25,200',
    breakoutLevel: 25400,
    targetPrice: 25850,
    targetLabel: '25,850',
    stopLoss: 25200,
    stopLossLabel: '25,200 (Transcript)',
    transcriptHighlights: [
      'Positional bullish trade setup around 25,200 zone',
      'Breakout confirmation level identified at 25,400',
      'Upside target projected at 25,850',
      'Stop-loss strictly placed at 25,200 per transcript',
    ],
    aiSummary:
      'Transcript recommends a positional bullish trade on NIFTY 50 around 25,200. Sustaining above the 25,400 breakout level opens a move toward 25,850, with stop-loss anchored at 25,200.',
    analysisBasis: 'Technical',
    isPrimarySample: true,
    isSimulatedClip: false,
  },
  {
    id: 'rec-vmm-sample',
    stockId: 'VMM',
    stockName: 'Vishal Mega Mart',
    symbol: 'VMM',
    youtubeUrl: 'https://youtu.be/cw7-mHk-9Hc',
    youtubeId: 'cw7-mHk-9Hc',
    videoTitle: 'Vishal Mega Mart Bounce-Back Analysis — 10-DMA Regain & RSI Divergence',
    analystName: 'Sample Analyst (YouTube Clip #2)',
    channelName: 'Retail & Midcap Desk · Sample Record',
    chartDate: '2026-11-22',
    publishedDateLabel: 'Date not verified',
    publishedTimeLabel: 'Demo Anchor: 22 Nov',
    isDateVerified: false,
    dateVerificationNote: 'Publication date not verified; anchored at 22 Nov for chart demo',
    action: 'BULLISH',
    actionLabel: 'Possible Bounce-Back',
    entryPrice: 104.6,
    entryLabel: '₹104.60 (Sim. CMP)',
    targetPrice: null,
    targetLabel: '₹12 (Flagged — Verify)',
    stopLoss: null,
    stopLossLabel: '₹16 (Flagged — Verify)',
    requiresManualVerification: true,
    verificationReason:
      'Transcript mentions Target ₹12 and Stop-loss ₹16. Because ₹12 < ₹16 and differs sharply from simulated stock price (~₹104.60), AI flagged both levels and the unverified publication date for manual verification.',
    transcriptHighlights: [
      '10-day moving average (10-DMA) regained on closing basis',
      'Positive RSI divergence spotted on daily structure',
      'Transcript mentions Target ₹12 (Flagged for verification)',
      'Transcript mentions Stop-loss ₹16 (Flagged for verification)',
    ],
    aiSummary:
      'Possible bounce-back setup driven by 10-DMA regain and positive RSI divergence. Extracted Target (₹12) and Stop-loss (₹16) require manual human verification against actual share price.',
    analysisBasis: 'Technical',
    isPrimarySample: true,
    isSimulatedClip: false,
  },
  // Last 7 Days Simulated Chronological Clips (26 Nov - 02 Dec 2026)
  {
    id: 'rec-hdfc-26nov',
    stockId: 'HDFCBANK',
    stockName: 'HDFC Bank',
    symbol: 'HDFCBANK',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'HDFC Bank Range Consolidation — Wait for Volume Expansion Above ₹1,765',
    analystName: 'Rohan Deshmukh',
    channelName: 'FinSight Equity Research (Demo)',
    chartDate: '2026-11-26',
    publishedDateLabel: '26 Nov 2026',
    publishedTimeLabel: '10:15 IST',
    isDateVerified: true,
    action: 'HOLD',
    actionLabel: 'Hold / Neutral Watch',
    entryPrice: 1742,
    entryLabel: '₹1,742',
    targetPrice: 1790,
    targetLabel: '₹1,790',
    stopLoss: 1705,
    stopLossLabel: '₹1,705',
    transcriptHighlights: [
      'Stock consolidating in tight 1,720–1,765 band',
      'Q3 credit growth steady; NIM recovery priced in',
      'Hold existing positions; fresh buy only above ₹1,765',
    ],
    aiSummary:
      'Analyst advises holding existing HDFC Bank positions during sideways consolidation. Fundamentals remain resilient, with fresh momentum expected only above ₹1,765.',
    analysisBasis: 'Techno-Fundamental',
    isSimulatedClip: true,
  },
  {
    id: 'rec-banknifty-27nov',
    stockId: 'BANKNIFTY',
    stockName: 'Bank NIFTY',
    symbol: 'BANKNIFTY',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'Bank NIFTY Short-Term Exhaustion Near 53,900 Resistance Zone',
    analystName: 'Meera Nair',
    channelName: 'Index Alpha Desk (Demo)',
    chartDate: '2026-11-27',
    publishedDateLabel: '27 Nov 2026',
    publishedTimeLabel: '14:20 IST',
    isDateVerified: true,
    action: 'BEARISH',
    actionLabel: 'Tactical Bearish / Sell',
    entryPrice: 53820,
    entryLabel: '53,820',
    targetPrice: 52900,
    targetLabel: '52,900',
    stopLoss: 54150,
    stopLossLabel: '54,150',
    transcriptHighlights: [
      'Bearish engulfing candle near 53,900 supply zone',
      'PSU bank drag weighing on intraday breadth',
      'Short-term pullback target 52,900 with SL 54,150',
    ],
    aiSummary:
      'Tactical bearish call on Bank NIFTY citing supply rejection at 53,900 and overbought hourly RSI. Targets a pullback to 52,900 with strict stop-loss at 54,150.',
    analysisBasis: 'Technical',
    isSimulatedClip: true,
  },
  {
    id: 'rec-nifty-28nov',
    stockId: 'NIFTY',
    stockName: 'NIFTY 50',
    symbol: 'NIFTY 50',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'NIFTY 50 Weekly Expiry Note — Hold Longs With Trailing Stop at 25,300',
    analystName: 'Vikramaditya Rao',
    channelName: 'Nifty TrendLab (Demo)',
    chartDate: '2026-11-28',
    publishedDateLabel: '28 Nov 2026',
    publishedTimeLabel: '11:30 IST',
    isDateVerified: true,
    action: 'HOLD',
    actionLabel: 'Hold / Trail Longs',
    entryPrice: 25495,
    entryLabel: '25,495',
    targetPrice: 25850,
    targetLabel: '25,850',
    stopLoss: 25300,
    stopLossLabel: '25,300',
    transcriptHighlights: [
      'Index holding firmly above 25,400 breakout zone',
      'FII index long-short ratio improved to 58%',
      'Trail stop-loss higher to 25,300 while holding target 25,850',
    ],
    aiSummary:
      'Analyst recommends holding existing bullish positions after NIFTY defended 25,400 breakout. Advises raising trailing stop-loss to 25,300 rather than adding fresh leverage.',
    analysisBasis: 'Technical',
    isSimulatedClip: true,
  },
  {
    id: 'rec-reliance-30nov',
    stockId: 'RELIANCE',
    stockName: 'Reliance Industries',
    symbol: 'RELIANCE',
    youtubeUrl: 'https://youtu.be/cw7-mHk-9Hc',
    youtubeId: 'cw7-mHk-9Hc',
    videoTitle: 'Reliance Industries Retail & Jio Margin Triggers — Positional Buy Setup',
    analystName: 'Ananya Chatterjee',
    channelName: 'Dalal Street DeepDive (Demo)',
    chartDate: '2026-11-30',
    publishedDateLabel: '30 Nov 2026',
    publishedTimeLabel: '16:05 IST',
    isDateVerified: true,
    action: 'BULLISH',
    actionLabel: 'Bullish / Buy',
    entryPrice: 1288,
    entryLabel: '₹1,288',
    targetPrice: 1360,
    targetLabel: '₹1,360',
    stopLoss: 1255,
    stopLossLabel: '₹1,255',
    transcriptHighlights: [
      'Telecom ARPU expansion + new energy capex visibility',
      'Inverse head-and-shoulders neckline break at ₹1,285',
      'Target ₹1,360 with risk defined at ₹1,255',
    ],
    aiSummary:
      'Techno-fundamental buy call on Reliance Industries backed by Jio ARPU tailwinds and a clean daily chart breakout above ₹1,285.',
    analysisBasis: 'Techno-Fundamental',
    isSimulatedClip: true,
  },
  {
    id: 'rec-nifty-01dec',
    stockId: 'NIFTY',
    stockName: 'NIFTY 50',
    symbol: 'NIFTY 50',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'NIFTY 50 December Series Kickoff — Momentum Building Toward 26,050',
    analystName: 'Arjun Malhotra',
    channelName: 'Market Pulse India (Demo)',
    chartDate: '2026-12-01',
    publishedDateLabel: '01 Dec 2026',
    publishedTimeLabel: '09:30 IST',
    isDateVerified: true,
    action: 'BULLISH',
    actionLabel: 'Bullish / Buy',
    entryPrice: 25580,
    entryLabel: '25,580',
    targetPrice: 26050,
    targetLabel: '26,050',
    stopLoss: 25380,
    stopLossLabel: '25,380',
    transcriptHighlights: [
      'Higher-high higher-low structure intact above 10-DMA',
      'IT and Auto leadership supporting breadth',
      'Fresh positional target 26,050; SL 25,380',
    ],
    aiSummary:
      'Continuation bullish call for the December F&O series as NIFTY sustains above 25,550 with strong large-cap rotation.',
    analysisBasis: 'Technical',
    isSimulatedClip: true,
  },
  {
    id: 'rec-tcs-02dec',
    stockId: 'TCS',
    stockName: 'Tata Consultancy Services',
    symbol: 'TCS',
    youtubeUrl: 'https://youtu.be/cw7-mHk-9Hc',
    youtubeId: 'cw7-mHk-9Hc',
    videoTitle: 'TCS AI Deal Pipeline & Golden Cross — Morning Buy Call',
    analystName: 'Rohan Deshmukh',
    channelName: 'FinSight Equity Research (Demo)',
    chartDate: '2026-12-02',
    publishedDateLabel: '02 Dec 2026',
    publishedTimeLabel: '09:10 IST',
    isDateVerified: true,
    action: 'BULLISH',
    actionLabel: 'Bullish / Buy',
    entryPrice: 4185,
    entryLabel: '₹4,185',
    targetPrice: 4340,
    targetLabel: '₹4,340',
    stopLoss: 4095,
    stopLossLabel: '₹4,095',
    transcriptHighlights: [
      'US BFSI discretionary spend stabilizing in Q3 channel checks',
      '50-DMA crossing above 200-DMA with rising delivery volume',
      'Target ₹4,340; stop-loss ₹4,095',
    ],
    aiSummary:
      'Today’s top large-cap IT pick combining improving North America BFSI deal momentum with a technical golden cross setup.',
    analysisBasis: 'Techno-Fundamental',
    isSimulatedClip: true,
  },
  // Completed 30-Day Historical Evaluations (Sep - Oct 2026)
  {
    id: 'rec-nifty-18sep',
    stockId: 'NIFTY',
    stockName: 'NIFTY 50',
    symbol: 'NIFTY 50',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'NIFTY 50 September Accumulation — Targeting 25,250 Pre-Festive Rally',
    analystName: 'Arjun Malhotra',
    channelName: 'Market Pulse India (Demo)',
    chartDate: '2026-09-18',
    publishedDateLabel: '18 Sep 2026',
    publishedTimeLabel: '10:00 IST',
    isDateVerified: true,
    action: 'BULLISH',
    actionLabel: 'Bullish / Buy',
    entryPrice: 24680,
    entryLabel: '24,680',
    targetPrice: 25250,
    targetLabel: '25,250',
    stopLoss: 24420,
    stopLossLabel: '24,420',
    transcriptHighlights: [
      'Double bottom support formed near 24,450',
      'Festive consumption & RBI liquidity tailwind',
      'Target 25,250 achieved on 06 Oct',
    ],
    aiSummary:
      'High-conviction pre-festive bullish setup on NIFTY 50. Reached the 25,250 target within 18 days without breaching the 24,420 stop-loss.',
    analysisBasis: 'Techno-Fundamental',
    isSimulatedClip: true,
  },
  {
    id: 'rec-reliance-05oct',
    stockId: 'RELIANCE',
    stockName: 'Reliance Industries',
    symbol: 'RELIANCE',
    youtubeUrl: 'https://youtu.be/cw7-mHk-9Hc',
    youtubeId: 'cw7-mHk-9Hc',
    videoTitle: 'Reliance Industries Pre-Earnings Trade — Expecting Bounce to ₹1,345',
    analystName: 'Ananya Chatterjee',
    channelName: 'Dalal Street DeepDive (Demo)',
    chartDate: '2026-10-05',
    publishedDateLabel: '05 Oct 2026',
    publishedTimeLabel: '13:40 IST',
    isDateVerified: true,
    action: 'BULLISH',
    actionLabel: 'Bullish / Buy',
    entryPrice: 1268,
    entryLabel: '₹1,268',
    targetPrice: 1345,
    targetLabel: '₹1,345',
    stopLoss: 1235,
    stopLossLabel: '₹1,235',
    transcriptHighlights: [
      'Pre-earnings long buildup in October futures',
      'Weak O2C refining margins triggered selloff',
      'Stop-loss at ₹1,235 breached on 19 Oct',
    ],
    aiSummary:
      'Pre-earnings bullish call that failed after softer O2C margin commentary pushed the stock below its ₹1,235 stop-loss within 15 days.',
    analysisBasis: 'Fundamental',
    isSimulatedClip: true,
  },
  {
    id: 'rec-banknifty-10oct',
    stockId: 'BANKNIFTY',
    stockName: 'Bank NIFTY',
    symbol: 'BANKNIFTY',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'Bank NIFTY Credit Growth Breakout — Long Above 52,150',
    analystName: 'Meera Nair',
    channelName: 'Index Alpha Desk (Demo)',
    chartDate: '2026-10-10',
    publishedDateLabel: '10 Oct 2026',
    publishedTimeLabel: '09:55 IST',
    isDateVerified: true,
    action: 'BULLISH',
    actionLabel: 'Bullish / Buy',
    entryPrice: 52150,
    entryLabel: '52,150',
    targetPrice: 53400,
    targetLabel: '53,400',
    stopLoss: 51600,
    stopLossLabel: '51,600',
    transcriptHighlights: [
      'Private bank Q2 deposit traction beat estimates',
      'Clean breakout above 52,100 triangle resistance',
      'Target 53,400 hit in 20 days',
    ],
    aiSummary:
      'Bullish Bank NIFTY breakout call following strong private-bank deposit numbers. Achieved full target of 53,400 inside the 30-day evaluation window.',
    analysisBasis: 'Techno-Fundamental',
    isSimulatedClip: true,
  },
  {
    id: 'rec-nifty-14oct',
    stockId: 'NIFTY',
    stockName: 'NIFTY 50',
    symbol: 'NIFTY 50',
    youtubeUrl: 'https://youtu.be/ipheBXRFRsA',
    youtubeId: 'ipheBXRFRsA',
    videoTitle: 'NIFTY 50 Overbought Warning — Short-Term Pullback Toward 24,850',
    analystName: 'Vikramaditya Rao',
    channelName: 'Nifty TrendLab (Demo)',
    chartDate: '2026-10-14',
    publishedDateLabel: '14 Oct 2026',
    publishedTimeLabel: '15:05 IST',
    isDateVerified: true,
    action: 'BEARISH',
    actionLabel: 'Bearish / Sell',
    entryPrice: 25340,
    entryLabel: '25,340',
    targetPrice: 24850,
    targetLabel: '24,850',
    stopLoss: 25520,
    stopLossLabel: '25,520',
    transcriptHighlights: [
      'Negative RSI divergence near 25,340 peak',
      'FII cash outflows accelerating mid-October',
      'Target 24,850 hit as NIFTY corrected to 24,790',
    ],
    aiSummary:
      'Contrarian bearish call near October highs. Index corrected down to 24,790 by late October, hitting the 24,850 downside target.',
    analysisBasis: 'Technical',
    isSimulatedClip: true,
  },
  {
    id: 'rec-vmm-18oct',
    stockId: 'VMM',
    stockName: 'Vishal Mega Mart',
    symbol: 'VMM',
    youtubeUrl: 'https://youtu.be/cw7-mHk-9Hc',
    youtubeId: 'cw7-mHk-9Hc',
    videoTitle: 'Vishal Mega Mart Valuation Cool-Off — Profit Booking Below ₹114 (Demo)',
    analystName: 'Rohan Deshmukh',
    channelName: 'FinSight Equity Research (Demo)',
    chartDate: '2026-10-18',
    publishedDateLabel: '18 Oct 2026',
    publishedTimeLabel: '12:10 IST',
    isDateVerified: true,
    action: 'BEARISH',
    actionLabel: 'Bearish / Profit Book',
    entryPrice: 113.4,
    entryLabel: '₹113.40',
    targetPrice: 105,
    targetLabel: '₹105.00',
    stopLoss: 117.5,
    stopLossLabel: '₹117.50',
    transcriptHighlights: [
      'Rich forward P/E multiple after strong Q2 run-up',
      'Distribution candles on elevated volume near ₹114',
      'Pulled back to ₹104.20 within 17 days (Target Hit)',
    ],
    aiSummary:
      'Simulated historical profit-booking call highlighting valuation stretch above ₹113. Stock corrected to ₹104.20 in early November, hitting the ₹105 target.',
    analysisBasis: 'Techno-Fundamental',
    isSimulatedClip: true,
  },
];

export const ANALYST_RECOMMENDATIONS: AnalystRecommendation[] =
  RAW_RECOMMENDATIONS.map(hydrateRecommendation);

export const MARKET_OVERVIEW_CARDS: MarketOverviewMetric[] = [
  {
    id: 'nifty50',
    label: 'NIFTY 50',
    value: '25,642.80',
    changeText: '+173.40 (+0.68%)',
    subtext: 'Above 20-DMA · Demo Data',
    sentiment: 'positive',
  },
  {
    id: 'sensex',
    label: 'SENSEX',
    value: '84,128.45',
    changeText: '+451.20 (+0.54%)',
    subtext: 'Broad Large-Cap Strength · Demo',
    sentiment: 'positive',
  },
  {
    id: 'banknifty',
    label: 'Bank NIFTY',
    value: '53,410.20',
    changeText: '-112.60 (-0.21%)',
    subtext: 'Consolidating Near 53.5K · Demo',
    sentiment: 'negative',
  },
  {
    id: 'trend',
    label: 'Market Trend',
    value: 'Bullish Bias',
    changeText: 'Adv/Dec 1.64x',
    subtext: 'India VIX 13.4 · Low Volatility',
    sentiment: 'positive',
  },
  {
    id: 'today-calls',
    label: "Today's Analyst Calls",
    value: '6 Active (7D)',
    changeText: '3 Bull · 1 Bear · 2 Hold',
    subtext: 'AI Transcript Extracted · Demo',
    sentiment: 'neutral',
  },
];

export const COMPANY_OVERVIEWS: Record<string, CompanyOverview> = {
  NIFTY: {
    stockId: 'NIFTY',
    name: 'NIFTY 50 Index',
    symbol: 'NIFTY 50',
    exchange: 'NSE Benchmark Index',
    sector: 'Broad Market Equity Index',
    industry: 'Top 50 Large-Cap Indian Equities',
    badgeText: 'N50',
    badgeColor: 'from-emerald-500 to-teal-600',
    currentPrice: 25642.8,
    changePct: 0.68,
    businessOverview:
      'India’s flagship 50-stock float-adjusted market-capitalization index covering 13 sectors including Financial Services (~33%), IT (~14%), Oil & Gas (~11%), and Consumer Staples. Analyst commentary on NIFTY 50 is predominantly technical and macro-flow driven.',
    fundamentals: {
      marketCap: '₹214.6L Cr (Index)',
      peRatio: '22.8x (Trailing)',
      roeOrYield: '1.24% Div. Yield',
      debtToEquity: 'N/A (Index)',
      revenueGrowth: '+11.4% YoY EPS',
    },
    technicals: {
      rsi14: '61.4 (Bullish)',
      dma10: '25,382',
      dma50: '24,995',
      trendSignal: 'Breakout > 25,400',
      supportResistance: 'S: 25,200 · R: 25,850',
    },
  },
  VMM: {
    stockId: 'VMM',
    name: 'Vishal Mega Mart Ltd.',
    symbol: 'VMM',
    exchange: 'NSE / BSE',
    sector: 'Consumer Discretionary',
    industry: 'Value Retail & Hypermarkets',
    badgeText: 'VM',
    badgeColor: 'from-amber-500 to-orange-600',
    currentPrice: 111.85,
    changePct: 1.45,
    businessOverview:
      'Pan-India value-fashion and hypermarket retailer operating 640+ stores focused on Tier-2 and Tier-3 cities across apparel, FMCG, and general merchandise. In the sample clip, the analyst focuses purely on technical bounce-back triggers (10-DMA regain & RSI divergence).',
    fundamentals: {
      marketCap: '₹50,420 Cr (Sim.)',
      peRatio: '68.4x (Sim.)',
      roeOrYield: '14.8% ROE (Sim.)',
      debtToEquity: '0.18x (Sim.)',
      revenueGrowth: '+19.2% YoY (Sim.)',
    },
    technicals: {
      rsi14: '56.8 (+Div. Regained)',
      dma10: '108.15',
      dma50: '109.40',
      trendSignal: '10-DMA Reclaim',
      supportResistance: 'Verify ₹12 / ₹16 Flags',
    },
  },
  BANKNIFTY: {
    stockId: 'BANKNIFTY',
    name: 'NIFTY Bank Index',
    symbol: 'BANKNIFTY',
    exchange: 'NSE Sectoral Index',
    sector: 'Financial Services',
    industry: '12 Most Liquid Banking Stocks',
    badgeText: 'BNK',
    badgeColor: 'from-sky-500 to-indigo-600',
    currentPrice: 53410.2,
    changePct: -0.21,
    businessOverview:
      'Tracks the 12 largest and most liquid Indian private and public-sector banks including HDFC Bank, ICICI Bank, SBI, Kotak, and Axis Bank. Highly sensitive to RBI policy expectations, NIM commentary, and credit-deposit ratios.',
    fundamentals: {
      marketCap: '₹44.8L Cr (Index)',
      peRatio: '16.1x (Trailing)',
      roeOrYield: '15.9% Sector ROE',
      debtToEquity: 'N/A (Banking)',
      revenueGrowth: '+13.8% NII YoY',
    },
    technicals: {
      rsi14: '53.2 (Neutral)',
      dma10: '53,520',
      dma50: '52,680',
      trendSignal: 'Pullback From 53.9K',
      supportResistance: 'S: 52,900 · R: 54,150',
    },
  },
  RELIANCE: {
    stockId: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    symbol: 'RELIANCE',
    exchange: 'NSE / BSE',
    sector: 'Energy, Telecom & Retail',
    industry: 'Diversified Conglomerate',
    badgeText: 'RIL',
    badgeColor: 'from-blue-500 to-cyan-600',
    currentPrice: 1304.5,
    changePct: 0.92,
    businessOverview:
      'India’s largest private-sector conglomerate spanning Oil-to-Chemicals (O2C), Jio digital telecom services, Reliance Retail, and new green-energy gigafactories. Analyst calls frequently blend Jio ARPU fundamentals with breakout chart levels.',
    fundamentals: {
      marketCap: '₹17.65L Cr (Sim.)',
      peRatio: '25.4x (Sim.)',
      roeOrYield: '9.8% ROE (Sim.)',
      debtToEquity: '0.41x (Sim.)',
      revenueGrowth: '+10.6% YoY (Sim.)',
    },
    technicals: {
      rsi14: '59.6 (Bullish)',
      dma10: '1,284',
      dma50: '1,269',
      trendSignal: 'Neckline Breakout',
      supportResistance: 'S: ₹1,255 · R: ₹1,360',
    },
  },
  HDFCBANK: {
    stockId: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    symbol: 'HDFCBANK',
    exchange: 'NSE / BSE',
    sector: 'Financial Services',
    industry: 'Private Sector Banking',
    badgeText: 'HDB',
    badgeColor: 'from-indigo-500 to-violet-600',
    currentPrice: 1756.4,
    changePct: 0.34,
    businessOverview:
      'India’s largest private-sector bank by assets and market capitalization following its merger with HDFC Ltd. Analysts track deposit mobilization, LDR normalization, and net interest margin stability alongside ₹1,765 resistance.',
    fundamentals: {
      marketCap: '₹13.38L Cr (Sim.)',
      peRatio: '19.2x (Sim.)',
      roeOrYield: '16.4% ROE (Sim.)',
      debtToEquity: 'N/A (Banking)',
      revenueGrowth: '+14.1% YoY (Sim.)',
    },
    technicals: {
      rsi14: '54.1 (Range-Bound)',
      dma10: '1,743',
      dma50: '1,724',
      trendSignal: 'Sideways Consolidation',
      supportResistance: 'S: ₹1,705 · R: ₹1,790',
    },
  },
  TCS: {
    stockId: 'TCS',
    name: 'Tata Consultancy Services',
    symbol: 'TCS',
    exchange: 'NSE / BSE',
    sector: 'Information Technology',
    industry: 'IT Services & Consulting',
    badgeText: 'TCS',
    badgeColor: 'from-cyan-500 to-blue-600',
    currentPrice: 4192.6,
    changePct: 1.12,
    businessOverview:
      'Global IT services, cloud transformation, and enterprise AI consulting leader under the Tata Group. Analysts combine North America BFSI deal-win visibility and operating margin discipline with moving-average crossover signals.',
    fundamentals: {
      marketCap: '₹15.17L Cr (Sim.)',
      peRatio: '31.2x (Sim.)',
      roeOrYield: '51.4% ROE (Sim.)',
      debtToEquity: '0.08x (Sim.)',
      revenueGrowth: '+7.9% YoY (Sim.)',
    },
    technicals: {
      rsi14: '62.8 (Strong)',
      dma10: '4,158',
      dma50: '4,092',
      trendSignal: 'Golden Cross',
      supportResistance: 'S: ₹4,095 · R: ₹4,340',
    },
  },
};

export const ANALYST_SCORECARDS: AnalystScorecardEntry[] = [
  {
    analystName: 'Arjun Malhotra',
    channelName: 'Market Pulse India',
    specialty: 'Index Breakouts',
    totalCalls: 14,
    targetHitRate: 72.7,
    avgReturnPct: 2.84,
    successful: 8,
    failed: 3,
    pending: 3,
  },
  {
    analystName: 'Meera Nair',
    channelName: 'Index Alpha Desk',
    specialty: 'Bank NIFTY & Flows',
    totalCalls: 11,
    targetHitRate: 66.7,
    avgReturnPct: 2.15,
    successful: 6,
    failed: 3,
    pending: 2,
  },
  {
    analystName: 'Rohan Deshmukh',
    channelName: 'FinSight Research',
    specialty: 'Large-Cap Techno-Fund.',
    totalCalls: 12,
    targetHitRate: 60.0,
    avgReturnPct: 3.42,
    successful: 6,
    failed: 4,
    pending: 2,
  },
  {
    analystName: 'Vikramaditya Rao',
    channelName: 'Nifty TrendLab',
    specialty: 'Mean Reversion & Derivatives',
    totalCalls: 9,
    targetHitRate: 57.1,
    avgReturnPct: 1.68,
    successful: 4,
    failed: 3,
    pending: 2,
  },
  {
    analystName: 'Ananya Chatterjee',
    channelName: 'Dalal Street DeepDive',
    specialty: 'Sector & Earnings Plays',
    totalCalls: 10,
    targetHitRate: 50.0,
    avgReturnPct: 1.12,
    successful: 4,
    failed: 4,
    pending: 2,
  },
];

