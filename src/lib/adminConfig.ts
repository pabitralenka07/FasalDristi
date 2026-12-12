import type { Language, MandiId } from '../types/advisor';

export type PhotoSlotKey =
  | 'formThumb'
  | 'harvest'
  | 'storage'
  | 'market'
  | 'mobile'
  | 'ledger';

export interface LocalizedTextOverrides {
  appSubtitle?: string;
  pilotMandis?: string;
  footerNote?: string;
  harvestTitle?: string;
  harvestCaption?: string;
  storageTitle?: string;
  storageCaption?: string;
  marketTitle?: string;
  marketCaption?: string;
  mobileTitle?: string;
  mobileCaption?: string;
  mandiHindol?: string;
  mandiUdala?: string;
}

export interface AdminConfig {
  images: Record<PhotoSlotKey, string>;
  text: Record<Language, LocalizedTextOverrides>;
  priceOverrides: Partial<Record<MandiId, number>>;
}

const ADMIN_CONFIG_KEY = 'fd:v1:admin_config';

export const DEFAULT_ADMIN_IMAGES: Record<PhotoSlotKey, string> = {
  formThumb: '/images/odisha-potato-field.jpg',
  harvest: '/images/potato-harvest.jpg',
  storage: '/images/mandi-storage.jpg',
  market: '/images/mandi-market.jpg',
  mobile: '/images/farmer-mobile.jpg',
  ledger: '/images/forecast-ledger.jpg',
};

export const BUILTIN_GALLERY_IMAGES: { label: string; src: string }[] = [
  { label: 'Odisha Potato Field', src: '/images/odisha-potato-field.jpg' },
  { label: 'Fresh Harvest Sack', src: '/images/potato-harvest.jpg' },
  { label: 'Cold & Ventilated Storage', src: '/images/mandi-storage.jpg' },
  { label: 'Mandi Stall & Scale', src: '/images/mandi-market.jpg' },
  { label: 'Farmer with Mobile', src: '/images/farmer-mobile.jpg' },
  { label: 'Forecast Ledger Desk', src: '/images/forecast-ledger.jpg' },
];

export function getDefaultAdminConfig(): AdminConfig {
  return {
    images: { ...DEFAULT_ADMIN_IMAGES },
    text: { en: {}, or: {} },
    priceOverrides: {},
  };
}

export function readAdminConfig(): AdminConfig {
  const defaults = getDefaultAdminConfig();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return defaults;
    }
    const raw = window.localStorage.getItem(ADMIN_CONFIG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AdminConfig>;
    return {
      images: {
        ...defaults.images,
        ...(parsed.images ?? {}),
      },
      text: {
        en: { ...(parsed.text?.en ?? {}) },
        or: { ...(parsed.text?.or ?? {}) },
      },
      priceOverrides: { ...(parsed.priceOverrides ?? {}) },
    };
  } catch {
    return defaults;
  }
}

export function saveAdminConfig(config: AdminConfig): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ADMIN_CONFIG_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function resetAdminConfig(): AdminConfig {
  const defaults = getDefaultAdminConfig();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(ADMIN_CONFIG_KEY);
    }
  } catch {
    // Ignore storage issues
  }
  return defaults;
}
