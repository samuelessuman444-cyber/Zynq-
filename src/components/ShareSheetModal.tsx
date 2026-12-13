import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Link2, Share2, X } from 'lucide-react';

export interface ShareTarget {
  id: string;
  kind: 'post' | 'reel' | 'profile';
  title: string;
  text: string;
  url: string;
  authorHandle?: string;
  isFallbackSample?: boolean;
}

interface ShareSheetModalProps {
  target: ShareTarget | null;
  onClose: () => void;
  onShareCommitted: (target: ShareTarget) => void;
}

async function copyTextSafely(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const ShareSheetModal: React.FC<ShareSheetModalProps> = ({
  target,
  onClose,
  onShareCommitted,
}) => {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    appUrl?: string;
    appLabel?: string;
  } | null>(null);
  const [countedForId, setCountedForId] = useState<string | null>(null);

  useEffect(() => {
    setCopied(false);
    setFeedback(null);
    setCountedForId(null);
  }, [target?.id, target?.kind]);

  if (!target) return null;

  const commitCountOnce = () => {
    const key = `${target.kind}:${target.id}`;
    if (countedForId !== key) {
      setCountedForId(key);
      onShareCommitted(target);
    }
  };

  const fullShareMessage = `${target.text}\n${target.url}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullShareMessage)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    target.url
  )}&quote=${encodeURIComponent(target.text)}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    target.text
  )}&url=${encodeURIComponent(target.url)}`;

  const handleCopyLink = async () => {
    const ok = await copyTextSafely(target.url);
    setCopied(true);
    commitCountOnce();
    setFeedback({
      message: ok
        ? 'Link copied to clipboard.'
        : 'Tap the link box below to copy manually.',
    });
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleAppBridgeShare = async (
    appName: 'Instagram' | 'Snapchat',
    appUrl: string
  ) => {
    await copyTextSafely(fullShareMessage);
    setCopied(true);
    commitCountOnce();

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: target.title,
          text: target.text,
          url: target.url,
        });
        setFeedback({ message: `Shared via system sheet for ${appName}.` });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    setFeedback({
      message: `Link & caption copied — open ${appName} to paste into a Story, DM, or Snap.`,
      appUrl,
      appLabel: `Open ${appName}`,
    });
  };

  const handleNativeShare = async () => {
    commitCountOnce();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: target.title,
          text: target.text,
          url: target.url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    const ok = await copyTextSafely(target.url);
    setCopied(true);
    setFeedback({
      message: ok
        ? 'System share unavailable here — link copied instead.'
        : 'Copy the link below to share anywhere.',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share to apps"
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] overflow-y-auto shadow-2xl"
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#333333] mx-auto mb-3" />

        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#222222]">
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA] truncate">
              Share {target.kind === 'reel' ? 'Reel' : target.kind === 'profile' ? 'Profile' : 'Post'}
            </h3>
            <p className="text-[12px] text-[#A8A29E] truncate mt-0.5">
              {target.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* App Targets Grid */}
        <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              commitCountOnce();
              setFeedback({ message: 'Opening WhatsApp…' });
            }}
            className="min-h-[76px] p-2 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#25D366]/70 active:scale-[0.97] flex flex-col items-center justify-center gap-1.5 transition-all"
          >
            <span className="w-10 h-10 rounded-full bg-[#25D366] text-[#0A0A0A] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M12.04 2a9.93 9.93 0 0 0-8.48 15.14L2 22l5-1.31A9.94 9.94 0 1 0 12.04 2Zm5.78 14.08c-.24.68-1.4 1.3-1.94 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.38-.15-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36h.55c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.14.17-.3.38-.43.51-.15.15-.3.31-.13.6.17.29.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.15.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
              </svg>
            </span>
            <span className="text-[11.5px] font-medium text-[#F5F2EA]">WhatsApp</span>
          </a>

          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              commitCountOnce();
              setFeedback({ message: 'Opening Facebook…' });
            }}
            className="min-h-[76px] p-2 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#1877F2]/70 active:scale-[0.97] flex flex-col items-center justify-center gap-1.5 transition-all"
          >
            <span className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46h1.6V4.96c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4v2.16H7.8v3h2.66v8h3.04Z" />
              </svg>
            </span>
            <span className="text-[11.5px] font-medium text-[#F5F2EA]">Facebook</span>
          </a>

          <button
            type="button"
            onClick={() => void handleAppBridgeShare('Instagram', 'https://www.instagram.com/')}
            className="min-h-[76px] p-2 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#DD2A7B]/70 active:scale-[0.97] flex flex-col items-center justify-center gap-1.5 transition-all"
          >
            <span className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
              </svg>
            </span>
            <span className="text-[11.5px] font-medium text-[#F5F2EA]">Instagram</span>
          </button>

          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              commitCountOnce();
              setFeedback({ message: 'Opening X…' });
            }}
            className="min-h-[76px] p-2 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#D6C7B2]/60 active:scale-[0.97] flex flex-col items-center justify-center gap-1.5 transition-all"
          >
            <span className="w-10 h-10 rounded-full bg-[#0A0A0A] border border-[#333333] text-[#F5F2EA] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M18.244 2H21.5l-7.11 8.127L22.75 22h-6.54l-5.12-6.697L5.23 22H1.97l7.604-8.691L1.5 2h6.706l4.629 6.115L18.244 2Zm-1.142 18h1.804L7.23 3.896H5.295L17.102 20Z" />
              </svg>
            </span>
            <span className="text-[11.5px] font-medium text-[#F5F2EA]">X</span>
          </a>

          <button
            type="button"
            onClick={() => void handleAppBridgeShare('Snapchat', 'https://www.snapchat.com/')}
            className="min-h-[76px] p-2 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#FFFC00]/70 active:scale-[0.97] flex flex-col items-center justify-center gap-1.5 transition-all"
          >
            <span className="w-10 h-10 rounded-full bg-[#FFFC00] text-[#0A0A0A] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M12 3c-2.9 0-5 2.15-5 5.1 0 .82.16 1.72.3 2.38-.52.14-1.08.1-1.4.02-.38-.1-.76.12-.84.48-.08.35.12.71.47.82.58.18 1.24.43 1.48.86.17.31.02.77-.42 1.32-.93 1.15-2.06 1.69-2.85 1.94-.35.11-.57.46-.49.82.08.33.4.55.77.62.74.14 1.56.37 1.88.78.2.26.27.58.36.87.12.39.48.62.88.54.52-.11 1.15-.22 1.8-.08.73.16 1.47.76 2.3.76.84 0 1.57-.6 2.3-.76.65-.14 1.28-.03 1.8.08.4.08.76-.15.88-.54.09-.29.16-.61.36-.87.32-.41 1.14-.64 1.88-.78.37-.07.69-.29.77-.62.08-.36-.14-.71-.49-.82-.79-.25-1.92-.79-2.85-1.94-.44-.55-.59-1.01-.42-1.32.24-.43.9-.68 1.48-.86.35-.11.55-.47.47-.82-.08-.36-.46-.58-.84-.48-.32.08-.88.12-1.4-.02.14-.66.3-1.56.3-2.38C17 5.15 14.9 3 12 3Z" />
              </svg>
            </span>
            <span className="text-[11.5px] font-medium text-[#F5F2EA]">Snapchat</span>
          </button>
        </div>

        {feedback && (
          <div className="mt-3 p-2.5 rounded-xl bg-[#101010] border border-[#262626] flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[12px] text-[#D6C7B2] leading-snug break-words flex-1 min-w-0">
              {feedback.message}
            </span>
            {feedback.appUrl && feedback.appLabel && (
              <a
                href={feedback.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 py-1 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[12px] font-semibold inline-flex items-center gap-1 shrink-0"
              >
                {feedback.appLabel}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Copy Link Bar + System Share */}
        <div className="mt-3 pt-3 border-t border-[#222222] space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 min-h-[44px] px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#A8A29E] shrink-0" />
              <input
                type="text"
                readOnly
                value={target.url}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Share URL"
                className="w-full min-w-0 bg-transparent text-[16px] sm:text-[12.5px] text-[#D6C7B2] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#1C1B1A] border border-[#262626] hover:border-[#D6C7B2] text-[12.5px] font-medium text-[#F5F2EA] inline-flex items-center gap-1.5 shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#25D366]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#FF6B35] text-[#0A0A0A] text-[13px] font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
          >
            <Share2 className="w-4 h-4" />
            More apps & system share
          </button>
        </div>
      </div>
    </div>
  );
};
