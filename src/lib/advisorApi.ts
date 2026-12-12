import {
  ActualResponse,
  AdviseRequest,
  AdviseResponse,
  ApiRequestError,
  Decision,
  DemoMode,
  ForecastHorizon,
  HistoryPoint,
  HistoryResponse,
  Language,
  MandiId,
  MandiInfo,
  MandisResponse,
  SamplePreset,
  SamplePresetKey,
  SendRequest,
  SendResponse,
  StorageType,
  Unit
} from '../types/advisor';
import { readAdminConfig } from './adminConfig';
import { formatPerUnitNumber } from './units';

export const LATEST_DATA_DATE = '2026-03-15';
export const HISTORY_START_DATE = '2024-03-01';
const MAX_STALENESS_DAYS = 5;

const SPOILAGE: Record<StorageType, Record<7 | 14, number>> = {
  none: { 7: 0, 14: 0 },
  home: { 7: 0.05, 14: 0.12 },
  cold: { 7: 0.01, 14: 0.02 }
};

export const SAMPLE_PRESETS: Record<SamplePresetKey, SamplePreset> = {
  sell: {
    mandi: 'Hindol',
    quantity_qtl: 10,
    storage: 'none',
    rent_per_qtl_week: 0,
    transport_per_qtl: 0
  },
  hold: {
    mandi: 'Hindol',
    quantity_qtl: 10,
    storage: 'cold',
    rent_per_qtl_week: 10,
    transport_per_qtl: 0
  },
  not_sure: {
    mandi: 'Udala',
    quantity_qtl: 10,
    storage: 'home',
    rent_per_qtl_week: 0,
    transport_per_qtl: 0
  }
};

const MANDIS: MandiInfo[] = [
  { id: 'Hindol', name: 'Hindol', district: 'Dhenkanal', latest_date: LATEST_DATA_DATE },
  { id: 'Udala', name: 'Udala', district: 'Mayurbhanj', latest_date: LATEST_DATA_DATE }
];

const MANDI_OR_NAMES: Record<MandiId, string> = {
  Hindol: 'ହିନ୍ଦୋଳ',
  Udala: 'ଉଦଳା'
};

