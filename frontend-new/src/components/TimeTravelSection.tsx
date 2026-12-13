import { formatTemplate, type TranslationPack } from '../lib/advisorI18n';
import { formatPerUnitRupees } from '../lib/units';
import type { ActualResponse, AdviseResponse, Unit } from '../types/advisor';

interface TimeTravelSectionProps {
  pack: TranslationPack;
  unit: Unit;
  pastDateInput: string;
  minDate: string | null;
  maxDate: string | null;
  activeAsOf: string | null;
  canTestPastDate: boolean;
  canReveal: boolean;
  isRevealing: boolean;
  adviceSnapshot: AdviseResponse | null;
  actualData: ActualResponse | null;
  actualError: string | null;
  onChangePastDate: (date: string) => void;
  onTestPastDate: () => void;
  onRevealActual: () => void;
}

export function TimeTravelSection({
  pack,
  unit,
  pastDateInput,
  minDate,
  maxDate,
  activeAsOf,
  canTestPastDate,
  canReveal,
  isRevealing,
  adviceSnapshot,
  actualData,
  actualError,
  onChangePastDate,
  onTestPastDate,
  onRevealActual,
}: TimeTravelSectionProps) {
  const pickerDisabled = !minDate || !maxDate || maxDate < minDate;
  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const horizons = [
    { days: 7 as const, point: actualData?.day_7 ?? null },
    { days: 14 as const, point: actualData?.day_14 ?? null },
  ];

  return (
    <section
      className="board-section timetravel-section"
      id="time-travel-section"
      aria-labelledby="timetravel-heading"
    >
      <div className="section-header-row">
        <div>
          <h2 id="timetravel-heading" className="section-title">
            {pack.timeTravelTitle}
          </h2>
          <p className="panel-note">{pack.timeTravelDesc}</p>
        </div>
      </div>

      <div className="timetravel-controls">
        <div className="field-group timetravel-date-field">
          <label className="field-label" htmlFor="past-date-input">
            {pack.pastDateLabel}
          </label>
          <input
            id="past-date-input"
            className="field-input num-input"
            type="date"
            value={pastDateInput}
            min={minDate ?? undefined}
            max={maxDate ?? undefined}
            disabled={pickerDisabled}
            onChange={(e) => onChangePastDate(e.target.value)}
          />
          {pickerDisabled && (
            <p className="field-hint" role="status">
              {pack.pastPickerMissingDates}
            </p>
          )}
        </div>

        <div className="timetravel-btn-group">
          <button
            type="button"
            className="secondary-btn"
            onClick={onTestPastDate}
            disabled={pickerDisabled || !pastDateInput || !canTestPastDate}
          >
            {pack.testPastDateBtn}
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={onRevealActual}
            disabled={!canReveal || isRevealing}
          >
            {pack.revealActualBtn}
          </button>
        </div>
      </div>

      {!canReveal && !isRevealing && !actualError && !actualData && (
        <p className="field-hint">{pack.revealNeedPastAdvice}</p>
      )}

      {isRevealing && (
        <div className="actual-outcome-box" role="status" aria-live="polite">
          <p className="actual-outcome-text">
            {formatTemplate(pack.revealLoading, { date: activeAsOf ?? '' })}
          </p>
        </div>
      )}

      {!isRevealing && actualError && (
        <div className="actual-outcome-box is-error" role="alert">
          <p className="actual-outcome-text">{actualError}</p>
        </div>
      )}

      {!isRevealing && !actualError && actualData && adviceSnapshot && (
        <div
          className={
            prefersReduced
              ? 'actual-outcome-box'
              : 'actual-outcome-box is-animated'
          }
          aria-live="polite"
        >
          <div className="actual-outcome-header">
            <h3 className="section-subhead">{pack.actualOutcomeHeading}</h3>
            {(actualData.is_sample || adviceSnapshot.is_sample) && (
              <span className="sample-badge">
                SAMPLE · {pack.sampleExampleNote}
              </span>
            )}
          </div>

          <p className="actual-outcome-baseline">
            <span>
              {formatTemplate(pack.actualAsOfLatestLabel, {
                date: adviceSnapshot.data_date ?? actualData.as_of,
              })}
              :{' '}
            </span>
            <strong>
              {adviceSnapshot.latest_price !== null
                ? `${formatPerUnitRupees(adviceSnapshot.latest_price, unit)} ${pack.perUnitByUnit[unit]}`
                : '—'}
            </strong>
          </p>

          <div className="actual-outcome-grid">
            {horizons.map(({ days, point }) => {
              if (!point) return null;
              const rangeItem = adviceSnapshot.ranges.find((r) => r.days === days);
              const actualPrice = point.modal_price;
              const hasPrice =
                actualPrice !== null && Number.isFinite(actualPrice);

              let rangeStatus = '';
              let statusClass = '';
              if (hasPrice) {
                if (rangeItem) {
                  const inside =
                    actualPrice >= rangeItem.low &&
                    actualPrice <= rangeItem.high;
                  rangeStatus = inside
                    ? pack.actualInsideRange
                    : pack.actualOutsideRange;
                  statusClass = inside ? ' is-inside' : ' is-outside';
                } else {
                  rangeStatus = pack.actualRangeUnavailable;
                }
              }

              return (
                <div key={days} className="actual-day-card">
                  <p className="actual-day-title">
                    {formatTemplate(pack.actualDayLabel, {
                      days,
                      date: point.date,
                    })}
                  </p>
                  <p className="actual-day-price">
                    <span>{pack.actualRecordedPriceLabel}: </span>
                    <strong>
                      {hasPrice
                        ? `${formatPerUnitRupees(actualPrice, unit)} ${pack.perUnitByUnit[unit]}`
                        : pack.actualNoPriceRecorded}
                    </strong>
                  </p>
                  <p className="actual-day-range">
                    <span>
                      {formatTemplate(pack.actualRangeLabel, { days })}:{' '}
                    </span>
                    <strong>
                      {rangeItem
                        ? `${formatPerUnitRupees(rangeItem.low, unit)} – ${formatPerUnitRupees(rangeItem.high, unit)} ${pack.perUnitByUnit[unit]}`
                        : pack.actualRangeUnavailable}
                    </strong>
                  </p>
                  {rangeStatus && (
                    <p className={`actual-range-status${statusClass}`}>
                      {rangeStatus}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
