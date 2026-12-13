import { RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdateToast() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-2 bottom-9 z-30 mx-auto max-w-[440px] rounded-xl border-2 border-primary bg-background-card p-2 shadow-lg md:bottom-3 lg:inset-x-auto lg:right-3"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-text">
          {t('pwa.updateAvailable')}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              void updateServiceWorker(true);
            }}
            className="inline-flex min-h-[48px] items-center gap-1 rounded-xl bg-primary px-2 py-1 text-sm font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <RefreshCw size={16} aria-hidden="true" />
            <span>{t('pwa.refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            aria-label={t('pwa.dismiss')}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-background-muted bg-background text-text-muted transition-colors hover:bg-background-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
