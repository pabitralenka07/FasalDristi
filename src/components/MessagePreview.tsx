import { Check, Copy, MessageCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiRequestError, type AdviseRequest, type AdviseResponse, type Language } from '../types/advisor';
import type { TranslationPack } from '../lib/advisorI18n';
import { sendMessage } from '../lib/advisorApi';
import { copyTextToClipboard } from '../lib/share';

interface MessagePreviewProps {
  advice: AdviseResponse;
  request: AdviseRequest;
  lang: Language;
  pack: TranslationPack;
}

export function MessagePreview({ advice, request, lang, pack }: MessagePreviewProps) {
  const { t } = useTranslation();
  const [phone, setPhone] = useState<string>('');
  const [consent, setConsent] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [statusKind, setStatusKind] = useState<'idle' | 'ok' | 'err'>('idle');
  const [statusText, setStatusText] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    setStatusKind('idle');
    setStatusText('');
  }, [advice.message, advice.data_date]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const shareText = advice.is_sample
    ? `${advice.message} ${t('share.demoSuffix')}`
    : advice.message;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = phone.replace(/[\s+-]/g, '');

    if (!/^91[6-9]\d{9}$/.test(cleaned)) {
      setStatusKind('err');
      setStatusText(pack.sendValidationPhone);
      return;
    }
    if (!consent) {
      setStatusKind('err');
      setStatusText(pack.sendValidationConsent);
      return;
    }

    setIsSending(true);
    setStatusKind('idle');
    setStatusText(pack.sendSending);

    try {
      const res = await sendMessage({
        phone: cleaned,
        consent,
        advice: request
      });
      if (res.status === 'accepted') {
        setStatusKind('ok');
        setStatusText(pack.sendDemoStatus);
      }
    } catch (err) {
      setStatusKind('err');
      if (err instanceof ApiRequestError) {
        setStatusText(err.error);
      } else {
        setStatusText('Send failed.');
      }
    } finally {
      setIsSending(false);
    }
  };

  const statusClass =
    statusKind === 'ok'
      ? 'send-status is-ok'
      : statusKind === 'err'
        ? 'send-status is-err'
        : 'send-status';

  return (
    <section className="board-section message-section" aria-labelledby="message-heading">
      <div className="section-header-row">
        <h2 id="message-heading" className="section-title">
          {pack.messageHeading}
        </h2>
        {advice.is_sample && <span className="sample-badge">SAMPLE</span>}
      </div>

      <div className="phone-preview-frame">
        <div className="phone-topbar">
          <span className="phone-sender">{pack.appTitle}</span>
          <span className="phone-lang-pill">{pack.langNames[lang]}</span>
        </div>
        <div className="whatsapp-bubble">
          <p className="bubble-text">{advice.message}</p>
          <span className="bubble-meta">{pack.bubbleMeta}</span>
        </div>
      </div>

      <div className="mb-2 flex flex-wrap gap-1">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-primary px-2 py-1 text-sm font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <MessageCircle size={16} aria-hidden="true" />
          <span>{t('share.whatsapp')}</span>
        </a>
        <button
          type="button"
          onClick={() => {
            void copyTextToClipboard(shareText).then((ok) => {
              if (ok) setCopied(true);
            });
          }}
          className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-background-muted bg-background-card px-2 py-1 text-sm font-bold text-text transition-colors hover:bg-background-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {copied ? <Check size={16} aria-hidden="true" className="text-primary" /> : <Copy size={16} aria-hidden="true" />}
          <span>{copied ? t('share.copied') : t('share.copy')}</span>
        </button>
      </div>

      <form className="send-form" onSubmit={handleSubmit} noValidate>
        <div className="field-group">
          <label className="field-label" htmlFor="phone-input">
            {pack.phoneLabel}
          </label>
          <input
            id="phone-input"
            name="phone"
            className="field-input num-input"
            type="tel"
            inputMode="numeric"
            placeholder="919876543210"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <label className="consent-row">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>{pack.consentLabel}</span>
        </label>

        <div className="send-action-row">
          <button type="submit" className="secondary-btn send-btn" disabled={isSending}>
            {pack.sendBtn}
          </button>
          {statusText && (
            <span className={statusClass} role="status" aria-live="polite">
              {statusText}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
