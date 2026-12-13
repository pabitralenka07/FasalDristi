import {
  Briefcase,
  CloudSun,
  HelpCircle,
  Landmark,
  LineChart,
  LogIn,
  LogOut,
  Shield,
  Sprout,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { UserSession } from '../lib/auth';
import type { AppTab } from './BottomTabBar';
import { DemoDataBadge } from './DemoDataBadge';
import { InstallPrompt } from './InstallPrompt';
import { LanguageToggle } from './LanguageToggle';

interface LeftMenuBarProps {
  variant: 'sidebar' | 'drawer';
  open?: boolean;
  onClose?: () => void;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenHowItWorks: () => void;
  onOpenAdmin?: () => void;
  userSession?: UserSession | null;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
  onSignOut?: () => void;
  onBrandClick?: () => void;
  isMockData: boolean;
  canInstall: boolean;
  showIosHint: boolean;
  onInstall: () => void;
  onDismissInstall: () => void;
}

const NAV_ITEMS: { id: AppTab; labelKey: string; Icon: typeof Sprout }[] = [
  { id: 'advice', labelKey: 'tabs.advice', Icon: Sprout },
  { id: 'prices', labelKey: 'tabs.prices', Icon: LineChart },
  { id: 'weather', labelKey: 'tabs.weather', Icon: CloudSun },
  { id: 'schemes', labelKey: 'tabs.schemes', Icon: Landmark },
  { id: 'business', labelKey: 'tabs.business', Icon: Briefcase },
];

export function LeftMenuBar({
  variant,
  open = false,
  onClose,
  activeTab,
  onSelectTab,
  onOpenHowItWorks,
  onOpenAdmin,
  userSession = null,
  onOpenAuth,
  onSignOut,
  onBrandClick,
  isMockData,
  canInstall,
  showIosHint,
  onInstall,
  onDismissInstall,
}: LeftMenuBarProps) {
  const { t } = useTranslation();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (variant !== 'drawer' || !open || !onClose) {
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
  }, [variant, open, onClose]);

  if (variant === 'drawer' && !open) {
    return null;
  }

  const handleNavClick = (tab: AppTab) => {
    onSelectTab(tab);
    if (variant === 'drawer') {
      onClose?.();
    }
  };

  const handleHowItWorksClick = () => {
    if (variant === 'drawer') {
      onClose?.();
    }
    onOpenHowItWorks();
  };

  const handleBrandClick = () => {
    if (variant === 'drawer') {
      onClose?.();
    }
    onBrandClick?.();
  };

  const menuBody = (
    <div className="flex h-full flex-col justify-between gap-1 p-2">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-1 border-b border-background-muted pb-1">
          <div className="flex min-w-0 items-center gap-1">
            <img
              src="/icons/icon.svg"
              alt=""
              aria-hidden="true"
              className="h-4 w-4 shrink-0 rounded-lg"
            />
            {variant === 'sidebar' ? (
              <h1 className="truncate text-xl font-bold leading-tight text-primary">
                <button
                  type="button"
                  onClick={handleBrandClick}
                  className="cursor-pointer rounded text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {t('appName')}
                </button>
              </h1>
            ) : (
              <span className="truncate text-lg font-bold leading-tight text-primary">
                <button
                  type="button"
                  onClick={handleBrandClick}
                  className="cursor-pointer rounded text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {t('appName')}
                </button>
              </span>
            )}
          </div>

          {variant === 'drawer' && onClose && (
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={t('menu.close')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-background-muted bg-background text-text hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>

        {isMockData && (
          <div className="flex flex-wrap items-center gap-1">
            <DemoDataBadge visible={isMockData} />
          </div>
        )}

        <nav aria-label={t('menu.navigation')} className="flex flex-col gap-0.5">
          {NAV_ITEMS.map(({ id, labelKey, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavClick(id)}
                className={`flex min-h-[40px] w-full items-center gap-1 rounded-xl px-2 py-0.5 text-left text-base font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                  isActive
                    ? 'bg-primary-soft text-primary-dark'
                    : 'text-text-muted hover:bg-background-muted hover:text-text'
                }`}
              >
                <Icon
                  size={18}
                  aria-hidden="true"
                  className={isActive ? 'text-primary' : 'text-text-muted'}
                />
                <span>{t(labelKey)}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex flex-col gap-0.5 border-t border-background-muted pt-1">
          <p className="px-2 pb-0.5 text-xs font-semibold uppercase tracking-wide text-text-muted">
            {t('menu.tools')}
          </p>
          <button
            type="button"
            onClick={handleHowItWorksClick}
            className="flex min-h-[40px] w-full items-center gap-1 rounded-xl px-2 py-0.5 text-left text-base font-semibold leading-tight text-text-muted transition-colors hover:bg-background-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <HelpCircle size={18} aria-hidden="true" className="text-primary" />
            <span>{t('howItWorks.button')}</span>
          </button>

          {onOpenAdmin && (
            <button
              type="button"
              onClick={() => {
                if (variant === 'drawer') onClose?.();
                onOpenAdmin();
              }}
              className="flex min-h-[40px] w-full items-center gap-1 rounded-xl px-2 py-0.5 text-left text-base font-semibold leading-tight text-text-muted transition-colors hover:bg-background-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <Shield size={18} aria-hidden="true" className="text-primary" />
              <span>{t('admin.menuButton')}</span>
            </button>
          )}

          {userSession ? (
            <div className="flex flex-col gap-0.5 rounded-xl border border-background-muted bg-background p-1">
              <div className="flex items-center gap-1 px-1 text-sm font-bold leading-tight text-primary-dark">
                <UserCheck size={16} aria-hidden="true" className="shrink-0" />
                <span className="truncate">
                  {userSession.role === 'admin'
                    ? t('auth.adminTab')
                    : t('auth.farmerTab')}
                </span>
                {userSession.role === 'admin' && (
                  <span className="ml-auto rounded-full bg-primary px-1 py-0.5 text-xs font-bold text-white">
                    Admin
                  </span>
                )}
              </div>
              {onSignOut && (
                <button
                  type="button"
                  onClick={() => {
                    if (variant === 'drawer') onClose?.();
                    onSignOut();
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-1 text-sm font-semibold leading-tight text-text-muted hover:bg-background-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>{t('auth.signOut')}</span>
                </button>
              )}
            </div>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={() => {
                  if (variant === 'drawer') onClose?.();
                  onOpenAuth('login');
                }}
                className="flex min-h-[40px] w-full items-center gap-1 rounded-xl px-2 py-0.5 text-left text-base font-semibold leading-tight text-primary-dark transition-colors hover:bg-primary-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <LogIn size={18} aria-hidden="true" className="text-primary" />
                <span>{t('auth.signInMenu')}</span>
              </button>
            )
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1 border-t border-background-muted pt-1">
        {variant === 'sidebar' && (
          <>
            <InstallPrompt
              variant="header"
              canInstall={canInstall}
              showIosHint={showIosHint}
              onInstall={onInstall}
              onDismiss={onDismissInstall}
            />
            <LanguageToggle />
          </>
        )}
        <p className="px-1 text-xs font-medium leading-tight text-text-muted">
          {t('hero.pilotMandis')}
        </p>
      </div>
    </div>
  );

  if (variant === 'sidebar') {
    return (
      <aside
        aria-label={t('menu.title')}
        className="sticky top-0 h-[100dvh] w-[256px] shrink-0 overflow-y-auto border-r border-background-muted bg-background-card"
      >
        {menuBody}
      </aside>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex bg-text/50"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('menu.title')}
        onClick={(e) => e.stopPropagation()}
        className="h-[100dvh] w-[280px] max-w-[85vw] overflow-y-auto border-r border-background-muted bg-background-card shadow-xl"
      >
        {menuBody}
      </aside>
    </div>
  );
}
