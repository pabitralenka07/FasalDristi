export function formatRupee(amount: number, decimals = 0): string {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(amount * factor) / factor;
  const absFormatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatQuintal(quantity: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 1,
  }).format(quantity);
}

export function formatShortDate(isoDate: string, locale = 'en-IN'): string {
  if (!isoDate) {
    return '';
  }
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
  }).format(date);
}

export function addDaysIso(baseIso: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(baseIso);
  if (!match) {
    return baseIso;
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays),
  );
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffDaysFromToday(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return 0;
  }
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Math.max(0, Math.round((targetUtc - todayUtc) / 86_400_000));
}

export function formatRelativeTime(
  savedAtMs: number,
  locale = 'en-IN',
  nowMs = Date.now(),
): string {
  const diffSeconds = Math.round((savedAtMs - nowMs) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    if (absSeconds < 60) {
      return rtf.format(0, 'second');
    }
    if (absSeconds < 3600) {
      return rtf.format(Math.round(diffSeconds / 60), 'minute');
    }
    if (absSeconds < 86400) {
      return rtf.format(Math.round(diffSeconds / 3600), 'hour');
    }
    return rtf.format(Math.round(diffSeconds / 86400), 'day');
  }

  if (absSeconds < 60) return 'just now';
  if (absSeconds < 3600) return `${Math.round(absSeconds / 60)}m ago`;
  if (absSeconds < 86400) return `${Math.round(absSeconds / 3600)}h ago`;
  return `${Math.round(absSeconds / 86400)}d ago`;
}
