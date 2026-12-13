import React, { useState } from 'react';
import { CheckCircle2, Loader2, Phone, ShieldCheck, X } from 'lucide-react';
import { sendPhoneOtp, verifyPhoneOtp } from '../services/zynqDb';

interface PhoneVerificationModalProps {
  open: boolean;
  phoneVerified: boolean;
  phoneNumber?: string;
  onClose: () => void;
  onVerifyPhone: (phoneNumber: string) => Promise<void>;
}

export const PhoneVerificationModal: React.FC<PhoneVerificationModalProps> = ({
  open,
  phoneVerified,
  phoneNumber = '',
  onClose,
  onVerifyPhone,
}) => {
  const [step, setStep] = useState<'input' | 'otp'>(phoneVerified ? 'otp' : 'input');
  const [phone, setPhone] = useState(phoneNumber);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testCodeHint, setTestCodeHint] = useState<string | null>(null);

  if (!open) return null;

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = phone.trim();
    if (!trimmed || trimmed.length < 8) {
      setError('Please enter a valid mobile number (e.g. +233 24 123 4567).');
      return;
    }
    setLoading(true);
    setError(null);
    setTestCodeHint(null);
    try {
      const codeHint = await sendPhoneOtp(trimmed);
      if (codeHint) {
        setTestCodeHint(codeHint);
      }
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send real-time verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length < 4) {
      setError('Please enter the 4-digit verification code.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await verifyPhoneOtp(phone.trim(), otp.trim());
      await onVerifyPhone(phone.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#141414] border border-[#262626] rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 pb-[calc(1.5rem+var(--safe-bottom))] sm:pb-6 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#171D17] border border-[#4D7C52] text-[#7BB47F] flex items-center justify-center">
              <Phone className="w-4 h-4" />
            </div>
            <h3 className="text-[16px] font-heading font-semibold text-[#F5F2EA]">
              WhatsApp-Style Phone Verification
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {phoneVerified && step === 'input' ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#7BB47F] mx-auto" />
            <h4 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
              Phone Number Verified
            </h4>
            <p className="text-[13px] text-[#A8A29E] max-w-xs mx-auto">
              Your mobile number ({phoneNumber}) is verified for secure WhatsApp-style real-time chats and instant post updates.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full min-h-[44px] py-2.5 rounded-xl bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold"
            >
              Continue
            </button>
          </div>
        ) : step === 'input' ? (
          <form onSubmit={handleSendCode} className="mt-4 space-y-4">
            <p className="text-[13px] text-[#A8A29E] leading-relaxed">
              To chat securely with members in real-time and receive instant notifications for new posts, polls, and lessons, please verify your mobile number.
            </p>
            <div>
              <label className="block text-[12px] text-[#D6C7B2] mb-1.5 font-medium">
                Mobile Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+233 24 123 4567"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0A0A] border border-[#262626] text-[16px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
              />
            </div>

            {error && (
              <p className="text-[12px] text-[#B45349] break-words">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !phone.trim()}
              className="w-full min-h-[48px] rounded-xl bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#ff7c4d] disabled:opacity-50 transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Send SMS Verification Code
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-4 space-y-4">
            <p className="text-[13px] text-[#A8A29E] leading-relaxed">
              We sent a 4-digit code via SMS to <strong className="text-[#F5F2EA]">{phone}</strong>. Enter it below to unlock real-time chats and updates.
            </p>

            {testCodeHint && (
              <div className="p-3 rounded-xl bg-[#1D2B1F] border border-[#4D7C52] text-[13px] text-[#A3D9A5] flex items-center justify-between gap-2">
                <span>Real-time SMS Code: <strong className="font-mono text-[15px] text-[#F5F2EA]">{testCodeHint}</strong></span>
                <button
                  type="button"
                  onClick={() => setOtp(testCodeHint)}
                  className="px-2.5 py-1 rounded bg-[#4D7C52] text-white text-[11px] font-medium hover:bg-[#3d6342]"
                >
                  Auto-fill
                </button>
              </div>
            )}
            <div>
              <label className="block text-[12px] text-[#D6C7B2] mb-1.5 font-medium">
                4-Digit Verification Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="1234"
                className="w-full min-h-[48px] px-4 text-center tracking-[0.5em] font-mono text-[20px] rounded-xl bg-[#0A0A0A] border border-[#262626] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
              />
            </div>

            {error && (
              <p className="text-[12px] text-[#B45349] break-words">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('input')}
                className="min-h-[48px] px-4 rounded-xl border border-[#262626] text-[13px] text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || otp.length < 4}
                className="flex-1 min-h-[48px] rounded-xl bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#ff7c4d] disabled:opacity-50 transition-colors"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Verify &amp; Enable Chat
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
