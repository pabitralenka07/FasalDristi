import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Phone,
  Shield,
  Sprout,
  User,
  UserPlus,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageToggle } from '../components/LanguageToggle';
import {
  AuthError,
  signInUser,
  signUpUser,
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

  const [mode, setMode] = useState<AuthMode>(adminOnly ? 'admin' : initialMode);
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [mandi, setMandi] = useState<MandiId>(defaultMandi);
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorKey(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorKey(null);
    setSubmitting(true);

    try {
      const session =
        mode === 'signup'
          ? await signUpUser({
              name,
              phone,
              mandi,
              password,
              confirmPassword,
            })
          : await signInUser({
              phone,
              password,
              requireAdmin: mode === 'admin',
            });
      onSuccess(session);
    } catch (err) {
      if (err instanceof AuthError) {
        setErrorKey(`auth.errors.${err.code}`);
      } else {
        setErrorKey('auth.errors.invalidCredentials');
      }
    } finally {
      setSubmitting(false);
    }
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
              <h1 className="mt-1 text-2xl font-bold leading-tight text-text">
                {adminOnly ? t('admin.pageTitle') : t('auth.pageTitle')}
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
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`min-h-[48px] rounded-xl px-2 py-1 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-base ${
                    mode === 'login'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {t('auth.loginTab')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => switchMode('signup')}
                  className={`min-h-[48px] rounded-xl px-2 py-1 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-base ${
                    mode === 'signup'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-text'
                  }`}
                >
                  {t('auth.signupTab')}
                </button>
              </div>
            )}

            <div className="mt-3">
              <h2 className="text-xl font-bold text-text">
                {mode === 'login'
                  ? t('auth.loginHeading')
                  : mode === 'admin'
                    ? t('auth.adminHeading')
                    : t('auth.signupHeading')}
              </h2>
              <p className="mt-0.5 text-sm text-text-muted">
                {mode === 'login'
                  ? t('auth.loginSubheading')
                  : mode === 'admin'
                    ? t('auth.adminSubheading')
                    : t('auth.signupSubheading')}
              </p>
            </div>

            <form className="mt-3 flex flex-col gap-2" onSubmit={handleSubmit} noValidate>
              {mode === 'signup' && (
                <div className="field-group">
                  <label className="field-label" htmlFor="auth-name-input">
                    {t('auth.nameLabel')}
                  </label>
                  <div className="relative">
                    <User
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      id="auth-name-input"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder={t('auth.namePlaceholder')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="field-input has-leading-icon"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="field-group">
                <label className="field-label" htmlFor="auth-phone-input">
                  {t('auth.phoneLabel')}
                </label>
                <div className="relative">
                  <Phone
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    id="auth-phone-input"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder={t('auth.phonePlaceholder')}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="field-input num-input has-leading-icon"
                    required
                  />
                </div>
              </div>

              {mode === 'signup' && (
                <div className="field-group">
                  <label className="field-label" htmlFor="auth-mandi-select">
                    {t('auth.mandiLabel')}
                  </label>
                  <select
                    id="auth-mandi-select"
                    name="mandi"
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

              <div className="field-group">
                <label className="field-label" htmlFor="auth-password-input">
                  {t('auth.passwordLabel')}
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
                  />
                  <input
                    id="auth-password-input"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode !== 'signup' ? 'current-password' : 'new-password'
                    }
                    placeholder={t('auth.passwordPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="field-input has-leading-icon has-trailing-icon"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? t('auth.hidePassword')
                        : t('auth.showPassword')
                    }
                    className="absolute right-0.5 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div className="field-group">
                  <label className="field-label" htmlFor="auth-confirm-input">
                    {t('auth.confirmPasswordLabel')}
                  </label>
                  <div className="relative">
                    <Lock
                      size={18}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      id="auth-confirm-input"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder={t('auth.confirmPasswordPlaceholder')}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="field-input has-leading-icon"
                      required
                    />
                  </div>
                </div>
              )}

              {errorKey && (
                <div className="form-error-inline" role="alert">
                  {t(errorKey)}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="primary-btn mt-1"
              >
                {mode === 'signup' && (
                  <UserPlus size={18} aria-hidden="true" />
                )}
                {mode === 'admin' && (
                  <Shield size={18} aria-hidden="true" />
                )}
                <span>
                  {mode === 'login'
                    ? t('auth.loginSubmit')
                    : mode === 'admin'
                      ? t('auth.adminSubmit')
                      : t('auth.signupSubmit')}
                </span>
              </button>
            </form>

            <div className="mt-3 flex flex-col items-start gap-1 border-t border-background-muted pt-2 sm:flex-row sm:items-center sm:justify-between">
              {!adminOnly && (
                <button
                  type="button"
                  onClick={() =>
                    switchMode(mode === 'login' ? 'signup' : 'login')
                  }
                  className="text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {mode === 'login'
                    ? t('auth.switchToSignup')
                    : t('auth.switchToLogin')}
                </button>
              )}

              <button
                type="button"
                onClick={onBack}
                className="text-sm font-semibold text-text-muted hover:text-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {adminOnly ? t('auth.backToApp') : t('auth.continueGuest')}
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
