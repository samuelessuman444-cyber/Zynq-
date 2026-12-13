import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Bookmark,
  BookOpen,
  Flag,
  Heart,
  Loader2,
  Maximize2,
  MessageCircle,
  MoreHorizontal,
  Pause,
  Pin,
  Play,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  VolumeOff,
} from 'lucide-react';
import { FeedPost, ReportDraftTarget, TopicName } from '../types/zynq';
import {
  ResolvedImg,
  RichCaption,
  UserAvatar,
  useResolvedMediaUrl,
} from './OrbitMark';

interface PostCardProps {
  post: FeedPost;
  currentUserId?: string;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onOpenComments: (postId: string) => void;
  onShare: (postId: string) => void;
  onSelectTopic?: (topic: TopicName) => void;
  onSelectMention?: (handle: string) => void;
  onOpenLesson?: (post: FeedPost) => void;
  onSelectAuthor?: (authorId: string) => void;
  onDeletePost?: (post: FeedPost) => void;
  onPinPost?: (post: FeedPost) => void;
  onOpenReel?: (post: FeedPost) => void;
  onAskAi?: (post: FeedPost) => void;
  onReport?: (target: ReportDraftTarget) => void;
  onBlockAuthor?: (authorId: string, handle: string) => void;
  onMuteTopic?: (topic: TopicName) => void;
}

const TacticsDiagram: React.FC<{ playing: boolean; progress: number }> = ({
  playing,
  progress,
}) => {
  const shift = playing ? Math.sin((progress / 100) * Math.PI * 2) * 14 : 0;

  return (
    <div className="relative w-full aspect-[16/10] bg-[#101010] overflow-hidden flex items-center justify-center">
      <svg
        viewBox="0 0 360 220"
        className="w-full h-full"
        aria-label="Half-space pressing tactical diagram"
      >
        <rect x="16" y="16" width="328" height="188" fill="none" stroke="#262626" strokeWidth="1.2" />
        <line x1="180" y1="16" x2="180" y2="204" stroke="#262626" strokeWidth="1" strokeDasharray="4 4" />
        <rect x="16" y="64" width="46" height="92" fill="none" stroke="#262626" strokeWidth="1" />
        <rect x="298" y="64" width="46" height="92" fill="none" stroke="#262626" strokeWidth="1" />
        <rect x="180" y="34" width="118" height="44" fill="#D6C7B2" fillOpacity="0.06" stroke="#2D2A26" strokeWidth="0.75" strokeDasharray="3 3" />
        <text x="190" y="50" fill="#A8A29E" fontSize="9" fontFamily="inherit">
          Right half-space pocket
        </text>
        <path
          d={`M 146 122 Q 196 86 ${242 + shift * 0.5} 62`}
          fill="none"
          stroke="#FF6B35"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
        <circle cx="146" cy="122" r="7" fill="#F5F2EA" />
        <text x="146" y="125" textAnchor="middle" fill="#0A0A0A" fontSize="8" fontWeight="600">
          8
        </text>
        <circle cx={242 + shift * 0.5} cy="62" r="7" fill="#FF6B35" />
        <text x={242 + shift * 0.5} y="65" textAnchor="middle" fill="#0A0A0A" fontSize="8" fontWeight="600">
          11
        </text>
        <circle cx={216 - shift * 0.3} cy="150" r="6.5" fill="#D6C7B2" />
        <text x={216 - shift * 0.3} y="153" textAnchor="middle" fill="#0A0A0A" fontSize="7.5" fontWeight="600">
          9
        </text>
        <circle cx={224 + shift * 0.4} cy="92" r="6.5" fill="#1C1B1A" stroke="#A8A29E" strokeWidth="1.2" />
        <circle cx="268" cy="116" r="6.5" fill="#1C1B1A" stroke="#A8A29E" strokeWidth="1.2" />
      </svg>
    </div>
  );
};

