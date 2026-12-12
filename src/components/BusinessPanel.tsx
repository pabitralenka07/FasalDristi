import {
  ArrowRight,
  Briefcase,
  Calculator,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FileText,
  Landmark,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AGRI_BUSINESS_IDEAS,
  type BudgetOption,
  type InterestOption,
  type LandOption,
} from '../data/businesses';
import { FARMER_SCHEMES } from '../data/schemes';
import { formatRupee } from '../lib/format';

interface BusinessPanelProps {
  onOpenSchemes: () => void;
}

type LandFilter = 'all' | LandOption;
type BudgetFilter = 'all' | BudgetOption;
type InterestFilter = 'all' | InterestOption;

export function BusinessPanel({ onOpenSchemes }: BusinessPanelProps) {
  const { t, i18n } = useTranslation();
  const isOdia = i18n.language.startsWith('or');

  const [landFilter, setLandFilter] = useState<LandFilter>('all');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [interestFilter, setInterestFilter] = useState<InterestFilter>('all');
  const [expandedIds, setExpandedIds] = useState<string[]>([
    AGRI_BUSINESS_IDEAS[0]?.id ?? 'potato-processing',
  ]);

  const defaultSample = AGRI_BUSINESS_IDEAS[0]!.sampleCalc;
  const [setupCostRaw, setSetupCostRaw] = useState<string>(
    String(defaultSample.setupCost),
  );
  const [monthlyCostRaw, setMonthlyCostRaw] = useState<string>(
    String(defaultSample.monthlyCost),
  );
  const [monthlySalesRaw, setMonthlySalesRaw] = useState<string>(
    String(defaultSample.monthlySales),
  );
  const [subsidyPctRaw, setSubsidyPctRaw] = useState<string>(
    String(defaultSample.subsidyPct),
  );

  const schemeByNo = useMemo(
    () => new Map(FARMER_SCHEMES.map((s) => [s.no, s])),
    [],
  );

  const filteredIdeas = useMemo(
    () =>
      AGRI_BUSINESS_IDEAS.filter((idea) => {
        if (landFilter !== 'all' && !idea.landFit.includes(landFilter)) {
          return false;
        }
        if (budgetFilter !== 'all' && !idea.budgetFit.includes(budgetFilter)) {
          return false;
        }
        if (interestFilter !== 'all' && idea.interestArea !== interestFilter) {
          return false;
        }
        return true;
      }),
    [landFilter, budgetFilter, interestFilter],
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const resetFinder = () => {
    setLandFilter('all');
    setBudgetFilter('all');
    setInterestFilter('all');
  };

  const loadSampleInCalculator = (sample: {
    setupCost: number;
    monthlyCost: number;
    monthlySales: number;
    subsidyPct: number;
  }) => {
    setSetupCostRaw(String(sample.setupCost));
    setMonthlyCostRaw(String(sample.monthlyCost));
    setMonthlySalesRaw(String(sample.monthlySales));
    setSubsidyPctRaw(String(sample.subsidyPct));
    document.getElementById('business-calculator')?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const setupCost = Math.max(0, Number(setupCostRaw) || 0);
  const monthlyCost = Math.max(0, Number(monthlyCostRaw) || 0);
  const monthlySales = Math.max(0, Number(monthlySalesRaw) || 0);
  const subsidyPct = Math.min(90, Math.max(0, Number(subsidyPctRaw) || 0));

  const netSetupCost = Math.round(setupCost * (1 - subsidyPct / 100));
  const monthlyProfit = Math.round(monthlySales - monthlyCost);
  const paybackMonths =
    monthlyProfit > 0 ? Math.max(1, Math.ceil(netSetupCost / monthlyProfit)) : null;

  return (
    <section
      aria-labelledby="business-heading"
      className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-2 py-2 md:px-3 md:py-3"
    >
      {/* Header + 3-Step Quick Finder */}
      <div className="rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3">
        <div className="flex items-start gap-1">
          <Briefcase
            size={22}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-primary"
          />
          <div>
            <h2 id="business-heading" className="text-xl font-bold text-text">
              {t('business.heading')}
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              {t('business.subheading')}
            </p>
          </div>
        </div>

        <div className="mt-2 rounded-xl border border-background-muted bg-background p-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <h3 className="text-base font-bold text-primary-dark">
              {t('business.finderTitle')}
            </h3>
            <span className="text-xs font-bold text-text-muted">
              {t('business.matchesCount', { count: filteredIdeas.length })}
            </span>
          </div>

          <div className="mt-2 flex flex-col gap-2">
            <div>
              <p className="mb-1 text-xs font-bold text-text">
                {t('business.landLabel')}
              </p>
              <div className="flex flex-wrap gap-1">
                {(['all', 'own', 'small', 'landless'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={landFilter === opt}
                    onClick={() => setLandFilter(opt)}
                    className={`min-h-[36px] rounded-xl border px-2 py-0.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      landFilter === opt
                        ? 'border-primary bg-primary text-white'
                        : 'border-background-muted bg-background-card text-text hover:bg-background-muted'
                    }`}
                  >
                    {t(`business.landOptions.${opt}`)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-bold text-text">
                {t('business.budgetLabel')}
              </p>
              <div className="flex flex-wrap gap-1">
                {(['all', 'low', 'medium', 'loan'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={budgetFilter === opt}
                    onClick={() => setBudgetFilter(opt)}
                    className={`min-h-[36px] rounded-xl border px-2 py-0.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      budgetFilter === opt
                        ? 'border-primary bg-primary text-white'
                        : 'border-background-muted bg-background-card text-text hover:bg-background-muted'
                    }`}
                  >
                    {t(`business.budgetOptions.${opt}`)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-bold text-text">
                {t('business.interestLabel')}
              </p>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    'all',
                    'processing',
                    'storage',
                    'allied',
                    'machinery',
                    'group',
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={interestFilter === opt}
                    onClick={() => setInterestFilter(opt)}
                    className={`min-h-[36px] rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      interestFilter === opt
                        ? 'border-primary bg-primary-soft text-primary-dark'
                        : 'border-background-muted bg-background-card text-text-muted hover:text-text'
                    }`}
                  >
                    {t(`business.interestOptions.${opt}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Matching Business Ideas */}
      {filteredIdeas.length === 0 ? (
        <div className="rounded-xl border border-background-muted bg-background-card p-3 text-center shadow-sm">
          <p className="text-base font-medium text-text-muted">
            {t('business.emptyMatch')}
          </p>
          <button
            type="button"
            onClick={resetFinder}
            className="secondary-btn mt-2"
          >
            <RotateCcw size={16} aria-hidden="true" />
            <span>{t('business.resetFinder')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:items-start">
          {filteredIdeas.map((idea) => {
            const isExpanded = expandedIds.includes(idea.id);
            const title = isOdia ? idea.titleOr : idea.title;
            const tagline = isOdia ? idea.taglineOr : idea.tagline;
            const summary = isOdia ? idea.summaryOr : idea.summary;
            const requirements = isOdia ? idea.requirementsOr : idea.requirements;
            const documents = isOdia ? idea.documentsOr : idea.documents;
            const whereToStart = isOdia ? idea.whereToStartOr : idea.whereToStart;
            const detailsId = `business-details-${idea.id}`;

            return (
              <article
                key={idea.id}
                className={`flex flex-col gap-2 rounded-xl border bg-background-card p-2 shadow-sm transition-colors md:p-3 ${
                  isExpanded
                    ? 'border-primary ring-1 ring-primary/25'
                    : 'border-background-muted hover:border-primary/40'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={detailsId}
                  onClick={() => toggleExpand(idea.id)}
                  className="flex w-full flex-col gap-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="rounded-full bg-primary-soft px-1 py-0.5 text-xs font-bold text-primary-dark">
                      {t(`business.interestOptions.${idea.interestArea}`)}
                    </span>
                    {idea.landFit.includes('landless') && (
                      <span className="rounded-full bg-verdict-neutral-bg px-1 py-0.5 text-xs font-bold text-verdict-neutral-text">
                        {t('business.landOptions.landless')}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-0.5 text-lg font-bold leading-snug text-text">
                    {title}
                  </h3>
                  <p className="text-sm text-text-muted">{tagline}</p>

                  <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-primary">
                    {isExpanded ? (
                      <>
                        <ChevronUp size={16} aria-hidden="true" />
                        <span>{t('business.hideDetails')}</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown size={16} aria-hidden="true" />
                        <span>{t('business.readMore')}</span>
                      </>
                    )}
                  </span>
                </button>

                {isExpanded && (
                  <div
                    id={detailsId}
                    className="flex flex-col gap-2 border-t border-background-muted pt-2 text-sm"
                  >
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-primary-dark">
                        {t('business.summaryLabel')}
                      </p>
                      <p className="mt-0.5 leading-relaxed text-text">
                        {summary}
                      </p>
                    </div>

                    <div className="rounded-xl border border-background-muted bg-background p-2">
                      <p className="flex items-center gap-1 text-xs font-bold text-primary-dark">
                        <CheckSquare size={14} aria-hidden="true" />
                        <span>{t('business.requirementsLabel')}</span>
                      </p>
                      <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-2 text-text">
                        {requirements.map((req) => (
                          <li key={req}>{req}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-background-muted bg-background p-2">
                      <p className="flex items-center gap-1 text-xs font-bold text-primary-dark">
                        <FileText size={14} aria-hidden="true" />
                        <span>{t('business.documentsLabel')}</span>
                      </p>
                      <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-2 text-text">
                        {documents.map((doc) => (
                          <li key={doc}>{doc}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-primary/25 bg-primary-soft/45 p-2">
                      <p className="flex items-center gap-1 text-xs font-bold text-primary-dark">
                        <MapPin size={14} aria-hidden="true" />
                        <span>{t('business.whereLabel')}</span>
                      </p>
                      <p className="mt-0.5 text-text">{whereToStart}</p>
                    </div>

                    <div>
                      <p className="flex items-center gap-1 text-xs font-bold text-text-muted">
                        <Landmark size={14} aria-hidden="true" className="text-primary" />
                        <span>{t('business.schemesLabel')}</span>
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {idea.matchingSchemeNos.map((no) => {
                          const scheme = schemeByNo.get(no);
                          if (!scheme) return null;
                          return (
                            <span
                              key={no}
                              className="rounded-xl border border-primary/30 bg-primary-soft/60 px-1 py-0.5 text-xs font-bold text-primary-dark"
                            >
                              #{scheme.no} {isOdia ? scheme.nameOr : scheme.name}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => loadSampleInCalculator(idea.sampleCalc)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-primary bg-primary px-2 py-0.5 text-sm font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <Calculator size={15} aria-hidden="true" />
                        <span>{t('business.testInCalc')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={onOpenSchemes}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-primary/40 bg-background px-2 py-0.5 text-sm font-bold text-primary-dark transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span>{t('business.viewSchemes')}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Business Profit & Payback Calculator (Parchi Slip Style) */}
      <div
        id="business-calculator"
        className="grid grid-cols-1 gap-3 rounded-xl border border-background-muted bg-background-card p-2 shadow-sm md:p-3 lg:grid-cols-12"
      >
        <div className="flex flex-col gap-2 lg:col-span-6">
          <div className="flex items-start gap-1">
            <Calculator
              size={20}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-primary"
            />
            <div>
              <h3 className="text-lg font-bold text-text">
                {t('business.calcTitle')}
              </h3>
              <p className="text-sm text-text-muted">
                {t('business.calcSubtitle')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="field-group">
              <label className="field-label" htmlFor="biz-setup-cost">
                {t('business.setupCostLabel')}
              </label>
              <input
                id="biz-setup-cost"
                type="number"
                min="0"
                step="1000"
                value={setupCostRaw}
                onChange={(e) => setSetupCostRaw(e.target.value)}
                className="field-input num-input"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="biz-subsidy-pct">
                {t('business.subsidyLabel')}
              </label>
              <input
                id="biz-subsidy-pct"
                type="number"
                min="0"
                max="90"
                step="5"
                value={subsidyPctRaw}
                onChange={(e) => setSubsidyPctRaw(e.target.value)}
                className="field-input num-input"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="biz-monthly-cost">
                {t('business.monthlyCostLabel')}
              </label>
              <input
                id="biz-monthly-cost"
                type="number"
                min="0"
                step="500"
                value={monthlyCostRaw}
                onChange={(e) => setMonthlyCostRaw(e.target.value)}
                className="field-input num-input"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="biz-monthly-sales">
                {t('business.monthlySalesLabel')}
              </label>
              <input
                id="biz-monthly-sales"
                type="number"
                min="0"
                step="500"
                value={monthlySalesRaw}
                onChange={(e) => setMonthlySalesRaw(e.target.value)}
                className="field-input num-input"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center lg:col-span-6">
          <div className="parchi-slip">
            <div className="parchi-perforation" aria-hidden="true" />
            <div className="parchi-body">
              <div className="slip-details-list">
                <div className="leader-row">
                  <span className="leader-label">
                    {t('business.netSetupLabel')}
                  </span>
                  <span className="leader-dots" aria-hidden="true" />
                  <span className="leader-value">
                    {formatRupee(netSetupCost)}
                  </span>
                </div>
                <div className="leader-row">
                  <span className="leader-label">
                    {t('business.monthlyProfitLabel')}
                  </span>
                  <span className="leader-dots" aria-hidden="true" />
                  <span
                    className={`leader-value ${
                      monthlyProfit > 0
                        ? 'text-verdict-hold-text'
                        : 'text-verdict-sell-text'
                    }`}
                  >
                    {formatRupee(monthlyProfit)}
                  </span>
                </div>
                <div className="leader-row">
                  <span className="leader-label">
                    {t('business.paybackLabel')}
                  </span>
                  <span className="leader-dots" aria-hidden="true" />
                  <span className="leader-value">
                    {paybackMonths !== null
                      ? t('business.paybackMonths', { months: paybackMonths })
                      : t('business.paybackNotProfitable')}
                  </span>
                </div>
              </div>
              <p className="disclaimer-line">{t('business.calcDisclaimer')}</p>
            </div>
            <div className="parchi-torn-bottom" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default BusinessPanel;
