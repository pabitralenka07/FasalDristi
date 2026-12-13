import {
  type ActualResponse,
  type AdviseRequest,
  type AdviseResponse,
  ApiRequestError,
  type DemoMode,
  type HistoryResponse,
  type Language,
  type MandiId,
  type MandisResponse,
  type SendRequest,
  type SendResponse,
} from '../types/advisor';
import { getPack } from './advisorI18n';

interface BackendHistoryPoint {
  date: string;
  modal_price: number;
}

interface BackendHistoryResponse {
  mandi: string;
  as_of: string;
  unit: string;
  prices: BackendHistoryPoint[];
  is_sample?: boolean;
}

interface BackendErrorPayload {
  error?: string;
}

export function getServiceUnavailableText(lang: Language): string {
  return lang === 'or' ? 'ସେବା ଉପଲବ୍ଧ ନାହିଁ' : 'Service not available';
}

export function getTodayLocalIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDemoMode(): DemoMode {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('demo') ?? '').trim().toLowerCase();
  if (raw === 'no-data' || raw === 'no_data' || raw === 'nodata') return 'nodata';
  if (raw === 'loading' || raw === 'error' || raw === 'offline') return raw;
  return '';
}

async function maybeSimulateDemoState(lang: Language): Promise<void> {
  const mode = getDemoMode();
  if (mode === 'loading') {
    await new Promise(() => {});
  }
  if (mode === 'error') {
    throw new ApiRequestError(503, getServiceUnavailableText(lang));
  }
  if (mode === 'nodata') {
    throw new ApiRequestError(
      404,
      lang === 'or'
        ? 'ଏହି ମଣ୍ଡି କିମ୍ବା ତାରିଖ ପାଇଁ ଦର ତଥ୍ୟ ନାହିଁ।'
        : 'No data for that mandi or date.',
    );
  }
  if (mode === 'offline') {
    throw new ApiRequestError(0, getServiceUnavailableText(lang), true);
  }
}

async function requestJson<T>(
  url: string,
  init: RequestInit,
  lang: Language,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiRequestError(0, getServiceUnavailableText(lang), true);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const backendError =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof (body as BackendErrorPayload).error === 'string'
        ? (body as BackendErrorPayload).error!
        : null;

    if (response.status >= 500) {
      throw new ApiRequestError(response.status, getServiceUnavailableText(lang));
    }
    if (response.status === 404) {
      const msg =
        lang === 'or'
          ? 'ଏହି ମଣ୍ଡି କିମ୍ବା ତାରିଖ ପାଇଁ ଦର ତଥ୍ୟ ନାହିଁ।'
          : backendError || 'No data for that mandi or date.';
      throw new ApiRequestError(response.status, msg);
    }
    if (response.status === 422) {
      const msg =
        lang === 'or'
          ? 'ଦିଆଯାଇଥିବା ତାରିଖ କିମ୍ବା ତଥ୍ୟ ସଠିକ୍ ନୁହେଁ।'
          : backendError || 'Invalid date or input.';
      throw new ApiRequestError(response.status, msg);
    }
    if (!backendError) {
      throw new ApiRequestError(response.status, getServiceUnavailableText(lang));
    }
    throw new ApiRequestError(response.status, backendError);
  }

  if (!body || typeof body !== 'object') {
    throw new ApiRequestError(502, getServiceUnavailableText(lang));
  }

  return body as T;
}

export async function getMandis(lang: Language = 'en'): Promise<MandisResponse> {
  await maybeSimulateDemoState(lang);
  return requestJson<MandisResponse>('/mandis', { method: 'GET' }, lang);
}

export async function advise(payload: AdviseRequest): Promise<AdviseResponse> {
  const lang: Language = payload.lang === 'or' ? 'or' : 'en';
  await maybeSimulateDemoState(lang);
  return requestJson<AdviseResponse>(
    '/advise',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    lang,
  );
}

