import { AlertTriangle, Award, FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ApiError } from '../api/client';
import type {
  DataSource,
  HorizonReliability,
  ReliabilityResponse,
} from '../api/types';
import { formatRupee } from '../lib/format';
import { ErrorState } from './ErrorState';

interface ReliabilityPanelProps {
  reliability: ReliabilityResponse | null;
  loading: boolean;
  error: ApiError | Error | null;
  dataSource?: DataSource;
  isOffline?: boolean;
  isSaved?: boolean;
  onRetry: () => void;
}

function formatDateWithYear(isoDate: string, locale: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatSkillValue(
  horizon: HorizonReliability,
  t: (key: string, opts?: Record<string, unknown>) => string,
): { text: string; isWorse: boolean } {
  if (horizon.persistence_mae <= 0) {
    return { text: '0%', isWorse: false };
  }
  const rawPct =
    ((horizon.persistence_mae - horizon.model_mae) /
      horizon.persistence_mae) *
    100;
  const rounded = Math.round(rawPct);

  if (rounded < 0) {
    return {
      text: t('reliability.table.skillWorse', {
        percent: `-${Math.abs(rounded)}%`,
      }),
      isWorse: true,
    };
  }
  return {
    text: rounded > 0 ? `+${rounded}%` : '0%',
    isWorse: false,
  };
}

function getCoverageStatusKey(coverage: number): string {
  if (coverage < 0.7) {
    return 'reliability.coverageStatus.tooNarrow';
  }
  if (coverage > 0.9) {
    return 'reliability.coverageStatus.tooWide';
  }
  return 'reliability.coverageStatus.onTarget';
}

export function ReliabilityPanel({
  reliability,
  loading,
  error,
  dataSource,
  isOffline = false,
  isSaved = false,
  onRetry,
}: ReliabilityPanelProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('or') ? 'or-IN' : 'en-IN';

  if (error) {
    return <ErrorState error={error} onRetry={onRetry} />;
  }

  if (loading && !reliability) {
    return (
      <div
        aria-busy="true"
        aria-label={t('reliability.loadingLabel')}
        className="animate-pulse rounded-xl border border-background-muted bg-background-card p-2 shadow-sm"
      >
        <div className="h-3 w-16 rounded-xl bg-background-muted" />
        <div className="mt-2 h-4 w-full rounded-xl bg-background-muted" />
        <div className="mt-2 h-16 w-full rounded-xl bg-background-muted" />
      </div>
    );
  }

  if (!reliability || reliability.horizons.length === 0) {
    return (
      <section className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3">
        <h2 className="text-lg font-bold text-text">
          {t('reliability.heading')}
        </h2>
        <p className="mt-1 text-base text-text-muted">
          {isOffline ? t('offline.connectOnce') : t('reliability.noData')}
        </p>
      </section>
    );
  }

  const h7 = reliability.horizons.find((h) => h.days === 7);
  const h14 = reliability.horizons.find((h) => h.days === 14);
  const columns = [h7, h14].filter(
    (h): h is HorizonReliability => h !== undefined,
  );

  const minByDays = new Map<number, number>();
  for (const h of columns) {
    minByDays.set(
      h.days,
      Math.min(h.model_mae, h.persistence_mae, h.seasonal_naive_mae),
    );
  }

  const failingHorizons = columns.filter(
    (h) => h.model_mae >= h.persistence_mae,
  );

  const renderMaeCell = (value: number, horizonDays: number) => {
    const isBest = value === minByDays.get(horizonDays);
    return (
      <td key={horizonDays} className="px-1 py-1 align-top">
        <span className="block font-bold text-text">{formatRupee(value)}</span>
        {isBest && (
          <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-verdict-hold-bg px-1 py-0.5 text-xs font-bold text-verdict-hold-text">
            <Award size={12} aria-hidden="true" />
            <span>{t('reliability.table.best')}</span>
          </span>
        )}
      </td>
    );
  };

  const methodLabel =
    reliability.method === 'rolling-origin'
      ? t('reliability.methods.rollingOrigin')
      : reliability.method;

  return (
    <section
      aria-labelledby="reliability-heading"
      className={`flex flex-col gap-2 rounded-xl border border-background-muted bg-background-card p-2 shadow-sm transition-opacity md:p-3 ${
        loading ? 'opacity-60' : 'opacity-100'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center gap-1">
          <h2 id="reliability-heading" className="text-lg font-bold text-text">
            {t('reliability.heading')}
          </h2>
          {isSaved && (
            <span className="rounded-full bg-verdict-neutral-bg px-1 py-0.5 text-xs font-bold text-verdict-neutral-text">
              {t('offline.savedNotLive')}
            </span>
          )}
        </div>
        <p className="mt-1 text-base text-text-muted">
          {t('reliability.intro')}
        </p>
      </div>

      <div className="flex flex-col gap-2 lg:grid lg:grid-cols-12 lg:items-start lg:gap-3">
        <div className="overflow-x-auto rounded-xl border border-background-muted bg-background lg:col-span-7">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-background-muted bg-background-muted/60 text-text">
                <th scope="col" className="px-1 py-1 font-bold">
                  {t('reliability.table.metric')}
                </th>
                {columns.map((h) => (
                  <th key={h.days} scope="col" className="px-1 py-1 font-bold">
                    {t(
                      h.days === 7
                        ? 'reliability.table.day7'
                        : 'reliability.table.day14',
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-background-muted">
                <th scope="row" className="px-1 py-1 font-bold text-text">
                  {t('reliability.table.model')}
                </th>
                {columns.map((h) => renderMaeCell(h.model_mae, h.days))}
              </tr>

              <tr className="border-b border-background-muted">
                <th scope="row" className="px-1 py-1 font-semibold text-text">
                  <span className="block">
                    {t('reliability.table.persistence')}
                  </span>
                  <span className="block text-xs font-normal text-text-muted">
                    {t('reliability.table.persistenceSub')}
                  </span>
                </th>
                {columns.map((h) => renderMaeCell(h.persistence_mae, h.days))}
              </tr>

              <tr className="border-b border-background-muted">
                <th scope="row" className="px-1 py-1 font-semibold text-text">
                  <span className="block">
                    {t('reliability.table.seasonalNaive')}
                  </span>
                  <span className="block text-xs font-normal text-text-muted">
                    {t('reliability.table.seasonalNaiveSub')}
                  </span>
                </th>
                {columns.map((h) =>
                  renderMaeCell(h.seasonal_naive_mae, h.days),
                )}
              </tr>

              <tr className="border-b border-background-muted">
                <th scope="row" className="px-1 py-1 font-semibold text-text">
                  {t('reliability.table.skill')}
                </th>
                {columns.map((h) => {
                  const skill = formatSkillValue(h, t);
                  return (
                    <td
                      key={h.days}
                      className={`px-1 py-1 font-bold ${
                        skill.isWorse
                          ? 'text-verdict-sell-text'
                          : 'text-verdict-hold-text'
                      }`}
                    >
                      {skill.text}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <th scope="row" className="px-1 py-1 font-semibold text-text">
                  {t('reliability.table.coverage')}
                </th>
                {columns.map((h) => (
                  <td key={h.days} className="px-1 py-1">
                    <span className="block font-bold text-text">
                      {Math.round(h.coverage_80 * 100)}%
                    </span>
                    <span className="block text-xs font-medium text-text-muted">
                      {t(getCoverageStatusKey(h.coverage_80))}
                    </span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-2 lg:col-span-5">
          {dataSource === 'mock' && (
            <div
              role="note"
              className="flex items-start gap-1 rounded-xl border border-verdict-neutral bg-verdict-neutral-bg p-2 text-sm font-bold text-verdict-neutral-text"
            >
              <FlaskConical
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <span>{t('reliability.demoNotice')}</span>
            </div>
          )}

          {failingHorizons.map((h) => (
            <div
              key={h.days}
              role="status"
              className="flex items-start gap-1 rounded-xl border-2 border-verdict-sell bg-verdict-sell-bg p-2 text-sm font-semibold text-verdict-sell-text"
            >
              <AlertTriangle
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <p>
                {t(
                  h.days === 7
                    ? 'reliability.warning7'
                    : 'reliability.warning14',
                )}
              </p>
            </div>
          ))}

          <footer className="flex flex-col gap-1 rounded-xl border border-background-muted bg-background p-2 text-sm text-text-muted">
            <p>
              {t('reliability.testPeriod', {
                start: formatDateWithYear(reliability.test_period.start, locale),
                end: formatDateWithYear(reliability.test_period.end, locale),
                method: methodLabel,
              })}
            </p>
            <p>{t('reliability.agmarknetNote')}</p>
          </footer>
        </div>
      </div>
    </section>
  );
}

export default ReliabilityPanel;
