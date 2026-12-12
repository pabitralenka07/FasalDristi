import type { ArrivalPoint, ForecastResponse } from '../api/types';
import type { AdviseResponse, HistoryResponse, Unit } from '../types/advisor';
import { addDaysIso } from './format';
import { perUnitCostFromPerQuintal } from './units';

export function adaptToForecastResponse({
  history,
  advice,
  rangeDays = 90,
  unit = 'qtl',
  arrivals = null,
}: {
  history: HistoryResponse | null;
  advice: AdviseResponse | null;
  rangeDays?: 30 | 90 | 365;
  unit?: Unit;
  arrivals?: ArrivalPoint[] | null;
}): ForecastResponse | null {
  if (!history || !advice) {
    return null;
  }

  const asOf = history.as_of;
  const startDate = addDaysIso(asOf, -(rangeDays - 1));
  const convert = (val: number) =>
    unit === 'kg'
      ? perUnitCostFromPerQuintal(val, 'kg')
      : Math.round(val);

  const historyPoints = history.prices
    .filter(
      (row): row is { date: string; price: number } =>
        row.date >= startDate && row.date <= asOf && row.price !== null,
    )
    .map((row) => ({
      date: row.date,
      modal: convert(row.price),
    }));

  const f7 = advice.forecast.find((f) => f.days === 7) ?? {
    days: 7,
    low: advice.today_price,
    mid: advice.today_price,
    high: advice.today_price,
  };
  const f14 = advice.forecast.find((f) => f.days === 14) ?? f7;

  const forecastPoints = [];
  for (let k = 0; k <= 14; k++) {
    const date = addDaysIso(asOf, k);
    let p10Raw: number;
    let p50Raw: number;
    let p90Raw: number;

    if (k === 0) {
      p10Raw = advice.today_price;
      p50Raw = advice.today_price;
      p90Raw = advice.today_price;
    } else if (k <= 7) {
      const t = k / 7;
      p10Raw = advice.today_price + (f7.low - advice.today_price) * t;
      p50Raw = advice.today_price + (f7.mid - advice.today_price) * t;
      p90Raw = advice.today_price + (f7.high - advice.today_price) * t;
    } else {
      const t = (k - 7) / 7;
      p10Raw = f7.low + (f14.low - f7.low) * t;
      p50Raw = f7.mid + (f14.mid - f7.mid) * t;
      p90Raw = f7.high + (f14.high - f7.high) * t;
    }

    forecastPoints.push({
      date,
      p10: convert(p10Raw),
      p50: convert(p50Raw),
      p90: convert(p90Raw),
    });
  }

  const historyDateSet = new Set(historyPoints.map((p) => p.date));
  let alignedArrivals = arrivals;
  if (
    arrivals &&
    arrivals.length > 0 &&
    historyPoints.length > 0 &&
    !arrivals.some((a) => historyDateSet.has(a.date))
  ) {
    const tail = historyPoints.slice(-arrivals.length);
    const arrivalTail = arrivals.slice(-tail.length);
    alignedArrivals = tail.map((point, idx) => ({
      date: point.date,
      tonnes: arrivalTail[idx]?.tonnes ?? 0,
    }));
  }

  return {
    generated_at: new Date().toISOString(),
    data_source: advice.is_sample ? 'mock' : 'agmarknet',
    history: historyPoints,
    forecast: forecastPoints,
    arrivals: alignedArrivals,
    storage_defaults: [
      { id: 'none', cost_per_quintal_per_day: 0 },
      { id: 'ventilated', cost_per_quintal_per_day: 2 },
      { id: 'cold', cost_per_quintal_per_day: 4 },
    ],
  };
}
