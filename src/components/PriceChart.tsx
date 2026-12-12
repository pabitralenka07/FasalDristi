import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ApiError } from '../api/client';
import type { ForecastResponse } from '../api/types';
import { addDaysIso, formatRupee, formatShortDate } from '../lib/format';
import type { Unit } from '../types/advisor';
import { ErrorState } from './ErrorState';

interface PriceChartProps {
  mandiName: string;
  forecast: ForecastResponse | null;
  loading: boolean;
  error: ApiError | Error | null;
  chartHeight?: number;
  unit?: Unit;
  rangeDays?: 30 | 90 | 365;
  onChangeRange?: (days: 30 | 90 | 365) => void;
  isOffline?: boolean;
  isSaved?: boolean;
  onRetry: () => void;
}

interface ChartRow {
  date: string;
  modal?: number;
  p10?: number;
  p50?: number;
  p90?: number;
  bandBase?: number;
  bandRange?: number;
}

interface ArrivalRun {
  start: string;
  end: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: ChartRow }>;
  locale: string;
  decimals: number;
}

function PriceTooltip({ active, payload, locale, decimals }: CustomTooltipProps) {
  const { t } = useTranslation();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const row = payload[0]?.payload;
  if (!row) {
    return null;
  }

  const hasHistory = row.modal !== undefined;
  const hasForecast = row.p50 !== undefined;
  const isTodayAnchor =
    hasHistory && hasForecast && row.p10 === row.p90 && row.p50 === row.modal;

  return (
    <div className="rounded-xl border border-background-muted bg-background-card p-2 text-base shadow-md">
      <p className="font-bold text-text">{formatShortDate(row.date, locale)}</p>
      {hasHistory && (
        <p className="mt-0.5 font-semibold text-primary-dark">
          {t('prices.tooltip.historyPrice')}: {formatRupee(row.modal!, decimals)}
        </p>
      )}
      {hasForecast && !isTodayAnchor && (
        <div className="mt-0.5">
          <p className="font-semibold text-primary">
            {t('prices.tooltip.medianForecast')}: {formatRupee(row.p50!, decimals)}
          </p>
          {row.p10 !== undefined && row.p90 !== undefined && (
            <p className="text-sm text-text-muted">
              {t('prices.tooltip.range', {
                low: formatRupee(row.p10, decimals),
                high: formatRupee(row.p90, decimals),
              })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function PriceChart({
  mandiName,
  forecast,
  loading,
  error,
  chartHeight = 280,
  unit = 'qtl',
  rangeDays,
  onChangeRange,
  isOffline = false,
  isSaved = false,
  onRetry,
}: PriceChartProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('or') ? 'or-IN' : 'en-IN';
  const decimals = unit === 'kg' ? 2 : 0;

  const chartModel = useMemo(() => {
    if (!forecast || forecast.history.length < 14 || forecast.forecast.length < 7) {
      return null;
    }

    const byDate = new Map<string, ChartRow>();

    for (const point of forecast.history) {
      byDate.set(point.date, {
        date: point.date,
        modal: point.modal,
      });
    }

    for (const point of forecast.forecast) {
      const existing = byDate.get(point.date);
      byDate.set(point.date, {
        ...existing,
        date: point.date,
        p10: point.p10,
        p50: point.p50,
        p90: point.p90,
        bandBase: point.p10,
        bandRange: Math.max(0, point.p90 - point.p10),
      });
    }

    const lastHistory = forecast.history[forecast.history.length - 1];
    const todayDate = lastHistory?.date ?? forecast.forecast[0]?.date ?? '';

    if (lastHistory) {
      const anchor = byDate.get(lastHistory.date);
      if (anchor && anchor.p50 === undefined) {
        byDate.set(lastHistory.date, {
          ...anchor,
          p10: lastHistory.modal,
          p50: lastHistory.modal,
          p90: lastHistory.modal,
          bandBase: lastHistory.modal,
          bandRange: 0,
        });
      }
    }

    const rows = Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    let minVal = Number.POSITIVE_INFINITY;
    let maxVal = Number.NEGATIVE_INFINITY;
    for (const r of rows) {
      for (const v of [r.modal, r.p10, r.p90]) {
        if (v !== undefined) {
          if (v < minVal) minVal = v;
          if (v > maxVal) maxVal = v;
        }
      }
    }

    const yMin = Number.isFinite(minVal) ? Math.floor(minVal * 0.95) : 0;
    const yMax = Number.isFinite(maxVal) ? Math.ceil(maxVal * 1.05) : 1500;

    const tickIndices = new Set<number>([
      0,
      Math.floor((rows.length - 1) * 0.25),
      Math.floor((rows.length - 1) * 0.5),
      Math.floor((rows.length - 1) * 0.75),
      rows.length - 1,
    ]);
    const xTicks = Array.from(tickIndices)
      .sort((a, b) => a - b)
      .map((idx) => rows[idx]?.date)
      .filter((d): d is string => Boolean(d));

    const arrivalRuns: ArrivalRun[] = [];
    if (forecast.arrivals && forecast.arrivals.length > 0) {
      const sortedTonnes = forecast.arrivals
        .map((a) => a.tonnes)
        .sort((a, b) => a - b);
      const p80Index = Math.floor(0.8 * (sortedTonnes.length - 1));
      const p80Threshold = sortedTonnes[p80Index] ?? Number.POSITIVE_INFINITY;
      const highDates = new Set(
        forecast.arrivals
          .filter((a) => a.tonnes > p80Threshold)
          .map((a) => a.date),
      );

      let currentStart: string | null = null;
      let currentEnd: string | null = null;

      for (const r of rows) {
        if (highDates.has(r.date)) {
          if (!currentStart) {
            currentStart = r.date;
          }
          currentEnd = r.date;
        } else if (currentStart && currentEnd) {
          arrivalRuns.push({ start: currentStart, end: currentEnd });
          currentStart = null;
          currentEnd = null;
        }
      }
      if (currentStart && currentEnd) {
        arrivalRuns.push({ start: currentStart, end: currentEnd });
      }
    }

    const forecastMap = new Map(forecast.forecast.map((f) => [f.date, f]));
    const day7Point = todayDate
      ? forecastMap.get(addDaysIso(todayDate, 7))
      : undefined;
    const day14Point = todayDate
      ? forecastMap.get(addDaysIso(todayDate, 14))
      : undefined;

    return {
      rows,
      todayDate,
      todayPrice: lastHistory?.modal ?? 0,
      yMin,
      yMax,
      xTicks,
      arrivalRuns,
      day7Point,
      day14Point,
    };
  }, [forecast]);

  if (error) {
    return <ErrorState error={error} onRetry={onRetry} />;
  }

  if (loading && !forecast) {
    return (
      <div
        aria-busy="true"
        aria-label={t('prices.loadingLabel')}
        className="animate-pulse rounded-xl border border-background-muted bg-background-card p-2 shadow-sm"
      >
        <div className="h-3 w-16 rounded-xl bg-background-muted" />
        <div className="mt-2 h-[280px] w-full rounded-xl bg-background-muted" />
        <div className="mt-2 h-4 w-full rounded-xl bg-background-muted" />
      </div>
    );
  }

  if (!chartModel) {
    return (
      <section className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3">
        <h2 className="text-lg font-bold text-text">{t('prices.heading')}</h2>
        <p className="mt-1 text-base text-text-muted">
          {isOffline ? t('offline.connectOnce') : t('prices.insufficientData')}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="prices-chart-heading"
      className={`rounded-xl border border-background-muted bg-background-card p-2 shadow-sm transition-opacity md:p-3 ${
        loading ? 'opacity-60' : 'opacity-100'
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <div className="flex flex-wrap items-center gap-1">
          <h2 id="prices-chart-heading" className="text-lg font-bold text-text">
            {t('prices.heading')}
          </h2>
          {isSaved && (
            <span className="rounded-full bg-verdict-neutral-bg px-1 py-0.5 text-xs font-bold text-verdict-neutral-text">
              {t('offline.savedNotLive')}
            </span>
          )}
        </div>
        <span className="text-sm font-medium text-text-muted">
          {t('prices.mandiSubheading', { mandi: mandiName })}
        </span>
      </div>

      {rangeDays !== undefined && onChangeRange && (
        <div className="mt-2 flex flex-wrap gap-1">
          {([30, 90, 365] as const).map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={rangeDays === days}
              onClick={() => onChangeRange(days)}
              className={`min-h-[40px] rounded-xl border px-2 py-0.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                rangeDays === days
                  ? 'border-primary bg-primary text-white'
                  : 'border-background-muted bg-background text-text hover:bg-background-muted'
              }`}
            >
              {days === 30 ? t('prices.range1m') : days === 90 ? t('prices.range3m') : t('prices.range1y')}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-3">
        <div className="rounded-xl border border-background-muted bg-background p-2">
          <p className="text-xs font-semibold text-text-muted">
            {t('prices.kpiToday')}
          </p>
          <p className="mt-0.5 text-lg font-bold text-text">
            {formatRupee(chartModel.todayPrice, decimals)}
          </p>
        </div>

        {chartModel.day7Point && (
          <div className="rounded-xl border border-background-muted bg-background p-2">
            <p className="text-xs font-semibold text-text-muted">
              {t('prices.kpiDay7')}
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-1">
              <span className="text-lg font-bold text-text">
                {formatRupee(chartModel.day7Point.p50, decimals)}
              </span>
              {chartModel.todayPrice > 0 && (
                <span
                  className={`rounded-full px-1 py-0.5 text-xs font-bold ${
                    chartModel.day7Point.p50 >= chartModel.todayPrice
                      ? 'bg-verdict-hold-bg text-verdict-hold-text'
                      : 'bg-verdict-sell-bg text-verdict-sell-text'
                  }`}
                >
                  {chartModel.day7Point.p50 >= chartModel.todayPrice ? '+' : ''}
                  {Math.round(
                    ((chartModel.day7Point.p50 - chartModel.todayPrice) /
                      chartModel.todayPrice) *
                      100,
                  )}
                  %
                </span>
              )}
            </div>
          </div>
        )}

        {chartModel.day14Point && (
          <div className="rounded-xl border border-background-muted bg-background p-2">
            <p className="text-xs font-semibold text-text-muted">
              {t('prices.kpiDay14')}
            </p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-1">
              <span className="text-lg font-bold text-text">
                {formatRupee(chartModel.day14Point.p50, decimals)}
              </span>
              {chartModel.todayPrice > 0 && (
                <span
                  className={`rounded-full px-1 py-0.5 text-xs font-bold ${
                    chartModel.day14Point.p50 >= chartModel.todayPrice
                      ? 'bg-verdict-hold-bg text-verdict-hold-text'
                      : 'bg-verdict-sell-bg text-verdict-sell-text'
                  }`}
                >
                  {chartModel.day14Point.p50 >= chartModel.todayPrice ? '+' : ''}
                  {Math.round(
                    ((chartModel.day14Point.p50 - chartModel.todayPrice) /
                      chartModel.todayPrice) *
                      100,
                  )}
                  %
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Legend (not relying on color alone: solid vs dashed vs shaded) */}
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-text-muted">
        <span className="inline-flex items-center gap-0.5">
          <span
            aria-hidden="true"
            className="inline-block w-3 border-t-2 border-primary"
          />
          <span>{t('prices.legend.history')}</span>
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span
            aria-hidden="true"
            className="inline-block w-3 border-t-2 border-dashed border-primary-light"
          />
          <span>{t('prices.legend.forecast')}</span>
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span
            aria-hidden="true"
            className="inline-block h-1 w-3 rounded bg-primary-light/35"
          />
          <span>{t('prices.legend.band')}</span>
        </span>
      </div>

      <div
        role="img"
        aria-label={t('prices.chartAriaLabel', {
          mandi: mandiName,
          todayPrice: formatRupee(chartModel.todayPrice, decimals),
        })}
        style={{ height: `${chartHeight}px` }}
        className="mt-2 w-full"
      >
        <ResponsiveContainer width="100%" height={chartHeight} minWidth={0}>
          <ComposedChart
            data={chartModel.rows}
            margin={{ top: 24, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid stroke="#D8CCB6" strokeDasharray="3 3" />

            {chartModel.arrivalRuns.map((run, idx) => (
              <ReferenceArea
                key={`${run.start}-${run.end}`}
                x1={run.start}
                x2={run.end}
                fill="#B45309"
                fillOpacity={0.1}
                ifOverflow="extendDomain"
                label={
                  idx === 0
                    ? {
                        value: t('prices.highArrivals'),
                        position: 'insideTopLeft',
                        fill: '#78350F',
                        fontSize: 12,
                      }
                    : undefined
                }
              />
            ))}

            <XAxis
              dataKey="date"
              ticks={chartModel.xTicks}
              tickFormatter={(value) => formatShortDate(String(value), locale)}
              tick={{ fontSize: 12, fill: '#46594B' }}
              stroke="#46594B"
            />

            <YAxis
              domain={[chartModel.yMin, chartModel.yMax]}
              tickFormatter={(value) => formatRupee(Number(value), decimals)}
              tick={{ fontSize: 12, fill: '#46594B' }}
              stroke="#46594B"
              width={60}
            />

            <Tooltip content={<PriceTooltip locale={locale} decimals={decimals} />} />

            {chartModel.todayDate && (
              <ReferenceLine
                x={chartModel.todayDate}
                stroke="#143D22"
                strokeDasharray="3 3"
                label={{
                  value: t('prices.today'),
                  position: 'top',
                  fill: '#18291E',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              />
            )}

            <Area
              type="monotone"
              dataKey="bandBase"
              stackId="band"
              stroke="none"
              fill="transparent"
              fillOpacity={0}
              activeDot={false}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="bandRange"
              stackId="band"
              stroke="none"
              fill="#2E7D47"
              fillOpacity={0.22}
              activeDot={false}
              isAnimationActive={false}
            />

            <Line
              type="monotone"
              dataKey="modal"
              stroke="#143D22"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="p50"
              stroke="#2E7D47"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2 text-sm text-text-muted">{t('prices.caption')}</p>

      {(chartModel.day7Point || chartModel.day14Point) && (
        <div className="mt-2 flex flex-col gap-1 rounded-xl bg-background p-2 text-base font-medium text-text">
          {chartModel.day7Point && (
            <p>
              {t('prices.summaryDay7', {
                median: formatRupee(chartModel.day7Point.p50, decimals),
                low: formatRupee(chartModel.day7Point.p10, decimals),
                high: formatRupee(chartModel.day7Point.p90, decimals),
              })}
            </p>
          )}
          {chartModel.day14Point && (
            <p>
              {t('prices.summaryDay14', {
                median: formatRupee(chartModel.day14Point.p50, decimals),
                low: formatRupee(chartModel.day14Point.p10, decimals),
                high: formatRupee(chartModel.day14Point.p90, decimals),
              })}
            </p>
          )}
        </div>
      )}

      <details className="mt-2 rounded-xl border border-background-muted bg-background">
        <summary className="flex min-h-[48px] cursor-pointer items-center px-2 py-1 text-base font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          {t('prices.viewTable')}
        </summary>
        <div className="overflow-x-auto border-t border-background-muted p-1">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-background-muted text-text-muted">
                <th scope="col" className="px-1 py-1 font-semibold">
                  {t('prices.table.date')}
                </th>
                <th scope="col" className="px-1 py-1 font-semibold">
                  {t('prices.table.price')}
                </th>
                <th scope="col" className="px-1 py-1 font-semibold">
                  {t('prices.table.p10')}
                </th>
                <th scope="col" className="px-1 py-1 font-semibold">
                  {t('prices.table.p50')}
                </th>
                <th scope="col" className="px-1 py-1 font-semibold">
                  {t('prices.table.p90')}
                </th>
              </tr>
            </thead>
            <tbody>
              {chartModel.rows.map((row) => (
                <tr
                  key={row.date}
                  className="border-b border-background-muted/60 last:border-b-0"
                >
                  <td className="px-1 py-1 font-medium text-text">
                    {formatShortDate(row.date, locale)}
                  </td>
                  <td className="px-1 py-1">
                    {row.modal !== undefined ? formatRupee(row.modal, decimals) : '—'}
                  </td>
                  <td className="px-1 py-1">
                    {row.p10 !== undefined ? formatRupee(row.p10, decimals) : '—'}
                  </td>
                  <td className="px-1 py-1">
                    {row.p50 !== undefined ? formatRupee(row.p50, decimals) : '—'}
                  </td>
                  <td className="px-1 py-1">
                    {row.p90 !== undefined ? formatRupee(row.p90, decimals) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export default PriceChart;
