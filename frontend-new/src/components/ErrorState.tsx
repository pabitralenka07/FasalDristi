import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ApiRequestError } from '../types/advisor';

interface ErrorStateProps {
  error: ApiRequestError | Error;
  onRetry: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();

  const messageText =
    error instanceof ApiRequestError
      ? error.error
      : error.message || t('errors.generic');

  return (
    <div
      role="alert"
      className="rounded-xl border border-verdict-sell/40 bg-verdict-sell-bg p-2 text-verdict-sell-text shadow-sm"
    >
      <div className="flex items-start gap-1">
        <AlertCircle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-base font-medium">{messageText}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-verdict-sell px-2 py-1 text-base font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verdict-sell focus-visible:ring-offset-2"
      >
        <RefreshCw size={18} aria-hidden="true" />
        <span>{t('errors.retry')}</span>
      </button>
    </div>
  );
}
