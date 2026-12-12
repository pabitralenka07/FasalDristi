import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, getReliability } from '../api/client';
import type { ReliabilityResponse } from '../api/types';
import {
  readCachedReliability,
  saveCachedReliability,
} from '../lib/cache';

export interface UseReliabilityResult {
  data: ReliabilityResponse | null;
  savedAt: number | null;
  isSaved: boolean;
  loading: boolean;
  error: ApiError | Error | null;
  retry: () => void;
}

export function useReliability(
  mandi: string,
  crop: string,
  isOnline = true,
): UseReliabilityResult {
  const [data, setData] = useState<ReliabilityResponse | null>(null);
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

    const reqId = ++reqIdRef.current;

    if (!isOnline) {
      const cached = readCachedReliability(mandi);
      setData(cached?.data ?? null);
      setSavedAt(cached?.savedAt ?? null);
      setIsSaved(cached !== null);
      setLoading(false);
      setError(null);
      return;
    }

    setData(null);
    setLoading(true);
    setError(null);

    void getReliability(mandi, crop)
      .then((response) => {
        if (reqIdRef.current !== reqId) {
          return;
        }
        const ts = saveCachedReliability(mandi, response);
        setData(response);
        setSavedAt(ts ?? Date.now());
        setIsSaved(false);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (reqIdRef.current !== reqId) {
          return;
        }
        setError(
          err instanceof Error ? err : new Error('Failed to load reliability'),
        );
        setLoading(false);
      });
  }, [mandi, crop, isOnline, retryTick]);

  return { data, savedAt, isSaved, loading, error, retry };
}
