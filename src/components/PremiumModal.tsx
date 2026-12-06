import React, { useMemo, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  Check,
  Copy,
  Crown,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FREE_DAILY_AI_LIMIT,
  PREMIUM_PLANS,
  TELECEL_CASH_DETAILS,
} from '../data/learnCatalog';
import {
  DbPremiumRequest,
  DbProfile,
  buildTelecelWhatsAppUrl,
  formatRelativeTime,
  isEffectivePremiumActive,
  submitTelecelPremiumRequest,
} from '../services/zynqDb';
import { PremiumPlanId } from '../types/zynq';

interface PremiumModalProps {
  open: boolean;
  user: User;
  profile: DbProfile;
  userRequests: DbPremiumRequest[];
  aiUsedToday: number;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  open,
  user,
  profile,
  userRequests,
  aiUsedToday,
  onClose,
  onToast,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PremiumPlanId>('monthly');
  const [transactionRef, setTransactionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activePlanSpec = useMemo(
    () => PREMIUM_PLANS.find((p) => p.id === selectedPlan) ?? PREMIUM_PLANS[0],
    [selectedPlan]
  );

  if (!open) return null;

  const isActive = isEffectivePremiumActive(profile);
  const latestRequest = userRequests[0] ?? null;
  const effectiveStatus = isActive
    ? 'active'
    : profile.premiumStatus === 'active'
    ? 'expired'
    : profile.premiumStatus ?? 'free';

  const whatsappUrl = buildTelecelWhatsAppUrl({
    username: profile.username,
    planName: activePlanSpec.name,
    amountGhs: activePlanSpec.priceGhs,
    transactionRef: transactionRef.trim() || submittedRef || 'PENDING-TX-ID',
  });

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(TELECEL_CASH_DETAILS.telecelNumber);
      setCopiedNumber(true);
      onToast('Telecel Cash number copied');
      window.setTimeout(() => setCopiedNumber(false), 1800);
    } catch {
      onToast(`Send to ${TELECEL_CASH_DETAILS.telecelNumber}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await submitTelecelPremiumRequest({
        user,
        profile,
        planId: selectedPlan,
        transactionRef,
      });
      setSubmittedRef(transactionRef.trim());
      setTransactionRef('');
      onToast('Payment confirmation request submitted');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not submit payment confirmation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const expiresLabel =
    isActive && profile.premiumExpiresAt
      ? new Date(profile.premiumExpiresAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-xl bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#262626] flex items-center justify-between bg-[#111111]">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#FF6B35]" />
            <h3 className="text-[15px] font-heading font-bold text-[#F5F2EA]">
              ZYNQ Premium
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ZYNQ Premium"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 space-y-5">
          {/* Status Banner */}
          <div className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626] flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#A8A29E]">
                Current Account Status
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="text-[14px] font-heading font-bold text-[#F5F2EA] capitalize">
                  {effectiveStatus}
                </span>
                {effectiveStatus === 'active' && (
                  <span className="px-2 py-0.5 rounded bg-[#1F1A17] border border-[#FF6B35] text-[10.5px] font-semibold text-[#FF6B35]">
                    Premium Orbit
                  </span>
                )}
                {effectiveStatus === 'pending' && (
                  <span className="px-2 py-0.5 rounded bg-[#1A1A1A] border border-[#D6C7B2]/50 text-[10.5px] font-semibold text-[#D6C7B2]">
                    Awaiting verification
                  </span>
                )}
              </div>
              {expiresLabel && (
                <p className="text-[11.5px] text-[#A8A29E] mt-0.5">
                  Active until {expiresLabel}
                </p>
              )}
              {effectiveStatus === 'rejected' && latestRequest?.adminNote && (
                <p className="text-[11.5px] text-[#B45349] mt-0.5">
                  Note: {latestRequest.adminNote}
                </p>
              )}
            </div>

            {!isActive && (
              <div className="text-right tabular-nums">
                <div className="text-[11px] text-[#A8A29E]">Free AI quota today</div>
                <div className="text-[13px] font-semibold text-[#D6C7B2]">
                  {Math.min(aiUsedToday, FREE_DAILY_AI_LIMIT)} / {FREE_DAILY_AI_LIMIT} used
                </div>
              </div>
            )}
          </div>

          {/* Free vs Premium Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3.5 rounded-xl bg-[#0E0E0E] border border-[#262626] space-y-2">
              <div className="text-[13px] font-heading font-semibold text-[#D6C7B2]">
                Free Orbit
              </div>
              <ul className="space-y-1.5 text-[12px] text-[#A8A29E]">
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#78716C] shrink-0 mt-0.5" />
                  Full Pulse feed, Reels &amp; Messaging
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#78716C] shrink-0 mt-0.5" />
                  Intro &amp; Intermediate lessons across 29 topics
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#78716C] shrink-0 mt-0.5" />
                  {FREE_DAILY_AI_LIMIT} Orbit AI messages per day
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-[#1A1411] border border-[#FF6B35]/60 space-y-2">
              <div className="text-[13px] font-heading font-semibold text-[#F5F2EA] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
                ZYNQ Premium
              </div>
              <ul className="space-y-1.5 text-[12px] text-[#F5F2EA]/90">
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#FF6B35] shrink-0 mt-0.5" />
                  Unlimited Orbit AI explanations &amp; quizzes
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#FF6B35] shrink-0 mt-0.5" />
                  Pro Deep-Dive courses &amp; exam mastery packs
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#FF6B35] shrink-0 mt-0.5" />
                  Premium Orbit badge &amp; priority support
                </li>
              </ul>
            </div>
          </div>

          {/* Plan Selection */}
          <div className="space-y-2">
            <h4 className="text-[12.5px] font-heading font-semibold text-[#D6C7B2]">
              1. Choose your plan
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PREMIUM_PLANS.map((plan) => {
                const selected = selectedPlan === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                        : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12.5px] font-heading font-bold text-[#F5F2EA]">
                        {plan.name}
                      </span>
                      {plan.badgeText && (
                        <span className="text-[10px] font-semibold text-[#FF6B35]">
                          {plan.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[16px] font-heading font-bold text-[#D6C7B2] tabular-nums">
                      {plan.billingLabel}
                    </div>
                    <p className="mt-1 text-[11px] text-[#A8A29E] leading-snug">
                      {plan.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manual Telecel Cash Instructions */}
          <div className="p-4 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[13px] font-heading font-bold text-[#F5F2EA]">
                2. Pay via {TELECEL_CASH_DETAILS.methodLabel}
              </h4>
              <span className="text-[12px] font-semibold text-[#FF6B35] tabular-nums">
                GHS {activePlanSpec.priceGhs}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
              <div className="p-2.5 rounded-lg bg-[#141414] border border-[#262626] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10.5px] text-[#A8A29E]">Telecel Number</div>
                  <div className="font-heading font-bold text-[#F5F2EA] tabular-nums">
                    {TELECEL_CASH_DETAILS.telecelNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded bg-[#1A1A1A] border border-[#262626] text-[12px] sm:text-[11px] text-[#D6C7B2] hover:border-[#FF6B35] inline-flex items-center gap-1 shrink-0"
                >
                  {copiedNumber ? (
                    <Check className="w-3.5 h-3.5 text-[#7BB47F]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedNumber ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-[#141414] border border-[#262626]">
                <div className="text-[10.5px] text-[#A8A29E]">Account Name</div>
                <div className="font-heading font-bold text-[#F5F2EA] break-words">
                  {TELECEL_CASH_DETAILS.accountName}
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#171311] border border-[#3A2B24] flex items-center gap-2 text-[12px] text-[#D6C7B2]">
              <ShieldCheck className="w-4 h-4 text-[#FF6B35] shrink-0" />
              <span className="break-words">{TELECEL_CASH_DETAILS.activationNote}</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5 pt-1">
              <div>
                <label className="block text-[11.5px] text-[#A8A29E] mb-1">
                  3. Enter Telecel Cash Transaction ID / Reference
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. TC-92847102 or sender phone + ref"
                  className="w-full min-h-[44px] h-11 sm:h-10 px-3 rounded-lg bg-[#141414] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>

              {error && (
                <p className="text-[12px] text-[#B45349] break-words" role="alert">
                  {error}
                </p>
              )}

              {submittedRef && (
                <p className="text-[12px] text-[#7BB47F] break-words">
                  Request recorded ({submittedRef}). Tap Confirm on WhatsApp below to speed up verification.
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="submit"
                  disabled={submitting || !transactionRef.trim()}
                  className="flex-1 min-h-[44px] h-11 sm:h-10 px-3 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#ff7c4d] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit Payment Request
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] h-11 sm:h-10 px-3 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#D6C7B2] text-[13px] font-semibold text-[#F5F2EA] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Confirm on WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#FF6B35]" />
                </a>
              </div>
              <p className="text-[11px] text-[#8A8580] break-words">
                WhatsApp confirmation desk: {TELECEL_CASH_DETAILS.whatsappDisplay}
              </p>
            </form>
          </div>

          {/* User's Recent Payment Requests */}
          {userRequests.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-[12px] font-heading font-semibold text-[#D6C7B2]">
                Your Recent Upgrade Requests
              </h4>
              <div className="space-y-1.5">
                {userRequests.slice(0, 4).map((req) => (
                  <div
                    key={req.id}
                    className="px-3 py-2 rounded-lg bg-[#0A0A0A] border border-[#262626] flex items-center justify-between gap-2 text-[12px]"
                  >
                    <div className="min-w-0 break-words">
                      <span className="font-semibold text-[#F5F2EA] capitalize">
                        {req.plan}
                      </span>{' '}
                      <span className="text-[#A8A29E] break-all">
                        · GHS {req.amountGhs} · Ref: {req.transactionRef}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-[11px] font-semibold capitalize ${
                          req.status === 'active'
                            ? 'text-[#7BB47F]'
                            : req.status === 'rejected'
                            ? 'text-[#B45349]'
                            : 'text-[#D6C7B2]'
                        }`}
                      >
                        {req.status}
                      </span>
                      <div className="text-[10.5px] text-[#8A8580]">
                        {formatRelativeTime(req.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
