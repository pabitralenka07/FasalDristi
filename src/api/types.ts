export type DataSource = 'agmarknet' | 'mock';

export type StorageId = 'none' | 'ventilated' | 'cold';

export type Verdict = 'HOLD' | 'SELL_NOW' | 'NO_CLEAR_EDGE';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type ReliabilityHorizonDays = 7 | 14;

export interface Mandi {
  id: string;
  name_en: string;
  name_or: string;
  district: string;
}

export interface PriceHistoryPoint {
  date: string;
  modal: number;
}

export interface PriceForecastPoint {
  date: string;
  p10: number;
  p50: number;
  p90: number;
}

export interface ArrivalPoint {
  date: string;
  tonnes: number;
}

export interface StorageDefault {
  id: StorageId;
  cost_per_quintal_per_day: number;
}

export interface ForecastResponse {
  generated_at: string;
  data_source: DataSource;
  history: PriceHistoryPoint[];
  forecast: PriceForecastPoint[];
  arrivals: ArrivalPoint[] | null;
  storage_defaults: StorageDefault[];
}

export interface AdviceRequest {
  mandi: string;
  crop: string;
  offer: number;
  quantity: number;
  storage_id: StorageId;
  storage_cost: number;
  price_gap?: number;
  transport_cost?: number;
}

export interface AdviceResponse {
  verdict: Verdict;
  best_day: string;
  expected_gain_per_quintal: number;
  total_gain: number;
  range_low: number;
  range_high: number;
  confidence: ConfidenceLevel;
  reason_key: string;
  alternative: string | null;
}

export interface HorizonReliability {
  days: ReliabilityHorizonDays;
  model_mae: number;
  persistence_mae: number;
  seasonal_naive_mae: number;
  coverage_80: number;
}

export interface TestPeriod {
  start: string;
  end: string;
}

export interface ReliabilityResponse {
  horizons: HorizonReliability[];
  test_period: TestPeriod;
  method: string;
}
