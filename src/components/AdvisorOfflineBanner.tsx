import { formatTemplate, type TranslationPack } from '../lib/advisorI18n';

interface OfflineBannerProps {
  active: boolean;
  cachedDate: string | null;
  pack: TranslationPack;
}

export function AdvisorOfflineBanner({ active, cachedDate, pack }: OfflineBannerProps) {
  if (!active) return null;

  const text = cachedDate
    ? formatTemplate(pack.offlineCached, { date: cachedDate })
    : pack.offlineNoCache;

  return (
    <div className="status-strip" role="status">
      <div className="status-strip-inner">
        <svg className="inline-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M2 8.82a15 15 0 0 1 20 0M5 12.86a10 10 0 0 1 14 0M8.5 16.43a5 5 0 0 1 7 0M12 20h.01"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M3 3l18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span>{text}</span>
      </div>
    </div>
  );
}
