export type WeatherCondition =
  | 'clear'
  | 'partlyCloudy'
  | 'cloudy'
  | 'rain'
  | 'storm';

export interface DailyWeather {
  date: string;
  condition: WeatherCondition;
  tempMin: number;
  tempMax: number;
  rainMm: number;
  rainProb?: number;
}

export interface LocationWeatherReport {
  locationName: string;
  region: string;
  source: 'live' | 'offline';
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    windKmh: number;
    rainMm: number;
    condition: WeatherCondition;
    observedAt: string;
  };
  previous: DailyWeather[];
  future: DailyWeather[];
}

export const PRESET_WEATHER_LOCATIONS = [
  'Hindol',
  'Udala',
  'Cuttack',
  'Bargarh',
  'Sambalpur',
  'Balasore',
] as const;

const KNOWN_ODISHA_REGIONS: Record<string, string> = {
  hindol: 'Dhenkanal, Odisha',
  udala: 'Mayurbhanj, Odisha',
  cuttack: 'Cuttack, Odisha',
  bargarh: 'Bargarh, Odisha',
  sambalpur: 'Sambalpur, Odisha',
  balasore: 'Balasore, Odisha',
  puri: 'Puri, Odisha',
  bhubaneswar: 'Khordha, Odisha',
  koraput: 'Koraput, Odisha',
  berhampur: 'Ganjam, Odisha',
};

const WEATHER_CACHE_PREFIX = 'fd:v1:weather:';
const CACHE_TTL_MS = 30 * 60 * 1000;

interface CachedWeatherEntry {
  savedAt: number;
  report: LocationWeatherReport;
}

