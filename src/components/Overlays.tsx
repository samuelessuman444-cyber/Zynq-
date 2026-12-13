import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Check, Flag, HelpCircle, Loader2, Sparkles, X } from 'lucide-react';
import {
  fetchServerComments,
  formatRelativeTime,
  isSupabasePermissionOrTableError,
} from '../services/zynqDb';
import {
  AiActionMode,
  CommentItem,
  FeedPost,
  LessonCourse,
  NotificationItem,
  ReportDraftTarget,
  TopicName,
} from '../types/zynq';
import { RichCaption } from './OrbitMark';

interface CommentsModalProps {
  post: FeedPost | null;
  currentUserId?: string;
  onClose: () => void;
  onAddComment: (postId: string, text: string) => Promise<void> | void;
  onSelectTopic?: (topic: TopicName) => void;
  onSelectMention?: (handle: string) => void;
  onReportComment?: (target: ReportDraftTarget) => void;
}

export const CommentsModal: React.FC<CommentsModalProps> = ({
  post,
  currentUserId,
  onClose,
  onAddComment,
  onSelectTopic,
  onSelectMention,
  onReportComment,
}) => {
  const [reply, setReply] = useState('');
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const postId = post?.id ?? null;
  const isSample = Boolean(post?.isFallbackSample);

  useEffect(() => {
    setError(null);
    if (!postId || isSample) {
      setComments([]);
      return;
    }
    let isMounted = true;
    const loadComments = async () => {
      if (comments.length === 0) setLoading(true);
      try {
        let list: CommentItem[] = [];
        if (postId.startsWith('srv_')) {
          list = await fetchServerComments(postId);
        } else {
          const { data, error } = await supabase
            .from('comments')
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true })
            .limit(100);
          if (error) {
            if (isSupabasePermissionOrTableError(error)) {
              list = await fetchServerComments(postId);
            } else {
              throw error;
            }
          } else {
            list = (data || []).map((c: any) => ({
              id: c.id,
              authorId: c.author_id,
              authorName: c.author_name || 'Member',
              authorHandle: c.author_handle || 'orbit',
              authorInitials: c.author_initials || 'OM',
              text: c.text || '',
              timeAgo: formatRelativeTime(c.created_at),
              likes: 0,
            }));
          }
        }
        if (!isMounted) return;
        setComments(list);
      } catch {
        if (isMounted) setError('Could not load comments.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadComments();
    const channel = supabase
      .channel(`comments-${postId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter: `post_id=eq.${postId}` }, () => {
        void loadComments();
      })
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [postId, isSample, reloadTick]);

  if (!post) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim() || submitting || isSample) return;
    setSubmitting(true);
    setError(null);
    try {
      await onAddComment(post.id, reply.trim());
      setReply('');
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-xl p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 max-h-[86dvh] flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#222222]">
          <div className="min-w-0 flex-1">
            <h3 className="text-[14px] font-heading font-semibold text-[#F5F2EA] truncate">
              Discussion · @{post.author.handle}
            </h3>
            <p className="text-[12px] text-[#A8A29E] truncate">
              {post.questionPrompt ?? post.caption}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-3 space-y-3">
          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#FF6B35]" />
            </div>
          ) : comments.length > 0 ? (
            comments.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-lg bg-[#101010] border border-[#222222]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#A8A29E]">
                  <span className="font-medium text-[#D6C7B2] truncate min-w-0">
                    {c.authorName} · @{c.authorHandle}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="tabular-nums">{c.timeAgo}</span>
                    {onReportComment && c.authorId !== currentUserId && (
                      <button
                        type="button"
                        onClick={() =>
                          onReportComment({
                            targetType: 'comment',
                            targetId: c.id,
                            targetAuthorId: c.authorId,
                            previewLabel: `@${c.authorHandle}: ${c.text.slice(0, 40)}`,
                          })
                        }
                        aria-label="Report comment"
                        className="w-9 h-9 sm:w-6 sm:h-6 flex items-center justify-center text-[#78716C] hover:text-[#F5F2EA]"
                      >
                        <Flag className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[13.5px] sm:text-[13px] text-[#F5F2EA] leading-relaxed break-words [overflow-wrap:anywhere]">
                  <RichCaption
                    text={c.text}
                    onSelectTopic={(t) => {
                      onClose();
                      onSelectTopic?.(t);
                    }}
                    onSelectMention={(h) => {
                      onClose();
                      onSelectMention?.(h);
                    }}
                  />
                </p>
              </div>
            ))
          ) : (
            <p className="text-[13px] text-[#A8A29E] py-6 text-center">
              {isSample
                ? 'Sample demo reel. Upload your own reel in Create to enable live comments.'
                : 'No replies yet. Add the first note below.'}
            </p>
          )}
        </div>

        {error && (
          <p className="text-[11.5px] text-[#B45349] pb-2 break-words">{error}</p>
        )}

        <form onSubmit={handleSubmit} className="pt-3 border-t border-[#222222] flex gap-2">
          <input
            type="text"
            value={reply}
            disabled={isSample}
            onChange={(e) => setReply(e.target.value)}
            placeholder={
              isSample ? 'Comments disabled on demo sample reel' : 'Write a reply (@handle, #topic)…'
            }
            className="flex-1 min-w-0 min-h-[44px] h-11 sm:h-10 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2] disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!reply.trim() || submitting || isSample}
            className="min-h-[44px] h-11 sm:h-10 px-4 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13px] sm:text-[12px] font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 shrink-0"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Reply
          </button>
        </form>
      </div>
    </div>
  );
};

interface LessonReaderModalProps {
  lesson: LessonCourse | null;
  onClose: () => void;
  onCompleteLesson: (lessonId: string, xpReward: number) => void;
  onAskAiLesson?: (lesson: LessonCourse, mode: AiActionMode) => void;
}

export const LessonReaderModal: React.FC<LessonReaderModalProps> = ({
  lesson,
  onClose,
  onCompleteLesson,
  onAskAiLesson,
}) => {
  if (!lesson) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-xl bg-[#141414] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-xl p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] flex flex-col">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#222222]">
          <div className="min-w-0">
            <div className="text-[11px] text-[#D6C7B2]">
              {lesson.topic} · {lesson.duration} · {lesson.level}
            </div>
            <h3 className="mt-1 text-[17px] font-heading font-semibold text-[#F5F2EA] break-words">
              {lesson.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lesson reader"
            className="w-11 h-11 -mr-2 -mt-1 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {lesson.sections.map((sec) => (
            <div
              key={sec.heading}
              className="p-3.5 rounded-lg bg-[#101010] border border-[#222222]"
            >
              <h4 className="text-[14px] font-heading font-semibold text-[#F5F2EA] break-words">
                {sec.heading}
              </h4>
              <p className="mt-1.5 text-[13.5px] sm:text-[13px] text-[#F5F2EA]/90 leading-relaxed break-words">
                {sec.body}
              </p>
              {sec.note && (
                <p className="mt-2 text-[12px] text-[#D6C7B2] break-words">{sec.note}</p>
              )}
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#222222] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {onAskAiLesson && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAskAiLesson(lesson, 'summarize');
                  }}
                  className="min-h-[44px] sm:min-h-[34px] px-3 sm:px-2.5 py-1.5 rounded-lg bg-[#101010] border border-[#262626] text-[12px] sm:text-[11.5px] text-[#D6C7B2] hover:border-[#FF6B35] inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
                  Summarize
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAskAiLesson(lesson, 'quiz');
                  }}
                  className="min-h-[44px] sm:min-h-[34px] px-3 sm:px-2.5 py-1.5 rounded-lg bg-[#101010] border border-[#262626] text-[12px] sm:text-[11.5px] text-[#D6C7B2] hover:border-[#FF6B35] inline-flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#FF6B35]" />
                  Quiz me
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <span className="text-[12px] text-[#A8A29E] tabular-nums">
              +{lesson.xpReward} XP
            </span>
            <button
              type="button"
              onClick={() => {
                onCompleteLesson(lesson.id, lesson.xpReward);
                onClose();
              }}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[12.5px] sm:text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              {lesson.progress === 100 ? 'Completed' : 'Mark Complete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface NotificationsDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onClickNotification: (notif: NotificationItem) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onClickNotification,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex justify-end">
      <div className="w-full max-w-[100vw] sm:max-w-sm bg-[#141414] border-l border-[#262626] h-full flex flex-col p-4 pt-safe pb-safe">
        <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
          <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
            Notifications
          </h3>
          <div className="flex items-center gap-1.5">
            {notifications.some((n) => n.unread) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[44px] px-2 text-[12px] sm:text-[11px] text-[#D6C7B2] hover:text-[#F5F2EA]"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#202020] mt-2">
          {notifications.length > 0 ? (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onClickNotification(n)}
                className="w-full min-h-[56px] text-left py-3 px-2 rounded-lg hover:bg-[#191919] flex items-start gap-3 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-[#1C1B1A] border border-[#262626] flex items-center justify-center text-[11px] font-heading font-semibold text-[#D6C7B2] shrink-0">
                  {n.actorInitials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F2EA] leading-snug break-words">
                    <span className="font-medium">{n.actorName}</span> {n.message}
                  </p>
                  <span className="text-[11px] text-[#A8A29E] tabular-nums mt-1 block">
                    {n.timeAgo}
                  </span>
                </div>
                {n.unread && (
                  <span className="w-2 h-2 rounded-full bg-[#FF6B35] mt-1.5 shrink-0" />
                )}
              </button>
            ))
          ) : (
            <div className="py-12 text-center text-[13px] text-[#A8A29E]">
              No notifications yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
