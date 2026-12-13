import React, { useEffect, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import {
  getGoogleAuthUrl,
  loadPersistentSession,
  savePersistentSession,
  signInWithGoogle,
} from '../services/zynqDb';
import { supabase } from '../supabase';
import { OrbitLogoMark } from './OrbitMark';

interface AuthGateProps {
  onAuthenticated?: (user: any) => void;
  initialError?: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated, initialError }) => {
  const [busy, setBusy] = useState(false);
  const [waitingForTab, setWaitingForTab] = useState(false);
  const [error, setError] = useState<string | null>(initialError || null);
  const [googleAuthUrl, setGoogleAuthUrl] = useState<string | null>(null);

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    let active = true;
    void getGoogleAuthUrl()
      .then((url) => {
        if (active) setGoogleAuthUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          savePersistentSession(
            data.session.user,
            data.session.access_token,
            data.session.refresh_token
          );
          onAuthenticated?.(data.session.user);
          return;
        }
        const persistent = loadPersistentSession();
        if (persistent?.user?.id && persistent.token && persistent.refreshToken) {
          const restored = await supabase.auth
            .setSession({
              access_token: persistent.token,
              refresh_token: persistent.refreshToken,
            })
            .catch(() => null);
          if (restored?.data?.session?.user) {
            onAuthenticated?.(restored.data.session.user);
          } else {
            onAuthenticated?.(persistent.user);
          }
        }
      } catch {}
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkSession();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'zynq_persistent_session' && e.newValue) {
        void checkSession();
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('zynq-auth');
        channel.onmessage = () => {
          void checkSession();
        };
      } catch {}
    }

    window.addEventListener('focus', checkSession);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', checkSession);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, [onAuthenticated]);

  const handleGoogleClick = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(err?.message || 'Google sign in failed. Please try again.');
      setBusy(false);
    }
  };

  const googleSvg = (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#0A0A0A"
        d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2 3v2.5h3.3c1.9-1.8 3-4.4 3-7.3z"
      />
      <path
        fill="#3A3734"
        d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.9v2.6C4.6 19.8 8 22 12 22z"
      />
      <path
        fill="#57534E"
        d="M6.3 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H2.9C2.3 8.9 2 10.4 2 12s.3 3.1.9 4.5l3.4-2.6z"
      />
      <path
        fill="#0A0A0A"
        d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.5l3.4 2.6C7.1 7.7 9.4 5.9 12 5.9z"
      />
    </svg>
  );

  return (
    <div className="min-h-[100dvh] pt-safe pb-safe bg-[#0A0A0A] text-[#F5F2EA] flex items-center justify-center px-3 sm:px-4 py-6">
      <div className="w-full max-w-[420px] bg-[#141414] border border-[#262626] rounded-2xl p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <OrbitLogoMark size={28} />
          <span className="font-heading text-[19px] font-bold tracking-[0.06em] text-[#F5F2EA]">
            ZYNQ
          </span>
        </div>

        <h1 className="mt-6 text-[22px] font-heading font-bold tracking-[-0.02em] text-[#F5F2EA]">
          Sign in to your orbit
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[#A8A29E] leading-relaxed">
          Pick up your feeds, messages, and learning streaks. New and returning members continue with Google.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 p-3.5 rounded-xl bg-[#211514] border border-[#B45349] text-[12.5px] text-[#F5F2EA] leading-relaxed"
          >
            {error}
          </div>
        )}

        {waitingForTab && !error && (
          <div
            role="status"
            className="mt-5 p-3.5 rounded-xl bg-[#161B22] border border-[#2D3B4E] text-[12.5px] text-[#D6E4F0] leading-relaxed"
          >
            Complete Google sign-in in the tab that opened. Returning here will sign you in automatically.
          </div>
        )}

        {isInIframe && googleAuthUrl ? (
          <a
            href={googleAuthUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              setError(null);
              setWaitingForTab(true);
            }}
            className="mt-6 w-full min-h-[48px] h-12 rounded-xl bg-[#F5F2EA] text-[#0A0A0A] text-[14.5px] font-semibold flex items-center justify-center gap-2.5 hover:bg-[#D6C7B2] transition-colors shadow-sm"
          >
            {googleSvg}
            <span>Continue with Google</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </a>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleClick}
            className="mt-6 w-full min-h-[48px] h-12 rounded-xl bg-[#F5F2EA] text-[#0A0A0A] text-[14.5px] font-semibold flex items-center justify-center gap-2.5 hover:bg-[#D6C7B2] disabled:opacity-60 transition-colors shadow-sm"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0A0A0A]" />
            ) : (
              googleSvg
            )}
            {busy ? 'Redirecting to Google…' : 'Continue with Google'}
          </button>
        )}

        <p className="mt-4 text-center text-[12px] text-[#8A8580]">
          One-tap authentication for both new and existing accounts.
        </p>
      </div>
    </div>
  );
};