function hashLocation(raw: string): number {
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function formatOffsetIsoDate(offsetDays: number): string {
  const now = new Date();
  const d = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetDays,
  );
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toDisplayLocation(raw: string): { name: string; region: string } {
  const trimmed = raw.trim() || 'Hindol';
  const normalized = trimmed.toLowerCase();
  const knownRegion = KNOWN_ODISHA_REGIONS[normalized];
  const titleCased = trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  return {
    name: titleCased,
    region: knownRegion ?? 'Odisha / India',
  };
}

export function wmoCodeToCondition(code: number): WeatherCondition {
  if (code <= 1) return 'clear';
  if (code === 2) return 'partlyCloudy';
  if (code === 3 || code === 45 || code === 48) return 'cloudy';
  if (code >= 95) return 'storm';
  return 'rain';
}

export function buildLocalWeatherReport(
  locationQuery: string,
): LocationWeatherReport {
  const { name, region } = toDisplayLocation(locationQuery);
  const seed = hashLocation(name.toLowerCase());
  const month = new Date().getMonth();
  const isMonsoon = month >= 5 && month <= 8;
  const isSummer = month >= 2 && month <= 4;

  const baseMax = isSummer ? 36 : isMonsoon ? 31 : 27;
  const baseMin = isSummer ? 24 : isMonsoon ? 24 : 15;
  const conditions: WeatherCondition[] = isMonsoon
    ? ['cloudy', 'rain', 'partlyCloudy', 'rain', 'storm']
    : ['clear', 'partlyCloudy', 'clear', 'cloudy', 'rain'];

  const makeDay = (offset: number): DailyWeather => {
    const idx = Math.abs(seed + offset * 17) % conditions.length;
    const condition = conditions[idx] ?? 'partlyCloudy';
    const delta = ((seed + offset * 7) % 5) - 2;
    const tempMax = baseMax + delta;
    const tempMin = baseMin + Math.floor(delta / 2);
    const rainMm =
      condition === 'storm'
        ? 14 + ((seed + Math.abs(offset)) % 12)
        : condition === 'rain'
          ? 4 + ((seed + Math.abs(offset)) % 9)
          : 0;
    const rainProb =
      condition === 'storm'
        ? 80
        : condition === 'rain'
          ? 65
          : condition === 'cloudy'
            ? 30
            : 10;

    return {
      date: formatOffsetIsoDate(offset),
      condition,
      tempMin,
      tempMax,
      rainMm,
      rainProb,
    };
  };

  const previous = [-5, -4, -3, -2, -1].map(makeDay);
  const todayDay = makeDay(0);
  const future = [1, 2, 3, 4, 5].map(makeDay);

  const currentTemp = Math.round((todayDay.tempMin + todayDay.tempMax) / 2 + 2);
  const humidity =
    todayDay.condition === 'rain' || todayDay.condition === 'storm'
      ? 82
      : todayDay.condition === 'cloudy'
        ? 68
        : isMonsoon
          ? 74
          : 54 + (seed % 14);

  return {
    locationName: name,
    region,
    source: 'offline',
    current: {
      temp: currentTemp,
      feelsLike: currentTemp + 1,
      humidity,
      windKmh: 8 + (seed % 11),
      rainMm: todayDay.rainMm,
      condition: todayDay.condition,
      observedAt: new Date().toISOString(),
    },
    previous,
    future,
  };
}

function readCachedWeather(
  normalizedKey: string,
  ignoreTtl: boolean,
): LocationWeatherReport | null {
  try {
    const raw = window.localStorage.getItem(
      `${WEATHER_CACHE_PREFIX}${normalizedKey}`,
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedWeatherEntry;
    if (!parsed || !parsed.report) return null;
    if (!ignoreTtl && Date.now() - parsed.savedAt > CACHE_TTL_MS) {
      return null;
    }
    return parsed.report;
  } catch {
    return null;
  }
}

function saveCachedWeather(
  normalizedKey: string,
  report: LocationWeatherReport,
): void {
  try {
    const entry: CachedWeatherEntry = { savedAt: Date.now(), report };
    window.localStorage.setItem(
      `${WEATHER_CACHE_PREFIX}${normalizedKey}`,
      JSON.stringify(entry),
    );
  } catch {
    // Ignore storage quota issues
  }
}

interface OpenMeteoGeoResult {
  name?: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface OpenMeteoForecastPayload {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    rain?: number;
    weather_code?: number;
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
  };
}

async function fetchJsonWithTimeout<T>(url: string, ms = 5000): Promise<T> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function fetchWeatherForLocation(
  locationQuery: string,
  isOnline: boolean,
): Promise<LocationWeatherReport> {
  const query = locationQuery.trim() || 'Hindol';
  const normalizedKey = query.toLowerCase();

  if (!isOnline || import.meta.env.VITEST || typeof fetch !== 'function') {
    const cached = readCachedWeather(normalizedKey, true);
    return cached ?? buildLocalWeatherReport(query);
  }

  const freshCached = readCachedWeather(normalizedKey, false);
  if (freshCached) {
    return freshCached;
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({
      name: query,
      count: '1',
      language: 'en',
      format: 'json',
    }).toString()}`;

    const geoData = await fetchJsonWithTimeout<{
      results?: OpenMeteoGeoResult[];
    }>(geoUrl);
    const hit = geoData.results?.[0];
    if (!hit) {
      return buildLocalWeatherReport(query);
    }

    const forecastUrl = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
      latitude: String(hit.latitude),
      longitude: String(hit.longitude),
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,rain,weather_code',
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
      past_days: '5',
      forecast_days: '6',
      timezone: 'auto',
    }).toString()}`;

    const payload = await fetchJsonWithTimeout<OpenMeteoForecastPayload>(
      forecastUrl,
    );
    const times = payload.daily?.time ?? [];
    const todayIso = formatOffsetIsoDate(0);

    const allDays: DailyWeather[] = times.map((date, idx) => ({
      date,
      condition: wmoCodeToCondition(payload.daily?.weather_code?.[idx] ?? 1),
      tempMin: Math.round(payload.daily?.temperature_2m_min?.[idx] ?? 20),
      tempMax: Math.round(payload.daily?.temperature_2m_max?.[idx] ?? 30),
      rainMm: Number(
        (payload.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1),
      ),
      rainProb: payload.daily?.precipitation_probability_max?.[idx],
    }));

    const previous = allDays.filter((d) => d.date < todayIso).slice(-5);
    const future = allDays.filter((d) => d.date > todayIso).slice(0, 5);

    const regionParts = [hit.admin1, hit.country].filter(Boolean);
    const report: LocationWeatherReport = {
      locationName: hit.name || query,
      region: regionParts.join(', ') || 'India',
      source: 'live',
      current: {
        temp: Math.round(payload.current?.temperature_2m ?? 28),
        feelsLike: Math.round(payload.current?.apparent_temperature ?? 29),
        humidity: Math.round(payload.current?.relative_humidity_2m ?? 65),
        windKmh: Math.round(payload.current?.wind_speed_10m ?? 10),
        rainMm: Number((payload.current?.rain ?? 0).toFixed(1)),
        condition: wmoCodeToCondition(payload.current?.weather_code ?? 1),
        observedAt: payload.current?.time ?? new Date().toISOString(),
      },
      previous,
      future,
    };

    if (previous.length > 0 && future.length > 0) {
      saveCachedWeather(normalizedKey, report);
      return report;
    }

    return buildLocalWeatherReport(query);
  } catch {
    const fallbackCached = readCachedWeather(normalizedKey, true);
    return fallbackCached ?? buildLocalWeatherReport(query);
  }
}
