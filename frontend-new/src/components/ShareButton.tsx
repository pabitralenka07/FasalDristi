import { Check, Copy, MessageCircle, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CardAdviceData } from '../types/advisor';
import { buildShareText, copyTextToClipboard } from '../lib/share';

interface ShareButtonProps {
  advice: CardAdviceData | null;
  mandiName: string;
  isMock: boolean;
  disabled?: boolean;
}

export function ShareButton({
  advice,
  mandiName,
  isMock,
  disabled = false,
}: ShareButtonProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = globalThis.setTimeout(() => {
      setCopied(false);
    }, 2500);
    return () => {
      globalThis.clearTimeout(timer);
    };
  }, [copied]);

  const isDisabled = disabled || advice === null;
  const shareText = advice
    ? buildShareText({ advice, mandiName, t, isMock })
    : '';
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const supportsWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    if (isDisabled || !shareText) {
      return;
    }
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      setCopied(true);
    }
  };

  const handleNativeShare = async () => {
    if (isDisabled || !shareText || !supportsWebShare) {
      return;
    }
    try {
      await navigator.share({
        title: t('appName'),
        text: shareText,
      });
    } catch {
      // Ignore user cancellation
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1">
      {isDisabled ? (
        <button
          type="button"
          disabled
          className="inline-flex min-h-[48px] flex-1 cursor-not-allowed items-center justify-center gap-1 rounded-xl bg-primary/40 px-2 py-1 text-base font-bold text-white"
        >
          <MessageCircle size={18} aria-hidden="true" />
          <span>{t('share.whatsapp')}</span>
        </button>
      ) : (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-2 py-1 text-base font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <MessageCircle size={18} aria-hidden="true" />
          <span>{t('share.whatsapp')}</span>
        </a>
      )}

      <button
        type="button"
        disabled={isDisabled}
        onClick={() => {
          void handleCopy();
        }}
        className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border-2 border-current bg-background-card px-2 py-1 text-sm font-bold text-text transition-colors hover:bg-background-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        {copied ? (
          <Check size={16} aria-hidden="true" className="text-primary" />
        ) : (
          <Copy size={16} aria-hidden="true" />
        )}
        <span>{copied ? t('share.copied') : t('share.copy')}</span>
      </button>

      {supportsWebShare && (
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => {
            void handleNativeShare();
          }}
          className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border-2 border-current bg-background-card px-2 py-1 text-sm font-bold text-text transition-colors hover:bg-background-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:hidden"
        >
          <Share2 size={16} aria-hidden="true" />
          <span>{t('share.nativeShare')}</span>
        </button>
      )}

      {copied && (
        <span role="status" className="sr-only">
          {t('share.copied')}
        </span>
      )}
    </div>
  );
}
