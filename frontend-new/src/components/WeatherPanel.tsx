import {
  AlertCircle,
  Calendar,
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  History,
  MapPin,
  Search,
  Sun,
  Wind,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PRESET_WEATHER_LOCATIONS,
  cleanWeatherPlaceQuery,
  fetchWeatherForLocation,
  type DailyWeather,
  type LocationWeatherReport,
  type WeatherCondition,
} from '../lib/weather';

interface WeatherPanelProps {
  defaultLocation?: string;
  isOnline?: boolean;
}

function WeatherConditionIcon({
  condition,
  size = 20,
}: {
  condition: WeatherCondition;
  size?: number;
}) {
  switch (condition) {
    case 'clear':
      return <Sun size={size} aria-hidden="true" className="text-verdict-neutral" />;
    case 'partlyCloudy':
      return <CloudSun size={size} aria-hidden="true" className="text-primary" />;
    case 'cloudy':
      return <Cloud size={size} aria-hidden="true" className="text-text-muted" />;
    case 'rain':
    case 'storm':
      return <CloudRain size={size} aria-hidden="true" className="text-primary-dark" />;
  }
}

function formatDayLabel(
  isoDate: string,
  weekdays: string[],
  months: string[],
  fallbackLocale: string,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  const d = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;

  const weekdayName = weekdays[d.getDay()];
  const monthName = months[d.getMonth()];
  if (weekdayName && monthName) {
    return `${weekdayName}, ${d.getDate()} ${monthName}`;
  }

  return new Intl.DateTimeFormat(fallbackLocale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(d);
}

export function WeatherPanel({
  defaultLocation = 'Hindol',
  isOnline = true,
}: WeatherPanelProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('or') ? 'or-IN' : 'en-IN';
  const weekdayNames = t('weather.weekdays', {
    returnObjects: true,
  }) as unknown;
  const monthNames = t('weather.months', {
    returnObjects: true,
  }) as unknown;
  const weekdays = Array.isArray(weekdayNames)
    ? (weekdayNames as string[])
    : [];
  const months = Array.isArray(monthNames) ? (monthNames as string[]) : [];
  const todayWeekday = weekdays[new Date().getDay()] ?? '';

  const initialPlace = cleanWeatherPlaceQuery(defaultLocation) || 'Hindol';
  const [locationInput, setLocationInput] = useState(initialPlace);
  const [activeLocation, setActiveLocation] = useState(initialPlace);
  const [report, setReport] = useState<LocationWeatherReport | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetchWeatherForLocation(activeLocation, isOnline).then((next) => {
      if (!cancelled) {
        setReport(next);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeLocation, isOnline]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = locationInput.trim();
    if (!cleaned) return;
    setActiveLocation(cleaned);
  };

  const handlePickLocation = (place: string) => {
    setLocationInput(place);
    setActiveLocation(place);
  };

  const previousRainTotal = report
    ? Number(
        report.previous.reduce((sum, d) => sum + d.rainMm, 0).toFixed(1),
      )
    : 0;
  const futureRainExpected = report
    ? report.future.some((d) => d.rainMm >= 2)
    : false;
  const weatherTip =
    report && (report.current.humidity >= 75 || futureRainExpected)
      ? t('weather.tipHumid')
      : t('weather.tipDry');

  const renderDayCard = (day: DailyWeather) => (
    <article
      key={day.date}
      className="flex flex-col justify-between gap-1 rounded-xl border border-background-muted bg-background p-2 shadow-sm"
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-bold text-text">
          {formatDayLabel(day.date, weekdays, months, locale)}
        </span>
        <WeatherConditionIcon condition={day.condition} size={18} />
      </div>
      <p className="text-xs font-medium text-text-muted">
        {t(`weather.conditions.${day.condition}`)}
      </p>
      <div className="flex items-baseline justify-between gap-1 border-t border-background-muted pt-1">
        <span className="num-input text-sm font-bold text-text">
          {day.tempMax}° / {day.tempMin}°C
        </span>
        <span className="num-input text-xs font-semibold text-primary-dark">
          {day.rainMm} mm
        </span>
      </div>
    </article>
  );

  return (
    <section
      aria-labelledby="weather-heading"
      className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-2 py-2 md:px-3 md:py-3"
    >
      {/* Header + Location Input */}
      <div className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-1">
            <CloudSun
              size={22}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-primary"
            />
            <div>
              <h2 id="weather-heading" className="text-xl font-bold text-text">
                {t('weather.heading')}
              </h2>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('weather.subheading')}
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-bold ${
              report
                ? 'border-primary/30 bg-primary-soft text-primary-dark'
                : 'border-background-muted bg-background text-text-muted'
            }`}
          >
            {loading
              ? t('weather.loading')
              : report
                ? t('weather.sourceLive')
                : t('weather.unavailable')}
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="weather-location-input"
              className="mb-0.5 block text-xs font-bold text-text"
            >
              {t('weather.locationLabel')}
            </label>
            <div className="relative">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                id="weather-location-input"
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder={t('weather.locationPlaceholder')}
                className="min-h-[44px] w-full rounded-xl border border-background-muted bg-background py-1 pl-6 pr-2 text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-primary-dark bg-primary px-3 py-1 text-sm font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <MapPin size={16} aria-hidden="true" />
            <span>{t('weather.checkButton')}</span>
          </button>
        </form>

        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span className="text-xs font-semibold text-text-muted">
            {t('weather.quickPlaces')}:
          </span>
          {PRESET_WEATHER_LOCATIONS.map((place) => {
            const isSelected =
              activeLocation.trim().toLowerCase() === place.toLowerCase();
            return (
              <button
                key={place}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handlePickLocation(place)}
                className={`min-h-[36px] rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'border-primary bg-primary text-white'
                    : 'border-background-muted bg-background text-text-muted hover:text-text'
                }`}
              >
                {t(`weather.presetLabels.${place}`, { defaultValue: place })}
              </button>
            );
          })}
        </div>
      </div>

      {report === null ? (
        <section
          role="status"
          className="rounded-xl border border-background-muted bg-background-card p-3 shadow-sm"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              size={20}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-text-muted"
            />
            <div>
              <h3 className="text-base font-bold text-text">
                {t('weather.unavailable')}
              </h3>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('weather.unavailableHint', { location: activeLocation })}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs text-text-muted">
            {t('weather.attribution')}
          </p>
        </section>
      ) : (
        <>
          {/* 1. Present Weather */}
          <section
            aria-labelledby="present-weather-heading"
            className="rounded-xl border border-primary/25 bg-background-card p-2 shadow-sm md:p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-block rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary-dark">
                  {todayWeekday
                    ? `${t('weather.presentBadge')} • ${todayWeekday}`
                    : t('weather.presentBadge')}
                </span>
                <h3
                  id="present-weather-heading"
                  className="mt-1 text-lg font-bold text-text"
                >
                  {report.locationName}
                </h3>
                <p className="text-xs font-medium text-text-muted">
                  {report.region}
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-background-muted bg-background px-3 py-2">
                <WeatherConditionIcon
                  condition={report.current.condition}
                  size={30}
                />
                <div>
                  <p className="num-input text-2xl font-bold leading-none text-text">
                    {report.current.temp}°C
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-primary-dark">
                    {t(`weather.conditions.${report.current.condition}`)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-background-muted bg-background p-2">
                <p className="flex items-center gap-1 text-xs font-medium text-text-muted">
                  <Droplets size={14} aria-hidden="true" className="text-primary" />
                  <span>{t('weather.humidity')}</span>
                </p>
                <p className="num-input mt-0.5 text-base font-bold text-text">
                  {report.current.humidity}%
                </p>
              </div>
              <div className="rounded-xl border border-background-muted bg-background p-2">
                <p className="flex items-center gap-1 text-xs font-medium text-text-muted">
                  <Wind size={14} aria-hidden="true" className="text-primary" />
                  <span>{t('weather.wind')}</span>
                </p>
                <p className="num-input mt-0.5 text-base font-bold text-text">
                  {report.current.windKmh} km/h
                </p>
              </div>
              <div className="rounded-xl border border-background-muted bg-background p-2">
                <p className="flex items-center gap-1 text-xs font-medium text-text-muted">
                  <CloudRain size={14} aria-hidden="true" className="text-primary" />
                  <span>{t('weather.rainToday')}</span>
                </p>
                <p className="num-input mt-0.5 text-base font-bold text-text">
                  {report.current.rainMm} mm
                </p>
              </div>
            </div>

            <p className="mt-2 rounded-xl border border-primary/20 bg-primary-soft/50 px-2 py-1 text-xs font-semibold text-primary-dark">
              {weatherTip}
            </p>
          </section>

          {/* 2. Previous Weather (Past 5 Days) */}
          <section
            aria-labelledby="previous-weather-heading"
            className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h3
                id="previous-weather-heading"
                className="flex items-center gap-1 text-base font-bold text-text"
              >
                <History size={18} aria-hidden="true" className="text-primary" />
                <span>{t('weather.previousHeading')}</span>
              </h3>
              <span className="text-xs font-semibold text-text-muted">
                {t('weather.previousRainTotal', { mm: previousRainTotal })}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {report.previous.map(renderDayCard)}
            </div>
          </section>

          {/* 3. Next 5 Days */}
          <section
            aria-labelledby="future-weather-heading"
            className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h3
                id="future-weather-heading"
                className="flex items-center gap-1 text-base font-bold text-text"
              >
                <Calendar size={18} aria-hidden="true" className="text-primary" />
                <span>{t('weather.futureHeading')}</span>
              </h3>
              <span className="text-xs font-semibold text-text-muted">
                {t('weather.futureNote')}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {report.future.map(renderDayCard)}
            </div>
          </section>

          <p className="px-1 text-xs text-text-muted">
            {t('weather.attribution')}
          </p>
        </>
      )}
    </section>
  );
}

export default WeatherPanel;
