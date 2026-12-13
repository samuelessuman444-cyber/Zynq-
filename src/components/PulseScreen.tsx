import React, { useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  Video,
} from 'lucide-react';
import { TOPICS } from '../data/mockData';
import { FeedPost, PostKind, ReportDraftTarget, TopicName } from '../types/zynq';
import { UserAvatar } from './OrbitMark';
import { PostCard } from './PostCard';

interface PulseScreenProps {
  posts: FeedPost[];
  loadingPosts?: boolean;
  hasMorePosts?: boolean;
  loadingMorePosts?: boolean;
  onLoadMore?: () => void;
  currentUserId: string;
  activeTopic: TopicName | 'All';
  feedMode: 'smart' | 'latest';
  hasReels: boolean;
  userProfile: {
    name: string;
    initials: string;
    avatarUrl?: string;
  };
  onChangeFeedMode: (mode: 'smart' | 'latest') => void;
  onOpenReels: (post?: FeedPost) => void;
  onSelectTopic: (topic: TopicName | 'All') => void;
  onQuickPost: (text: string, topic: TopicName) => Promise<void> | void;
  onOpenFullComposer: (
    initialMode?: 'post' | 'image' | 'video' | 'poll' | 'question' | 'lesson'
  ) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onOpenComments: (postId: string) => void;
  onShare: (postId: string) => void;
  onOpenLesson: (post: FeedPost) => void;
  onJumpToDiscoverTopic: (topic: TopicName) => void;
  onSelectAuthor: (authorId: string) => void;
  onSelectMention: (handle: string) => void;
  onDeletePost: (post: FeedPost) => void;
  onPinPost: (post: FeedPost) => void;
  onAskAiPost: (post: FeedPost) => void;
  onReportPost: (target: ReportDraftTarget) => void;
  onBlockUser: (authorId: string, handle: string) => void;
  onMuteTopic: (topic: TopicName) => void;
}

