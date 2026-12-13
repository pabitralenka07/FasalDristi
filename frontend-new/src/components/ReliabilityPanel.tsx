import { FlaskConical, Info, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function ReliabilityPanel() {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="reliability-heading"
      className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-2 py-2 md:px-3 md:py-3"
    >
      <div className="rounded-xl border border-background-muted bg-background-card p-3 shadow-sm">
        <div className="flex items-start gap-2">
          <FlaskConical
            size={22}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary"
          />
          <div>
            <h2 id="reliability-heading" className="text-xl font-bold text-text">
              {t('reliability.heading')}
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              {t('reliability.subheading')}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          <article className="rounded-xl border border-background-muted bg-background p-2">
            <h3 className="text-base font-bold text-text">
              {t('reliability.evidenceTitle')}
            </h3>
            <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-sm text-text">
              <li>{t('reliability.points.modelVsSame')}</li>
              <li>{t('reliability.points.percentileBands')}</li>
              <li>{t('reliability.points.alwaysHoldLoss')}</li>
              <li>{t('reliability.points.holdRarity')}</li>
            </ul>
          </article>

          <div
            role="note"
            className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary-soft/50 p-2 text-sm font-semibold text-primary-dark"
          >
            <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p>{t('reliability.holdRareNote')}</p>
          </div>

          <article className="rounded-xl border border-background-muted bg-background p-2">
            <h3 className="flex items-center gap-1 text-base font-bold text-text">
              <Info size={16} aria-hidden="true" className="text-primary" />
              <span>{t('reliability.limitsTitle')}</span>
            </h3>
            <p className="mt-1 text-sm text-text-muted">
              {t('reliability.limitsBody')}
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

export default ReliabilityPanel;