function parseIsoDate(iso: string): Date {
  const [y = 2026, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIsoDate(dateObj: Date): string {
  return dateObj.toISOString().slice(0, 10);
}

function addDays(iso: string, delta: number): string {
  const d = parseIsoDate(iso);
  d.setUTCDate(d.getUTCDate() + delta);
  return toIsoDate(d);
}

function diffDays(isoA: string, isoB: string): number {
  const ms = parseIsoDate(isoB).getTime() - parseIsoDate(isoA).getTime();
  return Math.round(ms / 86400000);
}

export function getDemoMode(): DemoMode {
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('demo') ?? '').trim().toLowerCase();
  if (raw === 'no-data' || raw === 'no_data' || raw === 'nodata') return 'nodata';
  if (raw === 'loading' || raw === 'error' || raw === 'offline') return raw;
  return '';
}

function buildSampleSeries(mandiId: MandiId): HistoryPoint[] {
  const isHindol = mandiId === 'Hindol';
  const baseLevel = isHindol ? 1240 : 1310;
  const phase = isHindol ? 0.2 : 0.9;
  const rows: HistoryPoint[] = [];

  let cursor = HISTORY_START_DATE;
  const endHorizon = '2026-04-05';
  let dayIndex = 0;

  while (cursor <= endHorizon) {
    const dt = parseIsoDate(cursor);
    const dayOfWeek = dt.getUTCDay();
    const dayOfYear = Math.floor(
      (dt.getTime() - Date.UTC(dt.getUTCFullYear(), 0, 0)) / 86400000
    );

    const isMissing =
      dayOfWeek === 0 ||
      dayIndex % 29 === 11 ||
      (cursor >= '2026-02-21' && cursor <= '2026-02-22');

    let price: number | null = null;
    if (!isMissing) {
      const seasonal =
        Math.sin((2 * Math.PI * (dayOfYear - 45)) / 365 + phase) * 190 +
        Math.cos((2 * Math.PI * dayOfYear) / 182.5) * 45;
      const gentleWave = Math.sin(dayIndex * 0.17 + phase) * 28;
      const yearShift =
        dt.getUTCFullYear() === 2024 ? -70 : dt.getUTCFullYear() === 2025 ? -20 : 10;
      price = Math.round((baseLevel + seasonal + gentleWave + yearShift) / 10) * 10;
    }

    if (isHindol) {
      if (cursor === '2026-03-15') price = 1200;
      if (cursor === '2026-02-15') price = 1110;
      if (cursor === '2026-02-22') price = 1240;
      if (cursor === '2026-03-01') price = 1310;
    } else {
      if (cursor === '2026-03-15') price = 1340;
      if (cursor === '2026-02-15') price = 1410;
      if (cursor === '2026-02-22') price = 1350;
      if (cursor === '2026-03-01') price = 1290;
    }

    rows.push({ date: cursor, price });
    cursor = addDays(cursor, 1);
    dayIndex += 1;
  }

  return rows;
}

const SAMPLE_SERIES: Record<MandiId, HistoryPoint[]> = {
  Hindol: buildSampleSeries('Hindol'),
  Udala: buildSampleSeries('Udala')
};

function buildForecastForDate(
  mandiId: MandiId,
  asOf: string,
  todayPrice: number
): ForecastHorizon[] {
  const defaultToday = mandiId === 'Hindol' ? 1200 : 1340;
  if (mandiId === 'Hindol' && asOf === '2026-03-15' && todayPrice === defaultToday) {
    return [
      { days: 7, low: 1180, mid: 1300, high: 1420 },
      { days: 14, low: 1350, mid: 1500, high: 1650 }
    ];
  }
  if (mandiId === 'Udala' && asOf === '2026-03-15' && todayPrice === defaultToday) {
    return [
      { days: 7, low: 1320, mid: 1450, high: 1580 },
      { days: 14, low: 1360, mid: 1540, high: 1700 }
    ];
  }

  const d = parseIsoDate(asOf);
  const month = d.getUTCMonth() + 1;
  const risingSeason = month >= 2 && month <= 6;
  const trend7 = risingSeason ? 1.06 : 0.97;
  const trend14 = risingSeason ? 1.13 : 0.94;

  const mid7 = Math.round((todayPrice * trend7) / 10) * 10;
  const mid14 = Math.round((todayPrice * trend14) / 10) * 10;

  return [
    { days: 7, low: mid7 - 80, mid: mid7, high: mid7 + 90 },
    { days: 14, low: mid14 - 110, mid: mid14, high: mid14 + 130 }
  ];
}

function buildTemplatedMessage(
  decision: Decision,
  mandiId: MandiId,
  price: number,
  days: number,
  low: number,
  high: number,
  lang: Language,
  unit: Unit
): string {
  const isOr = lang === 'or';
  const mandiLabel = isOr ? MANDI_OR_NAMES[mandiId] : mandiId;
  const unitWord = isOr
    ? unit === 'kg'
      ? 'କିଗ୍ରା'
      : 'କ୍ୱିଣ୍ଟାଲ'
    : unit === 'kg'
      ? 'kg'
      : 'quintal';

  if (decision === 'SELL') {
    const formattedPrice = formatPerUnitNumber(price, unit, false);
    return isOr
      ? `ଆଜି ବିକ୍ରି କରନ୍ତୁ। ${mandiLabel} ମଣ୍ଡିରେ ଆଳୁ ଦର ${unitWord} ପିଛା ₹${formattedPrice}।`
      : `Sell today. Potato price at ${mandiLabel} is ₹${formattedPrice} per ${unitWord}.`;
  }

  if (decision === 'HOLD') {
    const formattedLow = formatPerUnitNumber(low, unit, false);
    const formattedHigh = formatPerUnitNumber(high, unit, false);
    return isOr
      ? `${days} ଦିନ ଅପେକ୍ଷା କରନ୍ତୁ। ଦର ${unitWord} ପିଛା ₹${formattedLow} ରୁ ₹${formattedHigh} ହୋଇପାରେ।`
      : `Wait ${days} days. Price may be ₹${formattedLow} to ₹${formattedHigh} per ${unitWord}.`;
  }

  return isOr
    ? 'ଦର ବିଷୟରେ ଆମେ ନିଶ୍ଚିତ ନୁହଁ। ଭାବିଚିନ୍ତି ନିଷ୍ପତ୍ତି ନିଅନ୍ତୁ।'
    : 'We are not sure about the price. Please decide carefully.';
}

type ReasonCode =
  | 'missingOrStale'
  | 'noStorage'
  | 'holdBeatsSell'
  | 'midBelowSell'
  | 'uncertain';

function buildReasonText(code: ReasonCode, lang: Language): string {
  const reasons: Record<Language, Record<ReasonCode, string>> = {
    en: {
      missingOrStale: 'Mandi price data is missing or older than 5 days for this date.',
      noStorage: 'You selected no storage, so selling today avoids spoilage loss.',
      holdBeatsSell: 'Low forecast after costs is above the latest price.',
      midBelowSell: 'Expected middle price after costs does not beat selling today.',
      uncertain: 'Low estimate is below the latest net price while the middle estimate is higher.'
    },
    or: {
      missingOrStale: 'ଏହି ତାରିଖ ପାଇଁ ମଣ୍ଡି ଦର ତଥ୍ୟ ନାହିଁ କିମ୍ବା ୫ ଦିନରୁ ଅଧିକ ପୁରୁଣା।',
      noStorage: 'ଆପଣଙ୍କ ପାଖରେ ସଂରକ୍ଷଣ ସୁବିଧା ନଥିବାରୁ ଆଜି ବିକ୍ରି କଲେ ଫସଲ ନଷ୍ଟ ହେବ ନାହିଁ।',
      holdBeatsSell: 'ଖର୍ଚ୍ଚ ବାଦ୍ ଦେଲା ପରେ ମଧ୍ୟ ସର୍ବନିମ୍ନ ପୂର୍ବାନୁମାନ ସର୍ବଶେଷ ଦର ଠାରୁ ଅଧିକ ଅଛି।',
      midBelowSell: 'ଖର୍ଚ୍ଚ ବାଦ୍ ଦେଲା ପରେ ଆନୁମାନିକ ମଧ୍ୟମ ଦର ସର୍ବଶେଷ ଦର ଠାରୁ ଅଧିକ ନୁହେଁ।',
      uncertain: 'ସର୍ବନିମ୍ନ ଆକଳନ ସର୍ବଶେଷ ଦର ଠାରୁ କମ୍, କିନ୍ତୁ ମଧ୍ୟମ ଆକଳନ ଅଧିକ ଅଛି।'
    }
  };
  return reasons[lang][code];
}

function computeHoldPerQtl(
  price: number,
  storage: StorageType,
  days: number,
  rentPerWeek: number,
  transportPerQtl: number
): number {
  const horizonKey: 7 | 14 = days <= 7 ? 7 : 14;
  const spoil = SPOILAGE[storage][horizonKey];
  return price * (1 - spoil) - rentPerWeek * (days / 7) - transportPerQtl;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function maybeSimulateDemoState(lang: Language): Promise<void> {
  const demo = getDemoMode();
  const isOr = lang === 'or';

  if (demo === 'loading') {
    await delay(60000);
  }

  if (demo === 'error') {
    await delay(180);
    throw new ApiRequestError(
      502,
      isOr
        ? 'ନମୁନା ତ୍ରୁଟି (?demo=error): ସର୍ଭରରୁ ମଣ୍ଡି ଦର ମିଳିଲା ନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।'
        : 'Sample error (?demo=error): Could not reach the mandi price service. Please try again.'
    );
  }

  if (demo === 'nodata') {
    await delay(140);
    throw new ApiRequestError(
      404,
      isOr
        ? 'ଏହି ମଣ୍ଡି କିମ୍ବା ତାରିଖ ପାଇଁ କୌଣସି ଦର ତଥ୍ୟ ମିଳିଲା ନାହିଁ।'
        : 'No data recorded for that mandi or date.'
    );
  }

  if (demo === 'offline') {
    await delay(100);
    throw new ApiRequestError(0, 'Offline mode active', true);
  }
}

export async function getMandis(): Promise<MandisResponse> {
  await delay(60);
  return {
    mandis: MANDIS.slice(),
    is_sample: true
  };
}

function getEffectiveSeries(mandiId: MandiId): HistoryPoint[] | undefined {
  const base = SAMPLE_SERIES[mandiId];
  if (!base) return undefined;
  const override = readAdminConfig().priceOverrides[mandiId];
  if (override === undefined || !Number.isFinite(override) || override <= 0) {
    return base;
  }
  return base.map((row) =>
    row.date === LATEST_DATA_DATE ? { ...row, price: override } : row
  );
}

export async function advise(payload: AdviseRequest): Promise<AdviseResponse> {
  const lang: Language = payload.lang === 'or' ? 'or' : 'en';
  const unit: Unit = payload.unit === 'kg' ? 'kg' : 'qtl';
  await maybeSimulateDemoState(lang);
  await delay(180);

  const series = getEffectiveSeries(payload.mandi);
  if (!series) {
    throw new ApiRequestError(404, lang === 'or' ? 'ମଣ୍ଡି ମିଳିଲା ନାହିଁ।' : 'No data for that mandi.');
  }

  const qty = Number(payload.quantity_qtl);
  const storage = payload.storage;
  const rent = storage === 'cold' ? Number(payload.rent_per_qtl_week) : 0;
  const transport = Number(payload.transport_per_qtl);

  if (!Number.isFinite(qty) || qty <= 0 || !SPOILAGE[storage] || rent < 0 || transport < 0) {
    throw new ApiRequestError(
      422,
      lang === 'or'
        ? 'ଦୟାକରି ସଠିକ୍ ପରିମାଣ ଏବଂ ଖର୍ଚ୍ଚ ଦିଅନ୍ତୁ।'
        : 'Invalid input: check quantity, storage type, and costs.'
    );
  }

  const asOf = payload.as_of ?? LATEST_DATA_DATE;
  const eligible = series.filter(
    (row): row is { date: string; price: number } => row.date <= asOf && row.price !== null
  );

  if (eligible.length === 0) {
    throw new ApiRequestError(
      404,
      lang === 'or' ? 'ଏହି ତାରିଖ ପାଇଁ ତଥ୍ୟ ନାହିଁ।' : 'No data for that mandi or date.'
    );
  }

  const latestRow = eligible[eligible.length - 1];
  if (!latestRow) {
    throw new ApiRequestError(
      404,
      lang === 'or' ? 'ଏହି ତାରିଖ ପାଇଁ ତଥ୍ୟ ନାହିଁ।' : 'No data for that mandi or date.'
    );
  }
  const staleness = diffDays(latestRow.date, asOf);
  const todayPrice = latestRow.price;
  const forecast = buildForecastForDate(payload.mandi, latestRow.date, todayPrice);

  const sellNowPerQtl = todayPrice - transport;
  const sellNowTotal = Math.round(sellNowPerQtl * qty);

  if (staleness > MAX_STALENESS_DAYS) {
    const f14 = forecast[1] ?? forecast[0]!;
    const holdLow = Math.round(computeHoldPerQtl(f14.low, storage, 14, rent, transport) * qty);
    return {
      decision: 'NOT_SURE',
      reason: buildReasonText('missingOrStale', lang),
      days: 14,
      today_price: todayPrice,
      data_date: latestRow.date,
      forecast,
      sell_now_total: sellNowTotal,
      hold_total_low: storage === 'none' ? null : holdLow,
      message: buildTemplatedMessage(
        'NOT_SURE',
        payload.mandi,
        todayPrice,
        14,
        f14.low,
        f14.high,
        lang,
        unit
      ),
      is_sample: true
    };
  }

  if (storage === 'none') {
    return {
      decision: 'SELL',
      reason: buildReasonText('noStorage', lang),
      days: 0,
      today_price: todayPrice,
      data_date: latestRow.date,
      forecast,
      sell_now_total: sellNowTotal,
      hold_total_low: null,
      message: buildTemplatedMessage('SELL', payload.mandi, todayPrice, 0, 0, 0, lang, unit),
      is_sample: true
    };
  }

  const evaluated = forecast.map((item) => ({
    ...item,
    holdLowPerQtl: computeHoldPerQtl(item.low, storage, item.days, rent, transport),
    holdMidPerQtl: computeHoldPerQtl(item.mid, storage, item.days, rent, transport)
  }));

  const firstEvaluated = evaluated[0]!;
  const bestLow = evaluated.reduce(
    (best, cur) => (cur.holdLowPerQtl > best.holdLowPerQtl ? cur : best),
    firstEvaluated
  );

  const bestMid = evaluated.reduce(
    (best, cur) => (cur.holdMidPerQtl > best.holdMidPerQtl ? cur : best),
    firstEvaluated
  );

  if (bestLow.holdLowPerQtl > sellNowPerQtl) {
    return {
      decision: 'HOLD',
      reason: buildReasonText('holdBeatsSell', lang),
      days: bestLow.days,
      today_price: todayPrice,
      data_date: latestRow.date,
      forecast,
      sell_now_total: sellNowTotal,
      hold_total_low: Math.round(bestLow.holdLowPerQtl * qty),
      message: buildTemplatedMessage(
        'HOLD',
        payload.mandi,
        todayPrice,
        bestLow.days,
        bestLow.low,
        bestLow.high,
        lang,
        unit
      ),
      is_sample: true
    };
  }

  if (bestMid.holdMidPerQtl <= sellNowPerQtl) {
    return {
      decision: 'SELL',
      reason: buildReasonText('midBelowSell', lang),
      days: 0,
      today_price: todayPrice,
      data_date: latestRow.date,
      forecast,
      sell_now_total: sellNowTotal,
      hold_total_low: Math.round(bestLow.holdLowPerQtl * qty),
      message: buildTemplatedMessage('SELL', payload.mandi, todayPrice, 0, 0, 0, lang, unit),
      is_sample: true
    };
  }

  return {
    decision: 'NOT_SURE',
    reason: buildReasonText('uncertain', lang),
    days: bestMid.days,
    today_price: todayPrice,
    data_date: latestRow.date,
    forecast,
    sell_now_total: sellNowTotal,
    hold_total_low: Math.round(bestLow.holdLowPerQtl * qty),
    message: buildTemplatedMessage(
      'NOT_SURE',
      payload.mandi,
      todayPrice,
      bestMid.days,
      bestMid.low,
      bestMid.high,
      lang,
      unit
    ),
    is_sample: true
  };
}

export async function getHistory(mandiId: MandiId, asOf?: string): Promise<HistoryResponse> {
  const demo = getDemoMode();
  if (demo === 'nodata') {
    throw new ApiRequestError(404, 'No history data for that mandi or date.');
  }
  if (demo === 'error') {
    throw new ApiRequestError(502, 'Could not load price history.');
  }
  await delay(90);

  const series = getEffectiveSeries(mandiId);
  if (!series) {
    throw new ApiRequestError(404, 'No data for that mandi.');
  }

  const cutoff = asOf ?? LATEST_DATA_DATE;
  const prices = series.filter((row) => row.date <= cutoff);

  return {
    mandi: mandiId,
    as_of: cutoff,
    unit: '₹/quintal',
    prices,
    is_sample: true
  };
}

export async function getActual(mandiId: MandiId, asOf: string): Promise<ActualResponse> {
  await delay(120);
  const series = getEffectiveSeries(mandiId);
  if (!series || !asOf) {
    throw new ApiRequestError(404, 'No actual post-date records available.');
  }

  const endCutoff = addDays(asOf, 14);
  const maxActualDate = endCutoff < LATEST_DATA_DATE ? endCutoff : LATEST_DATA_DATE;
  const prices = series.filter((row) => row.date > asOf && row.date <= maxActualDate);

  if (prices.length === 0) {
    throw new ApiRequestError(404, 'Actual prices after this date are not yet available.');
  }

  return {
    mandi: mandiId,
    as_of: asOf,
    unit: '₹/quintal',
    prices,
    is_sample: true
  };
}

export async function sendMessage(payload: SendRequest): Promise<SendResponse> {
  await delay(220);
  const lang: Language = payload.advice.lang === 'or' ? 'or' : 'en';

  if (payload.consent !== true) {
    throw new ApiRequestError(
      403,
      lang === 'or'
        ? 'ସନ୍ଦେଶ ପଠାଇବା ପୂର୍ବରୁ ଚାଷୀଙ୍କ ସମ୍ମତି ଆବଶ୍ୟକ।'
        : 'Farmer consent is required before sending.'
    );
  }

  const phone = payload.phone.replace(/[\s+-]/g, '');
  if (!/^91[6-9]\d{9}$/.test(phone)) {
    throw new ApiRequestError(
      422,
      lang === 'or'
        ? '91 ରୁ ଆରମ୍ଭ ହେଉଥିବା ୧୨ ଅଙ୍କ ବିଶିଷ୍ଟ ସଠିକ୍ ନମ୍ବର ଦିଅନ୍ତୁ।'
        : 'Enter a valid 12-digit number starting with 91.'
    );
  }

  return {
    status: 'accepted',
    is_sample: true,
    demo_only: true
  };
}
