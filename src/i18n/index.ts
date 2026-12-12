import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import or from './or.json';

export const LANGUAGE_STORAGE_KEY = 'fasaldrishti_lang';
export type SupportedLanguage = 'en' | 'or';

function detectInitialLanguage(): SupportedLanguage {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'or') {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }

  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('or')) {
    return 'or';
  }

  return 'en';
}

function syncDocumentLanguage(lng: string): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng;
  }
}

const initialLanguage = detectInitialLanguage();
syncDocumentLanguage(initialLanguage);

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    or: { translation: or },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

i18n.on('languageChanged', (lng) => {
  syncDocumentLanguage(lng);
  try {
    if (lng === 'en' || lng === 'or') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
});

export default i18n;
