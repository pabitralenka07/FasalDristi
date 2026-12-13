import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '../i18n';
import type { CardAdviceData, CardReliabilityData } from '../types/advisor';
import { addDaysIso } from '../lib/format';
import { VerdictCard } from './VerdictCard';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const hindolReliability: CardReliabilityData = {
  horizons: [
    {
      days: 7,
      model_mae: 38,
      persistence_mae: 52,
      seasonal_naive_mae: 61,
      coverage_80: 0.78,
    },
    {
      days: 14,
      model_mae: 71,
      persistence_mae: 68,
      seasonal_naive_mae: 90,
      coverage_80: 0.74,
    },
  ],
  test_period: { start: '2026-06-15', end: '2026-12-11' },
  method: 'rolling-origin',
};

describe('VerdictCard', () => {
  const today = getTodayIso();

  it('renders HOLD verdict with gain summary and 14-day reliability caution', () => {
    const advice: CardAdviceData = {
      verdict: 'HOLD',
      best_day: addDaysIso(today, 14),
      expected_gain_per_quintal: 217,
      total_gain: 2170,
      range_low: 805,
      range_high: 3526,
      confidence: 'medium',
      reason_key: 'reason_hold_rebound',
      alternative: null,
    };

    render(
      <VerdictCard
        advice={advice}
        quantity={10}
        mandiName="Hindol"
        isMock={true}
        isUpdating={false}
        reliability={hindolReliability}
        onChangeInputs={vi.fn()}
      />,
    );

    expect(screen.getByText('HOLD')).toBeInTheDocument();
    expect(screen.getByText(/Hold for 14 days/i)).toBeInTheDocument();
    expect(screen.getByText(/₹217 per quintal/i)).toBeInTheDocument();
    expect(screen.getByText(/₹2,170/)).toBeInTheDocument();
    expect(
      screen.getByText(/not better than the simple baseline/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/This is a likely range from past price movements, not a guarantee/i),
    ).toBeInTheDocument();
  });

  it('renders SELL_NOW verdict and omits caution when 7-day horizon beats persistence', () => {
    const advice: CardAdviceData = {
      verdict: 'SELL_NOW',
      best_day: today,
      expected_gain_per_quintal: -133,
      total_gain: -1330,
      range_low: -2695,
      range_high: 26,
      confidence: 'medium',
      reason_key: 'reason_sell_falling',
      alternative: null,
    };

    render(
      <VerdictCard
        advice={advice}
        quantity={10}
        mandiName="Hindol"
        isMock={true}
        isUpdating={false}
        reliability={hindolReliability}
        onChangeInputs={vi.fn()}
      />,
    );

    expect(screen.getByText('SELL NOW')).toBeInTheDocument();
    expect(
      screen.getByText(/Sell today\. Prices are likely to fall or stay flat/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/not better than the simple baseline/i),
    ).not.toBeInTheDocument();
  });

  it('renders NO_CLEAR_EDGE verdict with alternative when storage is none', () => {
    const advice: CardAdviceData = {
      verdict: 'NO_CLEAR_EDGE',
      best_day: addDaysIso(today, 11),
      expected_gain_per_quintal: 83,
      total_gain: 830,
      range_low: -85,
      range_high: 1752,
      confidence: 'medium',
      reason_key: 'reason_no_storage',
      alternative: 'sell_in_parts_or_check_nearby_mandi',
    };

    render(
      <VerdictCard
        advice={advice}
        quantity={10}
        mandiName="Hindol"
        isMock={true}
        isUpdating={false}
        onChangeInputs={vi.fn()}
      />,
    );

    expect(screen.getByText('NO CLEAR EDGE')).toBeInTheDocument();
    expect(
      screen.getByText(/No clear gain from waiting/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/selling in parts or checking a nearby mandi/i),
    ).toBeInTheDocument();
  });
});
