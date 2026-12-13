export type MandiId = string;

export type StorageType = 'none' | 'home' | 'cold';

export type Language = 'en' | 'or';

export type Unit = 'qtl' | 'kg';

export type Decision = 'SELL' | 'HOLD' | 'NOT_SURE';

export type DemoMode = '' | 'loading' | 'error' | 'nodata' | 'offline';

export interface MandiInfo {
  id: MandiId;
  name: string;
  district: string;
  first_date: string | null;
  last_date: string | null;
}

export interface MandisResponse {
  mandis: MandiInfo[];
  is_sample: boolean;
}

export interface AdviseRequest {
  mandi: MandiId;
  quantity_qtl: number;
  storage: StorageType;
  rent_per_qtl_week: number | null;
  transport_per_qtl: number;
  as_of?: string;
  lang: Language;
  unit?: Unit;
  crop?: string;
}

export interface PriceRangeHorizon {
  days: number;
  low: number;
  mid: number;
  high: number;
  break_even_pct: number | null;
  beat_cost_pct: number | null;
}

export interface AssumptionItem {
  value: number;
  label: string;
}

export interface AdviseAssumptions {
  spoilage_7d_pct: AssumptionItem;
  spoilage_14d_pct: AssumptionItem;
  rent_per_qtl_week: AssumptionItem;
  transport_per_qtl: AssumptionItem;
  hold_threshold_pct: AssumptionItem;
  sell_threshold_pct: AssumptionItem;
}

export interface AdviseResponse {
  decision: Decision;
  reason: string;
  days: number;
  latest_price: number | null;
  data_date: string | null;
  break_even_pct: number | null;
  beat_cost_pct: number | null;
  ranges: PriceRangeHorizon[];
  sell_now_total: number | null;
  hold_total_low: number | null;
  assumptions: AdviseAssumptions;
  message: string;
  message_en: string;
  message_or: string;
  is_sample: boolean;
}

export interface HistoryPoint {
  date: string;
  price: number | null;
}

export interface HistoryResponse {
  mandi: string;
  as_of: string;
  unit: string;
  prices: HistoryPoint[];
  is_sample: boolean;
}

export interface ActualDayPoint {
  date: string;
  modal_price: number | null;
}

export interface ActualResponse {
  mandi: string;
  as_of: string;
  unit: string;
  day_7: ActualDayPoint;
  day_14: ActualDayPoint;
  is_sample: boolean;
}

export interface SendRequest {
  phone: string;
  consent: boolean;
  advice: AdviseRequest;
}

export interface SendResponse {
  status: 'accepted';
  is_sample?: boolean;
  demo_only?: boolean;
}

export interface ApiErrorResponse {
  error: string;
}

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly error: string;
  public readonly isOffline: boolean;

  constructor(status: number, message: string, isOffline = false) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.error = message;
    this.isOffline = isOffline;
  }
}

/* Types for kept secondary cards/charts (decoupled from removed mock layer) */
export type CardVerdict = 'HOLD' | 'SELL_NOW' | 'NO_CLEAR_EDGE';

export interface CardAdviceData {
  verdict: CardVerdict;
  best_day: string;
  expected_gain_per_quintal: number;
  total_gain: number;
  range_low: number;
  range_high: number;
  confidence: 'high' | 'medium' | 'low';
  reason_key: string;
  alternative: string | null;
}

export interface HorizonReliabilityMetric {
  days: number;
  model_mae: number;
  persistence_mae: number;
  seasonal_naive_mae: number;
  coverage_80: number;
}

export interface CardReliabilityData {
  horizons: HorizonReliabilityMetric[];
  test_period: { start: string; end: string };
  method: string;
}

export interface PriceChartHistoryPoint {
  date: string;
  modal: number;
}

export interface PriceChartRangePoint {
  date: string;
  p10: number;
  p50: number;
  p90: number;
}

export interface PriceChartData {
  mandi: string;
  crop?: string;
  history: PriceChartHistoryPoint[];
  ranges: PriceChartRangePoint[];
}
