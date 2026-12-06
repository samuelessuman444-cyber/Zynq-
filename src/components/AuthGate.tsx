import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../services/zynqDb';
import { SUPABASE_DIAGNOSTICS } from '../supabase';
import { OrbitLogoMark } from './OrbitMark';

function formatFullAuthError(err: unknown): string {
  if (!err) {
    return 'Authentication failed (unknown empty error).';
  }

  if (typeof err === 'string') {
    return err;
  }

  const anyErr = err as Record<string, unknown>;
  const parts: string[] = [];

  const name = typeof anyErr.name === 'string' ? anyErr.name : '';
  const status =
    typeof anyErr.status === 'number' || typeof anyErr.status === 'string'
      ? String(anyErr.status)
      : '';
  const code = typeof anyErr.code === 'string' ? anyErr.code : '';
  const message =
    typeof anyErr.message === 'string'
      ? anyErr.message
      : err instanceof Error
      ? err.message
      : '';

  const headerBits = [
    name && name !== 'Error' ? name : '',
    status ? `status=${status}` : '',
    code ? `code=${code}` : '',
  ].filter(Boolean);

  if (headerBits.length > 0) {
    parts.push(`[${headerBits.join(' | ')}]`);
  }

  if (message) {
    parts.push(message);
  }

  const extraKeys = ['error_description', 'details', 'hint'] as const;
  for (const key of extraKeys) {
    const val = anyErr[key];
    if (typeof val === 'string' && val.trim() && !message.includes(val)) {
      parts.push(`${key}: ${val.trim()}`);
    }
  }

  if (anyErr.cause) {
    const causeText =
      anyErr.cause instanceof Error
        ? `${anyErr.cause.name}: ${anyErr.cause.message}`
        : typeof anyErr.cause === 'object'
        ? JSON.stringify(anyErr.cause)
        : String(anyErr.cause);
    if (causeText) {
      parts.push(`cause: ${causeText}`);
    }
  }

  if (parts.length === 0) {
    try {
      parts.push(JSON.stringify(err));
    } catch {
      parts.push(String(err));
    }
  }

  const combined = parts.join(' ');
  const isNetworkOrRetryable =
    name === 'AuthRetryableFetchError' ||
    status === '0' ||
    /load failed|failed to fetch|network|cors/i.test(combined);

  if (isNetworkOrRetryable) {
    return `${combined}\nEndpoint: ${SUPABASE_DIAGNOSTICS.url} (VITE_SUPABASE_URL=${SUPABASE_DIAGNOSTICS.envUrlPresent ? 'env' : 'fallback'}, VITE_SUPABASE_ANON_KEY=${SUPABASE_DIAGNOSTICS.envKeyPresent ? 'env' : 'fallback'})`;
  }

  return combined;
}

export const AuthGate: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'signup') {
        const res = await signUpWithEmail(email, password);
        if (res?.user && !res?.session) {
          setInfo('Account created! Check your email to confirm your address, then log in.');
          setBusy(false);
        }
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(formatFullAuthError(err));
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatFullAuthError(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] pt-safe pb-safe bg-[#0A0A0A] text-[#F5F2EA] flex items-center justify-center px-3 sm:px-4 py-6">
      <div className="w-full max-w-[400px] bg-[#141414] border border-[#262626] rounded-xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <OrbitLogoMark size={26} />
          <span className="font-heading text-[18px] font-bold tracking-[0.06em] text-[#F5F2EA]">
            ZYNQ
          </span>
        </div>

        <h1 className="mt-5 text-[21px] font-heading font-bold tracking-[-0.02em] text-[#F5F2EA]">
          {mode === 'login' ? 'Sign in to your orbit' : 'Create your ZYNQ account'}
        </h1>
        <p className="mt-1 text-[14px] text-[#A8A29E] leading-relaxed">
          {mode === 'login'
            ? 'Pick up your feeds, messages, and learning streaks.'
            : 'Join topic circles, publish ideas, and track what you learn.'}
        </p>

        {/* Mode Switch */}
        <div className="mt-5 grid grid-cols-2 border-b border-[#262626]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className="relative min-h-[44px] py-2.5 text-[14px] font-semibold transition-colors"
          >
            <span className={mode === 'login' ? 'text-[#F5F2EA]' : 'text-[#8A8580]'}>
              Log in
            </span>
            {mode === 'login' && (
              <span className="absolute bottom-0 left-5 right-5 h-[2.5px] rounded-full bg-[#FF6B35]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className="relative min-h-[44px] py-2.5 text-[14px] font-semibold transition-colors"
          >
            <span className={mode === 'signup' ? 'text-[#F5F2EA]' : 'text-[#8A8580]'}>
              Sign up
            </span>
            {mode === 'signup' && (
              <span className="absolute bottom-0 left-5 right-5 h-[2.5px] rounded-full bg-[#FF6B35]" />
            )}
          </button>
        </div>

        {/* Google Login */}
        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="mt-5 w-full min-h-[44px] h-11 rounded-lg bg-[#F5F2EA] text-[#0A0A0A] text-[14px] font-semibold flex items-center justify-center gap-2.5 hover:bg-[#D6C7B2] disabled:opacity-50 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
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
          Continue with Google
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="flex-1 h-px bg-[#262626]" />
          <span className="text-[12px] text-[#8A8580]">or email</span>
          <div className="flex-1 h-px bg-[#262626]" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="auth-email" className="block text-[12.5px] text-[#A8A29E] mb-1.5">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-[12.5px] text-[#A8A29E] mb-1.5">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#211514] border border-[#B45349] text-[12.5px] text-[#F5F2EA] leading-snug whitespace-pre-wrap break-words select-text"
            >
              {error}
            </div>
          )}

          {info && (
            <p
              role="status"
              className="p-3 rounded-lg bg-[#142018] border border-[#2D6A4F] text-[13px] text-[#F5F2EA] leading-snug break-words"
            >
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] h-11 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[14px] font-semibold flex items-center justify-center gap-2 hover:bg-[#ff7c4d] disabled:opacity-50 transition-colors"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
};
