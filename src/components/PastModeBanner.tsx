import { formatTemplate, type TranslationPack } from '../lib/advisorI18n';

interface PastModeBannerProps {
  asOf: string | null;
  pack: TranslationPack;
  onResetLatest: () => void;
}

export function PastModeBanner({ asOf, pack, onResetLatest }: PastModeBannerProps) {
  if (!asOf) return null;

  return (
    <div className="past-mode-banner" role="status">
      <div className="past-mode-copy">
        <svg className="inline-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 7v5l3 2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span>{formatTemplate(pack.pastModeNotice, { date: asOf })}</span>
      </div>
      <button type="button" className="text-action-btn" onClick={onResetLatest}>
        {pack.returnLatestBtn}
      </button>
    </div>
  );
}
