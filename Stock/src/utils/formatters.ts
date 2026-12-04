import { RecommendationAction } from '../types/dashboard';

export function formatPrice(value: number | null | undefined, prefix = ''): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const decimals = value < 500 ? 2 : value % 1 !== 0 ? 2 : 0;
  return `${prefix}${value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function getActionStyle(action: RecommendationAction) {
  switch (action) {
    case 'BULLISH':
      return {
        color: '#059669',
        bgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        pillClass: 'bg-emerald-100 text-emerald-800',
        dotClass: 'bg-emerald-500',
        label: 'Bullish / Buy',
        arrowSymbol: '▲',
      };
    case 'BEARISH':
      return {
        color: '#e11d48',
        bgClass: 'bg-rose-50 text-rose-700 border-rose-200',
        pillClass: 'bg-rose-100 text-rose-800',
        dotClass: 'bg-rose-500',
        label: 'Bearish / Sell',
        arrowSymbol: '▼',
      };
    case 'HOLD':
      return {
        color: '#d97706',
        bgClass: 'bg-amber-50 text-amber-700 border-amber-200',
        pillClass: 'bg-amber-100 text-amber-800',
        dotClass: 'bg-amber-500',
        label: 'Hold / Neutral',
        arrowSymbol: '◆',
      };
  }
}
