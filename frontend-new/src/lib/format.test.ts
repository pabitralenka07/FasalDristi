import { describe, expect, it } from 'vitest';
import {
  addDaysIso,
  formatQuintal,
  formatRelativeTime,
  formatRupee,
  formatShortDate,
} from './format';

describe('format helpers', () => {
  it('formats rupees using Indian digit grouping and handles negatives', () => {
    expect(formatRupee(217)).toBe('₹217');
    expect(formatRupee(2170)).toBe('₹2,170');
    expect(formatRupee(123456)).toBe('₹1,23,456');
    expect(formatRupee(-150)).toBe('-₹150');
  });

  it('formats quintal quantities cleanly', () => {
    expect(formatQuintal(10)).toBe('10');
    expect(formatQuintal(12.5)).toBe('12.5');
  });

  it('formats ISO dates as short day/month and shifts dates accurately', () => {
    expect(addDaysIso('2026-12-12', 7)).toBe('2026-12-19');
    expect(formatShortDate('2026-12-19', 'en-IN')).toContain('19');
    expect(formatShortDate('', 'en-IN')).toBe('');
  });

  it('formats relative saved timestamps', () => {
    const now = 1_700_000_000_000;
    const twoHoursAgo = now - 2 * 3600 * 1000;
    expect(formatRelativeTime(twoHoursAgo, 'en-IN', now)).toMatch(/2 hours ago/i);
  });
});
