import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FeedPost, ReportDraftTarget, TopicName } from '../types/zynq';
import { ResolvedImg, RichCaption, UserAvatar, useResolvedMediaUrl } from './OrbitMark';

interface ReelsViewerModalProps {
  reels: FeedPost[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
  onViewReel: (reel: FeedPost) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onShare: (postId: string) => void;
  onSelectAuthor: (authorId: string) => void;
  onSelectTopic: (topic: TopicName) => void;
  onSelectMention: (handle: string) => void;
  onAskAi: (reel: FeedPost) => void;
  onReport: (target: ReportDraftTarget) => void;
}

export const ReelsViewerModal: React.FC<ReelsViewerModalProps> = ({
  reels,
  initialIndex,
  open,
  onClose,
  onViewReel,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onShare,
  onSelectAuthor,
  onSelectTopic,
  onSelectMention,
  onAskAi,
  onReport,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchStartY = useRef<number | null>(null);
  const lastWheelAt = useRef<number>(0);

  useEffect(() => {
    if (open) {
      setIndex(Math.max(0, Math.min(initialIndex, Math.max(0, reels.length - 1))));
      setPlaying(true);
      setProgress(0);
    }
  }, [open, initialIndex, reels.length]);

  const activeReel = reels[index] ?? null;
  const nextReel = reels[index + 1] ?? null;
  const { resolved: activeVideoResolved, resolving: activeVideoResolving } = useResolvedMediaUrl(activeReel?.videoUrl);
  const { resolved: nextVideoResolved } = useResolvedMediaUrl(nextReel?.videoUrl);
  const { resolved: posterResolved } = useResolvedMediaUrl(activeReel?.videoPosterUrl);

  useEffect(() => {
    if (!open || !activeReel) return;
    onViewReel(activeReel);
    setProgress(0);
    setPlaying(true);
    setBuffering(Boolean(activeReel.videoUrl));
  }, [open, activeReel?.id]);

  // Real <video> playback control
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !activeVideoResolved) return;
    el.muted = muted;
    if (playing) {
      el.play().catch(() => {
        // Autoplay fallback: mute if browser blocks unmuted autoplay
        el.muted = true;
        setMuted(true);
        el.play().catch(() => setPlaying(false));
      });
    } else {
      el.pause();
    }
  }, [playing, muted, activeReel?.id, activeVideoResolved]);

  // Fallback simulated progress bar for sample demo reels without mp4
  useEffect(() => {
    if (!open || !activeReel || activeReel.videoUrl || !playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.5));
    }, 200);
    return () => window.clearInterval(timer);
  }, [open, activeReel, playing]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') {
        setIndex((i) => Math.min(reels.length - 1, i + 1));
      }
      if (e.key === 'ArrowUp') {
        setIndex((i) => Math.max(0, i - 1));
      }
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, reels.length, onClose]);

  if (!open || !activeReel) return null;

  const goPrev = () => setIndex((i) => Math.max(0, i - 1));
  const goNext = () => setIndex((i) => Math.min(reels.length - 1, i + 1));

  return (
    <div
      role="dialog"
      aria-label="Reels player"
      className="fixed inset-0 z-50 bg-[#0A0A0A] flex items-center justify-center"
      onWheel={(e) => {
        const now = Date.now();
        if (now - lastWheelAt.current < 380) return;
        if (e.deltaY > 28 && index < reels.length - 1) {
          lastWheelAt.current = now;
          goNext();
        } else if (e.deltaY < -28 && index > 0) {
          lastWheelAt.current = now;
          goPrev();
        }
      }}
      onTouchStart={(e) => {
        touchStartY.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartY.current === null) return;
        const delta = (e.changedTouches[0]?.clientY ?? 0) - touchStartY.current;
        touchStartY.current = null;
        if (delta < -50 && index < reels.length - 1) {
          goNext();
        } else if (delta > 50 && index > 0) {
          goPrev();
        }
      }}
    >
      {/* Hidden preloader for next reel */}
      {nextReel && nextVideoResolved && (
        <video
          key={`preload-${nextReel.id}`}
          src={nextVideoResolved}
          preload="auto"
          muted
          playsInline
          className="hidden"
        />
      )}

      {/* Main 9:16 Stage */}
      <div className="relative w-full h-[100dvh] sm:h-full sm:max-w-[430px] sm:max-h-[860px] sm:rounded-2xl sm:border sm:border-[#262626] bg-[#0A0A0A] overflow-hidden flex flex-col justify-between">
        {/* Top Header Overlay */}
        <div className="relative z-20 px-3 sm:px-4 pt-[calc(0.75rem+var(--safe-top))] pb-2 flex items-center justify-between bg-gradient-to-b from-[#0A0A0A]/85 to-transparent">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-heading font-bold text-[#F5F2EA]">
              Reels
            </span>
            <span className="text-[11px] text-[#A8A29E] tabular-nums">
              {index + 1} / {reels.length}
            </span>
            {activeReel.isFallbackSample && (
              <span className="px-1.5 py-0.5 rounded bg-[#141414] border border-[#262626] text-[10px] text-[#D6C7B2]">
                Sample
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute reel' : 'Mute reel'}
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#141414]/85 border border-[#262626] flex items-center justify-center text-[#F5F2EA]"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reels player"
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-full bg-[#141414]/85 border border-[#262626] flex items-center justify-center text-[#F5F2EA]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center Video / Fallback Visual Layer (tap to play/pause) */}
        <div
          onClick={() => setPlaying((p) => !p)}
          className="absolute inset-0 flex items-center justify-center bg-[#0A0A0A] cursor-pointer"
        >
          {activeReel.videoUrl ? (
            <video
              ref={videoRef}
              key={activeReel.id}
              src={activeVideoResolved}
              poster={posterResolved}
              playsInline
              loop
              preload="auto"
              onWaiting={() => setBuffering(true)}
              onCanPlay={() => setBuffering(false)}
              onLoadedData={() => setBuffering(false)}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) {
                  setProgress(Math.round((v.currentTime / v.duration) * 100));
                }
              }}
              className="w-full h-full object-cover"
            />
          ) : activeReel.videoPosterUrl ? (
            <ResolvedImg
              src={activeReel.videoPosterUrl}
              alt={activeReel.caption}
              className="w-full h-full object-cover opacity-85"
            />
          ) : (
            <div className="px-6 text-center">
              <span className="text-[13px] font-heading text-[#D6C7B2]">
                {activeReel.topic} Reel
              </span>
            </div>
          )}

          {/* Buffering indicator */}
          {(activeVideoResolving || buffering) && activeReel.videoUrl && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-12 h-12 rounded-full bg-[#0A0A0A]/80 border border-[#262626] flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-[#FF6B35] animate-spin" />
              </div>
            </div>
          )}

          {/* Paused indicator */}
          {!playing && !buffering && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/25">
              <div className="w-14 h-14 rounded-full bg-[#141414]/90 border border-[#262626] flex items-center justify-center text-[#F5F2EA]">
                <Play className="w-6 h-6 ml-0.5" />
              </div>
            </div>
          )}
        </div>

        {/* Desktop Up / Down Arrow Controls */}
        <div className="hidden sm:flex flex-col gap-2 absolute right-3 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            disabled={index === 0}
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous reel"
            className="w-8 h-8 rounded-full bg-[#141414]/85 border border-[#262626] flex items-center justify-center text-[#F5F2EA] disabled:opacity-30"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index >= reels.length - 1}
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next reel"
            className="w-8 h-8 rounded-full bg-[#141414]/85 border border-[#262626] flex items-center justify-center text-[#F5F2EA] disabled:opacity-30"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Metadata + Right Action Rail */}
        <div className="relative z-20 mt-auto bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/80 to-transparent px-3 sm:px-4 pt-12 pb-[calc(0.75rem+var(--safe-bottom))]">
          <div className="flex items-end justify-between gap-2.5">
            {/* Author & Caption */}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectAuthor(activeReel.author.id);
                  }}
                  className="min-h-[44px] flex items-center gap-2 min-w-0 text-left"
                >
                  <UserAvatar
                    name={activeReel.author.name}
                    initials={activeReel.author.initials}
                    avatarUrl={activeReel.author.avatarUrl}
                    size="sm"
                  />
                  <span className="text-[13.5px] font-bold text-[#F5F2EA] truncate">
                    @{activeReel.author.handle}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTopic(activeReel.topic);
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded bg-[#141414]/90 border border-[#262626] text-[11px] text-[#D6C7B2]"
                >
                  {activeReel.topic}
                </button>
              </div>

              <p className="text-[13.5px] text-[#F5F2EA] leading-snug line-clamp-3 break-words">
                <RichCaption
                  text={activeReel.caption}
                  onSelectTopic={(t) => {
                    onClose();
                    onSelectTopic(t);
                  }}
                  onSelectMention={(h) => {
                    onClose();
                    onSelectMention(h);
                  }}
                />
              </p>

              <div className="flex items-center gap-3 text-[11px] text-[#A8A29E] tabular-nums">
                <span>{(activeReel.views ?? 0).toLocaleString()} views</span>
                <span>{activeReel.videoDuration ?? '0:45'}</span>
              </div>
            </div>

            {/* Vertical Action Rail */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleLike(activeReel.id)}
                className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#F5F2EA]"
                aria-label="Like reel"
              >
                <Heart
                  className={`w-6 h-6 ${
                    activeReel.liked ? 'fill-[#FF6B35] text-[#FF6B35]' : ''
                  }`}
                />
                <span className="text-[11px] tabular-nums">{activeReel.likes}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenComments(activeReel.id)}
                className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#F5F2EA]"
                aria-label="Comment on reel"
              >
                <MessageCircle className="w-6 h-6" />
                <span className="text-[11px] tabular-nums">
                  {activeReel.commentsCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleSave(activeReel.id)}
                className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#F5F2EA]"
                aria-label="Save reel"
              >
                <Bookmark
                  className={`w-6 h-6 ${
                    activeReel.saved ? 'fill-[#D6C7B2] text-[#D6C7B2]' : ''
                  }`}
                />
                <span className="text-[11px]">Save</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare(activeReel.id);
                }}
                className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#F5F2EA] active:scale-95 transition-transform cursor-pointer"
                aria-label="Share reel"
              >
                <Share2 className="w-5 h-5" />
                <span className="text-[11px] tabular-nums">{activeReel.shares}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAi(activeReel);
                }}
                className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[#D6C7B2] hover:text-[#FF6B35]"
                aria-label="Explain reel with AI"
              >
                <Sparkles className="w-5 h-5" />
                <span className="text-[10px]">AI</span>
              </button>

              {!activeReel.isFallbackSample && (
                <button
                  type="button"
                  onClick={() =>
                    onReport({
                      targetType: 'reel',
                      targetId: activeReel.id,
                      targetAuthorId: activeReel.author.id,
                      previewLabel: `Reel by @${activeReel.author.handle}`,
                    })
                  }
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
                  aria-label="Report reel"
                >
                  <Flag className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Progress Scrubber */}
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause' : 'Play'}
              className="w-11 h-11 sm:w-8 sm:h-8 -ml-2 flex items-center justify-center text-[#F5F2EA] shrink-0"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(
                  0,
                  Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
                );
                setProgress(Math.round(pct));
                const v = videoRef.current;
                if (v && v.duration > 0) {
                  v.currentTime = (pct / 100) * v.duration;
                }
              }}
              className="flex-1 py-3 cursor-pointer"
            >
              <div className="h-1.5 rounded-full bg-[#262626] overflow-hidden">
                <div
                  className="h-full bg-[#FF6B35] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
