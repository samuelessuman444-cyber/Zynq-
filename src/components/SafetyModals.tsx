import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Check, Flag, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  DbModerationReport,
  formatRelativeTime,
  submitModerationReport,
  updateReportStatus,
} from '../services/zynqDb';
import { ReportDraftTarget, ReportReason } from '../types/zynq';

const REASONS: ReportReason[] = [
  'Spam',
  'Harassment',
  'Misinformation',
  'Inappropriate',
  'Other',
];

interface ReportModalProps {
  reporterId: string;
  target: ReportDraftTarget | null;
  onClose: () => void;
  onSubmitted: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  reporterId,
  target,
  onClose,
  onSubmitted,
}) => {
  const [reason, setReason] = useState<ReportReason>('Spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (target) {
      setReason('Spam');
      setDetails('');
      setError(null);
    }
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitModerationReport({
        reporterId,
        targetType: target.targetType,
        targetId: target.targetId,
        targetAuthorId: target.targetAuthorId,
        reason,
        details,
      });
      onSubmitted();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#FF6B35]" />
            <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
              Report {target.targetType}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <p className="text-[12px] text-[#A8A29E] truncate">
            Target: {target.previewLabel}
          </p>

          <div className="space-y-1.5">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`w-full min-h-[44px] px-3 py-2.5 rounded-lg border text-left text-[13.5px] sm:text-[13px] flex items-center justify-between transition-colors ${
                  reason === r
                    ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                    : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
                }`}
              >
                <span>{r}</span>
                {reason === r && <Check className="w-3.5 h-3.5 text-[#FF6B35]" />}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Optional context for moderators…"
            className="w-full px-3 py-2.5 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2] resize-none"
          />

          {error && (
            <p className="text-[12px] text-[#B45349] break-words">{error}</p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[34px] px-4 py-2 sm:py-1.5 rounded-lg border border-[#262626] text-[13px] sm:text-[12px] text-[#A8A29E] hover:text-[#F5F2EA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] sm:min-h-[34px] px-4 py-2 sm:py-1.5 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13px] sm:text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Submit report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminModerationModalProps {
  open: boolean;
  onClose: () => void;
  onActionToast: (msg: string) => void;
}

export const AdminModerationModal: React.FC<AdminModerationModalProps> = ({
  open,
  onClose,
  onActionToast,
}) => {
  const [reports, setReports] = useState<DbModerationReport[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let isMounted = true;
    const loadReports = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('reports')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);
        if (error) throw error;
        if (!isMounted) return;
        const list: DbModerationReport[] = (data || []).map((d: any) => ({
          id: d.id,
          reporterId: d.reporter_id,
          targetType: d.target_type,
          targetId: d.target_id,
          targetAuthorId: d.target_author_id,
          reason: d.reason,
          details: d.details,
          status: d.status,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
        }));
        setReports(list);
      } catch (err) {
        console.error('Moderation queue load error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadReports();
    const channel = supabase
      .channel('moderation-reports')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => {
        void loadReports();
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [open]);

  if (!open) return null;

  const handleDeleteTargetPost = async (report: DbModerationReport) => {
    if (report.targetType === 'post' || report.targetType === 'reel') {
      await supabase.from('posts').delete().eq('id', report.targetId);
    }
    await updateReportStatus(report.id, 'reviewed');
    onActionToast('Content removed and report closed');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-lg bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] flex flex-col">
        <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#FF6B35]" />
            <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
              Moderation Queue
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close moderation queue"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
          {loading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#FF6B35]" />
            </div>
          ) : reports.length > 0 ? (
            reports.map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                  <span className="text-[#D6C7B2] font-medium">
                    {r.targetType.toUpperCase()} · {r.reason}
                  </span>
                  <span className="text-[#8A8580] tabular-nums">
                    {r.status} · {formatRelativeTime(r.createdAt)}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#F5F2EA] break-words">
                  {r.details || `Target ID: ${r.targetId}`}
                </p>
                {r.status === 'open' && (
                  <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                    {(r.targetType === 'post' || r.targetType === 'reel') && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteTargetPost(r)}
                        className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#B45349] text-[#F5F2EA] text-[12px] sm:text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                        Remove post
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void updateReportStatus(r.id, 'reviewed');
                        onActionToast('Report marked reviewed');
                      }}
                      className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#141414] border border-[#262626] text-[12px] sm:text-[11px] text-[#F5F2EA]"
                    >
                      Mark reviewed
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void updateReportStatus(r.id, 'dismissed');
                        onActionToast('Report dismissed');
                      }}
                      className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#141414] border border-[#262626] text-[12px] sm:text-[11px] text-[#A8A29E]"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="py-10 text-center text-[13px] text-[#A8A29E]">
              No moderation reports in queue.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
