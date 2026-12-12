import type {
  AdviceResponse,
  ForecastResponse,
  ReliabilityResponse,
} from '../api/types';

const CACHE_PREFIX = 'fd:v1';

export interface CachedEntry<T> {
  data: T;
  savedAt: number;
}

function buildKey(kind: 'forecast' | 'advice' | 'reliability', mandi: string): string {
  return `${CACHE_PREFIX}:${kind}:${mandi}`;
}

function readEntry<T>(
  key: string,
  validate: (data: unknown) => data is T,
): CachedEntry<T> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('savedAt' in parsed) ||
      !('data' in parsed)
    ) {
      return null;
    }
    const { savedAt, data } = parsed as { savedAt: unknown; data: unknown };
    if (typeof savedAt !== 'number' || !Number.isFinite(savedAt)) {
      return null;
    }
    if (!validate(data)) {
      return null;
    }
    return { data, savedAt };
  } catch {
    return null;
  }
}

function writeEntry<T>(key: string, data: T): number | null {
  const savedAt = Date.now();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const payload: CachedEntry<T> = { data, savedAt };
    window.localStorage.setItem(key, JSON.stringify(payload));
    return savedAt;
  } catch {
    return null;
  }
}

function isForecastResponse(data: unknown): data is ForecastResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    Array.isArray((data as ForecastResponse).history) &&
    Array.isArray((data as ForecastResponse).forecast)
  );
}

function isAdviceResponse(data: unknown): data is AdviceResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    typeof (data as AdviceResponse).verdict === 'string' &&
    typeof (data as AdviceResponse).reason_key === 'string'
  );
}

function isReliabilityResponse(data: unknown): data is ReliabilityResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    Array.isArray((data as ReliabilityResponse).horizons)
  );
}

export function readCachedForecast(
  mandi: string,
): CachedEntry<ForecastResponse> | null {
  if (!mandi) return null;
  return readEntry(buildKey('forecast', mandi), isForecastResponse);
}

export function saveCachedForecast(
  mandi: string,
  data: ForecastResponse,
): number | null {
  if (!mandi) return null;
  return writeEntry(buildKey('forecast', mandi), data);
}

export function readCachedAdvice(
  mandi: string,
): CachedEntry<AdviceResponse> | null {
  if (!mandi) return null;
  return readEntry(buildKey('advice', mandi), isAdviceResponse);
}

export function saveCachedAdvice(
  mandi: string,
  data: AdviceResponse,
): number | null {
  if (!mandi) return null;
  return writeEntry(buildKey('advice', mandi), data);
}

export function readCachedReliability(
  mandi: string,
): CachedEntry<ReliabilityResponse> | null {
  if (!mandi) return null;
  return readEntry(buildKey('reliability', mandi), isReliabilityResponse);
}

export function saveCachedReliability(
  mandi: string,
  data: ReliabilityResponse,
): number | null {
  if (!mandi) return null;
  return writeEntry(buildKey('reliability', mandi), data);
}
