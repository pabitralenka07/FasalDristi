import { Download, Share, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface InstallPromptProps {
  variant: 'header' | 'card';
  canInstall: boolean;
  showIosHint: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

export function InstallPrompt({
  variant,
  canInstall,
  showIosHint,
  onInstall,
  onDismiss,
}: InstallPromptProps) {
  const { t } = useTranslation();

  if (!canInstall && !showIosHint) {
    return null;
  }

  if (variant === 'header') {
    if (canInstall) {
      return (
        <button
          type="button"
          onClick={onInstall}
          className="inline-flex min-h-[48px] shrink-0 items-center gap-1 rounded-xl border border-primary bg-primary-soft px-2 py-1 text-sm font-bold text-primary-dark transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Download size={16} aria-hidden="true" />
          <span>{t('pwa.installApp')}</span>
        </button>
      );
    }

    return (
      <div className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-background-muted bg-background px-2 py-1 text-xs font-medium text-text">
        <Share size={14} aria-hidden="true" className="shrink-0 text-primary" />
        <span>{t('pwa.iosInstallHint')}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('pwa.dismiss')}
          className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded text-text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary-soft/60 p-2 text-text shadow-sm">
      <div className="min-w-0 flex-1">
        {canInstall ? (
          <p className="text-sm font-semibold text-primary-dark">
            {t('pwa.iosInstallTitle')}
          </p>
        ) : (
          <p className="flex items-center gap-1 text-sm font-medium text-primary-dark">
            <Share size={16} aria-hidden="true" className="shrink-0" />
            <span>{t('pwa.iosInstallHint')}</span>
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {canInstall && (
          <button
            type="button"
            onClick={onInstall}
            className="inline-flex min-h-[48px] items-center gap-1 rounded-xl bg-primary px-2 py-1 text-sm font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Download size={16} aria-hidden="true" />
            <span>{t('pwa.installApp')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('pwa.dismiss')}
          className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-background-muted bg-background-card text-text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
