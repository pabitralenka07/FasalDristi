import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { MandiId, MandiInfo, SamplePresetKey, StorageType, Unit } from '../types/advisor';
import type { TranslationPack } from '../lib/advisorI18n';

interface AdviceFormProps {
  pack: TranslationPack;
  mandis: MandiInfo[];
  crop: string;
  mandi: MandiId;
  quantity: string;
  unit: Unit;
  storage: StorageType;
  rent: string;
  transport: string;
  activePreset: SamplePresetKey | null;
  validationError: string | null;
  isLoading: boolean;
  isStale?: boolean;
  thumbSrc?: string;
  onSelectPreset: (preset: SamplePresetKey) => void;
  onChangeCrop: (val: string) => void;
  onChangeMandi: (mandi: MandiId) => void;
  onChangeQuantity: (val: string) => void;
  onChangeUnit: (unit: Unit) => void;
  onChangeStorage: (storage: StorageType) => void;
  onChangeRent: (val: string) => void;
  onChangeTransport: (val: string) => void;
  onSubmit: () => void;
}

const STORAGE_INDEX: Record<StorageType, number> = {
  none: 0,
  home: 1,
  cold: 2
};

export function AdviceForm({
  pack,
  mandis,
  crop,
  mandi,
  quantity,
  unit,
  storage,
  rent,
  transport,
  activePreset,
  validationError,
  isLoading,
  isStale = false,
  thumbSrc = '/images/odisha-potato-field.jpg',
  onSelectPreset,
  onChangeCrop,
  onChangeMandi,
  onChangeQuantity,
  onChangeUnit,
  onChangeStorage,
  onChangeRent,
  onChangeTransport,
  onSubmit
}: AdviceFormProps) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLElement | null>(null);
  const [isSticky, setIsSticky] = useState<boolean>(false);

  useEffect(() => {
    const checkFits = () => {
      const el = panelRef.current;
      if (!el || window.innerWidth < 860) {
        setIsSticky(false);
        return;
      }
      const fitsHeight = el.scrollHeight + 36 <= window.innerHeight;
      setIsSticky(fitsHeight);
    };

    checkFits();
    window.addEventListener('resize', checkFits);
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(checkFits) : null;
    if (observer && panelRef.current) {
      observer.observe(panelRef.current);
    }

    return () => {
      window.removeEventListener('resize', checkFits);
      observer?.disconnect();
    };
  }, []);

  const storageHint =
    storage === 'none'
      ? pack.storageHintNone
      : storage === 'home'
        ? pack.storageHintHome
        : pack.storageHintCold;

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <section
      ref={panelRef}
      className={`ledger-panel${isSticky ? ' is-sticky' : ''}`}
      aria-labelledby="form-heading"
    >
      <div className="panel-head flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 id="form-heading" className="panel-title">
            {pack.formTitle}
          </h2>
          <p className="panel-note">{pack.formSubtitle}</p>
        </div>
        <img
          src={thumbSrc}
          alt=""
          aria-hidden="true"
          className="h-7 w-10 shrink-0 rounded-xl border border-background-muted object-cover shadow-sm"
        />
      </div>

      <div className="presets-block" aria-labelledby="presets-label">
        <span id="presets-label" className="field-label">
          {pack.presetsLabel}
        </span>
        <div className="preset-row">
          <button
            type="button"
            className={`preset-btn preset-sell${activePreset === 'sell' ? ' is-active' : ''}`}
            onClick={() => onSelectPreset('sell')}
          >
            <svg className="btn-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M5 12h14M13 6l6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="preset-copy">
              <strong>{pack.presetSellWord}</strong>
              <small>{pack.presetSellDesc}</small>
            </span>
          </button>

          <button
            type="button"
            className={`preset-btn preset-hold${activePreset === 'hold' ? ' is-active' : ''}`}
            onClick={() => onSelectPreset('hold')}
          >
            <svg className="btn-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 3l8 4v6c0 4.5-3.4 7.7-8 9-4.6-1.3-8-4.5-8-9V7l8-4z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="preset-copy">
              <strong>{pack.presetHoldWord}</strong>
              <small>{pack.presetHoldDesc}</small>
            </span>
          </button>

          <button
            type="button"
            className={`preset-btn preset-unsure${activePreset === 'not_sure' ? ' is-active' : ''}`}
            onClick={() => onSelectPreset('not_sure')}
          >
            <svg className="btn-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 4v10M12 18.5h.01"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
            <span className="preset-copy">
              <strong>{pack.presetUnsureWord}</strong>
              <small>{pack.presetUnsureDesc}</small>
            </span>
          </button>
        </div>
      </div>

      <form id="advice-form" className="advice-form" onSubmit={handleFormSubmit} noValidate>
        <div className="field-group">
          <label className="field-label" htmlFor="mandi-select">
            {pack.mandiLabel}
          </label>
          <select
            id="mandi-select"
            name="mandi"
            className="field-input"
            value={mandi}
            onChange={(e) => onChangeMandi(e.target.value as MandiId)}
            required
          >
            {mandis.map((m) => (
              <option key={m.id} value={m.id}>
                {pack.mandiNames[m.id] || m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <span className="field-label">{pack.cropLabel}</span>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              aria-pressed="true"
              onClick={() => onChangeCrop(pack.cropValue)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-primary bg-primary-soft px-2 py-0.5 text-sm font-bold text-primary-dark"
            >
              <span>{crop || pack.cropValue}</span>
              <span className="rounded-full bg-primary px-1 py-0.5 text-xs font-semibold text-white">
                {t('referenceVisuals.cropActive')}
              </span>
            </button>
            <span className="text-xs font-medium text-text-muted">
              {t('referenceVisuals.moreCropsSoon')}
            </span>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="quantity-input">
            {pack.quantityLabelByUnit[unit]}
          </label>
          <div className="quantity-unit-row">
            <input
              id="quantity-input"
              name="quantity_qtl"
              className="field-input num-input"
              type="number"
              min={unit === 'kg' ? '50' : '0.5'}
              max={unit === 'kg' ? '500000' : '5000'}
              step={unit === 'kg' ? '1' : '0.5'}
              value={quantity}
              onChange={(e) => onChangeQuantity(e.target.value)}
              required
            />
            <div className="unit-toggle" role="group" aria-label={pack.unitLabel}>
              <span
                className="unit-marker"
                aria-hidden="true"
                style={{ transform: `translateX(${unit === 'kg' ? 100 : 0}%)` }}
              />
              <button
                type="button"
                className="unit-btn"
                aria-pressed={unit === 'qtl'}
                onClick={() => onChangeUnit('qtl')}
              >
                {pack.unitShort.qtl}
              </button>
              <button
                type="button"
                className="unit-btn"
                aria-pressed={unit === 'kg'}
                onClick={() => onChangeUnit('kg')}
              >
                {pack.unitShort.kg}
              </button>
            </div>
          </div>
        </div>

        <fieldset className="field-group storage-fieldset">
          <legend className="field-label">{pack.storageLabel}</legend>
          <div className="segmented-control" role="radiogroup" aria-label={pack.storageLabel}>
            <span
              className="segmented-marker"
              aria-hidden="true"
              style={{ transform: `translateX(${STORAGE_INDEX[storage] * 100}%)` }}
            />
            {(['none', 'home', 'cold'] as const).map((option) => (
              <label key={option} className="segmented-option">
                <input
                  type="radio"
                  name="storage"
                  value={option}
                  checked={storage === option}
                  onChange={() => onChangeStorage(option)}
                />
                <span>
                  {option === 'none'
                    ? pack.storageNone
                    : option === 'home'
                      ? pack.storageHome
                      : pack.storageCold}
                </span>
              </label>
            ))}
          </div>
          <p className="field-hint">{storageHint}</p>
        </fieldset>

        {storage === 'cold' ? (
          <div className="field-row field-row-split">
            <div className="field-group">
              <label className="field-label" htmlFor="rent-input">
                {pack.rentLabelByUnit[unit]}
              </label>
              <input
                id="rent-input"
                name="rent_per_qtl_week"
                className="field-input num-input"
                type="number"
                min="0"
                max={unit === 'kg' ? '10' : '500'}
                step={unit === 'kg' ? '0.01' : '1'}
                value={rent}
                onChange={(e) => onChangeRent(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="transport-input">
                {pack.transportLabelByUnit[unit]}
              </label>
              <input
                id="transport-input"
                name="transport_per_qtl"
                className="field-input num-input"
                type="number"
                min="0"
                max={unit === 'kg' ? '10' : '500'}
                step={unit === 'kg' ? '0.01' : '1'}
                value={transport}
                onChange={(e) => onChangeTransport(e.target.value)}
                required
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <div className="field-group">
              <label className="field-label" htmlFor="transport-input">
                {pack.transportLabelByUnit[unit]}
              </label>
              <input
                id="transport-input"
                name="transport_per_qtl"
                className="field-input num-input"
                type="number"
                min="0"
                max={unit === 'kg' ? '10' : '500'}
                step={unit === 'kg' ? '0.01' : '1'}
                value={transport}
                onChange={(e) => onChangeTransport(e.target.value)}
                required
              />
            </div>
            <p className="inline-flex w-fit items-center rounded-xl border border-background-muted bg-background-card px-2 py-0.5 text-xs font-semibold text-text-muted">
              {t('referenceVisuals.rentNotNeeded')}
            </p>
          </div>
        )}

        {validationError && (
          <div className="form-error-inline" role="alert">
            {validationError}
          </div>
        )}

        <button
          type="submit"
          className={`primary-btn ${isStale ? 'ring-2 ring-primary ring-offset-2' : ''}`}
          id="get-advice-btn"
          disabled={isLoading}
        >
          <span>{isLoading ? pack.loadingTitle : pack.getAdviceBtn}</span>
          <svg className="btn-arrow" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 12h14M13 6l6 6-6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </form>
    </section>
  );
}
