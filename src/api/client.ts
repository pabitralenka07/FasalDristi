import * as mockApi from './mock';
import type {
  AdviceRequest,
  AdviceResponse,
  ForecastResponse,
  Mandi,
  ReliabilityResponse,
} from './types';

const REQUEST_TIMEOUT_MS = 8000;

export type ApiErrorCode = 'TIMEOUT' | 'NETWORK' | 'HTTP' | 'INVALID_RESPONSE';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly i18nKey: string;

  constructor(code: ApiErrorCode, message: string, i18nKey: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.i18nKey = i18nKey;
    this.status = status;
  }
}

function getBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL ?? '';
  return raw.replace(/\/+$/, '');
}

export function isMockEnabled(): boolean {
  const flag = import.meta.env.VITE_USE_MOCK;
  if (flag === undefined || flag === '') {
    return true;
  }
  return flag.toLowerCase() !== 'false';
}

function shouldUseMock(): boolean {
  return isMockEnabled();
}

function buildUrl(path: string, params?: Record<string, string>): string {
  const base = getBaseUrl();
  const query = params ? `?${new URLSearchParams(params).toString()}` : '';
  return `${base}${path}${query}`;
}

async function requestJson<T>(path: string, init?: RequestInit, params?: Record<string, string>): Promise<T> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(buildUrl(path, params), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(
        'HTTP',
        `Request failed with status ${response.status}`,
        'errors.http',
        response.status,
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(
        'INVALID_RESPONSE',
        'Response was not valid JSON',
        'errors.invalidResponse',
        response.status,
      );
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('TIMEOUT', 'Request timed out after 8 seconds', 'errors.timeout');
    }
    throw new ApiError('NETWORK', 'Network request failed', 'errors.network');
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

export async function getMandis(): Promise<Mandi[]> {
  if (shouldUseMock()) {
    return mockApi.getMandis();
  }
  return requestJson<Mandi[]>('/api/mandis');
}

export async function getForecast(mandi: string, crop: string): Promise<ForecastResponse> {
  if (shouldUseMock()) {
    return mockApi.getForecast(mandi, crop);
  }
  return requestJson<ForecastResponse>('/api/forecast', undefined, { mandi, crop });
}

export async function postAdvice(body: AdviceRequest): Promise<AdviceResponse> {
  if (shouldUseMock()) {
    return mockApi.postAdvice(body);
  }
  return requestJson<AdviceResponse>('/api/advice', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getReliability(mandi: string, crop: string): Promise<ReliabilityResponse> {
  if (shouldUseMock()) {
    return mockApi.getReliability(mandi, crop);
  }
  return requestJson<ReliabilityResponse>('/api/reliability', undefined, { mandi, crop });
}
