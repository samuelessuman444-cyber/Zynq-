import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Check,
  Copy,
  Crown,
  Download,
  Loader2,
  LogOut,
  Settings,
  Share2,
  ShieldAlert,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STUDY_TOPIC_CATALOG } from '../data/learnCatalog';
import { TOPICS } from '../data/mockData';
import { sanitizeUsername, uploadImageAsset } from '../services/zynqDb';
import {
  AchievementItem,
  AgeBracket,
  Author,
  FeedPost,
  NotificationPrefs,
  PremiumStatus,
  StudyTopicName,
  TopicName,
} from '../types/zynq';
import { LegalDocKind } from './LegalSafetyModals';
import { UserAvatar } from './OrbitMark';
import { PostCard } from './PostCard';

type ProfileTab = 'Posts' | 'Reels' | 'Saved' | 'Creator' | 'Achievements';

interface YouScreenProps {
  userId: string;
  isOwner?: boolean;
  premiumStatus?: PremiumStatus;
  referralsCount?: number;
  ageBracket?: AgeBracket;
  safeContentMode?: boolean;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  profile: {
    name: string;
    handle: string;
    bio: string;
    avatarUrl?: string;
    initials: string;
    followers: number;
    following: number;
    xp: number;
    level: number;
    streakDays: number;
    interests: TopicName[];
    studyTopics?: StudyTopicName[];
  };
  notificationPrefs: NotificationPrefs;
  blockedUsers: Author[];
  mutedTopics: TopicName[];
  completedLessonsCount: number;
  posts: FeedPost[];
  onUpdateProfile: (next: {
    name: string;
    handle: string;
    bio: string;
    avatarUrl?: string;
    interests: TopicName[];
    studyTopics?: StudyTopicName[];
  }) => Promise<void> | void;
  onUpdateNotificationPrefs: (next: NotificationPrefs) => Promise<void> | void;
  onUpdateSafetyPrefs?: (next: {
    ageBracket: AgeBracket;
    safeContentMode: boolean;
  }) => Promise<void> | void;
  onExportData?: () => Promise<void>;
  onOpenDeleteAccount?: () => void;
  onOpenLegalDoc?: (kind: Exclude<LegalDocKind, null>) => void;
  onOpenPremium?: () => void;
  onCopyReferralLink?: () => void;
  onShareProfile?: () => void;
  onUnblockUser: (uid: string) => Promise<void> | void;
  onUnmuteTopic: (topic: TopicName) => Promise<void> | void;
  onOpenAdminPanel?: () => void;
  onLogout: () => Promise<void> | void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onOpenComments: (postId: string) => void;
  onShare: (postId: string) => void;
  onOpenLesson: (post: FeedPost) => void;
  onOpenReel: (post: FeedPost) => void;
  onPinPost: (post: FeedPost) => void;
  onAskAiPost: (post: FeedPost) => void;
  onDeletePost: (post: FeedPost) => void;
}

const TABS: ProfileTab[] = ['Posts', 'Reels', 'Saved', 'Creator', 'Achievements'];

