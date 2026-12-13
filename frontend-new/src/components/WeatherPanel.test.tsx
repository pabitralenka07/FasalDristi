import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { WeatherPanel } from './WeatherPanel';

function buildDateOffset(days: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildMockForecastPayload() {
  const times = Array.from({ length: 11 }, (_, idx) => buildDateOffset(idx - 5));
  return {
    current: {
      time: `${times[5]}T09:00`,
      temperature_2m: 26.4,
      apparent_temperature: 27.1,
      relative_humidity_2m: 62,
      wind_speed_10m: 9.2,
      rain: 0,
      weather_code: 1,
    },
    daily: {
      time: times,
      weather_code: times.map(() => 1),
      temperature_2m_max: times.map(() => 29),
      temperature_2m_min: times.map(() => 17),
      precipitation_sum: times.map(() => 0),
      precipitation_probability_max: times.map(() => 10),
    },
  };
}

describe('WeatherPanel', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows Weather unavailable instead of invented data when live weather cannot be fetched, without any price/advice banner', async () => {
    render(<WeatherPanel defaultLocation="Hindol (Dhenkanal)" isOnline={false} />);

    expect(
      await screen.findByRole('heading', { name: 'Weather unavailable' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Open-Meteo \(open-meteo\.com\)/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/does not change SELL or HOLD price advice/i),
    ).not.toBeInTheDocument();
  });

  it('resolves Hindol (Dhenkanal) and Udala using fixed Odisha coordinates without falling back to Spain', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('api.open-meteo.com/v1/forecast')) {
        return new Response(JSON.stringify(buildMockForecastPayload()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    });

    render(<WeatherPanel defaultLocation="Hindol (Dhenkanal)" isOnline={true} />);

    expect(
      await screen.findByRole('heading', { name: 'Hindol' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Dhenkanal, Odisha, India')).toBeInTheDocument();
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('latitude=20.60777');
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('longitude=85.19855');

    fireEvent.click(screen.getByRole('button', { name: 'Udala' }));
    expect(
      await screen.findByRole('heading', { name: 'Udala' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Mayurbhanj, Odisha, India')).toBeInTheDocument();
    const lastCallUrl = String(fetchSpy.mock.calls[fetchSpy.mock.calls.length - 1]?.[0]);
    expect(lastCallUrl).toContain('latitude=21.57811');
    expect(lastCallUrl).toContain('longitude=86.56676');
  });

  it('updates requested location when searching while remaining offline-safe', async () => {
    render(<WeatherPanel defaultLocation="Hindol" isOnline={false} />);

    const input = screen.getByLabelText(/Enter town, block or district/i);
    fireEvent.change(input, { target: { value: 'Cuttack' } });
    fireEvent.click(screen.getByRole('button', { name: /Check weather/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Live weather could not be loaded for Cuttack/i),
      ).toBeInTheDocument();
    });
  });

  it('shows Odia unavailable message and Open-Meteo attribution without the removed banner', async () => {
    await i18n.changeLanguage('or');
    render(<WeatherPanel defaultLocation="ହିନ୍ଦୋଳ (ଢେଙ୍କାନାଳ)" isOnline={false} />);

    expect(
      await screen.findByRole('heading', {
        name: 'ପାଣିପାଗ ତଥ୍ୟ ଉପଲବ୍ଧ ନାହିଁ',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Open-Meteo \(open-meteo\.com\)/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/SELL.*HOLD/i),
    ).not.toBeInTheDocument();
  });
});
