import {
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Shield,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageToggle } from '../components/LanguageToggle';
import {
  BUILTIN_GALLERY_IMAGES,
  resetAdminConfig,
  saveAdminConfig,
  type AdminConfig,
  type LocalizedTextOverrides,
  type PhotoSlotKey,
} from '../lib/adminConfig';
import { getPack } from '../lib/advisorI18n';
import type { Language, MandiId } from '../types/advisor';

interface AdminPageProps {
  config: AdminConfig;
  onSaveConfig: (next: AdminConfig) => void;
  onBack: () => void;
}

const PHOTO_SLOTS: PhotoSlotKey[] = [
  'formThumb',
  'harvest',
  'storage',
  'market',
  'mobile',
  'ledger',
];

export function AdminPage({ config, onSaveConfig, onBack }: AdminPageProps) {
  const { t, i18n } = useTranslation();
  const activeLang: Language = i18n.language.startsWith('or') ? 'or' : 'en';

  const [draft, setDraft] = useState<AdminConfig>(() => ({
    images: { ...config.images },
    text: {
      en: { ...config.text.en },
      or: { ...config.text.or },
    },
    priceOverrides: { ...config.priceOverrides },
  }));
  const [editLang, setEditLang] = useState<Language>(activeLang);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const pack = getPack(editLang);
  const getT = i18n.getFixedT(editLang);
  const currentText = draft.text[editLang];

  const updateImage = (slot: PhotoSlotKey, value: string) => {
    setStatusMessage(null);
    setDraft((prev) => ({
      ...prev,
      images: { ...prev.images, [slot]: value },
    }));
  };

  const handleFileUpload = (
    slot: PhotoSlotKey,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateImage(slot, reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const updateTextField = (
    field: keyof LocalizedTextOverrides,
    value: string,
  ) => {
    setStatusMessage(null);
    setDraft((prev) => ({
      ...prev,
      text: {
        ...prev.text,
        [editLang]: {
          ...prev.text[editLang],
          [field]: value,
        },
      },
    }));
  };

  const updatePriceOverride = (mandiId: MandiId, raw: string) => {
    setStatusMessage(null);
    const trimmed = raw.trim();
    setDraft((prev) => {
      const nextPrices = { ...prev.priceOverrides };
      if (!trimmed) {
        delete nextPrices[mandiId];
      } else {
        const parsed = Number(trimmed);
        if (Number.isFinite(parsed) && parsed > 0) {
          nextPrices[mandiId] = Math.round(parsed);
        }
      }
      return {
        ...prev,
        priceOverrides: nextPrices,
      };
    });
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned: AdminConfig = {
      images: { ...draft.images },
      text: {
        en: Object.fromEntries(
          Object.entries(draft.text.en).filter(([, v]) => v && v.trim() !== ''),
        ),
        or: Object.fromEntries(
          Object.entries(draft.text.or).filter(([, v]) => v && v.trim() !== ''),
        ),
      },
      priceOverrides: { ...draft.priceOverrides },
    };
    saveAdminConfig(cleaned);
    onSaveConfig(cleaned);
    setStatusMessage(t('admin.savedNotice'));
  };

  const handleReset = () => {
    const defaults = resetAdminConfig();
    setDraft(defaults);
    onSaveConfig(defaults);
    setStatusMessage(t('admin.resetNotice'));
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-text">
      <header className="sticky top-0 z-20 border-b border-background-muted bg-background-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-2 py-2 md:px-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-background-muted bg-background px-2 py-1 text-sm font-bold text-primary-dark transition-colors hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>{t('admin.backToApp')}</span>
            </button>
            <div className="hidden items-center gap-1 sm:flex">
              <Shield size={18} aria-hidden="true" className="text-primary" />
              <span className="text-lg font-bold text-primary">
                {t('admin.pageTitle')}
              </span>
            </div>
          </div>

          <LanguageToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-2 py-3 md:px-3">
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-background-muted bg-background-card p-3 shadow-sm">
            <div>
              <h1 className="text-2xl font-bold text-text">
                {t('admin.pageTitle')}
              </h1>
              <p className="mt-0.5 text-sm text-text-muted">
                {t('admin.pageSubtitle')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                className="secondary-btn"
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>{t('admin.resetButton')}</span>
              </button>
              <button type="submit" className="primary-btn w-auto">
                <Save size={16} aria-hidden="true" />
                <span>{t('admin.saveButton')}</span>
              </button>
            </div>
          </div>

          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-1 rounded-xl border border-verdict-hold bg-verdict-hold-bg p-2 text-sm font-bold text-verdict-hold-text"
            >
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Section 1: Photos & Visuals */}
          <section
            aria-labelledby="admin-photos-heading"
            className="rounded-xl border border-background-muted bg-background-card p-3 shadow-sm"
          >
            <div className="flex items-center gap-1">
              <ImageIcon size={20} aria-hidden="true" className="text-primary" />
              <h2
                id="admin-photos-heading"
                className="text-lg font-bold text-text"
              >
                {t('admin.photosSection')}
              </h2>
            </div>
            <p className="mt-0.5 text-sm text-text-muted">
              {t('admin.photosHint')}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              {PHOTO_SLOTS.map((slot) => (
                <div
                  key={slot}
                  className="flex flex-col gap-2 rounded-xl border border-background-muted bg-background p-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-primary-dark">
                      {t(`admin.photoSlots.${slot}`)}
                    </span>
                    <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-primary bg-primary-soft/60 px-2 py-0.5 text-xs font-bold text-primary-dark hover:bg-primary-soft">
                      <Upload size={14} aria-hidden="true" />
                      <span>{t('admin.uploadPhoto')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleFileUpload(slot, e)}
                      />
                    </label>
                  </div>

                  <img
                    src={draft.images[slot]}
                    alt={t(`admin.photoSlots.${slot}`)}
                    className="aspect-video w-full rounded-xl border border-background-muted object-cover"
                  />

                  <div className="field-group">
                    <label
                      className="text-xs font-semibold text-text-muted"
                      htmlFor={`admin-img-${slot}`}
                    >
                      {t('admin.imageUrlLabel')}
                    </label>
                    <input
                      id={`admin-img-${slot}`}
                      type="text"
                      value={draft.images[slot]}
                      onChange={(e) => updateImage(slot, e.target.value)}
                      className="field-input text-sm"
                    />
                  </div>

                  <div>
                    <p className="mb-1 text-xs font-semibold text-text-muted">
                      {t('admin.quickPickLabel')}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {BUILTIN_GALLERY_IMAGES.map((item) => {
                        const isSelected = draft.images[slot] === item.src;
                        return (
                          <button
                            key={item.src}
                            type="button"
                            onClick={() => updateImage(slot, item.src)}
                            title={item.label}
                            className={`overflow-hidden rounded-lg border-2 p-0.5 transition-colors ${
                              isSelected
                                ? 'border-primary bg-primary-soft'
                                : 'border-background-muted bg-background-card hover:border-primary/40'
                            }`}
                          >
                            <img
                              src={item.src}
                              alt={item.label}
                              className="h-4 w-7 rounded object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: Mandi Names & Price Overrides */}
          <section
            aria-labelledby="admin-mandi-heading"
            className="rounded-xl border border-background-muted bg-background-card p-3 shadow-sm"
          >
            <h2 id="admin-mandi-heading" className="text-lg font-bold text-text">
              {t('admin.mandiPriceSection')}
            </h2>
            <p className="mt-0.5 text-sm text-text-muted">
              {t('admin.mandiPriceHint')}
            </p>

            <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
              {(['Hindol', 'Udala'] as const).map((mandiId) => {
                const nameField =
                  mandiId === 'Hindol' ? 'mandiHindol' : 'mandiUdala';
                return (
                  <div
                    key={mandiId}
                    className="flex flex-col gap-2 rounded-xl border border-background-muted bg-background p-2"
                  >
                    <p className="text-sm font-bold text-primary-dark">
                      {mandiId}
                    </p>
                    <div className="field-group">
                      <label
                        className="field-label"
                        htmlFor={`admin-mandi-name-${mandiId}`}
                      >
                        {t('admin.mandiNameLabel')} ({editLang.toUpperCase()})
                      </label>
                      <input
                        id={`admin-mandi-name-${mandiId}`}
                        type="text"
                        value={
                          currentText[nameField] ?? pack.mandiNames[mandiId]
                        }
                        onChange={(e) =>
                          updateTextField(nameField, e.target.value)
                        }
                        className="field-input"
                      />
                    </div>
                    <div className="field-group">
                      <label
                        className="field-label"
                        htmlFor={`admin-mandi-price-${mandiId}`}
                      >
                        {t('admin.mandiPriceLabel')}
                      </label>
                      <input
                        id={`admin-mandi-price-${mandiId}`}
                        type="number"
                        min="1"
                        step="1"
                        placeholder={mandiId === 'Hindol' ? '1200' : '1340'}
                        value={draft.priceOverrides[mandiId] ?? ''}
                        onChange={(e) =>
                          updatePriceOverride(mandiId, e.target.value)
                        }
                        className="field-input num-input"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Site Information & Text Corrections */}
          <section
            aria-labelledby="admin-info-heading"
            className="rounded-xl border border-background-muted bg-background-card p-3 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="admin-info-heading"
                  className="text-lg font-bold text-text"
                >
                  {t('admin.infoSection')}
                </h2>
                <p className="mt-0.5 text-sm text-text-muted">
                  {t('admin.infoHint')}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-xs font-semibold text-text-muted">
                  {t('admin.editLanguageLabel')}:
                </span>
                {(['en', 'or'] as const).map((lng) => (
                  <button
                    key={lng}
                    type="button"
                    aria-pressed={editLang === lng}
                    onClick={() => setEditLang(lng)}
                    className={`min-h-[36px] rounded-xl border px-2 py-0.5 text-sm font-bold transition-colors ${
                      editLang === lng
                        ? 'border-primary bg-primary text-white'
                        : 'border-background-muted bg-background text-text hover:bg-background-muted'
                    }`}
                  >
                    {lng === 'en' ? 'English' : 'ଓଡ଼ିଆ'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="field-group">
                <label className="field-label" htmlFor="admin-app-subtitle">
                  {t('admin.appSubtitleLabel')}
                </label>
                <input
                  id="admin-app-subtitle"
                  type="text"
                  value={currentText.appSubtitle ?? pack.appSubtitle}
                  onChange={(e) =>
                    updateTextField('appSubtitle', e.target.value)
                  }
                  className="field-input"
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="admin-pilot-mandis">
                  {t('admin.pilotMandisLabel')}
                </label>
                <input
                  id="admin-pilot-mandis"
                  type="text"
                  value={currentText.pilotMandis ?? getT('hero.pilotMandis')}
                  onChange={(e) =>
                    updateTextField('pilotMandis', e.target.value)
                  }
                  className="field-input"
                />
              </div>

              <div className="field-group md:col-span-2">
                <label className="field-label" htmlFor="admin-footer-note">
                  {t('admin.footerNoteLabel')}
                </label>
                <input
                  id="admin-footer-note"
                  type="text"
                  value={currentText.footerNote ?? pack.footerNote}
                  onChange={(e) =>
                    updateTextField('footerNote', e.target.value)
                  }
                  className="field-input"
                />
              </div>

              {(
                [
                  ['harvestTitle', 'harvestCaption', 'harvest'],
                  ['storageTitle', 'storageCaption', 'storage'],
                  ['marketTitle', 'marketCaption', 'market'],
                  ['mobileTitle', 'mobileCaption', 'mobile'],
                ] as const
              ).map(([titleField, captionField, keyPrefix]) => (
                <div
                  key={keyPrefix}
                  className="flex flex-col gap-1 rounded-xl border border-background-muted bg-background p-2"
                >
                  <label
                    className="text-xs font-bold text-primary-dark"
                    htmlFor={`admin-${titleField}`}
                  >
                    {t(`admin.photoSlots.${keyPrefix}`)}
                  </label>
                  <input
                    id={`admin-${titleField}`}
                    type="text"
                    value={
                      currentText[titleField] ??
                      getT(`referenceVisuals.${titleField}`)
                    }
                    onChange={(e) =>
                      updateTextField(titleField, e.target.value)
                    }
                    className="field-input text-sm"
                  />
                  <input
                    aria-label={getT(`referenceVisuals.${titleField}`)}
                    type="text"
                    value={
                      currentText[captionField] ??
                      getT(`referenceVisuals.${captionField}`)
                    }
                    onChange={(e) =>
                      updateTextField(captionField, e.target.value)
                    }
                    className="field-input text-sm"
                  />
                </div>
              ))}
            </div>
          </section>
        </form>
      </main>
    </div>
  );
}
