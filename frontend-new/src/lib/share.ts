import type { CardAdviceData } from '../types/advisor';
import { diffDaysFromToday, formatRupee } from './format';

export interface BuildShareTextOptions {
  advice: CardAdviceData;
  mandiName: string;
  t: (key: string, options?: Record<string, unknown>) => string;
  origin?: string;
  isMock?: boolean;
}

export function buildShareText({
  advice,
  mandiName,
  t,
  origin,
  isMock = false,
}: BuildShareTextOptions): string {
  let body: string;
  if (advice.verdict === 'HOLD') {
    const days = Math.max(1, diffDaysFromToday(advice.best_day));
    body = t('share.hold', {
      mandi: mandiName,
      days,
      gain: formatRupee(advice.expected_gain_per_quintal),
    });
  } else if (advice.verdict === 'SELL_NOW') {
    body = t('share.sellNow', { mandi: mandiName });
  } else {
    body = t('share.noClearEdge', { mandi: mandiName });
  }

  const appUrl =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  const parts = [body];
  if (appUrl) {
    parts.push(appUrl);
  }
  if (isMock) {
    parts.push(t('share.demoSuffix'));
  }

  return parts.join(' ');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    if (typeof document === 'undefined') {
      return false;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
