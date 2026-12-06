import React from 'react';
import { Ban, Crown, Flag, MessageSquare, Share2, X } from 'lucide-react';
import { Author, FeedPost, ReportDraftTarget, TopicName } from '../types/zynq';
import { UserAvatar } from './OrbitMark';
import { PostCard } from './PostCard';

interface UserProfileModalProps {
  person: (Author & { interests?: TopicName[]; level?: number; xp?: number }) | null;
  posts: FeedPost[];
  isOwnProfile: boolean;
  isBlocked?: boolean;
  onClose: () => void;
  onToggleFollow: (uid: string) => void;
  onStartMessage: (uid: string) => void;
  onShareProfile?: (uid: string, handle: string) => void;
  onBlockToggle?: (uid: string, handle: string, currentlyBlocked: boolean) => void;
  onReportUser?: (target: ReportDraftTarget) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onOpenComments: (postId: string) => void;
  onShare: (postId: string) => void;
  onOpenLesson: (post: FeedPost) => void;
  onOpenReel?: (post: FeedPost) => void;
  onAskAiPost?: (post: FeedPost) => void;
  onDeletePost: (post: FeedPost) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  person,
  posts,
  isOwnProfile,
  isBlocked = false,
  onClose,
  onToggleFollow,
  onStartMessage,
  onShareProfile,
  onBlockToggle,
  onReportUser,
  onToggleLike,
  onToggleSave,
  onVotePoll,
  onOpenComments,
  onShare,
  onOpenLesson,
  onOpenReel,
  onAskAiPost,
  onDeletePost,
}) => {
  if (!person) return null;

  const authoredPosts = posts
    .filter((p) => p.author.id === person.id && !p.isFallbackSample)
    .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-xl bg-[#0A0A0A] border-t sm:border border-[#262626] rounded-t-2xl sm:rounded-xl max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="px-3 sm:px-4 py-2.5 border-b border-[#262626] bg-[#141414] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[15px] font-heading font-bold text-[#F5F2EA] truncate">
              {person.name}
            </h3>
            <p className="text-[11.5px] text-[#A8A29E] truncate">
              @{person.handle} · {authoredPosts.length} posts
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {onShareProfile && (
              <button
                type="button"
                onClick={() => onShareProfile(person.id, person.handle)}
                aria-label="Share profile"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="w-11 h-11 sm:w-9 sm:h-9 -mr-1.5 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
            >
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-safe sm:pb-0">
          {/* Profile Header */}
          <div className="p-3.5 sm:p-4 border-b border-[#262626]">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <UserAvatar
                name={person.name}
                initials={person.initials}
                avatarUrl={person.avatarUrl}
                size="lg"
              />

              {!isOwnProfile && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onStartMessage(person.id)}
                    className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[12.5px] font-semibold text-[#F5F2EA] hover:border-[#D6C7B2] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFollow(person.id)}
                    className={`min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold border transition-colors ${
                      person.isFollowing
                        ? 'bg-[#141414] border-[#262626] text-[#D6C7B2]'
                        : 'bg-[#F5F2EA] border-[#F5F2EA] text-[#0A0A0A] hover:bg-[#D6C7B2]'
                    }`}
                  >
                    {person.isFollowing ? 'Following' : 'Follow'}
                  </button>
                  {onReportUser && (
                    <button
                      type="button"
                      onClick={() =>
                        onReportUser({
                          targetType: 'user',
                          targetId: person.id,
                          targetAuthorId: person.id,
                          previewLabel: `@${person.handle}`,
                        })
                      }
                      aria-label="Report user"
                      title="Report user"
                      className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg bg-[#141414] border border-[#262626] flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onBlockToggle && (
                    <button
                      type="button"
                      onClick={() =>
                        onBlockToggle(person.id, person.handle, isBlocked)
                      }
                      aria-label={isBlocked ? 'Unblock user' : 'Block user'}
                      title={isBlocked ? 'Unblock user' : 'Block user'}
                      className={`w-11 h-11 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center ${
                        isBlocked
                          ? 'bg-[#211514] border-[#B45349] text-[#F5F2EA]'
                          : 'bg-[#141414] border-[#262626] text-[#A8A29E] hover:text-[#B45349]'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="mt-3">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-[18px] font-heading font-bold text-[#F5F2EA] break-words [overflow-wrap:anywhere]">
                  {person.name}
                </h4>
                {person.premiumStatus === 'active' && (
                  <span className="px-2 py-0.5 rounded bg-[#1F1A17] border border-[#FF6B35] text-[10px] font-semibold text-[#FF6B35] inline-flex items-center gap-1">
                    <Crown className="w-2.5 h-2.5" />
                    Premium
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[#8A8580] break-all">@{person.handle}</p>
              {person.bio && (
                <p className="mt-2 text-[14px] text-[#F5F2EA] leading-relaxed break-words [overflow-wrap:anywhere]">
                  {person.bio}
                </p>
              )}

              {person.interests && person.interests.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {person.interests.map((topic) => (
                    <span
                      key={topic}
                      className="px-2 py-0.5 rounded bg-[#141414] border border-[#262626] text-[11px] text-[#A8A29E]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 flex items-center gap-x-4 gap-y-1 flex-wrap text-[13px] tabular-nums">
                <span>
                  <strong className="text-[#F5F2EA] font-bold">
                    {person.following.toLocaleString()}
                  </strong>{' '}
                  <span className="text-[#8A8580]">Following</span>
                </span>
                <span>
                  <strong className="text-[#F5F2EA] font-bold">
                    {person.followers.toLocaleString()}
                  </strong>{' '}
                  <span className="text-[#8A8580]">Followers</span>
                </span>
                {typeof person.level === 'number' && (
                  <span className="text-[#D6C7B2]">
                    Lv.{person.level} · {(person.xp ?? 0).toLocaleString()} XP
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Authored Posts */}
          {authoredPosts.length > 0 ? (
            authoredPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={isOwnProfile ? person.id : undefined}
                onToggleLike={onToggleLike}
                onToggleSave={onToggleSave}
                onVotePoll={onVotePoll}
                onOpenComments={onOpenComments}
                onShare={onShare}
                onOpenLesson={onOpenLesson}
                onOpenReel={onOpenReel}
                onAskAi={onAskAiPost}
                onDeletePost={onDeletePost}
              />
            ))
          ) : (
            <div className="px-4 py-10 text-center">
              <p className="text-[13.5px] text-[#F5F2EA] font-medium">
                No posts yet
              </p>
              <p className="text-[12px] text-[#A8A29E] mt-1">
                Posts shared by @{person.handle} will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
