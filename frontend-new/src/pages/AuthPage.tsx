import {
  ArrowLeft,
  Shield,
  Sprout,
  UserCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageToggle } from '../components/LanguageToggle';
import {
  startDemoSession,
  type UserRole,
  type UserSession,
} from '../lib/auth';
import { getPack } from '../lib/advisorI18n';
import type { Language, MandiId, MandiInfo } from '../types/advisor';

export type AuthMode = 'login' | 'signup' | 'admin';

interface AuthPageProps {
  initialMode?: AuthMode;
  adminOnly?: boolean;
  mandis: MandiInfo[];
  defaultMandi: MandiId;
  onSuccess: (session: UserSession) => void;
  onBack: () => void;
}

export function AuthPage({
  initialMode = 'login',
  adminOnly = false,
  mandis,
  defaultMandi,
  onSuccess,
  onBack,
}: AuthPageProps) {
  const { t, i18n } = useTranslation();
  const lang: Language = i18n.language.startsWith('or') ? 'or' : 'en';
  const pack = getPack(lang);

  const [role, setRole] = useState<UserRole>(
    adminOnly || initialMode === 'admin' ? 'admin' : 'farmer',
  );
  const [mandi, setMandi] = useState<MandiId>(defaultMandi);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const session = startDemoSession({
      role: adminOnly ? 'admin' : role,
      mandi,
    });
    onSuccess(session);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-text">
      <header className="border-b border-background-muted bg-background-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-2 py-2 md:px-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-background-muted bg-background px-2 py-1 text-sm font-bold text-primary-dark transition-colors hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>{t('auth.backToApp')}</span>
            </button>
            <div className="hidden items-center gap-1 sm:flex">
              <img
                src="/icons/icon.svg"
                alt=""
                aria-hidden="true"
                className="h-4 w-4 rounded-lg"
              />
              <span className="text-lg font-bold text-primary">
                {t('appName')}
              </span>
            </div>
          </div>

          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-2 py-3 md:px-3">
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-xl border border-background-muted bg-background-card shadow-sm lg:grid-cols-12">
          <section className="flex flex-col justify-between gap-2 border-b border-background-muted bg-primary-soft/50 p-3 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div>
              <div className="flex items-center gap-1">
                <Sprout size={20} aria-hidden="true" className="text-primary" />
                <span className="text-sm font-bold uppercase tracking-wide text-primary-dark">
                  {t('appName')}
                </span>
              </div>
              <span className="mt-1 inline-flex rounded-full border border-primary/25 bg-background-card px-2 py-0.5 text-xs font-bold text-primary-dark">
                {t('auth.demoBadge')}
              </span>
              <h1 className="mt-1 text-2xl font-bold leading-tight text-text">
                {t('auth.pageTitle')}
              </h1>
              <p className="mt-1 text-base text-text-muted">
                {t('auth.heroCaption')}
              </p>
            </div>

            <figure className="overflow-hidden rounded-xl border border-background-muted bg-background-card shadow-sm">
              <img
                src="/images/farmer-mobile.jpg"
                alt={t('referenceVisuals.mobileAlt')}
                className="aspect-video w-full object-cover"
              />
            </figure>

            <p className="text-xs font-medium text-text-muted">
              {t('auth.localNote')}
            </p>
          </section>

          <section className="p-3 md:p-4 lg:col-span-7">
            {adminOnly ? (
              <div className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary-dark">
                <Shield size={14} aria-hidden="true" />
                <span>{t('auth.adminTab')}</span>
              </div>
            ) : (
              <div
                role="tablist"
                aria-label={t('auth.pageTitle')}
                className="grid grid-cols-2 gap-1 rounded-xl border border-background-muted bg-background p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'farmer'}
                  onClick={() => setRole('farmer')}
                  className={`min-h-[48px] rounded-xl px-2 py-1 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-base ${
                    role === 'farmer'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {t('auth.farmerTab')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'admin'}
                  onClick={() => setRole('admin')}
                  className={`min-h-[48px] rounded-xl px-2 py-1 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-base ${
                    role === 'admin'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {t('auth.adminTab')}
                </button>
              </div>
            )}

            <div className="mt-3">
              <h2 className="text-xl font-bold text-text">
                {role === 'admin'
                  ? t('auth.adminHeading')
                  : t('auth.farmerHeading')}
              </h2>
              <p className="mt-0.5 text-sm text-text-muted">
                {role === 'admin'
                  ? t('auth.adminSub')
                  : t('auth.farmerSub')}
              </p>
            </div>

            <form
              className="mt-2 flex flex-col gap-2"
              onSubmit={handleSubmit}
              noValidate
            >
              {role === 'farmer' && !adminOnly && (
                <div className="field-group">
                  <label className="field-label" htmlFor="auth-mandi">
                    {t('auth.mandiLabel')}
                  </label>
                  <select
                    id="auth-mandi"
                    value={mandi}
                    onChange={(e) => setMandi(e.target.value as MandiId)}
                    className="field-input"
                  >
                    {mandis.map((m) => (
                      <option key={m.id} value={m.id}>
                        {pack.mandiNames[m.id] || m.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="primary-btn mt-1 flex items-center justify-center gap-1"
              >
                {role === 'admin' ? (
                  <Shield size={18} aria-hidden="true" />
                ) : (
                  <UserCheck size={18} aria-hidden="true" />
                )}
                <span>
                  {role === 'admin'
                    ? t('auth.enterAdminBtn')
                    : t('auth.enterFarmerBtn')}
                </span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
