import { HelpCircle, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
  images?: {
    step1?: string;
    step2?: string;
    step3?: string;
  };
}

export function HowItWorksModal({ open, onClose, images }: HowItWorksModalProps) {
  const { t } = useTranslation();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-text/50 p-2 md:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-it-works-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-[560px] overflow-y-auto rounded-xl border border-background-muted bg-background-card p-3 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-background-muted pb-2">
          <div className="flex items-center gap-1">
            <HelpCircle size={20} aria-hidden="true" className="text-primary" />
            <h2
              id="how-it-works-title"
              className="text-lg font-bold text-text"
            >
              {t('howItWorks.title')}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t('howItWorks.close')}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-background-muted bg-background text-text hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-2 flex flex-col gap-2">
          <li className="flex items-center gap-2 rounded-xl bg-background p-2">
            <img
              src={images?.step1 ?? '/images/odisha-potato-field.jpg'}
              alt={t('referenceVisuals.fieldAlt')}
              className="h-7 w-10 shrink-0 rounded-lg border border-background-muted object-cover"
            />
            <div className="min-w-0">
              <p className="text-base font-bold text-text">
                {t('howItWorks.step1Title')}
              </p>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('howItWorks.step1Body')}
              </p>
            </div>
          </li>
          <li className="flex items-center gap-2 rounded-xl bg-background p-2">
            <img
              src={images?.step2 ?? '/images/mandi-storage.jpg'}
              alt={t('referenceVisuals.storageAlt')}
              className="h-7 w-10 shrink-0 rounded-lg border border-background-muted object-cover"
            />
            <div className="min-w-0">
              <p className="text-base font-bold text-text">
                {t('howItWorks.step2Title')}
              </p>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('howItWorks.step2Body')}
              </p>
            </div>
          </li>
          <li className="flex items-center gap-2 rounded-xl bg-background p-2">
            <img
              src={images?.step3 ?? '/images/price-ledger.jpg'}
              alt={t('referenceVisuals.ledgerAlt')}
              className="h-7 w-10 shrink-0 rounded-lg border border-background-muted object-cover"
            />
            <div className="min-w-0">
              <p className="text-base font-bold text-text">
                {t('howItWorks.step3Title')}
              </p>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('howItWorks.step3Body')}
              </p>
            </div>
          </li>
        </ol>

        <section
          aria-labelledby="how-we-tested-heading"
          className="mt-2 rounded-xl border border-background-muted bg-background p-2 text-sm text-text"
        >
          <h3 id="how-we-tested-heading" className="font-bold text-text">
            {t('reliability.heading')}
          </h3>
          <p className="mt-0.5 text-xs text-text-muted">
            {t('reliability.subheading')}
          </p>
          <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-4 text-xs text-text">
            <li>{t('reliability.points.modelVsSame')}</li>
            <li>{t('reliability.points.percentileBands')}</li>
            <li>{t('reliability.points.alwaysHoldLoss')}</li>
            <li>{t('reliability.points.holdRarity')}</li>
          </ul>
          <p className="mt-1 text-xs font-semibold text-primary-dark">
            {t('reliability.holdRareNote')}
          </p>
          <p className="mt-0.5 text-xs text-text-muted">
            {t('reliability.limitsBody')}
          </p>
        </section>

        <div className="mt-2 rounded-xl border border-verdict-neutral bg-verdict-neutral-bg p-2 text-sm text-verdict-neutral-text">
          <p className="font-bold">{t('howItWorks.limitsTitle')}</p>
          <p className="mt-0.5">{t('howItWorks.limitsBody')}</p>
        </div>
      </div>
    </div>
  );
}
