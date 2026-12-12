import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SupportedLanguage } from '../i18n';

export function LanguageToggle() {
  const { t, i18n } = useTranslation();
  const nextLanguage: SupportedLanguage = i18n.language.startsWith('or')
    ? 'en'
    : 'or';

  const handleToggle = () => {
    void i18n.changeLanguage(nextLanguage);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={t('switchLanguageAria')}
      className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-1 rounded-xl border border-primary/20 bg-primary px-2 py-1 text-base font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <Languages size={18} aria-hidden="true" />
      <span>{t('switchLanguage')}</span>
    </button>
  );
}
