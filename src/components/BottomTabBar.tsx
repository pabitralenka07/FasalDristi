import { Briefcase, Landmark, LineChart, ShieldCheck, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type AppTab = 'advice' | 'prices' | 'reliability' | 'schemes' | 'business';

interface BottomTabBarProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

export function BottomTabBar({ activeTab, onChange }: BottomTabBarProps) {
  const { t } = useTranslation();

  const tabs: { id: AppTab; label: string; Icon: typeof Sprout }[] = [
    { id: 'advice', label: t('tabs.advice'), Icon: Sprout },
    { id: 'prices', label: t('tabs.prices'), Icon: LineChart },
    { id: 'reliability', label: t('tabs.reliability'), Icon: ShieldCheck },
    { id: 'schemes', label: t('tabs.schemes'), Icon: Landmark },
    { id: 'business', label: t('tabs.business'), Icon: Briefcase },
  ];

  return (
    <nav
      aria-label={t('tabs.navLabel')}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-background-muted bg-background-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-[480px] grid-cols-5">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(id)}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:text-sm ${
                isActive
                  ? 'border-t-2 border-primary bg-primary-soft/60 text-primary'
                  : 'border-t-2 border-transparent text-text-muted hover:bg-background-muted/60 hover:text-text'
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