export const PostCard: React.FC<PostCardProps> = ({
  post,
  currentUserId,
  onToggleLike,
  onToggleSave,
  onVotePoll,
  onOpenComments,
  onShare,
  onSelectTopic,
  onSelectMention,
  onOpenLesson,
  onSelectAuthor,
  onDeletePost,
  onPinPost,
  onOpenReel,
  onAskAi,
  onReport,
  onBlockAuthor,
  onMuteTopic,
}) => {
  const [imgError, setImgError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { resolved: videoResolved, resolving: videoResolving } = useResolvedMediaUrl(post.videoUrl);
  const { resolved: posterResolved } = useResolvedMediaUrl(post.videoPosterUrl);

  useEffect(() => {
    if (!playing || post.videoUrl) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 240);
    return () => window.clearInterval(timer);
  }, [playing, post.videoUrl]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoResolved) return;
    el.muted = muted;
    if (playing) {
      el.play().catch(() => setPlaying(false));
    } else {
      el.pause();
    }
  }, [playing, muted, videoResolved]);

  const totalVotes = post.pollOptions
    ? post.pollOptions.reduce((sum, opt) => sum + opt.votes, 0)
    : 0;

  const isOwner = Boolean(currentUserId && post.author.id === currentUserId);

  return (
    <article className="px-3 sm:px-4 py-3.5 border-b border-[#262626] hover:bg-[#111111]/65 transition-colors duration-150">
      {post.isPinned && (
        <div className="mb-1.5 pl-[44px] sm:pl-[52px] flex items-center gap-1.5 text-[11px] font-medium text-[#D6C7B2]">
          <Pin className="w-3 h-3 text-[#FF6B35] shrink-0" />
          <span>Pinned on profile</span>
        </div>
      )}

      <div className="flex items-start gap-2.5 sm:gap-3">
        {/* Left Avatar Column */}
        <button
          type="button"
          onClick={() => onSelectAuthor?.(post.author.id)}
          className="shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full focus:outline-none"
          aria-label={`View ${post.author.name}'s profile`}
        >
          <UserAvatar
            name={post.author.name}
            initials={post.author.initials}
            avatarUrl={post.author.avatarUrl}
            size="md"
          />
        </button>

        {/* Right Stream Content */}
        <div className="flex-1 min-w-0">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-1.5 relative">
            <button
              type="button"
              onClick={() => onSelectAuthor?.(post.author.id)}
              className="flex items-center gap-1 min-w-0 flex-1 min-h-[44px] text-left group"
            >
              <span className="text-[14.5px] sm:text-[15px] font-bold tracking-[-0.015em] leading-5 text-[#F5F2EA] truncate group-hover:underline">
                {post.author.name}
              </span>
              <span className="text-[13px] sm:text-[14px] leading-5 text-[#8A8580] truncate">
                @{post.author.handle}
              </span>
              <span className="text-[#57534E] shrink-0" aria-hidden="true">
                ·
              </span>
              <span className="text-[12.5px] sm:text-[14px] leading-5 text-[#8A8580] tabular-nums shrink-0">
                {post.timeAgo}
              </span>
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectTopic?.(post.topic)}
                className="min-h-[44px] sm:min-h-[28px] px-1.5 inline-flex items-center shrink-0"
              >
                <span className="max-w-[84px] sm:max-w-none truncate px-2 py-0.5 rounded bg-[#141414] border border-[#262626] text-[11px] font-medium text-[#A8A29E] hover:text-[#F5F2EA] hover:border-[#3A3734] transition-colors whitespace-nowrap">
                  {post.topic}
                </span>
              </button>

              {!post.isFallbackSample && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen((o) => !o);
                      setConfirmDelete(false);
                    }}
                    aria-label="Post options"
                    className="w-11 h-11 sm:w-8 sm:h-8 -mr-2 sm:mr-0 rounded-lg flex items-center justify-center text-[#78716C] hover:text-[#F5F2EA] hover:bg-[#141414] transition-colors"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 top-10 sm:top-8 z-30 w-48 max-w-[calc(100vw-2rem)] rounded-xl bg-[#141414] border border-[#262626] py-1 text-[13px] text-[#F5F2EA] shadow-xl">
                      {onAskAi && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onAskAi(post);
                          }}
                          className="w-full min-h-[44px] px-3 py-2 text-left hover:bg-[#1B1B1B] flex items-center gap-2"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#FF6B35] shrink-0" />
                          <span>Explain with AI</span>
                        </button>
                      )}

                      {isOwner && onPinPost && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onPinPost(post);
                          }}
                          className="w-full min-h-[44px] px-3 py-2 text-left hover:bg-[#1B1B1B] flex items-center gap-2"
                        >
                          <Pin className="w-3.5 h-3.5 text-[#D6C7B2] shrink-0" />
                          <span>{post.isPinned ? 'Unpin from profile' : 'Pin to profile'}</span>
                        </button>
                      )}

                      {onMuteTopic && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onMuteTopic(post.topic);
                          }}
                          className="w-full min-h-[44px] px-3 py-2 text-left hover:bg-[#1B1B1B] flex items-center gap-2 text-[#A8A29E] hover:text-[#F5F2EA]"
                        >
                          <VolumeOff className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Mute {post.topic}</span>
                        </button>
                      )}

                      {!isOwner && onReport && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onReport({
                              targetType: post.kind === 'video' ? 'reel' : 'post',
                              targetId: post.id,
                              targetAuthorId: post.author.id,
                              previewLabel: `@${post.author.handle}: ${post.caption.slice(0, 40)}`,
                            });
                          }}
                          className="w-full min-h-[44px] px-3 py-2 text-left hover:bg-[#1B1B1B] flex items-center gap-2 text-[#A8A29E] hover:text-[#F5F2EA]"
                        >
                          <Flag className="w-3.5 h-3.5 shrink-0" />
                          <span>Report {post.kind === 'video' ? 'reel' : 'post'}</span>
                        </button>
                      )}

                      {!isOwner && onBlockAuthor && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onBlockAuthor(post.author.id, post.author.handle);
                          }}
                          className="w-full min-h-[44px] px-3 py-2 text-left hover:bg-[#1B1B1B] flex items-center gap-2 text-[#B45349]"
                        >
                          <Ban className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Block @{post.author.handle}</span>
                        </button>
                      )}

                      {isOwner && onDeletePost && (
                        confirmDelete ? (
                          <div className="px-2 py-1.5 flex items-center gap-1.5 border-t border-[#222222]">
                            <button
                              type="button"
                              onClick={() => {
                                setMenuOpen(false);
                                setConfirmDelete(false);
                                onDeletePost(post);
                              }}
                              className="flex-1 min-h-[44px] py-1.5 rounded bg-[#B45349] text-[#F5F2EA] text-[12px] font-semibold"
                            >
                              Confirm delete
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(true)}
                            className="w-full min-h-[44px] px-3 py-2 text-left hover:bg-[#1B1B1B] flex items-center gap-2 text-[#B45349] border-t border-[#222222]"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Delete</span>
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Caption / Body with interactive @mentions and #topics */}
          <p className="mt-0.5 text-[15px] text-[#F5F2EA] leading-[1.45] tracking-[-0.004em] whitespace-pre-line break-words [overflow-wrap:anywhere]">
            <RichCaption
              text={post.caption}
              onSelectTopic={onSelectTopic}
              onSelectMention={onSelectMention}
            />
          </p>

          {/* Image Attachment */}
          {(post.kind === 'image' || post.imageUrl) && post.imageUrl && post.kind !== 'lesson' && (
            <div className="mt-2.5 overflow-hidden rounded-xl border border-[#262626] bg-[#141414]">
              {!imgError ? (
                <ResolvedImg
                  src={post.imageUrl}
                  alt={post.caption.slice(0, 72)}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className={`w-full object-cover ${
                    post.imageAspect === '3:4'
                      ? 'max-h-[420px] aspect-[3/4]'
                      : 'aspect-[4/3]'
                  }`}
                />
              ) : (
                <div className="aspect-[4/3] flex flex-col items-center justify-center p-6 text-center bg-[#141414]">
                  <span className="text-xs text-[#D6C7B2] font-heading">{post.topic}</span>
                  <span className="text-xs text-[#A8A29E] mt-1">Visual note unavailable</span>
                </div>
              )}
            </div>
          )}

          {/* Reel / Short Video Attachment */}
          {post.kind === 'video' && (
            <div className="mt-2.5 rounded-xl border border-[#262626] bg-[#141414] overflow-hidden">
              {post.videoUrl ? (
                <div
                  onClick={() => setPlaying((p) => !p)}
                  className="relative bg-[#0A0A0A] cursor-pointer"
                >
                  <video
                    ref={videoRef}
                    src={videoResolved}
                    poster={posterResolved}
                    playsInline
                    loop
                    preload="metadata"
                    onWaiting={() => setBuffering(true)}
                    onCanPlay={() => setBuffering(false)}
                    onLoadedData={() => setBuffering(false)}
                    onTimeUpdate={(e) => {
                      const v = e.currentTarget;
                      if (v.duration > 0) {
                        setProgress(Math.round((v.currentTime / v.duration) * 100));
                      }
                    }}
                    className="w-full max-h-[440px] aspect-[9/16] object-cover"
                  />
                  {(videoResolving || (buffering && playing)) && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <Loader2 className="w-6 h-6 text-[#FF6B35] animate-spin" />
                    </div>
                  )}
                  {!playing && (
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center pointer-events-none">
                      <span className="w-11 h-11 rounded-full bg-[#0A0A0A]/80 border border-[#262626] flex items-center justify-center text-[#F5F2EA]">
                        <Play className="w-5 h-5 ml-0.5" />
                      </span>
                    </div>
                  )}
                  {onOpenReel && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaying(false);
                        onOpenReel(post);
                      }}
                      aria-label="Open full reel viewer"
                      className="absolute top-2.5 right-2.5 min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0A0A0A]/85 border border-[#262626] text-[11.5px] text-[#F5F2EA] inline-flex items-center gap-1 hover:border-[#FF6B35]"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      Full Reel
                    </button>
                  )}
                </div>
              ) : post.videoPosterUrl && !imgError ? (
                <div
                  onClick={() => onOpenReel?.(post)}
                  className="relative cursor-pointer"
                >
                  <ResolvedImg
                    src={post.videoPosterUrl}
                    alt={post.caption.slice(0, 72)}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full max-h-[380px] aspect-[3/4] object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  {onOpenReel && (
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-[#0A0A0A]/85 border border-[#262626] text-[11.5px] text-[#F5F2EA] inline-flex items-center gap-1">
                      <Maximize2 className="w-3.5 h-3.5" />
                      Watch Reel
                    </span>
                  )}
                </div>
              ) : (
                <TacticsDiagram playing={playing} progress={progress} />
              )}

              <div className="px-2 sm:px-3 py-1 bg-[#141414] border-t border-[#262626] flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? 'Pause clip' : 'Play clip'}
                  className="w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center shrink-0"
                >
                  <span className="w-8 h-8 rounded-full bg-[#1F1F1F] border border-[#2E2E2E] flex items-center justify-center text-[#F5F2EA] hover:border-[#FF6B35] transition-colors">
                    {playing ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 ml-0.5" />
                    )}
                  </span>
                </button>

                <div className="flex-1 min-w-0">
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const pct = Math.max(
                        0,
                        Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
                      );
                      setProgress(Math.round(pct));
                      const el = videoRef.current;
                      if (el && el.duration > 0) {
                        el.currentTime = (pct / 100) * el.duration;
                      }
                    }}
                    role="slider"
                    aria-label="Clip playback progress"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    tabIndex={0}
                    className="py-3 cursor-pointer"
                  >
                    <div className="h-1.5 bg-[#262626] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FF6B35] transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <span className="text-[11px] text-[#A8A29E] tabular-nums shrink-0 truncate max-w-[110px]">
                  {typeof post.views === 'number' && post.views > 0
                    ? `${post.views.toLocaleString()} · `
                    : ''}
                  {post.videoDuration ?? '0:45'}
                </span>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="w-11 h-11 sm:w-8 sm:h-8 rounded-md flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] transition-colors shrink-0"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Poll Card */}
          {post.kind === 'poll' && post.pollOptions && (
            <div className="mt-2.5 p-3.5 rounded-xl bg-[#141414] border border-[#262626]">
              <p className="text-[14px] font-heading font-semibold text-[#F5F2EA] mb-2.5 break-words">
                {post.pollQuestion}
              </p>
              <div className="space-y-2">
                {post.pollOptions.map((option) => {
                  const hasVoted = Boolean(post.votedOptionId);
                  const isSelected = post.votedOptionId === option.id;
                  const pct =
                    totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => onVotePoll(post.id, option.id)}
                      className={`relative w-full min-h-[44px] text-left px-3 py-2.5 rounded-lg border text-[13.5px] overflow-hidden transition-colors ${
                        isSelected
                          ? 'border-[#FF6B35] bg-[#181513] text-[#F5F2EA]'
                          : 'border-[#262626] bg-[#101010] text-[#F5F2EA] hover:border-[#3A3734]'
                      }`}
                    >
                      {hasVoted && (
                        <span
                          className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                            isSelected ? 'bg-[#FF6B35]/15' : 'bg-[#262626]/45'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <span className="relative flex items-center justify-between gap-2">
                        <span className="break-words min-w-0">{option.label}</span>
                        {hasVoted && (
                          <span className="text-[12px] text-[#D6C7B2] tabular-nums shrink-0 font-medium">
                            {pct}%
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11.5px] text-[#A8A29E] tabular-nums">
                {totalVotes.toLocaleString()} votes
                {post.votedOptionId ? ' · Tap another option to switch' : ''}
              </p>
            </div>
          )}

          {/* Question Card */}
          {post.kind === 'question' && post.questionPrompt && (
            <div className="mt-2.5 p-3.5 rounded-xl bg-[#141414] border border-[#262626]">
              <div className="text-[11px] font-medium text-[#D6C7B2] mb-1">
                Open Question · {post.topic}
              </div>
              <p className="text-[14.5px] font-heading font-semibold text-[#F5F2EA] leading-snug break-words">
                {post.questionPrompt}
              </p>
              <button
                type="button"
                onClick={() => onOpenComments(post.id)}
                className="mt-1.5 min-h-[44px] inline-flex items-center text-[13px] font-semibold text-[#FF6B35] hover:underline"
              >
                Add perspective
              </button>
            </div>
          )}

          {/* Mini-Lesson Card */}
          {post.kind === 'lesson' && post.lesson && (
            <div className="mt-2.5 rounded-xl border border-[#262626] bg-[#141414] overflow-hidden">
              {post.imageUrl && !imgError && (
                <ResolvedImg
                  src={post.imageUrl}
                  alt={post.lesson.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full aspect-[16/9] object-cover border-b border-[#262626]"
                />
              )}
              <div className="p-3.5">
                <div className="flex items-center gap-2 flex-wrap text-[11.5px] text-[#A8A29E]">
                  <span className="text-[#D6C7B2] font-medium">Mini-Lesson</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.lesson.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.lesson.difficulty}</span>
                </div>
                <h3 className="mt-1 text-[15px] font-heading font-bold text-[#F5F2EA] break-words">
                  {post.lesson.title}
                </h3>
                <p className="mt-1 text-[13.5px] text-[#A8A29E] leading-relaxed break-words">
                  {post.lesson.takeaway}
                </p>
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onOpenLesson?.(post)}
                    className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1B1A] border border-[#262626] text-[12.5px] font-medium text-[#F5F2EA] hover:border-[#FF6B35] transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#FF6B35]" />
                    Open lesson
                  </button>
                  {onAskAi && (
                    <button
                      type="button"
                      onClick={() => onAskAi(post)}
                      className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141414] border border-[#262626] text-[12.5px] text-[#D6C7B2] hover:border-[#D6C7B2] transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
                      Summarize with AI
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Clean ZYNQ Action Row */}
          <div className="mt-2 -ml-2 flex items-center justify-between max-w-md">
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              aria-label={post.liked ? 'Unlike post' : 'Like post'}
              className={`min-h-[44px] min-w-[44px] px-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-[13px] tabular-nums transition-colors ${
                post.liked
                  ? 'text-[#FF6B35]'
                  : 'text-[#8A8580] hover:text-[#FF6B35] hover:bg-[#161616]'
              }`}
            >
              <Heart className={`w-[18px] h-[18px] ${post.liked ? 'fill-[#FF6B35]' : ''}`} />
              <span>{post.likes}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenComments(post.id)}
              aria-label="Open comments"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-[13px] text-[#8A8580] hover:text-[#F5F2EA] hover:bg-[#161616] tabular-nums transition-colors"
            >
              <MessageCircle className="w-[18px] h-[18px]" />
              <span>{post.commentsCount}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShare(post.id);
              }}
              aria-label="Share"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-[13px] text-[#8A8580] hover:text-[#D6C7B2] hover:bg-[#161616] active:scale-95 tabular-nums transition-all cursor-pointer"
            >
              <Share2 className="w-[17px] h-[17px]" />
              <span>{post.shares}</span>
            </button>

            <div className="flex items-center gap-0.5">
              {onAskAi && (
                <button
                  type="button"
                  onClick={() => onAskAi(post)}
                  aria-label="Explain post with AI"
                  title="Explain with Orbit AI"
                  className="min-h-[44px] min-w-[44px] px-2 rounded-lg inline-flex items-center justify-center text-[#8A8580] hover:text-[#FF6B35] hover:bg-[#161616] transition-colors"
                >
                  <Sparkles className="w-[17px] h-[17px]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleSave(post.id)}
                aria-label={post.saved ? 'Remove from saved' : 'Save'}
                className={`min-h-[44px] min-w-[44px] px-2 rounded-lg inline-flex items-center justify-center transition-colors ${
                  post.saved
                    ? 'text-[#D6C7B2]'
                    : 'text-[#8A8580] hover:text-[#F5F2EA] hover:bg-[#161616]'
                }`}
              >
                <Bookmark
                  className={`w-[18px] h-[18px] ${post.saved ? 'fill-[#D6C7B2]' : ''}`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