export const PulseScreen: React.FC<PulseScreenProps> = ({
  posts,
  loadingPosts = false,
  hasMorePosts = false,
  loadingMorePosts = false,
  onLoadMore,
  currentUserId,
  activeTopic,
  feedMode,
  hasReels,
  userProfile,
  onChangeFeedMode,
  onOpenReels,
  onSelectTopic,
  onQuickPost,
  onOpenFullComposer,
  onToggleLike,
  onToggleSave,
  onVotePoll,
  onOpenComments,
  onShare,
  onOpenLesson,
  onJumpToDiscoverTopic,
  onSelectAuthor,
  onSelectMention,
  onDeletePost,
  onPinPost,
  onAskAiPost,
  onReportPost,
  onBlockUser,
  onMuteTopic,
}) => {
  const [quickText, setQuickText] = useState('');
  const [quickTopic, setQuickTopic] = useState<TopicName>(
    activeTopic === 'All' ? 'Technology' : activeTopic
  );
  const [publishing, setPublishing] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  const filteredPosts =
    activeTopic === 'All'
      ? posts
      : posts.filter((post) => post.topic === activeTopic);

  const handleInlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim() || publishing) return;
    setPublishing(true);
    setQuickError(null);
    try {
      await onQuickPost(quickText.trim(), quickTopic);
      setQuickText('');
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : err && typeof err === 'object' && 'message' in err && typeof (err as any).message === 'string'
          ? (err as any).message
          : 'Failed to publish post.';
      setQuickError(msg);
    } finally {
      setPublishing(false);
    }
  };

  const openMode = (mode: Exclude<PostKind, 'text'> | 'post') => {
    onOpenFullComposer(mode);
  };

  return (
    <section aria-label="Pulse stream" className="w-full min-w-0">
      {/* Underlined Topic Tabs + Compact Smart/Reels Strip */}
      <div className="lg:sticky lg:top-0 z-20 bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#262626]">
        <div className="flex items-center overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectTopic('All')}
            className="relative min-h-[44px] px-4 py-2.5 text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 hover:bg-[#141414]/60 transition-colors"
          >
            <span className={activeTopic === 'All' ? 'text-[#F5F2EA] font-bold' : 'text-[#8A8580] font-medium'}>
              Pulse
            </span>
            {activeTopic === 'All' && (
              <span className="absolute bottom-0 left-4 right-4 h-[2.5px] rounded-full bg-[#FF6B35]" />
            )}
          </button>

          {TOPICS.map((topic) => {
            const isActive = activeTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => {
                  onSelectTopic(topic);
                  setQuickTopic(topic);
                }}
                className="relative min-h-[44px] px-4 py-2.5 text-[14px] tracking-[-0.01em] whitespace-nowrap shrink-0 hover:bg-[#141414]/60 transition-colors"
              >
                <span className={isActive ? 'text-[#F5F2EA] font-bold' : 'text-[#8A8580] font-medium'}>
                  {topic}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 left-4 right-4 h-[2.5px] rounded-full bg-[#FF6B35]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="px-3 sm:px-4 py-1.5 border-t border-[#1D1D1D] flex items-center justify-between gap-2 flex-wrap text-[12px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeFeedMode('smart')}
              className={`min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg border transition-colors ${
                feedMode === 'smart'
                  ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                  : 'bg-[#101010] border-[#262626] text-[#A8A29E]'
              }`}
            >
              Smart feed
            </button>
            <button
              type="button"
              onClick={() => onChangeFeedMode('latest')}
              className={`min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg border transition-colors ${
                feedMode === 'latest'
                  ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                  : 'bg-[#101010] border-[#262626] text-[#A8A29E]'
              }`}
            >
              Latest
            </button>
          </div>

          {hasReels && (
            <button
              type="button"
              onClick={() => onOpenReels()}
              className="min-h-[44px] sm:min-h-[30px] px-3 py-1 rounded-lg bg-[#141414] border border-[#262626] text-[#D6C7B2] hover:border-[#FF6B35] inline-flex items-center gap-1.5 transition-colors"
            >
              <Film className="w-3.5 h-3.5 text-[#FF6B35]" />
              Watch Reels
            </button>
          )}
        </div>
      </div>

      {/* Inline Stream Composer */}
      <form
        onSubmit={handleInlineSubmit}
        className="px-3 sm:px-4 py-3 border-b border-[#262626] flex items-start gap-2.5 sm:gap-3"
      >
        <div className="shrink-0">
          <UserAvatar
            name={userProfile.name}
            initials={userProfile.initials}
            avatarUrl={userProfile.avatarUrl}
            size="sm"
          />
        </div>
        <div className="flex-1 min-w-0">
          <textarea
            rows={2}
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Share a note, @mention, or #topic…"
            className="w-full bg-transparent text-[16px] tracking-[-0.01em] text-[#F5F2EA] placeholder:text-[#71767B] focus:outline-none resize-none leading-snug py-1"
          />

          <div className="mt-2 pt-2 border-t border-[#1D1D1D] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-0.5 flex-wrap">
              <button
                type="button"
                onClick={() => openMode('image')}
                title="Image"
                aria-label="Create image post"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-[#A8A29E] hover:text-[#FF6B35] hover:bg-[#141414] transition-colors flex items-center justify-center"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openMode('video')}
                title="Reel Video"
                aria-label="Create short video reel"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-[#A8A29E] hover:text-[#FF6B35] hover:bg-[#141414] transition-colors flex items-center justify-center"
              >
                <Video className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openMode('poll')}
                title="Poll"
                aria-label="Create poll"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-[#A8A29E] hover:text-[#FF6B35] hover:bg-[#141414] transition-colors flex items-center justify-center"
              >
                <BarChart2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openMode('question')}
                title="Question"
                aria-label="Create question"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-[#A8A29E] hover:text-[#FF6B35] hover:bg-[#141414] transition-colors flex items-center justify-center"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openMode('lesson')}
                title="Mini-Lesson"
                aria-label="Create mini-lesson"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-[#A8A29E] hover:text-[#FF6B35] hover:bg-[#141414] transition-colors flex items-center justify-center"
              >
                <BookOpen className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <select
                aria-label="Select topic for quick post"
                value={quickTopic}
                onChange={(e) => setQuickTopic(e.target.value as TopicName)}
                className="min-h-[44px] sm:min-h-[34px] max-w-[140px] px-2.5 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[16px] sm:text-[12px] text-[#D6C7B2] focus:outline-none"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t} className="bg-[#141414] text-[#F5F2EA]">
                    {t}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={!quickText.trim() || publishing}
                className="min-h-[44px] sm:min-h-[34px] px-4 py-1.5 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#ff7c4d] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                {publishing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Publish
              </button>
            </div>
          </div>
          {quickError && (
            <p role="alert" className="mt-2 text-[12px] text-[#B45349] break-words">
              {quickError}
            </p>
          )}
        </div>
      </form>

      {/* Hairline-Divided Feed Stream */}
      <div>
        {loadingPosts ? (
          <div className="divide-y divide-[#262626]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="px-4 py-4 flex items-start gap-3 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-[#141414] border border-[#262626]" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-3.5 w-40 rounded bg-[#141414]" />
                  <div className="h-3.5 w-full rounded bg-[#141414]" />
                  <div className="h-3.5 w-3/4 rounded bg-[#141414]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              onToggleLike={onToggleLike}
              onToggleSave={onToggleSave}
              onVotePoll={onVotePoll}
              onOpenComments={onOpenComments}
              onShare={onShare}
              onSelectTopic={(t) => onJumpToDiscoverTopic(t)}
              onSelectMention={onSelectMention}
              onOpenLesson={onOpenLesson}
              onSelectAuthor={onSelectAuthor}
              onDeletePost={onDeletePost}
              onPinPost={onPinPost}
              onOpenReel={onOpenReels}
              onAskAi={onAskAiPost}
              onReport={onReportPost}
              onBlockAuthor={onBlockUser}
              onMuteTopic={onMuteTopic}
            />
          ))
        ) : (
          <div className="px-4 py-12 text-center border-b border-[#262626]">
            <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
              {activeTopic === 'All'
                ? 'Your Pulse stream is quiet right now'
                : `No posts in ${activeTopic} yet`}
            </p>
            <p className="text-[13px] text-[#A8A29E] mt-1">
              Publish the first note, reel, image, poll, or mini-lesson above.
            </p>
          </div>
        )}

        {hasMorePosts && onLoadMore && !loadingPosts && (
          <div className="px-4 py-4 border-b border-[#262626] flex justify-center">
            <button
              type="button"
              disabled={loadingMorePosts}
              onClick={onLoadMore}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#141414] border border-[#262626] text-[13px] font-medium text-[#D6C7B2] hover:border-[#FF6B35] hover:text-[#F5F2EA] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
            >
              {loadingMorePosts && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B35]" />}
              {loadingMorePosts ? 'Loading older posts…' : 'Load older posts'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
