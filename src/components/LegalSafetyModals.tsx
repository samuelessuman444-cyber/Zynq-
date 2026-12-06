import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  FileText,
  Loader2,
  LogOut,
  ShieldAlert,
  X,
} from 'lucide-react';
import { deleteOwnZynqAccount } from '../services/zynqDb';
import { AccountStatus } from '../types/zynq';

export type LegalDocKind = 'privacy' | 'terms' | 'guidelines' | null;

interface LegalDocModalProps {
  docKind: LegalDocKind;
  onClose: () => void;
}

export const LegalDocModal: React.FC<LegalDocModalProps> = ({ docKind, onClose }) => {
  if (!docKind) return null;

  const content: Record<
    Exclude<LegalDocKind, null>,
    { title: string; updated: string; sections: { h: string; p: string }[] }
  > = {
    privacy: {
      title: 'ZYNQ Privacy Policy',
      updated: 'Effective December 2026',
      sections: [
        {
          h: '1. Information We Collect',
          p: 'ZYNQ stores your authentication email, public profile details (@username, display name, bio, avatar, interests, study topics), posts, reels, direct messages, learning progress, and safety preferences using Supabase Authentication and PostgreSQL Database.',
        },
        {
          h: '2. Manual Telecel Cash Records',
          p: 'When upgrading to ZYNQ Premium via Telecel Cash, we record your selected plan, transaction reference ID, and approval status solely to verify and activate your subscription.',
        },
        {
          h: '3. Data Control & Deletion',
          p: 'You can export a full JSON copy of your profile, posts, AI chats, and learning data or permanently delete your account anytime from Settings & Safety.',
        },
      ],
    },
    terms: {
      title: 'ZYNQ Terms of Service',
      updated: 'Effective December 2026',
      sections: [
        {
          h: '1. Eligibility & Conduct',
          p: 'Users must provide accurate account details and follow ZYNQ Community Guidelines. Accounts engaging in spam, harassment, impersonation, or illegal uploads may be suspended or permanently banned.',
        },
        {
          h: '2. Content Ownership',
          p: 'You retain ownership of notes, images, and reels you publish on ZYNQ while granting ZYNQ permission to display and rank them within Pulse, Discover, and Learn.',
        },
        {
          h: '3. ZYNQ Premium Billing',
          p: 'Premium plans are activated manually after Telecel Cash payment confirmation. Subscription windows run for 30, 90, or 365 days depending on the selected tier.',
        },
      ],
    },
    guidelines: {
      title: 'Community & Learning Guidelines',
      updated: 'Orbit Standards',
      sections: [
        {
          h: '1. Keep Curiosity Constructive',
          p: 'Share honest breakdowns, clear sources, and helpful replies. Tag posts accurately with their Orbit topic so learners find reliable material.',
        },
        {
          h: '2. Zero Harassment or Spam',
          p: 'Do not post unsolicited link blasts, hate speech, personal private info, or unsafe media. Use Report, Mute Topic, and Block User tools whenever needed.',
        },
        {
          h: '3. Youth Safety',
          p: 'Age-appropriate Safe Content filters are available in Settings & Safety for younger learners (13–17) or anyone preferring a stricter feed.',
        },
      ],
    },
  };

  const doc = content[docKind];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[#222222] gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#FF6B35] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-[15px] font-heading font-bold text-[#F5F2EA] truncate">
                {doc.title}
              </h3>
              <p className="text-[11px] text-[#8A8580]">{doc.updated}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="w-11 h-11 -mr-2 flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3.5">
          {doc.sections.map((s) => (
            <div
              key={s.h}
              className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626]"
            >
              <h4 className="text-[13.5px] font-heading font-semibold text-[#D6C7B2]">
                {s.h}
              </h4>
              <p className="mt-1 text-[13px] text-[#F5F2EA]/90 leading-relaxed break-words">
                {s.p}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface DeleteAccountModalProps {
  open: boolean;
  user: User;
  handle: string;
  onClose: () => void;
  onDeleted: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  open,
  user,
  handle,
  onClose,
  onDeleted,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const canDelete = confirmText.trim().toUpperCase() === 'DELETE';

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canDelete || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteOwnZynqAccount(user.id);
      onDeleted();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete account completely.'
      );
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#222222] gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#B45349] shrink-0" />
            <h3 className="text-[15px] font-heading font-bold text-[#F5F2EA] truncate">
              Delete Account Permanently
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel account deletion"
            className="w-11 h-11 -mr-2 flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[13.5px] text-[#A8A29E] leading-relaxed break-words">
          This permanently deletes <strong className="text-[#F5F2EA]">@{handle}</strong>,
          your posts, drafts, AI chat history, learning XP, and login credentials. This action cannot be undone.
        </p>

        <form onSubmit={handleConfirm} className="space-y-3">
          <div>
            <label className="block text-[12.5px] text-[#D6C7B2] mb-1.5">
              Type <span className="font-bold">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] focus:outline-none focus:border-[#B45349]"
            />
          </div>

          {error && (
            <p className="text-[12.5px] text-[#B45349] leading-snug break-words" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-[#262626] text-[13.5px] text-[#A8A29E] hover:text-[#F5F2EA]"
            >
              Keep Account
            </button>
            <button
              type="submit"
              disabled={!canDelete || deleting}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#B45349] text-[#F5F2EA] text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Delete Forever
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AccountStatusBlockerScreen: React.FC<{
  status: AccountStatus;
  reason?: string;
  handle: string;
  onLogout: () => void;
}> = ({ status, reason, handle, onLogout }) => (
  <div className="min-h-[100dvh] pt-safe pb-safe bg-[#0A0A0A] text-[#F5F2EA] flex items-center justify-center p-4">
    <div className="w-full max-w-md bg-[#141414] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <ShieldAlert className="w-5 h-5 text-[#B45349] shrink-0" />
        <h1 className="text-[18px] font-heading font-bold text-[#F5F2EA] capitalize">
          Account {status}
        </h1>
      </div>
      <p className="text-[14px] text-[#A8A29E] leading-relaxed break-words">
        Access for <strong className="text-[#F5F2EA]">@{handle}</strong> is currently restricted.
      </p>
      {reason && (
        <div className="p-3 rounded-xl bg-[#0A0A0A] border border-[#262626] text-[13px] text-[#D6C7B2] break-words">
          {reason}
        </div>
      )}
      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[44px] h-11 rounded-lg bg-[#1A1A1A] border border-[#262626] hover:border-[#FF6B35] text-[14px] font-semibold text-[#F5F2EA] inline-flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4 text-[#FF6B35]" />
        Sign out
      </button>
    </div>
  </div>
);
