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
  source: 'live';
  attribution: 'Open-Meteo';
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

export interface FixedPilotCoordinates {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

// Fixed coordinates for pilot mandis (Odisha, India) so district labels
// or Odia names resolve accurately instead of missing or matching Spain.
export const PILOT_MANDI_COORDINATES: Record<string, FixedPilotCoordinates> = {
  hindol: {
    name: 'Hindol',
    region: 'Dhenkanal, Odisha, India',
    latitude: 20.60777,
    longitude: 85.19855,
  },
  'ହିନ୍ଦୋଳ': {
    name: 'Hindol',
    region: 'Dhenkanal, Odisha, India',
    latitude: 20.60777,
    longitude: 85.19855,
  },
  udala: {
    name: 'Udala',
    region: 'Mayurbhanj, Odisha, India',
    latitude: 21.57811,
    longitude: 86.56676,
  },
  'ଉଦଳା': {
    name: 'Udala',
    region: 'Mayurbhanj, Odisha, India',
    latitude: 21.57811,
    longitude: 86.56676,
  },
};

export function cleanWeatherPlaceQuery(raw: string): string {
  return raw.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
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

export function wmoCodeToCondition(code: number): WeatherCondition {
  if (code === 0) return 'clear';
  if (code >= 1 && code <= 2) return 'partlyCloudy';
  if (code === 3 || code === 45 || code === 48) return 'cloudy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 95) return 'storm';
  return 'partlyCloudy';
}

interface OpenMeteoGeoResult {
  name?: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface OpenMeteoWeatherPayload {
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

async function resolveCoordinates(
  cleanQuery: string,
): Promise<{ name: string; region: string; latitude: number; longitude: number } | null> {
  const pilot = PILOT_MANDI_COORDINATES[cleanQuery.toLowerCase()];
  if (pilot) {
    return pilot;
  }

  const indiaGeoUrl = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({
    name: cleanQuery,
    count: '5',
    language: 'en',
    countryCode: 'IN',
    format: 'json',
  }).toString()}`;

  const indiaData = await fetchJsonWithTimeout<{ results?: OpenMeteoGeoResult[] }>(
    indiaGeoUrl,
  );
  const indiaResults = indiaData.results ?? [];
  const odishaFirst =
    indiaResults.find((item) => item.admin1?.toLowerCase() === 'odisha') ??
    indiaResults[0];

  if (odishaFirst) {
    const regionParts = [odishaFirst.admin1, odishaFirst.country].filter(Boolean);
    return {
      name: odishaFirst.name || cleanQuery,
      region: regionParts.join(', ') || 'India',
      latitude: odishaFirst.latitude,
      longitude: odishaFirst.longitude,
    };
  }

  const fallbackGeoUrl = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({
    name: cleanQuery,
    count: '1',
    language: 'en',
    format: 'json',
  }).toString()}`;

  const fallbackData = await fetchJsonWithTimeout<{ results?: OpenMeteoGeoResult[] }>(
    fallbackGeoUrl,
  );
  const hit = fallbackData.results?.[0];
  if (!hit) {
    return null;
  }
  const regionParts = [hit.admin1, hit.country].filter(Boolean);
  return {
    name: hit.name || cleanQuery,
    region: regionParts.join(', ') || 'India',
    latitude: hit.latitude,
    longitude: hit.longitude,
  };
}

export async function fetchWeatherForLocation(
  locationQuery: string,
  isOnline: boolean,
): Promise<LocationWeatherReport | null> {
  const cleaned = cleanWeatherPlaceQuery(locationQuery) || 'Hindol';
  const hasMockedFetch =
    typeof fetch === 'function' && 'mock' in fetch;

  if (
    !isOnline ||
    typeof fetch !== 'function' ||
    (import.meta.env.VITEST && !hasMockedFetch)
  ) {
    return null;
  }

  try {
    const resolved = await resolveCoordinates(cleaned);
    if (!resolved) {
      return null;
    }

    const weatherEndpoint = ['https://api.open-meteo.com', 'v1', 'forecast'].join('/');
    const weatherUrl = `${weatherEndpoint}?${new URLSearchParams({
      latitude: String(resolved.latitude),
      longitude: String(resolved.longitude),
      current:
        'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,rain,weather_code',
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
      past_days: '5',
      forecast_days: '6',
      timezone: 'auto',
    }).toString()}`;

    const payload = await fetchJsonWithTimeout<OpenMeteoWeatherPayload>(
      weatherUrl,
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

    if (previous.length === 0 || future.length === 0) {
      return null;
    }

    return {
      locationName: resolved.name,
      region: resolved.region,
      source: 'live',
      attribution: 'Open-Meteo',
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
  } catch {
    return null;
  }
}
