import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { MandiId, MandiInfo, StorageType, Unit } from '../types/advisor';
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
  validationError: string | null;
  isLoading: boolean;
  isStale?: boolean;
  thumbSrc?: string;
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
  validationError,
  isLoading,
  isStale = false,
  thumbSrc = '/images/odisha-potato-field.jpg',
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
            disabled={mandis.length === 0}
            required
          >
            {mandis.length === 0 ? (
              <option value="">{pack.noMandiOption}</option>
            ) : (
              mandis.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                  data-first-date={m.first_date ?? ''}
                  data-last-date={m.last_date ?? ''}
                >
                  {pack.mandiNames[m.id] ||
                    (m.district ? `${m.name} (${m.district})` : m.name)}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="crop-input">
            {pack.cropLabel}
          </label>
          <input
            id="crop-input"
            name="crop"
            type="text"
            list="crop-suggestions"
            className="field-input"
            value={crop}
            placeholder={pack.cropPlaceholder}
            onChange={(e) => onChangeCrop(e.target.value)}
            required
          />
          <datalist id="crop-suggestions">
            {pack.cropSuggestions.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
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
