import { ArrowLeftRight, ChevronDown, Menu } from 'lucide-react';
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { isMockEnabled } from '../api/client';
import { AdviceForm } from '../components/AdviceForm';
import { AdvisorOfflineBanner } from '../components/AdvisorOfflineBanner';
import { BottomTabBar, type AppTab } from '../components/BottomTabBar';
import { DemoDataBadge } from '../components/DemoDataBadge';
import { HowItWorksModal } from '../components/HowItWorksModal';
import { InstallPrompt } from '../components/InstallPrompt';
import { LanguageToggle } from '../components/LanguageToggle';
import { LeftMenuBar } from '../components/LeftMenuBar';
import { MessagePreview } from '../components/MessagePreview';
import { PastModeBanner } from '../components/PastModeBanner';
import { ResultSlip } from '../components/ResultSlip';
import { StateBanner, type ScreenMode } from '../components/StateBanner';
import { TimeTravelSection } from '../components/TimeTravelSection';
import { UpdateToast } from '../components/UpdateToast';
import { useForecast } from '../hooks/useForecast';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { adaptToForecastResponse } from '../lib/adaptForecast';
import {
  LATEST_DATA_DATE,
  SAMPLE_PRESETS,
  advise,
  getActual,
  getDemoMode,
  getHistory,
  getMandis,
} from '../lib/advisorApi';
import {
  readAdminConfig,
  type AdminConfig,
} from '../lib/adminConfig';
import { formatTemplate, getPack } from '../lib/advisorI18n';
import {
  isAdminSession,
  readAuthSession,
  signOutUser,
  type UserSession,
} from '../lib/auth';
import { formatRupee } from '../lib/format';
import { AdminPage } from './AdminPage';
import { AuthPage, type AuthMode } from './AuthPage';
import {
  convertInputString,
  formatPerUnitNumber,
  perUnitCostFromPerQuintal,
  perUnitCostToPerQuintal,
  quantityFromQuintals,
  quantityToQuintals,
} from '../lib/units';
import { useMediaQuery } from '../lib/useMediaQuery';
import {
  ApiRequestError,
  type AdviseRequest,
  type AdviseResponse,
  type CachedAdvicePayload,
  type HistoryResponse,
  type Language,
  type MandiId,
  type MandiInfo,
  type SamplePresetKey,
  type StorageType,
  type Unit,
} from '../types/advisor';

const PriceChart = lazy(() => import('../components/PriceChart'));
const WeatherPanel = lazy(() => import('../components/WeatherPanel'));
const SchemesPanel = lazy(() => import('../components/SchemesPanel'));
const BusinessPanel = lazy(() => import('../components/BusinessPanel'));

const STORAGE_CACHE_KEY = 'fasal_drishti_last_advice_v1';

interface OutcomeSnapshot {
  date: string;
  p7: number;
  p14: number;
  today: number;
}

const DEFAULT_MANDIS: MandiInfo[] = [
  {
    id: 'Hindol',
    name: 'Hindol',
    district: 'Dhenkanal',
    latest_date: LATEST_DATA_DATE,
  },
  {
    id: 'Udala',
    name: 'Udala',
    district: 'Mayurbhanj',
    latest_date: LATEST_DATA_DATE,
  },
];

function isPotatoCrop(raw: string): boolean {
  const normalized = raw.trim().replace(/\s+/g, ' ').toLowerCase();
  return (
    normalized === 'potato' || normalized === 'aloo' || normalized === 'ଆଳୁ'
  );
}

function saveOfflineCache(payload: CachedAdvicePayload): void {
  try {
    window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}

function readOfflineCache(): CachedAdvicePayload | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as CachedAdvicePayload) : null;
  } catch {
    return null;
  }
}

function TabSuspenseFallback({
  label,
  height = 280,
}: {
  label: string;
  height?: number;
}) {
  return (
    <div
      aria-busy="true"
      aria-label={label}
      className="animate-pulse rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3"
    >
      <div className="h-3 w-16 rounded-xl bg-background-muted" />
      <div
        style={{ height: `${height}px` }}
        className="mt-2 w-full rounded-xl bg-background-muted"
      />
      <div className="mt-2 h-4 w-full rounded-xl bg-background-muted" />
    </div>
  );
}

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

function syncAdminUrl(open: boolean): void {
  if (typeof window === 'undefined' || !window.history?.pushState) return;
  const onAdmin = isAdminPath();
  if (open && !onAdmin) {
    window.history.pushState({}, '', '/admin');
  } else if (!open && onAdmin) {
    window.history.pushState({}, '', '/');
  }
}

export interface HomeProps {
  initialTab?: AppTab;
  onReturnToIntro?: () => void;
}

