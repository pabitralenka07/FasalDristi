export type MandiId = 'Hindol' | 'Udala';

export type StorageType = 'none' | 'home' | 'cold';

export type Language = 'en' | 'or';

export type Unit = 'qtl' | 'kg';

export type Decision = 'SELL' | 'HOLD' | 'NOT_SURE';

export type DemoMode = '' | 'loading' | 'error' | 'nodata' | 'offline';

export type SamplePresetKey = 'sell' | 'hold' | 'not_sure';

export interface MandiInfo {
  id: MandiId;
  name: string;
  district: string;
  latest_date: string;
}

export interface MandisResponse {
  mandis: MandiInfo[];
  is_sample: boolean;
}

export interface AdviseRequest {
  mandi: MandiId;
  quantity_qtl: number;
  storage: StorageType;
  rent_per_qtl_week: number;
  transport_per_qtl: number;
  as_of?: string;
  lang: Language;
  unit?: Unit;
}

export interface ForecastHorizon {
  days: number;
  low: number;
  mid: number;
  high: number;
}

export interface AdviseResponse {
  decision: Decision;
  reason: string;
  days: number;
  today_price: number;
  data_date: string;
  forecast: ForecastHorizon[];
  sell_now_total: number;
  hold_total_low: number | null;
  message: string;
  is_sample: boolean;
}

export interface HistoryPoint {
  date: string;
  price: number | null;
}

export interface HistoryResponse {
  mandi: MandiId;
  as_of: string;
  unit: string;
  prices: HistoryPoint[];
  is_sample: boolean;
}

export interface ActualResponse {
  mandi: MandiId;
  as_of: string;
  unit: string;
  prices: HistoryPoint[];
  is_sample: boolean;
}

export interface SendRequest {
  phone: string;
  consent: boolean;
  advice: AdviseRequest;
}

export interface SendResponse {
  status: 'accepted';
  is_sample: boolean;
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

export interface SamplePreset {
  mandi: MandiId;
  quantity_qtl: number;
  storage: StorageType;
  rent_per_qtl_week: number;
  transport_per_qtl: number;
}

export interface CachedAdvicePayload {
  advice: AdviseResponse;
  history: HistoryResponse;
  req: AdviseRequest;
  savedAt: string;
}
