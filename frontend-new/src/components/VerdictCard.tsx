import {
  AlertTriangle,
  ArrowRightCircle,
  Clock,
  Info,
  Scale,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  CardAdviceData,
  CardReliabilityData,
  CardVerdict,
} from '../types/advisor';
import {
  diffDaysFromToday,
  formatQuintal,
  formatRupee,
  formatShortDate,
} from '../lib/format';
import { ShareButton } from './ShareButton';

interface VerdictCardProps {
  advice: CardAdviceData;
  quantity: number;
  mandiName: string;
  isMock: boolean;
  isUpdating: boolean;
  isOffline?: boolean;
  isSaved?: boolean;
  shareDisabled?: boolean;
  reliability?: CardReliabilityData | null;
  onChangeInputs: () => void;
}

const VERDICT_STYLES: Record<
  CardVerdict,
  {
    container: string;
    badge: string;
    labelKey: string;
    Icon: typeof Clock;
  }
> = {
  HOLD: {
    container: 'border-verdict-hold bg-verdict-hold-bg text-verdict-hold-text',
    badge: 'bg-verdict-hold text-white',
    labelKey: 'hold',
    Icon: Clock,
  },
  SELL_NOW: {
    container: 'border-verdict-sell bg-verdict-sell-bg text-verdict-sell-text',
    badge: 'bg-verdict-sell text-white',
    labelKey: 'sellNow',
    Icon: ArrowRightCircle,
  },
  NO_CLEAR_EDGE: {
    container:
      'border-verdict-neutral bg-verdict-neutral-bg text-verdict-neutral-text',
    badge: 'bg-verdict-neutral text-white',
    labelKey: 'noClearEdge',
    Icon: Scale,
  },
};

export function VerdictCard({
  advice,
  quantity,
  mandiName,
  isMock,
  isUpdating,
  isOffline = false,
  isSaved = false,
  shareDisabled = false,
  reliability,
  onChangeInputs,
}: VerdictCardProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith('or') ? 'or-IN' : 'en-IN';
  const style = VERDICT_STYLES[advice.verdict];
  const { Icon } = style;
  const daysUntilBest = diffDaysFromToday(advice.best_day);
  const holdDays = Math.max(1, daysUntilBest);
  const targetHorizonDays = daysUntilBest > 7 ? 14 : 7;
  const horizonMetrics = reliability?.horizons.find(
    (h) => h.days === targetHorizonDays,
  );
  const showBaselineCaution =
    horizonMetrics !== undefined &&
    horizonMetrics.model_mae >= horizonMetrics.persistence_mae;

  const renderSummary = () => {
    if (advice.verdict === 'HOLD') {
      return t('verdict.holdSummary', {
        days: holdDays,
        gainPerQuintal: formatRupee(advice.expected_gain_per_quintal),
        totalGain: formatRupee(advice.total_gain),
        quantity: formatQuintal(quantity),
      });
    }
    if (advice.verdict === 'SELL_NOW') {
      return t('verdict.sellSummary');
    }
    return t('verdict.noEdgeSummary');
  };

  return (
    <section
      aria-live="polite"
      aria-labelledby="verdict-card-heading"
      className={`rounded-xl border-2 p-2 shadow-sm transition-opacity md:p-3 ${style.container} ${
        isUpdating ? 'opacity-60' : 'opacity-100'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span
          id="verdict-card-heading"
          className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl px-2 py-0.5 text-base font-bold ${style.badge}`}
        >
          <Icon size={20} aria-hidden="true" />
          <span>{t(style.labelKey)}</span>
        </span>

        <div className="flex flex-wrap items-center gap-1">
          {isSaved && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-background-card/90 px-1 py-0.5 text-xs font-bold text-text">
              <WifiOff size={12} aria-hidden="true" />
              <span>{t('offline.savedNotLive')}</span>
            </span>
          )}
          {isUpdating && (
            <span className="text-sm font-semibold">
              {t('verdict.updating')}
            </span>
          )}
        </div>
      </div>

      {isOffline && (
        <p className="mt-1 rounded-xl bg-background-card/85 px-2 py-1 text-sm font-medium text-text">
          {t('offline.recalcDisabled')}
        </p>
      )}

      <p className="mt-2 text-lg font-bold leading-snug">{renderSummary()}</p>

      <p className="mt-1 text-base font-medium">
        {t(`verdict.reasons.${advice.reason_key}`)}
      </p>

      {showBaselineCaution && (
        <div
          role="status"
          className="mt-2 flex items-start gap-1 rounded-xl border border-verdict-neutral bg-background-card/90 p-2 text-sm font-semibold text-verdict-neutral-text"
        >
          <AlertTriangle
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <p>{t('verdict.reliabilityCaution')}</p>
        </div>
      )}

      <dl className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-background-card/80 p-2 text-text">
        <div>
          <dt className="text-xs font-medium text-text-muted">
            {t('verdict.rangeLabel')}
          </dt>
          <dd className="text-base font-bold">
            {t('verdict.rangeValue', {
              low: formatRupee(advice.range_low),
              high: formatRupee(advice.range_high),
            })}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-text-muted">
            {t('verdict.confidenceLabel')}
          </dt>
          <dd className="text-base font-bold">
            {t(`verdict.confidence.${advice.confidence}`)}
          </dd>
        </div>

        {advice.best_day && (
          <div className="col-span-2 border-t border-background-muted pt-1">
            <dt className="text-xs font-medium text-text-muted">
              {t('verdict.bestDayLabel')}
            </dt>
            <dd className="text-base font-semibold">
              {formatShortDate(advice.best_day, locale)}
            </dd>
          </div>
        )}
      </dl>

      {advice.alternative && (
        <div className="mt-2 flex items-start gap-1 rounded-xl bg-background-card/85 p-2 text-sm font-medium text-text">
          <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
          <div>
            <span className="font-bold">{t('verdict.alternativeLabel')}: </span>
            <span>{t(`verdict.alternatives.${advice.alternative}`)}</span>
          </div>
        </div>
      )}

      <p className="mt-2 text-sm text-text/90">{t('verdict.footnote')}</p>

      <div className="mt-2 flex flex-col gap-1 lg:flex-row lg:items-center">
        <button
          type="button"
          onClick={onChangeInputs}
          className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border-2 border-current bg-background-card px-2 py-1 text-base font-bold text-text transition-colors hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:shrink-0"
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          <span>{t('verdict.changeInputs')}</span>
        </button>

        <div className="flex-1">
          <ShareButton
            advice={advice}
            mandiName={mandiName}
            isMock={isMock}
            disabled={shareDisabled}
          />
        </div>
      </div>
    </section>
  );
}