export function Home({ initialTab = 'advice', onReturnToIntro }: HomeProps = {}) {
  const { t, i18n } = useTranslation();
  const lang: Language = i18n.language.startsWith('or') ? 'or' : 'en';

  const isTabletUp = useMediaQuery('(min-width: 768px)');
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isOnline = useOnlineStatus();
  const {
    canInstall,
    showIosHint,
    promptInstall,
    dismiss: dismissInstall,
  } = useInstallPrompt();

  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState<boolean>(false);
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(readAdminConfig);
  const [userSession, setUserSession] = useState<UserSession | null>(readAuthSession);
  const [adminPageOpen, setAdminPageOpen] = useState<boolean>(
    () => isAdminPath() && isAdminSession(readAuthSession()),
  );
  const [authPageMode, setAuthPageMode] = useState<AuthMode | null>(
    () => (isAdminPath() && !isAdminSession(readAuthSession()) ? 'admin' : null),
  );

  const basePack = getPack(lang);
  const textOverrides = adminConfig.text[lang];
  const pack = useMemo(
    () => ({
      ...basePack,
      appSubtitle: textOverrides.appSubtitle || basePack.appSubtitle,
      footerNote: textOverrides.footerNote || basePack.footerNote,
      mandiNames: {
        Hindol: textOverrides.mandiHindol || basePack.mandiNames.Hindol,
        Udala: textOverrides.mandiUdala || basePack.mandiNames.Udala,
      },
    }),
    [basePack, textOverrides],
  );
  const pilotMandisLabel = textOverrides.pilotMandis || t('hero.pilotMandis');

  const [unit, setUnit] = useState<Unit>('qtl');
  const [mandis, setMandis] = useState<MandiInfo[]>(DEFAULT_MANDIS);

  const [mandi, setMandi] = useState<MandiId>('Hindol');
  const [crop, setCrop] = useState<string>('Potato');
  const [submittedCrop, setSubmittedCrop] = useState<string>('Potato');
  const [unsupportedCrop, setUnsupportedCrop] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<string>('10');
  const [storage, setStorage] = useState<StorageType>('cold');
  const [rent, setRent] = useState<string>('10');
  const [transport, setTransport] = useState<string>('0');
  const [activePreset, setActivePreset] = useState<SamplePresetKey | null>(
    'hold',
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const [asOf, setAsOf] = useState<string | null>(null);
  const [pastDateInput, setPastDateInput] = useState<string>('2026-02-15');

  const [screenMode, setScreenMode] = useState<ScreenMode>('loading');
  const [stateMessage, setStateMessage] = useState<string>('');
  const [offlineActive, setOfflineActive] = useState<boolean>(false);
  const [offlineCachedDate, setOfflineCachedDate] = useState<string | null>(
    null,
  );

  const [adviceData, setAdviceData] = useState<AdviseResponse | null>(null);
  const [lastRequest, setLastRequest] = useState<AdviseRequest | null>(null);
  const [historyData, setHistoryData] = useState<HistoryResponse | null>(null);
  const [outcomeSnapshot, setOutcomeSnapshot] =
    useState<OutcomeSnapshot | null>(null);
  const [outcomeError, setOutcomeError] = useState<string | null>(null);
  const [isRevealing, setIsRevealing] = useState<boolean>(false);

  const [rangeDays, setRangeDays] = useState<30 | 90 | 365>(90);
  const [animateSlip, setAnimateSlip] = useState<boolean>(true);
  const [animationKey, setAnimationKey] = useState<number>(1);

  const slipRef = useRef<HTMLElement | null>(null);
  const chartSectionRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef<boolean>(false);
  const initialLangRef = useRef<Language>(lang);
  const prevLangRef = useRef<Language>(lang);

  const lowerMandiId = mandi.toLowerCase();
  const otherMandiId: MandiId = mandi === 'Hindol' ? 'Udala' : 'Hindol';
  const { data: mockForecastWithArrivals } = useForecast(
    lowerMandiId,
    'potato',
    isOnline,
  );
  const { data: otherMandiForecast, loading: loadingOtherMandi } = useForecast(
    otherMandiId.toLowerCase(),
    'potato',
    isOnline,
  );

  const effectiveRentInput = storage === 'cold' ? Number(rent) : 0;
  const currentQtyQtl = quantityToQuintals(Number(quantity), unit);
  const currentRentQtl = perUnitCostToPerQuintal(effectiveRentInput, unit);
  const currentTransportQtl = perUnitCostToPerQuintal(Number(transport), unit);
  const isSlipStale = Boolean(
    adviceData &&
      lastRequest &&
      (crop !== submittedCrop ||
        mandi !== lastRequest.mandi ||
        !Number.isFinite(currentQtyQtl) ||
        Math.abs(currentQtyQtl - lastRequest.quantity_qtl) > 1e-4 ||
        storage !== lastRequest.storage ||
        !Number.isFinite(currentRentQtl) ||
        Math.abs(currentRentQtl - lastRequest.rent_per_qtl_week) > 1e-3 ||
        !Number.isFinite(currentTransportQtl) ||
        Math.abs(currentTransportQtl - lastRequest.transport_per_qtl) > 1e-3),
  );

  useEffect(() => {
    if (isDesktop) {
      setMenuOpen(false);
    }
  }, [isDesktop]);

  const scrollToSlipOnSubmit = useCallback(() => {
    window.requestAnimationFrame(() => {
      const el = slipRef.current;
      if (!el || typeof el.scrollIntoView !== 'function') return;
      const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: window.innerWidth < 860 ? 'start' : 'nearest',
      });
    });
  }, []);

  useEffect(() => {
    if (screenMode === 'ready' && pendingScrollRef.current) {
      pendingScrollRef.current = false;
      scrollToSlipOnSubmit();
    }
  }, [screenMode, adviceData, scrollToSlipOnSubmit]);

  const loadOfflineFallback = useCallback((currentLang: Language) => {
    const cached = readOfflineCache();
    setOfflineActive(true);
    if (cached && cached.advice && cached.history && cached.req) {
      setOfflineCachedDate(cached.advice.data_date);
      setAdviceData(cached.advice);
      setHistoryData(cached.history);
      setLastRequest(cached.req);
      setAnimateSlip(false);
      setScreenMode('ready');
    } else {
      setOfflineCachedDate(null);
      setScreenMode('nodata');
      setStateMessage(getPack(currentLang).offlineNoCache);
    }
  }, []);

  const executeAdvice = useCallback(
    async (
      req: AdviseRequest,
      options: {
        skipSlipAnimation?: boolean;
        keepActual?: boolean;
        scrollPhone?: boolean;
      } = {},
    ) => {
      if (!options.keepActual) {
        setOutcomeSnapshot(null);
        setOutcomeError(null);
      }

      if (options.scrollPhone) {
        pendingScrollRef.current = true;
      }

      setScreenMode('loading');
      setStateMessage('');

      const demoMode = getDemoMode();
      const browserOffline = window.navigator.onLine === false;

      if (demoMode === 'offline' || browserOffline) {
        pendingScrollRef.current = false;
        loadOfflineFallback(req.lang);
        return;
      }

      setOfflineActive(false);
      setOfflineCachedDate(null);

      try {
        const [adviseRes, historyRes] = await Promise.all([
          advise(req),
          getHistory(req.mandi, req.as_of),
        ]);

        setAdviceData(adviseRes);
        setHistoryData(historyRes);
        setLastRequest(req);

        saveOfflineCache({
          advice: adviseRes,
          history: historyRes,
          req,
          savedAt: new Date().toISOString(),
        });

        const shouldAnimate = !options.skipSlipAnimation;
        setAnimateSlip(shouldAnimate);
        if (shouldAnimate) {
          setAnimationKey((k) => k + 1);
        }
        setScreenMode('ready');
      } catch (err) {
        pendingScrollRef.current = false;
        if (err instanceof ApiRequestError) {
          if (err.isOffline) {
            loadOfflineFallback(req.lang);
          } else if (err.status === 404) {
            setScreenMode('nodata');
            setStateMessage(err.error);
          } else {
            setScreenMode('error');
            setStateMessage(err.error);
          }
        } else {
          setScreenMode('error');
          setStateMessage(getPack(req.lang).errorTitle);
        }
      }
    },
    [loadOfflineFallback],
  );

  const buildValidatedRequest = useCallback(
    (
      overrideAsOf?: string | null,
      overrideLang?: Language,
      overrideUnit?: Unit,
    ): AdviseRequest | null => {
      const targetLang = overrideLang ?? lang;
      const targetUnit = overrideUnit ?? unit;
      const currentPack = getPack(targetLang);
      const qtyQtl = quantityToQuintals(Number(quantity), targetUnit);
      const rentQtl =
        storage === 'cold'
          ? perUnitCostToPerQuintal(Number(rent), targetUnit)
          : 0;
      const transportQtl = perUnitCostToPerQuintal(
        Number(transport),
        targetUnit,
      );

      if (!Number.isFinite(qtyQtl) || qtyQtl < 0.5 || qtyQtl > 5000) {
        setValidationError(currentPack.validationQtyByUnit[targetUnit]);
        return null;
      }
      if (
        !Number.isFinite(rentQtl) ||
        rentQtl < 0 ||
        !Number.isFinite(transportQtl) ||
        transportQtl < 0
      ) {
        setValidationError(currentPack.validationNum);
        return null;
      }

      setValidationError(null);
      const effectiveAsOf = overrideAsOf === undefined ? asOf : overrideAsOf;

      return {
        mandi,
        quantity_qtl: qtyQtl,
        storage,
        rent_per_qtl_week: rentQtl,
        transport_per_qtl: transportQtl,
        as_of: effectiveAsOf ?? undefined,
        lang: targetLang,
        unit: targetUnit,
      };
    },
    [lang, unit, quantity, storage, rent, transport, asOf, mandi],
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const res = await getMandis();
        if (active && res.mandis.length > 0) {
          setMandis(res.mandis);
        }
      } catch {
        // Keep fallback pilot mandis
      }

      if (!active) return;
      const initialReq: AdviseRequest = {
        mandi: 'Hindol',
        quantity_qtl: 10,
        storage: 'cold',
        rent_per_qtl_week: 10,
        transport_per_qtl: 0,
        lang: initialLangRef.current,
        unit: 'qtl',
      };
      await executeAdvice(initialReq);
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [executeAdvice]);

  useEffect(() => {
    if (prevLangRef.current === lang) {
      return;
    }
    prevLangRef.current = lang;

    if (
      lastRequest &&
      !offlineActive &&
      !unsupportedCrop &&
      getDemoMode() !== 'loading'
    ) {
      void executeAdvice(
        { ...lastRequest, lang, unit },
        { skipSlipAnimation: true, keepActual: true },
      );
    }
  }, [lang, lastRequest, offlineActive, unsupportedCrop, unit, executeAdvice]);

  useEffect(() => {
    const handleOnline = () => {
      if (getDemoMode() !== 'offline' && lastRequest) {
        void executeAdvice(
          { ...lastRequest, lang, unit },
          { skipSlipAnimation: true },
        );
      }
    };
    const handleOffline = () => {
      const cached = readOfflineCache();
      setOfflineActive(true);
      setOfflineCachedDate(cached?.advice.data_date ?? null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [executeAdvice, lastRequest, lang, unit]);

  const handleChangeUnit = async (nextUnit: Unit) => {
    if (nextUnit === unit) return;
    const prevUnit = unit;

    setQuantity((q) => convertInputString(q, 'quantity', prevUnit, nextUnit));
    setRent((r) =>
      storage === 'cold'
        ? convertInputString(r, 'cost', prevUnit, nextUnit)
        : '0',
    );
    setTransport((tr) => convertInputString(tr, 'cost', prevUnit, nextUnit));
    setUnit(nextUnit);
    setValidationError(null);

    if (
      lastRequest &&
      !offlineActive &&
      !unsupportedCrop &&
      screenMode === 'ready' &&
      getDemoMode() !== 'loading'
    ) {
      await executeAdvice(
        { ...lastRequest, lang, unit: nextUnit },
        { skipSlipAnimation: true, keepActual: true },
      );
    }
  };

  const handleSelectPreset = (presetKey: SamplePresetKey) => {
    const preset = SAMPLE_PRESETS[presetKey];
    setActivePreset(presetKey);
    setAsOf(null);
    setValidationError(null);
    setCrop('Potato');
    setSubmittedCrop('Potato');
    setUnsupportedCrop(null);

    setMandi(preset.mandi);
    setQuantity(String(quantityFromQuintals(preset.quantity_qtl, unit)));
    setStorage(preset.storage);
    setRent(
      preset.storage === 'cold'
        ? unit === 'kg'
          ? perUnitCostFromPerQuintal(preset.rent_per_qtl_week, 'kg').toFixed(2)
          : String(preset.rent_per_qtl_week)
        : '0',
    );
    setTransport(
      unit === 'kg'
        ? perUnitCostFromPerQuintal(preset.transport_per_qtl, 'kg').toFixed(2)
        : String(preset.transport_per_qtl),
    );

    const req: AdviseRequest = {
      mandi: preset.mandi,
      quantity_qtl: preset.quantity_qtl,
      storage: preset.storage,
      rent_per_qtl_week: preset.rent_per_qtl_week,
      transport_per_qtl: preset.transport_per_qtl,
      lang,
      unit,
    };
    void executeAdvice(req, { scrollPhone: true });
  };

  const handleChangeStorage = (nextStorage: StorageType) => {
    setActivePreset(null);
    setStorage(nextStorage);
    if (nextStorage === 'cold') {
      if (rent === '0' || rent === '0.00' || rent === '') {
        setRent(unit === 'kg' ? '0.10' : '10');
      }
    } else {
      setRent('0');
    }
  };

  const handleFormSubmit = () => {
    const trimmedCrop = crop.trim();
    if (!trimmedCrop) {
      setValidationError(pack.validationCrop);
      return;
    }

    if (!isPotatoCrop(trimmedCrop)) {
      setValidationError(null);
      setAsOf(null);
      setOutcomeSnapshot(null);
      setOutcomeError(null);
      setUnsupportedCrop(trimmedCrop);
      setSubmittedCrop(trimmedCrop);
      setStateMessage(trimmedCrop);
      setScreenMode('unsupported');
      if (window.innerWidth < 860) {
        window.requestAnimationFrame(() => {
          document.getElementById('unsupported-crop-box')?.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'auto'
              : 'smooth',
            block: 'start',
          });
        });
      }
      return;
    }

    setUnsupportedCrop(null);
    setSubmittedCrop(crop);
    const req = buildValidatedRequest();
    if (!req) {
      window.requestAnimationFrame(() => {
        document.getElementById('advice-form')?.scrollIntoView?.({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
      return;
    }
    void executeAdvice(req, { scrollPhone: true });
  };

  const handleRetry = () => {
    handleFormSubmit();
  };

  const handleTestPastDate = () => {
    if (!pastDateInput) return;
    const trimmedCrop = crop.trim();
    if (!trimmedCrop || !isPotatoCrop(trimmedCrop)) {
      handleFormSubmit();
      return;
    }
    setActivePreset(null);
    setUnsupportedCrop(null);
    setSubmittedCrop(crop);
    setAsOf(pastDateInput);
    const req = buildValidatedRequest(pastDateInput);
    if (!req) return;
    void executeAdvice(req, { scrollPhone: true });
  };

  const handleResetLatest = () => {
    setAsOf(null);
    const req = buildValidatedRequest(null);
    if (!req) return;
    void executeAdvice(req);
  };

  const handleRevealActual = async () => {
    if (!asOf || !lastRequest || !adviceData) return;
    setIsRevealing(true);
    setOutcomeError(null);
    try {
      const res = await getActual(lastRequest.mandi, asOf);
      const valid = res.prices.filter(
        (r): r is { date: string; price: number } => r.price !== null,
      );
      const lastValid = valid[valid.length - 1];
      if (valid.length > 0 && lastValid) {
        const day7Row = res.prices[6];
        const fallbackMid =
          valid[Math.min(valid.length - 1, Math.floor(valid.length / 2))];
        const day7 =
          day7Row && day7Row.price !== null
            ? day7Row.price
            : (fallbackMid?.price ?? lastValid.price);
        const day14 = lastValid.price;
        setOutcomeSnapshot({
          date: asOf,
          p7: day7,
          p14: day14,
          today: adviceData.today_price,
        });
      } else {
        setOutcomeSnapshot(null);
        setOutcomeError(
          formatTemplate(pack.outcomeUnavailable, { date: asOf }),
        );
      }
    } catch (err) {
      setOutcomeSnapshot(null);
      if (err instanceof ApiRequestError) {
        setOutcomeError(err.error);
      } else {
        setOutcomeError(
          formatTemplate(pack.outcomeUnavailable, { date: asOf }),
        );
      }
    } finally {
      setIsRevealing(false);
    }
  };

  const handleTabSelect = useCallback(
    (tab: AppTab) => {
      setActiveTab(tab);
      if (tab === 'advice') {
        globalThis.setTimeout(() => {
          const prefersReduced =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo?.({
            top: 0,
            behavior: prefersReduced ? 'auto' : 'smooth',
          });
        }, 0);
        return;
      }
      if (isDesktop && tab === 'prices') {
        globalThis.setTimeout(() => {
          chartSectionRef.current?.scrollIntoView?.({
            behavior: 'smooth',
            block: 'start',
          });
          chartSectionRef.current?.focus({ preventScroll: true });
        }, 0);
      }
    },
    [isDesktop],
  );

  const renderedOutcomeText = outcomeSnapshot
    ? formatTemplate(pack.outcomeSummary, {
        date: outcomeSnapshot.date,
        p7: formatPerUnitNumber(outcomeSnapshot.p7, unit, true),
        p14: formatPerUnitNumber(outcomeSnapshot.p14, unit, true),
        today: formatPerUnitNumber(outcomeSnapshot.today, unit, true),
      })
    : outcomeError;

  const adaptedForecast = useMemo(
    () =>
      adaptToForecastResponse({
        history: historyData,
        advice: adviceData,
        rangeDays,
        unit,
        arrivals: asOf ? null : (mockForecastWithArrivals?.arrivals ?? null),
      }),
    [
      historyData,
      adviceData,
      rangeDays,
      unit,
      asOf,
      mockForecastWithArrivals?.arrivals,
    ],
  );

  const activeMandiDisplay = pack.mandiNames[mandi] || mandi;
  const otherMandiDisplay = pack.mandiNames[otherMandiId] || otherMandiId;
  const activeDay7Qtl = adviceData?.forecast.find((f) => f.days === 7)?.mid ?? null;
  const otherDay7Qtl = otherMandiForecast?.forecast[7]?.p50 ?? null;
  const formatMandiDay7 = (valQtl: number | null) => {
    if (valQtl === null) return '—';
    const val =
      unit === 'kg' ? perUnitCostFromPerQuintal(valQtl, 'kg') : Math.round(valQtl);
    return formatRupee(val, unit === 'kg' ? 2 : 0);
  };
  const isMockData = Boolean(adviceData?.is_sample) || isMockEnabled();

  const navTabs: { id: AppTab; label: string }[] = [
    { id: 'advice', label: t('tabs.advice') },
    { id: 'prices', label: t('tabs.prices') },
    { id: 'weather', label: t('tabs.weather') },
    { id: 'schemes', label: t('tabs.schemes') },
    { id: 'business', label: t('tabs.business') },
  ];

  const renderCompareMandisStrip = () => (
    <section
      aria-labelledby="compare-mandis-heading"
      className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3"
    >
      <div className="flex items-center gap-1">
        <ArrowLeftRight size={18} aria-hidden="true" className="shrink-0 text-primary" />
        <h3 id="compare-mandis-heading" className="text-base font-bold text-text">
          {t('compareMandis.heading')}
        </h3>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1">
        <div className="rounded-xl border border-primary/25 bg-primary-soft/45 p-2">
          <p className="text-sm font-bold text-primary-dark">{activeMandiDisplay}</p>
          <p className="mt-0.5 text-xs font-medium text-text-muted">
            {t('compareMandis.day7Label')}
          </p>
          <p className="text-lg font-bold text-text">
            {formatMandiDay7(activeDay7Qtl)}
          </p>
        </div>
        <div className="rounded-xl border border-background-muted bg-background p-2">
          <p className="text-sm font-bold text-text">{otherMandiDisplay}</p>
          <p className="mt-0.5 text-xs font-medium text-text-muted">
            {t('compareMandis.day7Label')}
          </p>
          <p className="text-lg font-bold text-text">
            {loadingOtherMandi && otherDay7Qtl === null
              ? t('compareMandis.loading')
              : formatMandiDay7(otherDay7Qtl)}
          </p>
        </div>
      </div>
      <p className="mt-1 text-xs text-text-muted">{t('compareMandis.note')}</p>
    </section>
  );

  const renderPriceChartBlock = (chartHeight: number) => (
    <div className="flex flex-col gap-2">
      <Suspense
        fallback={
          <TabSuspenseFallback
            label={t('prices.loadingLabel')}
            height={chartHeight}
          />
        }
      >
        <PriceChart
          mandiName={activeMandiDisplay}
          forecast={adaptedForecast}
          loading={screenMode === 'loading'}
          error={null}
          chartHeight={chartHeight}
          unit={unit}
          rangeDays={rangeDays}
          onChangeRange={setRangeDays}
          isOffline={offlineActive}
          isSaved={offlineActive && adaptedForecast !== null}
          onRetry={handleRetry}
        />
      </Suspense>
      {renderCompareMandisStrip()}
    </div>
  );

  const renderWeatherBlock = () => (
    <Suspense
      fallback={<TabSuspenseFallback label={t('weather.loadingLabel')} />}
    >
      <WeatherPanel
        defaultLocation={activeMandiDisplay}
        isOnline={isOnline}
      />
    </Suspense>
  );

  const renderSchemesBlock = () => (
    <Suspense
      fallback={<TabSuspenseFallback label={t('schemes.heading')} />}
    >
      <SchemesPanel />
    </Suspense>
  );

  const renderBusinessBlock = () => (
    <Suspense
      fallback={<TabSuspenseFallback label={t('business.heading')} />}
    >
      <BusinessPanel onOpenSchemes={() => setActiveTab('schemes')} />
    </Suspense>
  );

  const renderMainDesk = () => (
    <div className="desk-layout">
      <AdviceForm
        pack={pack}
        mandis={mandis}
        crop={crop}
        mandi={mandi}
        quantity={quantity}
        unit={unit}
        storage={storage}
        rent={rent}
        transport={transport}
        activePreset={activePreset}
        validationError={validationError}
        isLoading={screenMode === 'loading'}
        isStale={isSlipStale}
        thumbSrc={adminConfig.images.formThumb}
        onSelectPreset={handleSelectPreset}
        onChangeCrop={(val) => {
          setActivePreset(null);
          setCrop(val);
          if (validationError && val.trim()) {
            setValidationError(null);
          }
        }}
        onChangeMandi={(val) => {
          setActivePreset(null);
          setMandi(val);
        }}
        onChangeQuantity={(val) => {
          setActivePreset(null);
          setQuantity(val);
        }}
        onChangeUnit={(nextUnit) => {
          void handleChangeUnit(nextUnit);
        }}
        onChangeStorage={handleChangeStorage}
        onChangeRent={(val) => {
          setActivePreset(null);
          setRent(val);
        }}
        onChangeTransport={(val) => {
          setActivePreset(null);
          setTransport(val);
        }}
        onSubmit={handleFormSubmit}
      />

      <div className="board-column">
        {screenMode !== 'unsupported' && (
          <PastModeBanner
            asOf={asOf}
            pack={pack}
            onResetLatest={handleResetLatest}
          />
        )}

        <StateBanner
          mode={screenMode}
          message={stateMessage}
          pack={pack}
          onRetry={handleRetry}
        />

        {screenMode === 'ready' && adviceData && lastRequest && historyData && (
          <>
            <div className="grid grid-cols-1 gap-2 xl:grid-cols-2 xl:items-start">
              <ResultSlip
                advice={adviceData}
                request={lastRequest}
                unit={unit}
                isStale={isSlipStale}
                pack={pack}
                animateSlip={animateSlip}
                animationKey={animationKey}
                slipRef={slipRef}
                onUpdateAdvice={handleFormSubmit}
              />

              <MessagePreview
                advice={adviceData}
                request={lastRequest}
                lang={lang}
                pack={pack}
              />
            </div>

            {isDesktop && (
              <div
                ref={chartSectionRef}
                tabIndex={-1}
                className="focus:outline-none"
              >
                {renderPriceChartBlock(340)}
              </div>
            )}
          </>
        )}

        {screenMode !== 'unsupported' && (
          <details className="rounded-xl border border-background-muted bg-background-card shadow-sm">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-2 py-1 text-base font-bold text-text hover:bg-background-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <span>{pack.timeTravelTitle}</span>
              <ChevronDown size={18} aria-hidden="true" className="text-text-muted" />
            </summary>
            <div className="border-t border-background-muted p-2">
              <TimeTravelSection
                pack={pack}
                pastDateInput={pastDateInput}
                activeAsOf={asOf}
                isRevealing={isRevealing}
                outcomeText={renderedOutcomeText}
                onChangePastDate={setPastDateInput}
                onTestPastDate={handleTestPastDate}
                onRevealActual={() => {
                  void handleRevealActual();
                }}
              />
            </div>
          </details>
        )}

        <section
          aria-labelledby="reference-visuals-heading"
          className="board-section"
        >
          <h2 id="reference-visuals-heading" className="section-title mb-2">
            {t('referenceVisuals.heading')}
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <figure className="overflow-hidden rounded-xl border border-background-muted bg-background-card shadow-sm">
              <img
                src={adminConfig.images.harvest}
                alt={t('referenceVisuals.harvestAlt')}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <figcaption className="p-2">
                <p className="text-base font-bold text-primary-dark">
                  {textOverrides.harvestTitle || t('referenceVisuals.harvestTitle')}
                </p>
                <p className="mt-0.5 text-sm text-text-muted">
                  {textOverrides.harvestCaption || t('referenceVisuals.harvestCaption')}
                </p>
              </figcaption>
            </figure>

            <figure className="overflow-hidden rounded-xl border border-background-muted bg-background-card shadow-sm">
              <img
                src={adminConfig.images.storage}
                alt={t('referenceVisuals.storageAlt')}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <figcaption className="p-2">
                <p className="text-base font-bold text-primary-dark">
                  {textOverrides.storageTitle || t('referenceVisuals.storageTitle')}
                </p>
                <p className="mt-0.5 text-sm text-text-muted">
                  {textOverrides.storageCaption || t('referenceVisuals.storageCaption')}
                </p>
              </figcaption>
            </figure>

            <figure className="overflow-hidden rounded-xl border border-background-muted bg-background-card shadow-sm">
              <img
                src={adminConfig.images.market}
                alt={t('referenceVisuals.marketAlt')}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <figcaption className="p-2">
                <p className="text-base font-bold text-primary-dark">
                  {textOverrides.marketTitle || t('referenceVisuals.marketTitle')}
                </p>
                <p className="mt-0.5 text-sm text-text-muted">
                  {textOverrides.marketCaption || t('referenceVisuals.marketCaption')}
                </p>
              </figcaption>
            </figure>

            <figure className="overflow-hidden rounded-xl border border-background-muted bg-background-card shadow-sm">
              <img
                src={adminConfig.images.mobile}
                alt={t('referenceVisuals.mobileAlt')}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <figcaption className="p-2">
                <p className="text-base font-bold text-primary-dark">
                  {textOverrides.mobileTitle || t('referenceVisuals.mobileTitle')}
                </p>
                <p className="mt-0.5 text-sm text-text-muted">
                  {textOverrides.mobileCaption || t('referenceVisuals.mobileCaption')}
                </p>
              </figcaption>
            </figure>
          </div>
        </section>
      </div>
    </div>
  );

  useEffect(() => {
    const handlePopState = () => {
      if (isAdminPath()) {
        const current = readAuthSession();
        if (isAdminSession(current)) {
          setAdminPageOpen(true);
          setAuthPageMode(null);
        } else {
          setAdminPageOpen(false);
          setAuthPageMode('admin');
        }
      } else {
        setAdminPageOpen(false);
        setAuthPageMode(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleAuthSuccess = (session: UserSession) => {
    setUserSession(session);
    setAuthPageMode(null);
    if (isAdminSession(session)) {
      setAdminPageOpen(true);
      syncAdminUrl(true);
    } else if (isAdminPath()) {
      syncAdminUrl(false);
    }
    if (session.mandi !== mandi) {
      setMandi(session.mandi);
      const req = buildValidatedRequest(asOf);
      if (req) {
        void executeAdvice({ ...req, mandi: session.mandi });
      }
    }
  };

  const handleSignOut = () => {
    signOutUser();
    setUserSession(null);
    setAdminPageOpen(false);
    syncAdminUrl(false);
  };

  const handleAdminSave = (nextConfig: AdminConfig) => {
    setAdminConfig(nextConfig);
    if (lastRequest) {
      void executeAdvice(lastRequest, { skipSlipAnimation: true });
    }
  };

  const handleBrandClick = () => {
    setMenuOpen(false);
    if (onReturnToIntro) {
      onReturnToIntro();
      return;
    }
    window.location.reload();
  };

  const openAdminPanel = () => {
    setAdminPageOpen(true);
    syncAdminUrl(true);
  };

  const closeAdminOrAuth = () => {
    setAdminPageOpen(false);
    setAuthPageMode(null);
    syncAdminUrl(false);
  };

  const isAdmin = isAdminSession(userSession);

  if (adminPageOpen && isAdmin) {
    return (
      <AdminPage
        config={adminConfig}
        onSaveConfig={handleAdminSave}
        onBack={closeAdminOrAuth}
      />
    );
  }

  if (authPageMode !== null) {
    return (
      <AuthPage
        initialMode={authPageMode}
        adminOnly={authPageMode === 'admin'}
        mandis={mandis}
        defaultMandi={mandi}
        onSuccess={handleAuthSuccess}
        onBack={closeAdminOrAuth}
      />
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-text lg:flex-row">
      <a className="skip-link" href="#main-content">
        {pack.skipToMain}
      </a>

      {isDesktop && (
        <LeftMenuBar
          variant="sidebar"
          activeTab={activeTab}
          onSelectTab={handleTabSelect}
          onOpenHowItWorks={() => setHowItWorksOpen(true)}
          onOpenAdmin={isAdmin ? openAdminPanel : undefined}
          userSession={userSession}
          onOpenAuth={(mode = 'login') => setAuthPageMode(mode)}
          onSignOut={handleSignOut}
          onBrandClick={handleBrandClick}
          isMockData={isMockData}
          canInstall={canInstall}
          showIosHint={showIosHint}
          onInstall={() => {
            void promptInstall();
          }}
          onDismissInstall={dismissInstall}
        />
      )}

      <div
        className={`flex min-w-0 flex-1 flex-col overflow-x-clip ${
          !isTabletUp ? 'pb-[calc(76px+env(safe-area-inset-bottom))]' : ''
        }`}
      >
        {!isDesktop && (
          <header className="board-header sticky top-0 z-20">
            <div className="board-header-inner flex-nowrap">
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-label={t('menu.open')}
                  aria-expanded={menuOpen}
                  className="inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-background-muted bg-background-card text-text transition-colors hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <Menu size={20} aria-hidden="true" />
                </button>
                <div className="brand-block min-w-0">
                  <div className="brand-title-row">
                    <h1 className="brand-name">
                      <button
                        type="button"
                        onClick={handleBrandClick}
                        className="cursor-pointer rounded text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {t('appName')}
                      </button>
                    </h1>
                    <span className="crop-tag">
                      {unsupportedCrop ?? pack.cropTag}
                    </span>
                    <DemoDataBadge visible={isMockData} />
                  </div>
                  <p className="brand-subtitle truncate">{pack.appSubtitle}</p>
                </div>
              </div>

              <div className="header-controls shrink-0">
                <LanguageToggle />
              </div>
            </div>

            {isTabletUp && (
              <nav
                aria-label={t('tabs.navLabel')}
                className="border-t border-background-muted bg-background-card"
              >
                <div className="mx-auto grid max-w-[720px] grid-cols-5 px-3">
                  {navTabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => handleTabSelect(tab.id)}
                        className={`min-h-[48px] border-b-2 px-2 py-1 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                          isActive
                            ? 'border-primary text-primary'
                            : 'border-transparent text-text-muted hover:text-text'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
          </header>
        )}

        {isDesktop && (
          <div className="border-b border-background-muted bg-primary-soft/40">
            <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="flex flex-wrap items-center gap-1">
                <span className="crop-tag">
                  {unsupportedCrop ?? pack.cropTag}
                </span>
                <p className="text-base font-medium text-text">
                  {pack.appSubtitle}
                </p>
              </div>
              <span className="rounded-full bg-background-card px-2 py-0.5 text-sm font-semibold text-primary-dark shadow-sm">
                {pilotMandisLabel}
              </span>
            </div>
          </div>
        )}

        <AdvisorOfflineBanner
          active={offlineActive}
          cachedDate={offlineCachedDate}
          pack={pack}
        />

        {!isDesktop && (canInstall || showIosHint) && (
          <div className="mx-auto w-full max-w-[720px] px-2 pt-2">
            <InstallPrompt
              variant="card"
              canInstall={canInstall}
              showIosHint={showIosHint}
              onInstall={() => {
                void promptInstall();
              }}
              onDismiss={dismissInstall}
            />
          </div>
        )}

        <main id="main-content" className="flex-1">
          {isDesktop ? (
            activeTab === 'weather' ? (
              renderWeatherBlock()
            ) : activeTab === 'schemes' ? (
              renderSchemesBlock()
            ) : activeTab === 'business' ? (
              renderBusinessBlock()
            ) : (
              renderMainDesk()
            )
          ) : (
            <>
              {activeTab === 'advice' && renderMainDesk()}
              {activeTab === 'prices' && (
                <div className="mx-auto w-full max-w-[720px] px-2 py-2 md:px-3">
                  {renderPriceChartBlock(280)}
                </div>
              )}
              {activeTab === 'weather' && renderWeatherBlock()}
              {activeTab === 'schemes' && renderSchemesBlock()}
              {activeTab === 'business' && renderBusinessBlock()}
            </>
          )}
        </main>

        <footer className="board-footer w-full">
          <p>{pack.footerNote}</p>
        </footer>
      </div>

      {!isDesktop && (
        <LeftMenuBar
          variant="drawer"
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          activeTab={activeTab}
          onSelectTab={handleTabSelect}
          onOpenHowItWorks={() => setHowItWorksOpen(true)}
          onOpenAdmin={isAdmin ? openAdminPanel : undefined}
          userSession={userSession}
          onOpenAuth={(mode = 'login') => setAuthPageMode(mode)}
          onSignOut={handleSignOut}
          onBrandClick={handleBrandClick}
          isMockData={isMockData}
          canInstall={canInstall}
          showIosHint={showIosHint}
          onInstall={() => {
            void promptInstall();
          }}
          onDismissInstall={dismissInstall}
        />
      )}

      {!isDesktop && isSlipStale && activeTab === 'advice' && (
        <div className="fixed inset-x-2 bottom-9 z-30 mx-auto max-w-[440px] md:bottom-3">
          <button
            type="button"
            onClick={handleFormSubmit}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border-2 border-primary-dark bg-primary px-2 py-1 text-base font-bold text-white shadow-lg transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <span>{pack.slipStaleNotice}</span>
            <span>{t('referenceVisuals.updateAdvice')} →</span>
          </button>
        </div>
      )}

      {!isTabletUp && (
        <BottomTabBar activeTab={activeTab} onChange={handleTabSelect} />
      )}

      <UpdateToast />
      <HowItWorksModal
        open={howItWorksOpen}
        onClose={() => setHowItWorksOpen(false)}
        images={{
          step1: adminConfig.images.formThumb,
          step2: adminConfig.images.storage,
          step3: adminConfig.images.ledger,
        }}
      />
    </div>
  );
}

export default Home;
