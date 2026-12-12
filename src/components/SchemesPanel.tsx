import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Landmark,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FARMER_SCHEMES,
  type FarmerScheme,
  type SchemeLevel,
  type SchemeTopicGroup,
} from '../data/schemes';

type LevelFilter = 'all' | SchemeLevel;
type TopicFilter = 'all' | SchemeTopicGroup;

const TOPIC_FILTERS: { id: TopicFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'schemes.groups.all' },
  { id: 'income', labelKey: 'schemes.groups.income' },
  { id: 'creditInsurance', labelKey: 'schemes.groups.creditInsurance' },
  { id: 'priceSupport', labelKey: 'schemes.groups.priceSupport' },
  { id: 'irrigationMachinery', labelKey: 'schemes.groups.irrigationMachinery' },
  { id: 'enterpriseOrganic', labelKey: 'schemes.groups.enterpriseOrganic' },
];

function matchesSearch(scheme: FarmerScheme, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return [
    scheme.name,
    scheme.nameOr,
    scheme.level,
    scheme.levelOr,
    scheme.category,
    scheme.categoryOr,
    scheme.purpose,
    scheme.purposeOr,
    scheme.keyBenefit,
    scheme.keyBenefitOr,
    scheme.odishaExample,
    scheme.odishaExampleOr,
    scheme.summary,
    scheme.summaryOr,
  ]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

export function SchemesPanel() {
  const { t, i18n } = useTranslation();
  const isOdia = i18n.language.startsWith('or');

  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedNos, setExpandedNos] = useState<number[]>([]);

  const odishaCount = useMemo(
    () => FARMER_SCHEMES.filter((s) => s.level === 'Odisha').length,
    [],
  );
  const centralCount = useMemo(
    () => FARMER_SCHEMES.filter((s) => s.level === 'Central').length,
    [],
  );

  const filteredSchemes = useMemo(() => {
    const trimmed = searchQuery.trim();
    return FARMER_SCHEMES.filter((scheme) => {
      if (levelFilter !== 'all' && scheme.level !== levelFilter) return false;
      if (topicFilter !== 'all' && scheme.topicGroup !== topicFilter) return false;
      return matchesSearch(scheme, trimmed);
    });
  }, [levelFilter, topicFilter, searchQuery]);

  const toggleExpanded = (no: number) => {
    setExpandedNos((prev) =>
      prev.includes(no) ? prev.filter((item) => item !== no) : [...prev, no],
    );
  };

  const resetFilters = () => {
    setLevelFilter('all');
    setTopicFilter('all');
    setSearchQuery('');
  };

  return (
    <section
      aria-labelledby="schemes-heading"
      className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-2 py-2 md:px-3 md:py-3"
    >
      <div className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3">
        <div className="flex items-start gap-1">
          <Landmark
            size={22}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary"
          />
          <div>
            <h2 id="schemes-heading" className="text-xl font-bold text-text">
              {t('schemes.heading')}
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              {t('schemes.subheading')}
            </p>
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-2">
          <div className="relative">
            <Search
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="search"
              aria-label={t('schemes.searchLabel')}
              placeholder={t('schemes.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="field-input has-leading-icon has-trailing-icon"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('schemes.clearFilters')}
                className="absolute right-1 top-1/2 inline-flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {(
              [
                ['all', t('schemes.allCount', { count: FARMER_SCHEMES.length })],
                ['Odisha', t('schemes.odishaCount', { count: odishaCount })],
                ['Central', t('schemes.centralCount', { count: centralCount })],
              ] as const
            ).map(([level, label]) => (
              <button
                key={level}
                type="button"
                aria-pressed={levelFilter === level}
                onClick={() => setLevelFilter(level)}
                className={`min-h-[40px] rounded-xl border px-2 py-0.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  levelFilter === level
                    ? 'border-primary bg-primary text-white'
                    : 'border-background-muted bg-background text-text hover:bg-background-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1">
            {TOPIC_FILTERS.map(({ id, labelKey }) => (
              <button
                key={id}
                type="button"
                aria-pressed={topicFilter === id}
                onClick={() => setTopicFilter(id)}
                className={`min-h-[36px] rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  topicFilter === id
                    ? 'border-primary bg-primary-soft text-primary-dark'
                    : 'border-background-muted bg-background text-text-muted hover:text-text'
                }`}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredSchemes.length === 0 ? (
        <div className="rounded-xl border border-background-muted bg-background-card p-3 text-center shadow-sm">
          <p className="text-base font-medium text-text-muted">
            {t('schemes.emptySearch')}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="secondary-btn mt-2"
          >
            {t('schemes.clearFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:items-start">
          {filteredSchemes.map((scheme) => {
            const title = isOdia ? scheme.nameOr : scheme.name;
            const levelLabel = isOdia ? scheme.levelOr : scheme.level;
            const categoryLabel = isOdia ? scheme.categoryOr : scheme.category;
            const purposeText = isOdia ? scheme.purposeOr : scheme.purpose;
            const benefitText = isOdia
              ? scheme.keyBenefitOr
              : scheme.keyBenefit;
            const exampleText = isOdia
              ? scheme.odishaExampleOr
              : scheme.odishaExample;
            const summaryText = isOdia ? scheme.summaryOr : scheme.summary;
            const whoText = isOdia ? scheme.whoCanApplyOr : scheme.whoCanApply;
            const howText = isOdia ? scheme.howToApplyOr : scheme.howToApply;
            const isOdisha = scheme.level === 'Odisha';
            const isExpanded = expandedNos.includes(scheme.no);
            const detailsId = `scheme-details-${scheme.no}`;

            return (
              <article
                key={scheme.no}
                className={`flex flex-col justify-between gap-2 rounded-xl border bg-background-card p-2 shadow-sm transition-colors md:p-3 ${
                  isExpanded
                    ? 'border-primary ring-1 ring-primary/25'
                    : 'border-background-muted hover:border-primary/40'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={detailsId}
                  onClick={() => toggleExpanded(scheme.no)}
                  className="flex w-full flex-col gap-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="inline-flex items-center rounded-full bg-background-muted px-1 py-0.5 text-xs font-bold text-text">
                        #{scheme.no}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-1 py-0.5 text-xs font-bold ${
                          isOdisha
                            ? 'bg-primary-soft text-primary-dark'
                            : 'bg-verdict-neutral-bg text-verdict-neutral-text'
                        }`}
                      >
                        {levelLabel}
                      </span>
                    </div>
                    <span className="rounded-xl border border-background-muted bg-background px-1 py-0.5 text-xs font-semibold text-text-muted">
                      {categoryLabel}
                    </span>
                  </div>

                  <h3 className="mt-0.5 text-lg font-bold leading-snug text-text">
                    {title}
                  </h3>

                  <p className="text-sm text-text-muted">
                    <span className="font-semibold text-text">
                      {t('schemes.purposeLabel')}:{' '}
                    </span>
                    {purposeText}
                  </p>

                  <div className="mt-1 w-full rounded-xl border border-primary/25 bg-primary-soft/50 p-2">
                    <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-primary-dark">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>{t('schemes.benefitLabel')}</span>
                    </p>
                    <p className="mt-0.5 text-sm font-bold leading-snug text-text">
                      {benefitText}
                    </p>
                  </div>

                  <div className="w-full rounded-xl border border-background-muted bg-background p-2">
                    <p className="flex items-center gap-1 text-xs font-bold text-text-muted">
                      <MapPin size={14} aria-hidden="true" className="text-primary" />
                      <span>{t('schemes.exampleLabel')}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-text">{exampleText}</p>
                  </div>

                  <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-primary">
                    {isExpanded ? (
                      <>
                        <ChevronUp size={16} aria-hidden="true" />
                        <span>{t('schemes.hideDetails')}</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown size={16} aria-hidden="true" />
                        <span>{t('schemes.readMore')}</span>
                      </>
                    )}
                  </span>
                </button>

                {isExpanded && (
                  <div
                    id={detailsId}
                    className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-background p-2 text-sm"
                  >
                    <div>
                      <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-primary-dark">
                        <BookOpen size={14} aria-hidden="true" />
                        <span>{t('schemes.summaryHeading')}</span>
                      </p>
                      <p className="mt-1 leading-relaxed text-text">
                        {summaryText}
                      </p>
                    </div>

                    <div className="border-t border-background-muted pt-1">
                      <p className="flex items-center gap-1 text-xs font-bold text-primary-dark">
                        <Users size={14} aria-hidden="true" />
                        <span>{t('schemes.whoLabel')}</span>
                      </p>
                      <p className="mt-0.5 text-text">{whoText}</p>
                    </div>

                    <div className="border-t border-background-muted pt-1">
                      <p className="text-xs font-bold text-primary-dark">
                        {t('schemes.nextStepLabel')}
                      </p>
                      <p className="mt-0.5 text-text">{howText}</p>
                    </div>
                  </div>
                )}

                <div className="border-t border-background-muted pt-1">
                  {scheme.website ? (
                    <a
                      href={scheme.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-primary bg-primary-soft/60 px-2 py-0.5 text-sm font-bold text-primary-dark transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span>{t('schemes.visitPortal')}</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="text-xs font-semibold text-text-muted">
                      {t('schemes.applyLocal')}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SchemesPanel;