export async function getHistory(
  mandiId: MandiId,
  options: { asOf?: string; days?: number; lang?: Language } = {},
): Promise<HistoryResponse> {
  const lang: Language = options.lang === 'or' ? 'or' : 'en';
  await maybeSimulateDemoState(lang);

  const search = new URLSearchParams({ mandi: mandiId });
  if (options.days !== undefined) {
    search.set('days', String(options.days));
  }
  if (options.asOf) {
    search.set('as_of', options.asOf);
  }

  const raw = await requestJson<BackendHistoryResponse>(
    `/history?${search.toString()}`,
    { method: 'GET' },
    lang,
  );

  return {
    mandi: raw.mandi,
    as_of: raw.as_of,
    unit: raw.unit,
    prices: Array.isArray(raw.prices)
      ? raw.prices.map((pt) => ({
          date: pt.date,
          price: typeof pt.modal_price === 'number' && Number.isFinite(pt.modal_price) ? pt.modal_price : null,
        }))
      : [],
    is_sample: Boolean(raw.is_sample),
  };
}

export async function getActual(
  mandiId: MandiId,
  asOf: string,
  lang: Language = 'en',
): Promise<ActualResponse> {
  await maybeSimulateDemoState(lang);
  const search = new URLSearchParams({
    mandi: mandiId,
    as_of: asOf,
  });
  return requestJson<ActualResponse>(
    `/actual?${search.toString()}`,
    { method: 'GET' },
    lang,
  );
}

export type SendWhatsAppErrorCode =
  | 'no_consent'
  | 'not_allowed'
  | 'invalid_input'
  | 'not_configured'
  | 'could_not_send'
  | 'no_network';

export class SendWhatsAppError extends Error {
  public readonly status: number;
  public readonly code: SendWhatsAppErrorCode;

  constructor(status: number, code: SendWhatsAppErrorCode, message: string) {
    super(message);
    this.name = 'SendWhatsAppError';
    this.status = status;
    this.code = code;
  }
}

export async function sendWhatsApp(
  phone: string,
  consent: boolean,
  request: AdviseRequest,
): Promise<SendResponse> {
  const lang: Language = request.lang === 'or' ? 'or' : 'en';
  const pack = getPack(lang);

  const mode = getDemoMode();
  if (mode === 'loading') {
    await new Promise(() => {});
  }
  if (mode === 'offline') {
    throw new SendWhatsAppError(0, 'no_network', pack.sendErrNoNetwork);
  }
  if (mode === 'error' || mode === 'nodata') {
    throw new SendWhatsAppError(503, 'not_configured', pack.sendErrNotConfigured);
  }

  if (typeof window !== 'undefined' && window.navigator.onLine === false) {
    throw new SendWhatsAppError(0, 'no_network', pack.sendErrNoNetwork);
  }

  const payload: SendRequest = {
    phone,
    consent,
    advice: request,
  };

  let response: Response;
  try {
    response = await fetch('/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new SendWhatsAppError(0, 'no_network', pack.sendErrNoNetwork);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const serverDetail =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof (body as BackendErrorPayload).error === 'string'
        ? (body as BackendErrorPayload).error!.toLowerCase()
        : '';

    if (response.status === 403) {
      if (!consent || serverDetail.includes('consent')) {
        throw new SendWhatsAppError(403, 'no_consent', pack.sendErrNoConsent);
      }
      throw new SendWhatsAppError(403, 'not_allowed', pack.sendErrNotAllowed);
    }
    if (response.status === 422) {
      throw new SendWhatsAppError(422, 'invalid_input', pack.sendErrInvalidInput);
    }
    if (response.status === 503) {
      throw new SendWhatsAppError(503, 'not_configured', pack.sendErrNotConfigured);
    }
    if (response.status === 502 || response.status >= 500) {
      throw new SendWhatsAppError(response.status, 'could_not_send', pack.sendErrCouldNotSend);
    }
    throw new SendWhatsAppError(response.status, 'could_not_send', pack.sendErrCouldNotSend);
  }

  if (
    !body ||
    typeof body !== 'object' ||
    (body as Partial<SendResponse>).status !== 'accepted'
  ) {
    throw new SendWhatsAppError(502, 'could_not_send', pack.sendErrCouldNotSend);
  }

  return body as SendResponse;
}
