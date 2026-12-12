import type {
  AdviceRequest,
  AdviceResponse,
  ArrivalPoint,
  ConfidenceLevel,
  ForecastResponse,
  Mandi,
  PriceForecastPoint,
  PriceHistoryPoint,
  ReliabilityResponse,
  StorageDefault,
  StorageId,
  Verdict,
} from './types';

export const MOCK_DELAY_MS = 450;

// Tuned from 40 to 55 INR/quintal so Scenario A (Hindol, offer 750, cold -> ~80.5/qtl)
// yields HOLD while Scenario B (Hindol, offer 750, ventilated -> ~49.5/qtl) yields NO_CLEAR_EDGE.
export const HOLD_THRESHOLD_PER_QUINTAL = 55;
export const DEFAULT_PRICE_GAP = 100;

const SPOILAGE_PER_DAY: Record<StorageId, number> = {
  none: 0.015,
  ventilated: 0.008,
  cold: 0.002,
};

const STORAGE_DEFAULTS: StorageDefault[] = [
  { id: 'none', cost_per_quintal_per_day: 0 },
  { id: 'ventilated', cost_per_quintal_per_day: 2 },
  { id: 'cold', cost_per_quintal_per_day: 4 },
];

const MANDIS: Mandi[] = [
  {
    id: 'hindol',
    name_en: 'Hindol',
    name_or: 'ହିନ୍ଦୋଳ',
    district: 'Dhenkanal',
  },
  {
    id: 'udala',
    name_en: 'Udala',
    name_or: 'ଉଦଳା',
    district: 'Mayurbhanj',
  },
];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysIso(baseIso: string, deltaDays: number): string {
  const [y = 2026, m = 1, d = 1] = baseIso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildForecastPoints(mandi: string, baseIso: string): PriceForecastPoint[] {
  const points: PriceForecastPoint[] = [];
  const isUdala = mandi === 'udala';

  for (let k = 0; k <= 14; k++) {
    const date = addDaysIso(baseIso, k);
    if (isUdala) {
      points.push({
        date,
        p10: 1000 - 14 * k,
        p50: 1000 - 6 * k,
        p90: 1000 + 2 * k,
      });
    } else {
      points.push({
        date,
        p10: 900 + 8 * k,
        p50: 900 + 18 * k,
        p90: 900 + 28 * k,
      });
    }
  }

  return points;
}

function buildHistoryAndArrivals(
  mandi: string,
  baseIso: string,
): { history: PriceHistoryPoint[]; arrivals: ArrivalPoint[] } {
  const isUdala = mandi === 'udala';
  const rng = createSeededRng(isUdala ? 202602 : 202601);
  const todayPrice = isUdala ? 1000 : 900;
  const preGlutBase = isUdala ? 1240 : 1280;

  const history: PriceHistoryPoint[] = [];
  const arrivals: ArrivalPoint[] = [];

  for (let i = 89; i >= 0; i--) {
    const date = addDaysIso(baseIso, -i);
    // Normalized progress toward today (0 = 89 days ago, 1 = today)
    const progress = (89 - i) / 89;
    // Glut builds sharply in the last ~35 days, peaking near today's trough
    const glutFactor = Math.exp(-Math.pow((progress - 0.92) / 0.22, 2));
    const noise = (rng() - 0.5) * 34;

    const modal =
      i === 0
        ? todayPrice
        : Math.round(
            preGlutBase - (preGlutBase - todayPrice) * glutFactor + noise,
          );

    const arrivalNoise = (rng() - 0.5) * 6;
    const tonnes = Math.max(
      8,
      Number((18 + 46 * glutFactor + arrivalNoise).toFixed(1)),
    );

    history.push({ date, modal });
    arrivals.push({ date, tonnes });
  }

  return { history, arrivals };
}

function computeGain(
  quantilePrice: number,
  k: number,
  offer: number,
  storageCost: number,
  spoilage: number,
  priceGap: number,
  transportCost: number,
): number {
  return (
    (quantilePrice - priceGap) * (1 - spoilage * k) -
    offer -
    storageCost * k -
    transportCost
  );
}

export async function getMandis(): Promise<Mandi[]> {
  await delay(MOCK_DELAY_MS);
  return MANDIS;
}

export async function getForecast(
  mandi: string,
  _crop: string,
): Promise<ForecastResponse> {
  await delay(MOCK_DELAY_MS);
  const todayIso = getTodayIso();
  const { history, arrivals } = buildHistoryAndArrivals(mandi, todayIso);
  const forecast = buildForecastPoints(mandi, todayIso);

  return {
    generated_at: new Date().toISOString(),
    data_source: 'mock',
    history,
    forecast,
    arrivals,
    storage_defaults: STORAGE_DEFAULTS.map((item) => ({ ...item })),
  };
}

export async function postAdvice(body: AdviceRequest): Promise<AdviceResponse> {
  await delay(MOCK_DELAY_MS);

  const todayIso = getTodayIso();
  const forecast = buildForecastPoints(body.mandi, todayIso);
  const spoilage = SPOILAGE_PER_DAY[body.storage_id];
  const priceGap = body.price_gap ?? DEFAULT_PRICE_GAP;
  const transportCost = body.transport_cost ?? 0;

  let maxP10 = Number.NEGATIVE_INFINITY;
  let bestK10 = 1;
  let maxP50 = Number.NEGATIVE_INFINITY;
  let bestK50 = 1;

  for (let k = 1; k <= 14; k++) {
    const point = forecast[k];
    if (!point) {
      continue;
    }
    const g10 = computeGain(
      point.p10,
      k,
      body.offer,
      body.storage_cost,
      spoilage,
      priceGap,
      transportCost,
    );
    const g50 = computeGain(
      point.p50,
      k,
      body.offer,
      body.storage_cost,
      spoilage,
      priceGap,
      transportCost,
    );

    if (g10 > maxP10) {
      maxP10 = g10;
      bestK10 = k;
    }
    if (g50 > maxP50) {
      maxP50 = g50;
      bestK50 = k;
    }
  }

  let verdict: Verdict;
  let bestK: number;
  let reasonKey: string;
  let alternative: string | null = null;

  if (body.storage_id === 'none') {
    alternative = 'sell_in_parts_or_check_nearby_mandi';
    if (maxP50 <= 0) {
      verdict = 'SELL_NOW';
      bestK = bestK50;
      reasonKey = 'reason_sell_falling';
    } else {
      verdict = 'NO_CLEAR_EDGE';
      bestK = bestK50;
      reasonKey = 'reason_no_storage';
    }
  } else if (maxP10 > HOLD_THRESHOLD_PER_QUINTAL) {
    verdict = 'HOLD';
    bestK = bestK10;
    reasonKey = 'reason_hold_rebound';
  } else if (maxP50 <= 0) {
    verdict = 'SELL_NOW';
    bestK = bestK50;
    reasonKey = 'reason_sell_falling';
  } else {
    verdict = 'NO_CLEAR_EDGE';
    bestK = bestK50;
    reasonKey = 'reason_no_edge_uncertain';
  }

  const chosenPoint = forecast[bestK] ?? forecast[1]!;
  const gainP10 = computeGain(
    chosenPoint.p10,
    bestK,
    body.offer,
    body.storage_cost,
    spoilage,
    priceGap,
    transportCost,
  );
  const gainP50 = computeGain(
    chosenPoint.p50,
    bestK,
    body.offer,
    body.storage_cost,
    spoilage,
    priceGap,
    transportCost,
  );
  const gainP90 = computeGain(
    chosenPoint.p90,
    bestK,
    body.offer,
    body.storage_cost,
    spoilage,
    priceGap,
    transportCost,
  );

  const expectedGainPerQuintal = Math.round(gainP50);
  const totalGain = expectedGainPerQuintal * body.quantity;
  const rangeLow = Math.round(gainP10 * body.quantity);
  const rangeHigh = Math.round(gainP90 * body.quantity);

  const widthRatio =
    chosenPoint.p50 > 0
      ? (chosenPoint.p90 - chosenPoint.p10) / chosenPoint.p50
      : 1;
  let confidence: ConfidenceLevel;
  if (widthRatio < 0.15) {
    confidence = 'high';
  } else if (widthRatio < 0.3) {
    confidence = 'medium';
  } else {
    confidence = 'low';
  }

  return {
    verdict,
    best_day: verdict === 'SELL_NOW' ? todayIso : chosenPoint.date,
    expected_gain_per_quintal: expectedGainPerQuintal,
    total_gain: totalGain,
    range_low: rangeLow,
    range_high: rangeHigh,
    confidence,
    reason_key: reasonKey,
    alternative,
  };
}

// Illustrative demo reliability benchmarks ONLY — NOT real backtest results.
// Hindol fails persistence at 14 days (71 >= 68); Udala fails at 7 days (45 >= 44).
export async function getReliability(
  mandi: string,
  _crop: string,
): Promise<ReliabilityResponse> {
  await delay(MOCK_DELAY_MS);
  const todayIso = getTodayIso();
  const isUdala = mandi === 'udala';

  return {
    horizons: isUdala
      ? [
          {
            days: 7,
            model_mae: 45,
            persistence_mae: 44,
            seasonal_naive_mae: 63,
            coverage_80: 0.81,
          },
          {
            days: 14,
            model_mae: 60,
            persistence_mae: 75,
            seasonal_naive_mae: 88,
            coverage_80: 0.77,
          },
        ]
      : [
          {
            days: 7,
            model_mae: 38,
            persistence_mae: 52,
            seasonal_naive_mae: 61,
            coverage_80: 0.78,
          },
          {
            days: 14,
            model_mae: 71,
            persistence_mae: 68,
            seasonal_naive_mae: 90,
            coverage_80: 0.74,
          },
        ],
    test_period: {
      start: addDaysIso(todayIso, -180),
      end: addDaysIso(todayIso, -1),
    },
    method: 'rolling-origin',
  };
}
