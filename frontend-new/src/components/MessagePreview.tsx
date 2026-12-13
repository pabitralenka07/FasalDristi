import { AlertCircle, Check, CheckCircle2, Copy, MessageCircle, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type AdviseRequest, type AdviseResponse, type Language } from '../types/advisor';
import type { TranslationPack } from '../lib/advisorI18n';
import {
  SendWhatsAppError,
  sendWhatsApp,
  type SendWhatsAppErrorCode,
} from '../lib/backendAdapter';
import { copyTextToClipboard } from '../lib/share';

interface MessagePreviewProps {
  advice: AdviseResponse;
  request: AdviseRequest;
  lang: Language;
  pack: TranslationPack;
}

type SendOutcome =
  | { kind: 'accepted' }
  | { kind: 'error'; code: SendWhatsAppErrorCode }
  | null;

export function MessagePreview({ advice, request, lang, pack }: MessagePreviewProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<boolean>(false);
  const [phone, setPhone] = useState<string>('');
  const [consent, setConsent] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendOutcome, setSendOutcome] = useState<SendOutcome>(null);
  const sendingRef = useRef<boolean>(false);

  const displayMessage =
    lang === 'or'
      ? advice.message_or || advice.message
      : advice.message_en || advice.message;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    setSendOutcome(null);
  }, [request]);

  const normalizedPhone = phone.trim().replace(/\s+/g, '').replace(/^\+/, '');
  const isPhoneValid = /^\d{10,15}$/.test(normalizedPhone);
  const canSend = isPhoneValid && consent && !isSending;

  const shareText = advice.is_sample
    ? `${displayMessage} ${t('share.demoSuffix')}`
    : displayMessage;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const errorTextForCode = (code: SendWhatsAppErrorCode): string => {
    switch (code) {
      case 'no_consent':
        return pack.sendErrNoConsent;
      case 'not_allowed':
        return pack.sendErrNotAllowed;
      case 'invalid_input':
        return pack.sendErrInvalidInput;
      case 'not_configured':
        return pack.sendErrNotConfigured;
      case 'no_network':
        return pack.sendErrNoNetwork;
      case 'could_not_send':
      default:
        return pack.sendErrCouldNotSend;
    }
  };

  const handleSend = async () => {
    if (!isPhoneValid || !consent || isSending || sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    setIsSending(true);
    setSendOutcome(null);

    try {
      await sendWhatsApp(normalizedPhone, consent, request);
      setSendOutcome({ kind: 'accepted' });
    } catch (err) {
      if (err instanceof SendWhatsAppError) {
        setSendOutcome({ kind: 'error', code: err.code });
      } else {
        setSendOutcome({ kind: 'error', code: 'could_not_send' });
      }
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <section className="board-section message-section" aria-labelledby="message-heading">
      <div className="section-header-row">
        <h2 id="message-heading" className="section-title">
          {pack.messageHeading}
        </h2>
        {advice.is_sample && (
          <span className="sample-badge">
            SAMPLE · {pack.sampleExampleNote}
          </span>
        )}
      </div>

      <div className="phone-preview-frame">
        <div className="phone-topbar">
          <span className="phone-sender">{pack.appTitle}</span>
          <span className="phone-lang-pill">{pack.langNames[lang]}</span>
        </div>
        <div className="whatsapp-bubble">
          <p className="bubble-text">{displayMessage}</p>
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
          {copied ? (
            <Check size={16} aria-hidden="true" className="text-primary" />
          ) : (
            <Copy size={16} aria-hidden="true" />
          )}
          <span>{copied ? t('share.copied') : t('share.copy')}</span>
        </button>
      </div>

      <form
        className="send-form"
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
      >
        <div className="field-group">
          <label className="field-label" htmlFor="whatsapp-phone-input">
            {pack.phoneLabel}
          </label>
          <input
            id="whatsapp-phone-input"
            className="field-input num-input min-h-[48px]"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            placeholder={pack.phonePlaceholder}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (sendOutcome) setSendOutcome(null);
            }}
          />
          <p className="field-hint">{pack.phoneHint}</p>
        </div>

        <label
          htmlFor="whatsapp-consent-checkbox"
          className="flex min-h-[48px] cursor-pointer items-center gap-2 text-base font-medium text-text"
        >
          <input
            id="whatsapp-consent-checkbox"
            type="checkbox"
            className="h-5 w-5 shrink-0 accent-primary"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (sendOutcome) setSendOutcome(null);
            }}
          />
          <span>{pack.consentLabel}</span>
        </label>

        <div className="send-action-row">
          <button
            type="submit"
            className="secondary-btn send-btn inline-flex min-h-[48px] items-center justify-center gap-1.5"
            disabled={!canSend}
          >
            <Send size={16} aria-hidden="true" />
            <span>{isSending ? pack.sendSending : pack.sendBtn}</span>
          </button>
        </div>

        {sendOutcome?.kind === 'accepted' && (
          <p className="send-status is-ok flex items-center gap-1.5" role="status">
            <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
            <span>
              <strong>{pack.sendSuccessWord}:</strong> {pack.sendSuccessText}
            </span>
          </p>
        )}

        {sendOutcome?.kind === 'error' && (
          <p className="send-status is-err flex items-center gap-1.5" role="alert">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              <strong>{pack.sendErrorWord}:</strong> {errorTextForCode(sendOutcome.code)}
            </span>
          </p>
        )}
      </form>
    </section>
  );
}
