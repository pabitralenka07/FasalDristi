import { FlaskConical } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DemoDataBadgeProps {
  visible: boolean;
}

export function DemoDataBadge({ visible }: DemoDataBadgeProps) {
  const { t } = useTranslation();

  if (!visible) {
    return null;
  }

  return (
    <span className="inline-flex items-center gap-0.5 rounded-full border border-verdict-neutral bg-verdict-neutral-bg px-1 py-0.5 text-xs font-semibold text-verdict-neutral-text">
      <FlaskConical size={14} aria-hidden="true" />
      <span>{t('demoData')}</span>
    </span>
  );
}