export const YouScreen: React.FC<YouScreenProps> = ({
  userId,
  isOwner = false,
  premiumStatus = 'free',
  referralsCount = 0,
  ageBracket = '18+',
  safeContentMode = false,
  canInstallPwa = false,
  onInstallPwa,
  profile,
  notificationPrefs,
  blockedUsers,
  mutedTopics,
  completedLessonsCount,
  posts,
  onUpdateProfile,
  onUpdateNotificationPrefs,
  onUpdateSafetyPrefs,
  onExportData,
  onOpenDeleteAccount,
  onOpenLegalDoc,
  onOpenPremium,
  onCopyReferralLink,
  onShareProfile,
  onUnblockUser,
  onUnmuteTopic,
  onOpenAdminPanel,
  onLogout,
  onToggleLike,
  onToggleSave,
  onVotePoll,
  onOpenComments,
  onShare,
  onOpenLesson,
  onOpenReel,
  onPinPost,
  onAskAiPost,
  onDeletePost,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('Posts');
  const [editing, setEditing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [exportingData, setExportingData] = useState(false);

  const [draftName, setDraftName] = useState(profile.name);
  const [draftHandle, setDraftHandle] = useState(profile.handle);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState(profile.avatarUrl ?? '');
  const [draftInterests, setDraftInterests] = useState<TopicName[]>(profile.interests);
  const [draftStudyTopics, setDraftStudyTopics] = useState<StudyTopicName[]>(
    profile.studyTopics ?? []
  );

  const userPosts = useMemo(() => {
    const mine = posts.filter((p) => p.author.id === userId && !p.isFallbackSample);
    return [...mine].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
  }, [posts, userId]);

  const userReels = userPosts.filter((p) => p.kind === 'video');
  const savedPosts = posts.filter((p) => p.saved);

  const displayList =
    activeTab === 'Posts'
      ? userPosts
      : activeTab === 'Reels'
      ? userReels
      : activeTab === 'Saved'
      ? savedPosts
      : [];

  const creatorStats = useMemo(() => {
    const totalViews = userPosts.reduce((s, p) => s + (p.views ?? 0), 0);
    const totalLikes = userPosts.reduce((s, p) => s + p.likes, 0);
    const totalComments = userPosts.reduce((s, p) => s + p.commentsCount, 0);
    const totalShares = userPosts.reduce((s, p) => s + p.shares, 0);
    const topPosts = [...userPosts]
      .sort(
        (a, b) =>
          (b.views ?? 0) + b.likes * 3 + b.commentsCount * 4 -
          ((a.views ?? 0) + a.likes * 3 + a.commentsCount * 4)
      )
      .slice(0, 4);
    return { totalViews, totalLikes, totalComments, totalShares, topPosts };
  }, [userPosts]);

  const achievements: AchievementItem[] = useMemo(() => {
    const notesCount = userPosts.length;
    const teachingPosts = userPosts.filter(
      (p) => p.kind === 'lesson' || p.kind === 'question'
    ).length;
    return [
      {
        id: 'ach-first-post',
        title: 'First Signal',
        description: 'Publish your first post, reel, question, poll, or mini-lesson to Pulse.',
        earnedDate: notesCount >= 1 ? 'Unlocked' : 'In progress',
        unlocked: notesCount >= 1,
        progressLabel: `${Math.min(1, notesCount)} / 1 post`,
      },
      {
        id: 'ach-learner',
        title: 'Orbit Scholar',
        description: 'Complete 3 micro-lessons in Learn.',
        earnedDate: completedLessonsCount >= 3 ? 'Unlocked' : 'In progress',
        unlocked: completedLessonsCount >= 3,
        progressLabel: `${Math.min(3, completedLessonsCount)} / 3 lessons`,
      },
      {
        id: 'ach-streak',
        title: 'Consistent Orbit',
        description: 'Keep an active learning streak of 7 days.',
        earnedDate: profile.streakDays >= 7 ? 'Unlocked' : 'In progress',
        unlocked: profile.streakDays >= 7,
        progressLabel: `${profile.streakDays} / 7 days`,
      },
      {
        id: 'ach-mentor',
        title: 'Sharp Notebook',
        description: 'Share 3 questions or mini-lesson cards with the community.',
        earnedDate: teachingPosts >= 3 ? 'Unlocked' : 'In progress',
        unlocked: teachingPosts >= 3,
        progressLabel: `${Math.min(3, teachingPosts)} / 3 notes`,
      },
    ];
  }, [userPosts, completedLessonsCount, profile.streakDays]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setProfileError(null);
    try {
      const url = await uploadImageAsset(file, userId, 'avatars');
      setDraftAvatarUrl(url);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleTogglePref = async (key: keyof NotificationPrefs) => {
    const nextVal = !notificationPrefs[key];
    if (key === 'pushEnabled' && nextVal && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        await onUpdateNotificationPrefs({ ...notificationPrefs, pushEnabled: false });
        return;
      }
    }
    await onUpdateNotificationPrefs({
      ...notificationPrefs,
      [key]: nextVal,
    });
  };

  return (
    <section aria-label="Your profile">
      {/* Header Banner */}
      <div className="h-32 sm:h-36 bg-[#141414] border-b border-[#262626] relative overflow-hidden">
        <svg
          viewBox="0 0 600 140"
          className="w-full h-full opacity-40"
          aria-hidden="true"
        >
          <circle cx="490" cy="40" r="88" stroke="#262626" strokeWidth="1" fill="none" />
          <ellipse
            cx="490"
            cy="40"
            rx="120"
            ry="38"
            transform="rotate(-18 490 40)"
            stroke="#2E2B27"
            strokeWidth="1"
            fill="none"
          />
          <circle cx="545" cy="14" r="3" fill="#FF6B35" />
        </svg>
      </div>

      {/* Overlapping Avatar + Action Controls */}
      <div className="px-3 sm:px-4 pb-4">
        <div className="flex items-end justify-between flex-wrap gap-2 -mt-9 sm:-mt-10 mb-3">
          <div className="rounded-full p-1 bg-[#0A0A0A] shrink-0">
            <UserAvatar
              name={profile.name}
              initials={profile.initials}
              avatarUrl={profile.avatarUrl}
              size="lg"
            />
          </div>

          <div className="flex items-center gap-1.5 pt-2 flex-wrap justify-end ml-auto">
            {onShareProfile && (
              <button
                type="button"
                onClick={onShareProfile}
                aria-label="Share profile link"
                title="Share profile link"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg border border-[#262626] bg-[#141414] flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] hover:border-[#3A3734] transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open settings"
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg border border-[#262626] bg-[#141414] flex items-center justify-center text-[#F5F2EA] hover:border-[#3A3734] transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileError(null);
                setDraftName(profile.name);
                setDraftHandle(profile.handle);
                setDraftBio(profile.bio);
                setDraftAvatarUrl(profile.avatarUrl ?? '');
                setDraftInterests(profile.interests);
                setDraftStudyTopics(profile.studyTopics ?? []);
                setEditing(true);
              }}
              className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 sm:py-1.5 rounded-lg border border-[#262626] bg-[#141414] text-[13px] font-semibold text-[#F5F2EA] hover:border-[#D6C7B2] transition-colors whitespace-nowrap"
            >
              Edit profile
            </button>
            <button
              type="button"
              onClick={() => onLogout()}
              aria-label="Log out"
              title="Log out"
              className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg border border-[#262626] bg-[#141414] flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] hover:border-[#3A3734] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-[20px] font-heading font-bold tracking-[-0.02em] leading-6 text-[#F5F2EA] break-words [overflow-wrap:anywhere]">
            {profile.name}
          </h2>
          {premiumStatus === 'active' && (
            <span className="px-2 py-0.5 rounded bg-[#1F1A17] border border-[#FF6B35] text-[10.5px] font-semibold text-[#FF6B35] inline-flex items-center gap-1">
              <Crown className="w-3 h-3" />
              Premium Orbit
            </span>
          )}
        </div>
        <p className="text-[14px] text-[#8A8580] break-all">@{profile.handle}</p>

        {profile.bio && (
          <p className="mt-2.5 text-[14.5px] text-[#F5F2EA] leading-[1.38] break-words [overflow-wrap:anywhere]">
            {profile.bio}
          </p>
        )}

        {profile.interests.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {profile.interests.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded bg-[#141414] border border-[#262626] text-[11px] text-[#A8A29E]"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#8A8580] tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            Joined Orbit 2026
          </span>
          <span className="text-[#D6C7B2]">
            Level {profile.level} · {profile.xp.toLocaleString()} XP
          </span>
        </div>

        {/* Inline Following / Followers Counts */}
        <div className="mt-2.5 flex items-center gap-4 text-[14px] tabular-nums">
          <span>
            <strong className="text-[#F5F2EA] font-bold">
              {profile.following.toLocaleString()}
            </strong>{' '}
            <span className="text-[#8A8580]">Following</span>
          </span>
          <span>
            <strong className="text-[#F5F2EA] font-bold">
              {profile.followers.toLocaleString()}
            </strong>{' '}
            <span className="text-[#8A8580]">Followers</span>
          </span>
        </div>

        {/* ZYNQ Premium + Referral Growth Strip */}
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {onOpenPremium && (
            <button
              type="button"
              onClick={onOpenPremium}
              className="min-h-[52px] p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#FF6B35] text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[12.5px] font-heading font-bold text-[#F5F2EA] flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-[#FF6B35] shrink-0" />
                  ZYNQ Premium
                </div>
                <div className="text-[11px] text-[#A8A29E] mt-0.5 capitalize">
                  Status: {premiumStatus === 'active' ? 'Active' : premiumStatus}
                </div>
              </div>
              <span className="text-[11.5px] font-semibold text-[#FF6B35] shrink-0">
                {premiumStatus === 'active' ? 'Manage' : 'Upgrade'}
              </span>
            </button>
          )}

          {onCopyReferralLink && (
            <button
              type="button"
              onClick={onCopyReferralLink}
              className="min-h-[52px] p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#D6C7B2] text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[12.5px] font-heading font-bold text-[#F5F2EA]">
                  Invite Friends
                </div>
                <div className="text-[11px] text-[#A8A29E] mt-0.5 tabular-nums truncate">
                  Code @{profile.handle} · {referralsCount} joined
                </div>
              </div>
              <Copy className="w-3.5 h-3.5 text-[#D6C7B2] shrink-0" />
            </button>
          )}
        </div>

        {/* Owner-Only Control Center Button (strictly sessuman421@gmail.com) */}
        {isOwner && onOpenAdminPanel && (
          <button
            type="button"
            onClick={onOpenAdminPanel}
            className="mt-2.5 w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[#1F1A17] border border-[#FF6B35] text-[12.5px] font-semibold text-[#F5F2EA] inline-flex items-center justify-center gap-2 hover:bg-[#271F1B]"
          >
            <ShieldAlert className="w-4 h-4 text-[#FF6B35]" />
            Open Owner Admin Dashboard
          </button>
        )}
      </div>

      {/* Full-Width Tab Bar */}
      <div className="flex items-center border-b border-[#262626] overflow-x-auto no-scrollbar">
        {TABS.map((tab) => {
          const active = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className="relative flex-1 min-w-[76px] min-h-[44px] px-2 py-3 text-[13.5px] tracking-[-0.01em] whitespace-nowrap text-center hover:bg-[#141414]/60 transition-colors"
            >
              <span className={active ? 'text-[#F5F2EA] font-bold' : 'text-[#8A8580] font-medium'}>
                {tab}
              </span>
              {active && (
                <span className="absolute bottom-0 left-3 right-3 h-[3px] rounded-full bg-[#FF6B35]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Creator Studio Tab */}
      {activeTab === 'Creator' ? (
        <div className="p-4 space-y-4 border-b border-[#262626]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-heading font-semibold text-[#F5F2EA] inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#FF6B35]" />
              Creator Studio
            </span>
            <span className="text-[11.5px] text-[#A8A29E] tabular-nums">
              {userPosts.length} published · {userReels.length} reels
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {[
              { label: 'Reel Views', value: creatorStats.totalViews },
              { label: 'Total Likes', value: creatorStats.totalLikes },
              { label: 'Followers', value: profile.followers },
              {
                label: 'Replies & Shares',
                value: creatorStats.totalComments + creatorStats.totalShares,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-3 rounded-xl bg-[#141414] border border-[#262626]"
              >
                <div className="text-[11px] text-[#A8A29E]">{stat.label}</div>
                <div className="text-[18px] font-heading font-bold text-[#F5F2EA] tabular-nums mt-0.5">
                  {stat.value.toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h4 className="text-[12.5px] font-heading font-semibold text-[#D6C7B2]">
              Top Posts &amp; Reels
            </h4>
            {creatorStats.topPosts.length > 0 ? (
              creatorStats.topPosts.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#A8A29E]">
                      {p.topic} · {p.kind === 'video' ? 'Reel' : p.kind}
                      {p.isPinned ? ' · Pinned' : ''}
                    </div>
                    <p className="text-[13px] text-[#F5F2EA] truncate mt-0.5">
                      {p.caption}
                    </p>
                  </div>
                  <div className="text-right text-[11.5px] text-[#D6C7B2] tabular-nums shrink-0">
                    <div>{p.likes} likes</div>
                    <div className="text-[#8A8580]">
                      {(p.views ?? 0).toLocaleString()} views
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[12.5px] text-[#A8A29E]">
                Publish posts or reels to track views, likes, and top notes here.
              </p>
            )}
          </div>
        </div>
      ) : activeTab === 'Achievements' ? (
        <div className="divide-y divide-[#262626] border-b border-[#262626]">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className="px-4 py-3.5 flex items-start gap-3 hover:bg-[#111111]/70 transition-colors"
            >
              <div
                className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                  ach.unlocked
                    ? 'bg-[#1F1A17] border-[#FF6B35]/60 text-[#FF6B35]'
                    : 'bg-[#141414] border-[#262626] text-[#78716C]'
                }`}
              >
                <Award className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-heading font-semibold text-[#F5F2EA]">
                  {ach.title}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#A8A29E] leading-relaxed">
                  {ach.description}
                </p>
                <div className="mt-1.5 text-[11px] text-[#D6C7B2] tabular-nums">
                  {ach.earnedDate} · {ach.progressLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : displayList.length > 0 ? (
        <div>
          {displayList.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={userId}
              onToggleLike={onToggleLike}
              onToggleSave={onToggleSave}
              onVotePoll={onVotePoll}
              onOpenComments={onOpenComments}
              onShare={onShare}
              onOpenLesson={onOpenLesson}
              onOpenReel={onOpenReel}
              onPinPost={onPinPost}
              onAskAi={onAskAiPost}
              onDeletePost={onDeletePost}
            />
          ))}
        </div>
      ) : (
        <div className="px-4 py-12 text-center border-b border-[#262626]">
          <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
            Nothing in {activeTab} yet
          </p>
          <p className="text-[12.5px] text-[#A8A29E] mt-1">
            {activeTab === 'Saved'
              ? 'Bookmark posts or lessons from Pulse to keep them here.'
              : activeTab === 'Reels'
              ? 'Upload a vertical reel from Create to see it listed here.'
              : 'Share your first note or lesson from Pulse or Create.'}
          </p>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#141414] border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
              <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
                Edit profile
              </h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Close edit profile"
                className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <UserAvatar
                  name={draftName || profile.name}
                  initials={profile.initials}
                  avatarUrl={draftAvatarUrl || undefined}
                  size="lg"
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[13px] sm:text-[12px] text-[#F5F2EA] hover:border-[#D6C7B2] cursor-pointer">
                    {uploadingAvatar ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B35]" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingAvatar ? 'Uploading…' : 'Change photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                  {draftAvatarUrl && !uploadingAvatar && (
                    <button
                      type="button"
                      onClick={() => setDraftAvatarUrl('')}
                      className="min-h-[44px] px-3 py-2 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[12px] text-[#A8A29E] hover:text-[#F5F2EA]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              {profileError && (
                <p className="text-[12px] text-[#B45349] break-words">{profileError}</p>
              )}

              <div>
                <label className="block text-[12px] text-[#A8A29E] mb-1">Name</label>
                <input
                  type="text"
                  maxLength={60}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#A8A29E] mb-1">Handle</label>
                <input
                  type="text"
                  maxLength={30}
                  value={draftHandle}
                  onChange={(e) =>
                    setDraftHandle(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '')
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#A8A29E] mb-1">Bio</label>
                <textarea
                  rows={3}
                  maxLength={240}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] focus:outline-none focus:border-[#FF6B35] resize-none"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#A8A29E] mb-1.5">
                  Feed Orbits
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TOPICS.map((t) => {
                    const selected = draftInterests.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() =>
                          setDraftInterests((prev) =>
                            prev.includes(t)
                              ? prev.filter((item) => item !== t)
                              : [...prev, t]
                          )
                        }
                        className={`min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded-lg sm:rounded-md text-[12px] sm:text-[11.5px] border ${
                          selected
                            ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                            : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[12px] text-[#A8A29E] mb-1.5">
                  Study Subjects ({draftStudyTopics.length}/15)
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                  {STUDY_TOPIC_CATALOG.map((meta) => {
                    const selected = draftStudyTopics.includes(meta.name);
                    return (
                      <button
                        key={meta.name}
                        type="button"
                        onClick={() =>
                          setDraftStudyTopics((prev) =>
                            prev.includes(meta.name)
                              ? prev.filter((item) => item !== meta.name)
                              : prev.length < 15
                              ? [...prev, meta.name]
                              : prev
                          )
                        }
                        className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:min-h-[28px] px-2.5 sm:px-2 py-1 rounded text-[12px] sm:text-[11px] border ${
                          selected
                            ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                            : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E]'
                        }`}
                      >
                        {meta.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] sm:min-h-[34px] px-4 py-2 sm:py-1.5 rounded-full border border-[#262626] text-[13px] sm:text-[12px] text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingProfile || uploadingAvatar}
                onClick={async () => {
                  setSavingProfile(true);
                  setProfileError(null);
                  try {
                    await onUpdateProfile({
                      name: draftName.trim() || profile.name,
                      handle: sanitizeUsername(draftHandle, userId),
                      bio: draftBio.trim(),
                      avatarUrl: draftAvatarUrl,
                      interests: draftInterests,
                      studyTopics: draftStudyTopics,
                    });
                    setEditing(false);
                  } catch (err) {
                    setProfileError(
                      err instanceof Error ? err.message : 'Could not update profile.'
                    );
                  } finally {
                    setSavingProfile(false);
                  }
                }}
                className="min-h-[44px] sm:min-h-[34px] px-4 py-2 sm:py-1.5 rounded-full bg-[#FF6B35] text-[#0A0A0A] text-[13px] sm:text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings, Notification Preferences, Privacy & Safety Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-[#141414] border border-[#262626] rounded-t-2xl sm:rounded-2xl p-4 sm:p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:pb-5 max-h-[88dvh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
              <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA]">
                Settings &amp; Safety
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close preferences"
                className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {onOpenPremium && (
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenPremium();
                }}
                className="w-full min-h-[48px] p-3 rounded-xl bg-[#1A1411] border border-[#FF6B35]/60 flex items-center justify-between text-left"
              >
                <span className="text-[13px] font-heading font-semibold text-[#F5F2EA] inline-flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#FF6B35]" />
                  ZYNQ Premium ({premiumStatus})
                </span>
                <span className="text-[11.5px] font-semibold text-[#FF6B35]">
                  {premiumStatus === 'active' ? 'View' : 'Upgrade'}
                </span>
              </button>
            )}

            {canInstallPwa && onInstallPwa && (
              <button
                type="button"
                onClick={() => {
                  onInstallPwa();
                  setSettingsOpen(false);
                }}
                className="w-full min-h-[48px] p-3 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#D6C7B2] flex items-center justify-between text-left"
              >
                <span className="text-[13px] font-semibold text-[#F5F2EA] inline-flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#D6C7B2]" />
                  Install ZYNQ App
                </span>
                <span className="text-[11px] text-[#D6C7B2]">PWA</span>
              </button>
            )}

            {/* Age-Appropriate Safety */}
            {onUpdateSafetyPrefs && (
              <div className="space-y-2">
                <h4 className="text-[12px] font-heading font-semibold text-[#D6C7B2]">
                  Age-Appropriate Safety
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {(['13-15', '16-17', '18+'] as AgeBracket[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() =>
                        void onUpdateSafetyPrefs({
                          ageBracket: b,
                          safeContentMode: b !== '18+' ? true : safeContentMode,
                        })
                      }
                      className={`min-h-[44px] sm:min-h-[34px] py-2 sm:py-1.5 rounded-lg border text-[12px] sm:text-[11.5px] ${
                        ageBracket === b
                          ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA] font-semibold'
                          : 'bg-[#101010] border-[#262626] text-[#A8A29E]'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void onUpdateSafetyPrefs({
                      ageBracket,
                      safeContentMode: !safeContentMode,
                    })
                  }
                  className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#101010] border border-[#262626] flex items-center justify-between gap-3"
                >
                  <span className="text-[12.5px] text-[#F5F2EA] break-words">
                    Safe Content Filter (stricter moderation)
                  </span>
                  <span
                    className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                      safeContentMode
                        ? 'bg-[#FF6B35] border-[#FF6B35] text-[#0A0A0A]'
                        : 'border-[#3A3734]'
                    }`}
                  >
                    {safeContentMode && <Check className="w-3.5 h-3.5" />}
                  </span>
                </button>
              </div>
            )}

            {/* Notification Preferences */}
            <div className="space-y-2">
              <h4 className="text-[12px] font-heading font-semibold text-[#D6C7B2]">
                Notification Preferences
              </h4>
              {(
                [
                  { key: 'mentions', label: '@Mentions & replies' },
                  { key: 'likes', label: 'Likes on your posts & reels' },
                  { key: 'comments', label: 'Comments & discussions' },
                  { key: 'follows', label: 'New followers' },
                  { key: 'messages', label: 'Direct messages' },
                  { key: 'dailyLearn', label: 'Daily streak & Learn updates' },
                  {
                    key: 'pushEnabled',
                    label: 'Browser push alerts (opt-in)',
                  },
                ] as { key: keyof NotificationPrefs; label: string }[]
              ).map((item) => {
                const active = notificationPrefs[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => void handleTogglePref(item.key)}
                    className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#101010] border border-[#262626] flex items-center justify-between gap-3"
                  >
                    <span className="text-[12.5px] text-[#F5F2EA]">{item.label}</span>
                    <span
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#FF6B35] border-[#FF6B35] text-[#0A0A0A]'
                          : 'border-[#3A3734]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Muted Topics */}
            <div className="space-y-2">
              <h4 className="text-[12px] font-heading font-semibold text-[#D6C7B2]">
                Muted Topics ({mutedTopics.length})
              </h4>
              {mutedTopics.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {mutedTopics.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => void onUnmuteTopic(t)}
                      className="min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg bg-[#101010] border border-[#262626] text-[12px] text-[#F5F2EA] hover:border-[#FF6B35] inline-flex items-center gap-1.5"
                    >
                      <span>{t}</span>
                      <span className="text-[#A8A29E]">Unmute</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-[#8A8580]">
                  No muted topics. Mute any topic from a post’s menu.
                </p>
              )}
            </div>

            {/* Blocked Users */}
            <div className="space-y-2">
              <h4 className="text-[12px] font-heading font-semibold text-[#D6C7B2]">
                Blocked Users ({blockedUsers.length})
              </h4>
              {blockedUsers.length > 0 ? (
                <div className="space-y-1.5">
                  {blockedUsers.map((u) => (
                    <div
                      key={u.id}
                      className="px-3 py-2 rounded-xl bg-[#101010] border border-[#262626] flex items-center justify-between gap-2"
                    >
                      <span className="text-[12.5px] text-[#F5F2EA] truncate">
                        {u.name} (@{u.handle})
                      </span>
                      <button
                        type="button"
                        onClick={() => void onUnblockUser(u.id)}
                        className="min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1 rounded bg-[#141414] border border-[#262626] text-[12px] sm:text-[11px] text-[#D6C7B2] hover:border-[#FF6B35] shrink-0"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-[#8A8580]">No blocked accounts.</p>
              )}
            </div>

            {/* Data Export, Legal & Account Deletion */}
            <div className="space-y-2 pt-1 border-t border-[#222222]">
              <h4 className="text-[12px] font-heading font-semibold text-[#D6C7B2]">
                Data &amp; Legal
              </h4>
              {onExportData && (
                <button
                  type="button"
                  disabled={exportingData}
                  onClick={async () => {
                    setExportingData(true);
                    try {
                      await onExportData();
                    } finally {
                      setExportingData(false);
                    }
                  }}
                  className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#101010] border border-[#262626] hover:border-[#D6C7B2] text-[12.5px] text-[#F5F2EA] inline-flex items-center justify-center gap-2"
                >
                  {exportingData ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#D6C7B2]" />
                  )}
                  Export My Data (JSON)
                </button>
              )}

              {onOpenLegalDoc && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onOpenLegalDoc('privacy');
                    }}
                    className="min-h-[44px] sm:min-h-[34px] py-1.5 rounded-lg bg-[#101010] border border-[#262626] text-[12px] sm:text-[11px] text-[#A8A29E] hover:text-[#F5F2EA]"
                  >
                    Privacy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onOpenLegalDoc('terms');
                    }}
                    className="min-h-[44px] sm:min-h-[34px] py-1.5 rounded-lg bg-[#101010] border border-[#262626] text-[12px] sm:text-[11px] text-[#A8A29E] hover:text-[#F5F2EA]"
                  >
                    Terms
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onOpenLegalDoc('guidelines');
                    }}
                    className="min-h-[44px] sm:min-h-[34px] py-1.5 rounded-lg bg-[#101010] border border-[#262626] text-[12px] sm:text-[11px] text-[#A8A29E] hover:text-[#F5F2EA]"
                  >
                    Guidelines
                  </button>
                </div>
              )}

              {onOpenDeleteAccount && (
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    onOpenDeleteAccount();
                  }}
                  className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#211514] border border-[#B45349]/70 text-[12.5px] font-semibold text-[#F5F2EA] inline-flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Account Permanently
                </button>
              )}
            </div>

            {/* Owner Control Center */}
            {isOwner && onOpenAdminPanel && (
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenAdminPanel();
                }}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#1F1A17] border border-[#FF6B35] text-[13px] font-semibold text-[#F5F2EA] inline-flex items-center justify-center gap-2"
              >
                <ShieldAlert className="w-4 h-4 text-[#FF6B35]" />
                Open Owner Admin Dashboard
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                void onLogout();
              }}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#1A1614] border border-[#262626] text-[13px] font-semibold text-[#F5F2EA] hover:border-[#FF6B35] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#FF6B35]" />
              Log out of @{profile.handle}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
