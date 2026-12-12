import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Code2,
  Github,
  Landmark,
  Mail,
  MessageCircle,
  Sprout,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CircularText from '../components/CircularText';
import CurvedLoop from '../components/CurvedLoop';
import type { AppTab } from '../components/BottomTabBar';
import { DEFAULT_ADMIN_IMAGES, readAdminConfig } from '../lib/adminConfig';

interface IntroFlowPageProps {
  onEnter: (initialTab?: AppTab) => void;
}

export function IntroFlowPage({ onEnter }: IntroFlowPageProps) {
  const { t, i18n } = useTranslation();
  const isOdia = i18n.language.startsWith('or');
  const reduceMotion = useReducedMotion();
  const adminConfig = readAdminConfig();
  const heroImage =
    adminConfig.images.formThumb || DEFAULT_ADMIN_IMAGES.formThumb;

  const slides = [
    {
      src: '/images/front-farmers-mobile.jpg',
      title: t('intro.slide1Title'),
      alt: t('intro.slide1Alt'),
    },
    {
      src: '/images/front-potato-mandi.jpg',
      title: t('intro.slide2Title'),
      alt: t('intro.slide2Alt'),
    },
    {
      src: '/images/front-onion-mandi.jpg',
      title: t('intro.slide3Title'),
      alt: t('intro.slide3Alt'),
    },
  ];

  const [slideIndex, setSlideIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [sliderPaused, setSliderPaused] = useState(false);

  useEffect(() => {
    if (sliderPaused || reduceMotion) return undefined;
    const timer = window.setInterval(() => {
      setSlideDirection(1);
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [sliderPaused, reduceMotion, slides.length]);

  const goToSlide = (nextIdx: number) => {
    const normalized = (nextIdx + slides.length) % slides.length;
    setSlideDirection(normalized >= slideIndex ? 1 : -1);
    setSlideIndex(normalized);
  };

  const handleLanguageSwitch = (nextLang: 'en' | 'or') => {
    if (i18n.language !== nextLang) {
      void i18n.changeLanguage(nextLang);
    }
  };

  const flowSteps: {
    id: AppTab;
    title: string;
    desc: string;
    Icon: typeof Sprout;
  }[] = [
    {
      id: 'advice',
      title: t('intro.step1Title'),
      desc: t('intro.step1Desc'),
      Icon: Sprout,
    },
    {
      id: 'schemes',
      title: t('intro.step2Title'),
      desc: t('intro.step2Desc'),
      Icon: Landmark,
    },
    {
      id: 'business',
      title: t('intro.step3Title'),
      desc: t('intro.step3Desc'),
      Icon: Briefcase,
    },
  ];

  const activeSlide = slides[slideIndex] ?? slides[0]!;

  return (
    <div
      className="flex min-h-screen flex-col justify-between bg-background text-text"
      style={{
        background:
          'radial-gradient(circle at 50% 22%, #FBF6EC 0%, #F2E9D8 65%, #E6DAC3 100%)',
      }}
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
            <Sprout size={18} aria-hidden="true" />
          </span>
          <div>
            <span className="text-base font-bold tracking-tight text-text">
              {t('intro.title')}
            </span>
            <span className="ml-1 hidden rounded-full border border-primary/25 bg-primary-soft px-1 py-0.5 text-xs font-semibold text-primary-dark sm:inline-block">
              {t('intro.badge')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <div
            className="inline-flex rounded-xl border border-background-muted bg-background-card p-0.5"
            role="group"
            aria-label={t('language.label')}
          >
            <button
              type="button"
              onClick={() => handleLanguageSwitch('en')}
              aria-pressed={!isOdia}
              className={`min-h-[36px] rounded-xl px-2 py-0.5 text-xs font-bold transition-colors ${
                !isOdia
                  ? 'bg-primary text-white'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => handleLanguageSwitch('or')}
              aria-pressed={isOdia}
              className={`min-h-[36px] rounded-xl px-2 py-0.5 text-xs font-bold transition-colors ${
                isOdia
                  ? 'bg-primary text-white'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              ଓଡ଼ିଆ
            </button>
          </div>

          <button
            type="button"
            onClick={() => onEnter('advice')}
            className="min-h-[36px] rounded-xl px-2 py-0.5 text-xs font-bold text-primary-dark underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {t('intro.skip')}
          </button>
        </div>
      </header>

      {/* Main Intro Flow Hero */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-3 py-3">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="flex w-full flex-col items-center text-center"
        >
          {/* CircularText Focal Emblem with FasalDrishti & Image */}
          <div className="relative flex flex-col items-center">
            <div className="rounded-full border border-primary/20 bg-background-card/85 p-2 shadow-lg backdrop-blur">
              <CircularText
                text="FASALDRISHTI • ODISHA MANDI • "
                onHover="speedUp"
                direction="clockwise"
                spinDuration={20}
                size={260}
                fontSize={16}
                fontWeight={800}
                color="#1E5631"
                ring
                ringColor="rgba(30, 86, 49, 0.25)"
                draggable
                hoverTilt={18}
              >
                <div className="h-[148px] w-[148px] overflow-hidden rounded-full border-4 border-background-card shadow-md ring-2 ring-primary/35">
                  <img
                    src={heroImage}
                    alt={t('referenceVisuals.fieldAlt')}
                    draggable={false}
                    className="pointer-events-none h-full w-full select-none object-cover"
                  />
                </div>
              </CircularText>
            </div>
            <p className="mt-2 rounded-full border border-background-muted bg-background-card px-2 py-0.5 text-xs font-semibold text-text-muted shadow-sm">
              {t('intro.ringHint')}
            </p>
          </div>

          {/* Sliding Light-Background Photo Showcase (right after circle) */}
          <section
            aria-label={activeSlide.title}
            onMouseEnter={() => setSliderPaused(true)}
            onMouseLeave={() => setSliderPaused(false)}
            className="mt-3 w-full max-w-3xl rounded-2xl border border-primary/15 bg-white/85 p-2 shadow-sm backdrop-blur-sm"
          >
            <div className="relative h-[180px] w-full overflow-hidden rounded-xl bg-background-card sm:h-[220px]">
              <AnimatePresence initial={false} mode="popLayout" custom={slideDirection}>
                <motion.div
                  key={activeSlide.src}
                  custom={slideDirection}
                  variants={{
                    enter: (dir: number) =>
                      reduceMotion
                        ? { opacity: 0 }
                        : { x: `${dir * 100}%`, opacity: 0.35 },
                    center: { x: 0, opacity: 1 },
                    exit: (dir: number) =>
                      reduceMotion
                        ? { opacity: 0 }
                        : { x: `${dir * -100}%`, opacity: 0.35 },
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 h-full w-full"
                >
                  <img
                    src={activeSlide.src}
                    alt={activeSlide.alt}
                    className="h-full w-full object-cover"
                  />
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                aria-label={t('intro.slidePrev')}
                onClick={() => goToSlide(slideIndex - 1)}
                className="absolute left-1 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-primary/20 bg-white/90 text-primary-dark shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label={t('intro.slideNext')}
                onClick={() => goToSlide(slideIndex + 1)}
                className="absolute right-1 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full border border-primary/20 bg-white/90 text-primary-dark shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-left text-xs font-bold text-primary-dark sm:text-sm">
                {activeSlide.title}
              </p>
              <div className="flex items-center gap-1">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.src}
                    type="button"
                    aria-label={slide.title}
                    aria-pressed={idx === slideIndex}
                    onClick={() => goToSlide(idx)}
                    className={`h-[10px] rounded-full transition-all ${
                      idx === slideIndex
                        ? 'w-3 bg-primary'
                        : 'w-[10px] bg-primary/25 hover:bg-primary/45'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>

          <h1 className="mt-3 max-w-2xl text-2xl font-bold leading-tight text-text sm:text-3xl">
            {t('intro.headline')}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-text-muted sm:text-base">
            {t('intro.subtitle')}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onEnter('advice')}
              className="inline-flex min-h-[52px] items-center gap-1 rounded-xl border border-primary-dark bg-primary px-4 py-1 text-base font-bold text-white shadow-md transition-transform hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>{t('intro.enterButton')}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>

          {/* 3-Step Flow Strip */}
          <div className="mt-4 grid w-full grid-cols-1 gap-2 text-left sm:grid-cols-3">
            {flowSteps.map(({ id, title, desc, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onEnter(id)}
                className="group flex flex-col gap-1 rounded-xl border border-background-muted bg-background-card p-2 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-xl bg-primary-soft text-primary-dark">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <ArrowRight
                    size={15}
                    aria-hidden="true"
                    className="text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </div>
                <p className="text-sm font-bold text-text">{title}</p>
                <p className="text-xs text-text-muted">{desc}</p>
              </button>
            ))}
          </div>
        </motion.div>
      </main>

      <footer className="w-full border-t border-background-muted py-3 text-text-muted">
        <div className="mb-2 w-full">
          <CurvedLoop
            marqueeText={t('footer.marquee')}
            shape="arc"
            speed={1.5}
            curveAmount={140}
            direction="left"
            fontSize={56}
            fontWeight={800}
            color="#1E5631"
            separator="✦"
            separatorColor="#C2410C"
            edgeFade={0.2}
            interactive
            pauseOnHover
          />
        </div>

        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 px-3 sm:flex-row">
          <p className="text-xs font-medium text-text-muted">
            {t('intro.title')} • {t('intro.badge')}
          </p>

          <nav
            aria-label={t('footer.connectLabel')}
            className="flex flex-wrap items-center justify-center gap-1"
          >
            <a
              href="https://github.com/pabitralenka07"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-background-muted bg-background-card px-2 py-0.5 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary-dark"
            >
              <Github size={14} aria-hidden="true" />
              <span>{t('footer.github')}</span>
            </a>
            <a
              href="https://github.com/pabitralenka07/FasalDristi"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-background-muted bg-background-card px-2 py-0.5 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary-dark"
            >
              <Code2 size={14} aria-hidden="true" />
              <span>{t('footer.repository')}</span>
            </a>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                'FasalDrishti — Odisha Smart Mandi Advisor: https://github.com/pabitralenka07/FasalDristi',
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-background-muted bg-background-card px-2 py-0.5 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary-dark"
            >
              <MessageCircle size={14} aria-hidden="true" />
              <span>{t('footer.whatsapp')}</span>
            </a>
            <a
              href="mailto:pabitralenka489@gmail.com"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-background-muted bg-background-card px-2 py-0.5 text-xs font-bold text-text transition-colors hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary-dark"
            >
              <Mail size={14} aria-hidden="true" />
              <span>{t('footer.email')}</span>
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default IntroFlowPage;
