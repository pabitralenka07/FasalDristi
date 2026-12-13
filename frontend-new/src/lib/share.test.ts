import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import type { CardAdviceData } from '../types/advisor';
import { addDaysIso } from './format';
import { buildShareText } from './share';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('buildShareText', () => {
  const t = i18n.getFixedT('en');
  const today = getTodayIso();

  it('builds HOLD text with days, gain, app URL, and Demo tag when mocked', () => {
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

    const text = buildShareText({
      advice,
      mandiName: 'Hindol',
      t,
      origin: 'https://fasaldrishti.example',
      isMock: true,
    });

    expect(text).toContain('Hindol');
    expect(text).toContain('HOLD for 14 days');
    expect(text).toContain('₹217 per quintal');
    expect(text).toContain('https://fasaldrishti.example');
    expect(text).toContain('(Demo data)');
  });

  it('builds SELL_NOW and NO_CLEAR_EDGE text without Demo tag in live mode', () => {
    const sellAdvice: CardAdviceData = {
      verdict: 'SELL_NOW',
      best_day: today,
      expected_gain_per_quintal: -12,
      total_gain: -120,
      range_low: -198,
      range_high: -38,
      confidence: 'high',
      reason_key: 'reason_sell_falling',
      alternative: null,
    };
    const noEdgeAdvice: CardAdviceData = {
      verdict: 'NO_CLEAR_EDGE',
      best_day: addDaysIso(today, 14),
      expected_gain_per_quintal: 156,
      total_gain: 1560,
      range_low: 319,
      range_high: 2805,
      confidence: 'medium',
      reason_key: 'reason_no_edge_uncertain',
      alternative: null,
    };

    const sellText = buildShareText({
      advice: sellAdvice,
      mandiName: 'Udala',
      t,
      origin: 'https://fasaldrishti.example',
      isMock: false,
    });
    const noEdgeText = buildShareText({
      advice: noEdgeAdvice,
      mandiName: 'Hindol',
      t,
      origin: 'https://fasaldrishti.example',
      isMock: false,
    });

    expect(sellText).toContain('SELL today');
    expect(sellText).not.toContain('(Demo data)');
    expect(noEdgeText).toContain('NO CLEAR EDGE');
    expect(noEdgeText).not.toContain('(Demo data)');
  });
});
