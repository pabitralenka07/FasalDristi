import { formatTemplate, type TranslationPack } from '../lib/advisorI18n';

export type ScreenMode = 'loading' | 'error' | 'nodata' | 'unsupported' | 'ready';

interface StateBannerProps {
  mode: ScreenMode;
  message: string;
  pack: TranslationPack;
  onRetry: () => void;
}

export function StateBanner({ mode, message, pack, onRetry }: StateBannerProps) {
  if (mode === 'loading') {
    return (
      <section className="state-box state-loading" aria-live="polite">
        <div className="loading-bar" aria-hidden="true">
          <span className="loading-bar-fill" />
        </div>
        <p className="state-title">{pack.loadingTitle}</p>
        <p className="state-desc">{pack.loadingDesc}</p>
      </section>
    );
  }

  if (mode === 'error') {
    return (
      <section className="state-box state-error" role="alert">
        <div className="state-head">
          <svg className="state-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path
              d="M12 8v5M12 16.5h.01"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
          <h2 className="state-title">{pack.errorTitle}</h2>
        </div>
        <p className="state-desc">{message}</p>
        <button type="button" className="secondary-btn" onClick={onRetry}>
          {pack.retryBtn}
        </button>
      </section>
    );
  }

  if (mode === 'nodata') {
    return (
      <section className="state-box state-nodata" aria-live="polite">
        <div className="state-head">
          <svg className="state-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 6h16M4 12h10M4 18h7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M17 15l4 4m0-4l-4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <h2 className="state-title">{pack.noDataTitle}</h2>
        </div>
        <p className="state-desc">{message || pack.noDataDesc}</p>
      </section>
    );
  }

  if (mode === 'unsupported') {
    return (
      <section
        id="unsupported-crop-box"
        className="state-box state-nodata"
        role="status"
        aria-live="polite"
      >
        <div className="state-head">
          <svg className="state-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path
              d="M12 8v4l2.5 1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <h2 className="state-title">
            {formatTemplate(pack.unsupportedCropMessage, { crop: message })}
          </h2>
        </div>
      </section>
    );
  }

  return null;
}
