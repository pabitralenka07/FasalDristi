import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getForecast } from '../api/client';
import type { ForecastResponse } from '../api/types';
import { readCachedForecast, saveCachedForecast } from '../lib/cache';

export interface UseForecastResult {
  data: ForecastResponse | null;
  savedAt: number | null;
  isSaved: boolean;
  loading: boolean;
  error: ApiError | Error | null;
  retry: () => void;
}

export function useForecast(
  mandi: string,
  crop: string,
  isOnline = true,
): UseForecastResult {
  const [data, setData] = useState<ForecastResponse | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const [retryTick, setRetryTick] = useState<number>(0);

  const reqIdRef = useRef<number>(0);

  const retry = useCallback(() => {
    setRetryTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (!mandi) {
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    const reqId = ++reqIdRef.current;

    if (!isOnline) {
      const cached = readCachedForecast(mandi);
      setData(cached?.data ?? null);
      setSavedAt(cached?.savedAt ?? null);
      setIsSaved(cached !== null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    void getForecast(mandi, crop)
      .then((response) => {
        if (cancelled || reqIdRef.current !== reqId) {
          return;
        }
        const ts = saveCachedForecast(mandi, response);
        setData(response);
        setSavedAt(ts ?? Date.now());
        setIsSaved(false);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled || reqIdRef.current !== reqId) {
          return;
        }
        setError(
          err instanceof Error ? err : new Error('Failed to load forecast'),
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mandi, crop, isOnline, retryTick]);

  return { data, savedAt, isSaved, loading, error, retry };
}
