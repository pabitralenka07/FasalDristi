import { useEffect, useRef, type RefObject } from 'react';
import type {
  AdviseRequest,
  AdviseResponse,
  Decision,
  Unit,
} from '../types/advisor';
import {
  formatRupees,
  formatTemplate,
  type TranslationPack,
} from '../lib/advisorI18n';
import {
  formatPerUnitNumber,
  formatPerUnitRupees,
  formatQuantityDisplay,
} from '../lib/units';

interface ResultSlipProps {
  advice: AdviseResponse;
  request: AdviseRequest;
  unit: Unit;
  isStale: boolean;
  pack: TranslationPack;
  animateSlip: boolean;
  animationKey: number;
  slipRef: RefObject<HTMLElement>;
  onUpdateAdvice?: () => void;
}

function StampIcon({ decision }: { decision: Decision }) {
  if (decision === 'SELL') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 12h14M13 6l6 6-6 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (decision === 'HOLD') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 3l8 4v6c0 4.5-3.4 7.7-8 9-4.6-1.3-8-4.5-8-9V7l8-4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M9 12l2 2 4-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <path
        d="M12 8v5M12 16.5h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ResultSlip({
  advice,
  request,
  unit,
  isStale,
  pack,
  animateSlip,
  animationKey,
  slipRef,
  onUpdateAdvice,
}: ResultSlipProps) {
  const stampRef = useRef<HTMLDivElement | null>(null);
  const priceNumRef = useRef<HTMLSpanElement | null>(null);
  const finalPriceQtl =
    advice.latest_price !== null && Number.isFinite(advice.latest_price)
      ? Math.round(advice.latest_price)
      : null;
  const finalFormatted =
    finalPriceQtl !== null ? formatPerUnitNumber(finalPriceQtl, unit, true) : '—';

  useEffect(() => {
    const slipEl = slipRef.current;
    const stampEl = stampRef.current;
    const priceEl = priceNumRef.current;

    if (priceEl) {
      priceEl.textContent = finalFormatted;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!animateSlip || prefersReduced) {
      if (slipEl) slipEl.style.transform = '';
      if (stampEl) stampEl.style.transform = '';
      return;
    }

    let slipAnim: Animation | null = null;
    let stampAnim: Animation | null = null;
    let rafId = 0;

    try {
      if (slipEl && typeof slipEl.animate === 'function') {
        slipAnim = slipEl.animate(
          [
            { transform: 'translateY(-18px)', opacity: 0.7 },
            { transform: 'translateY(0)', opacity: 1 },
          ],
          { duration: 420, easing: 'ease-out' },
        );
      }

      if (stampEl && typeof stampEl.animate === 'function') {
        stampAnim = stampEl.animate(
          [
            { transform: 'scale(1.28) rotate(-6deg)' },
            { transform: 'scale(1) rotate(-2.5deg)' },
          ],
          { duration: 220, delay: 180, easing: 'ease-out' },
        );
      }

      if (finalPriceQtl !== null) {
        const startVal = Math.max(0, Math.round(finalPriceQtl * 0.72));
        if (priceEl && startVal !== finalPriceQtl) {
          const startTime = performance.now();
          const duration = 480;
          const tick = (now: number) => {
            const progress = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = startVal + (finalPriceQtl - startVal) * eased;
            if (priceNumRef.current) {
              priceNumRef.current.textContent = formatPerUnitNumber(
                current,
                unit,
                true,
              );
            }
            if (progress < 1) {
              rafId = window.requestAnimationFrame(tick);
            } else if (priceNumRef.current) {
              priceNumRef.current.textContent = finalFormatted;
            }
          };
          rafId = window.requestAnimationFrame(tick);
        }
      }
    } catch {
      if (priceEl) priceEl.textContent = finalFormatted;
    }

    return () => {
      slipAnim?.cancel();
      stampAnim?.cancel();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (priceEl) priceEl.textContent = finalFormatted;
    };
  }, [finalPriceQtl, finalFormatted, unit, animateSlip, animationKey, slipRef]);

  const storageLabel =
    request.storage === 'none'
      ? pack.storageNone
      : request.storage === 'home'
        ? pack.storageHome
        : pack.storageCold;

  const mandiDisplay = pack.mandiNames[request.mandi] || request.mandi;

  const actionHeadline = formatTemplate(pack.actionHeadlines[advice.decision], {
    days: advice.days || 14,
  });

  const latestPriceHeading = formatTemplate(pack.latestPriceRowLabel, {
    date: advice.data_date ?? '—',
  });

  const holdLabel =
    advice.days > 0
      ? formatTemplate(pack.holdLowDaysLabel, { days: advice.days })
      : pack.holdLowLabel;

  let diffSentence = '';
  let diffToneClass = '';
  if (advice.sell_now_total !== null && advice.hold_total_low === null) {
    if (request.storage === 'none') {
      diffSentence = formatTemplate(pack.diffNoStorage, {
        sell: formatRupees(advice.sell_now_total),
      });
    }
  } else if (advice.sell_now_total !== null && advice.hold_total_low !== null) {
    const diff = Math.round(advice.hold_total_low - advice.sell_now_total);
    if (diff > 0) {
      diffToneClass = ' is-positive';
      diffSentence = formatTemplate(pack.diffMoreHold, {
        days: advice.days || 14,
        diff: formatRupees(diff),
      });
    } else if (diff < 0) {
      diffToneClass = ' is-negative';
      diffSentence = formatTemplate(pack.diffMoreSell, {
        diff: formatRupees(Math.abs(diff)),
      });
    } else {
      diffSentence = pack.diffSame;
    }
  }

  const allPrices = [
    advice.latest_price,
    ...advice.ranges.flatMap((row) => [row.low, row.high]),
  ].filter((val): val is number => typeof val === 'number' && Number.isFinite(val));
  const rawMin = allPrices.length > 0 ? Math.min(...allPrices) : 0;
  const rawMax = allPrices.length > 0 ? Math.max(...allPrices) : 100;
  const span = Math.max(40, rawMax - rawMin);
  const scaleMin = rawMin - span * 0.08;
  const scaleMax = rawMax + span * 0.08;
  const scaleSpan = scaleMax - scaleMin || 1;
  const toPct = (val: number) =>
    Math.min(98, Math.max(2, ((val - scaleMin) / scaleSpan) * 100));

  const latestPct =
    advice.latest_price !== null && Number.isFinite(advice.latest_price)
      ? toPct(advice.latest_price)
      : null;

  return (
    <section
      ref={slipRef}
      className="parchi-slip"
      id="result-slip"
      aria-labelledby="slip-heading"
      tabIndex={-1}
    >
      <div className="parchi-perforation" aria-hidden="true" />

      {isStale &&
        (onUpdateAdvice ? (
          <button
            type="button"
            className="slip-stale-banner"
            onClick={onUpdateAdvice}
          >
            <span>{pack.slipStaleNotice}</span>
            <span aria-hidden="true">→</span>
          </button>
        ) : (
          <div className="slip-stale-banner" role="status">
            {pack.slipStaleNotice}
          </div>
        ))}

      <div className="parchi-body">
        <div className="parchi-top-meta">
          <h2 id="slip-heading" className="slip-kicker">
            {pack.slipHeading}
          </h2>
          {advice.is_sample && (
            <span className="sample-badge">
              SAMPLE · example only, not real output
            </span>
          )}
        </div>

        <div className="slip-details-list">
          <div className="leader-row">
            <span className="leader-label">{pack.mandiLabel}</span>
            <span className="leader-dots" aria-hidden="true" />
            <span className="leader-value">{mandiDisplay}</span>
          </div>
          <div className="leader-row">
            <span className="leader-label">{pack.slipQuantityLabel}</span>
            <span className="leader-dots" aria-hidden="true" />
            <span className="leader-value">
              {formatQuantityDisplay(request.quantity_qtl, unit)}{' '}
              {pack.unitPlural[unit]}
            </span>
          </div>
          <div className="leader-row">
            <span className="leader-label">{pack.storageLabel}</span>
            <span className="leader-dots" aria-hidden="true" />
            <span className="leader-value">{storageLabel}</span>
          </div>
        </div>

        <div className="stamp-stage">
          <div
            ref={stampRef}
            className="decision-stamp"
            data-decision={advice.decision}
          >
            <span className="stamp-icon" aria-hidden="true">
              <StampIcon decision={advice.decision} />
            </span>
            <span className="stamp-word">
              {pack.decisionWords[advice.decision]}
            </span>
          </div>
          <p className="stamp-action-headline">{actionHeadline}</p>
          <p className="decision-reason">{advice.reason}</p>
        </div>

        <div className="price-hero-row">
          <span className="metric-label">{latestPriceHeading}</span>
          <div className="today-price-value">
            {finalPriceQtl !== null && <span className="currency-prefix">₹</span>}
            <span ref={priceNumRef}>{finalFormatted}</span>
            {finalPriceQtl !== null && (
              <span className="price-unit"> {pack.perUnitByUnit[unit]}</span>
            )}
          </div>
        </div>

        <div className="comparison-strip" aria-labelledby="comparison-heading">
          <h3 id="comparison-heading" className="section-subhead">
            {pack.comparisonHeading}
          </h3>
          <div className="comparison-leaders">
            <div className="leader-row">
              <span className="leader-label">{pack.sellNowLabel}</span>
              <span className="leader-dots" aria-hidden="true" />
              <span className="leader-value">
                {formatRupees(advice.sell_now_total)}
              </span>
            </div>
            <div className="leader-row">
              <span className="leader-label">{holdLabel}</span>
              <span className="leader-dots" aria-hidden="true" />
              <span className="leader-value">
                {formatRupees(advice.hold_total_low)}
              </span>
            </div>
            {advice.break_even_pct !== null && (
              <div className="leader-row">
                <span className="leader-label">{pack.breakEvenLabel}</span>
                <span className="leader-dots" aria-hidden="true" />
                <span className="leader-value">{advice.break_even_pct}%</span>
              </div>
            )}
            {advice.beat_cost_pct !== null && (
              <div className="leader-row">
                <span className="leader-label">{pack.beatCostLabel}</span>
                <span className="leader-dots" aria-hidden="true" />
                <span className="leader-value">{advice.beat_cost_pct}%</span>
              </div>
            )}
          </div>
          {diffSentence && (
            <p className={`difference-sentence${diffToneClass}`}>{diffSentence}</p>
          )}
        </div>

        {advice.ranges.length > 0 && (
          <div
            className="forecast-ranges-wrap"
            aria-labelledby="price-ranges-heading"
          >
            <div className="range-bars-head">
              <h3 id="price-ranges-heading" className="section-subhead">
                {pack.priceRangeHeadingByUnit[unit]}
              </h3>
              {advice.latest_price !== null && (
                <span className="latest-marker-key">
                  <span className="latest-key-tick" aria-hidden="true" />
                  <span>
                    {formatTemplate(pack.latestMarkerLegend, {
                      price: formatPerUnitRupees(advice.latest_price, unit),
                    })}
                  </span>
                </span>
              )}
            </div>

            <div className="range-bar-list">
              {advice.ranges.map((row) => {
                const lowPct = toPct(row.low);
                const highPct = toPct(row.high);
                const midPct = toPct(row.mid);
                return (
                  <div className="range-bar-item" key={row.days}>
                    <div className="range-bar-top">
                      <span className="range-horizon-name">
                        {formatTemplate(pack.horizonDays, { days: row.days })}
                      </span>
                      <span className="range-mid-readout">
                        {pack.midCol}: {formatPerUnitRupees(row.mid, unit)}
                      </span>
                    </div>
                    <div className="range-track" aria-hidden="true">
                      <div
                        className="range-span"
                        style={{
                          left: `${lowPct}%`,
                          width: `${Math.max(4, highPct - lowPct)}%`,
                        }}
                      />
                      <div
                        className="range-mid-tick"
                        style={{ left: `${midPct}%` }}
                      />
                      {latestPct !== null && (
                        <div
                          className="range-latest-tick"
                          style={{ left: `${latestPct}%` }}
                        />
                      )}
                    </div>
                    <div className="range-bounds-row">
                      <span>
                        {pack.lowCol}: {formatPerUnitRupees(row.low, unit)}
                      </span>
                      <span>
                        {pack.highCol}: {formatPerUnitRupees(row.high, unit)}
                      </span>
                    </div>
                    {(row.break_even_pct !== null || row.beat_cost_pct !== null) && (
                      <div className="range-bounds-row">
                        <span>
                          {pack.breakEvenShort}:{' '}
                          {row.break_even_pct !== null ? `${row.break_even_pct}%` : '—'}
                        </span>
                        <span>
                          {pack.beatCostShort}:{' '}
                          {row.beat_cost_pct !== null ? `${row.beat_cost_pct}%` : '—'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {advice.assumptions && (
          <section
            aria-labelledby="assumptions-heading"
            className="mt-2 rounded-xl border border-background-muted bg-background p-2 text-text"
          >
            <h3 id="assumptions-heading" className="text-sm font-bold text-text">
              {pack.assumptionsHeading} ({pack.assumptionNotConfirmed})
            </h3>
            <dl className="mt-1 flex flex-col gap-0.5 text-xs text-text">
              <div className="flex justify-between gap-2">
                <dt>{pack.assumptionsLabels.spoilage7d}</dt>
                <dd className="num-input font-semibold text-text">
                  {advice.assumptions.spoilage_7d_pct.value}% ({advice.assumptions.spoilage_7d_pct.label || pack.assumptionNotConfirmed})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>{pack.assumptionsLabels.spoilage14d}</dt>
                <dd className="num-input font-semibold text-text">
                  {advice.assumptions.spoilage_14d_pct.value}% ({advice.assumptions.spoilage_14d_pct.label || pack.assumptionNotConfirmed})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>{pack.assumptionsLabels.rentWeek}</dt>
                <dd className="num-input font-semibold text-text">
                  ₹{advice.assumptions.rent_per_qtl_week.value} ({advice.assumptions.rent_per_qtl_week.label || pack.assumptionNotConfirmed})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>{pack.assumptionsLabels.transport}</dt>
                <dd className="num-input font-semibold text-text">
                  ₹{advice.assumptions.transport_per_qtl.value} ({advice.assumptions.transport_per_qtl.label || pack.assumptionNotConfirmed})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>{pack.assumptionsLabels.holdThreshold}</dt>
                <dd className="num-input font-semibold text-text">
                  {advice.assumptions.hold_threshold_pct.value}% ({advice.assumptions.hold_threshold_pct.label || pack.assumptionNotConfirmed})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>{pack.assumptionsLabels.sellThreshold}</dt>
                <dd className="num-input font-semibold text-text">
                  {advice.assumptions.sell_threshold_pct.value}% ({advice.assumptions.sell_threshold_pct.label || pack.assumptionNotConfirmed})
                </dd>
              </div>
            </dl>
          </section>
        )}

        <p className="disclaimer-line">{pack.disclaimerText}</p>
      </div>

      <div className="parchi-torn-bottom" aria-hidden="true" />
    </section>
  );
}
