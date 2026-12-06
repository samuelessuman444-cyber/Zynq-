import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import {
  Activity,
  Bell,
  BookOpen,
  Compass,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AiOrbitSheet } from './components/AiOrbitSheet';
import { AuthGate } from './components/AuthGate';
import { ComposerMode, CreateScreen, NewPostPayload } from './components/CreateScreen';
import { DiscoverScreen } from './components/DiscoverScreen';
import { LearnScreen } from './components/LearnScreen';
import {
  AccountStatusBlockerScreen,
  DeleteAccountModal,
  LegalDocKind,
  LegalDocModal,
} from './components/LegalSafetyModals';
import { MessagesScreen } from './components/MessagesScreen';
import { OrbitLogoMark, UserAvatar } from './components/OrbitMark';
import {
  CommentsModal,
  LessonReaderModal,
  NotificationsDrawer,
} from './components/Overlays';
import { PremiumModal } from './components/PremiumModal';
import { ProfileSetupModal } from './components/ProfileSetupModal';
import { PulseScreen } from './components/PulseScreen';
import { ReelsViewerModal } from './components/ReelsViewerModal';
import { ReportModal } from './components/SafetyModals';
import { UserProfileModal } from './components/UserProfileModal';
import { YouScreen } from './components/YouScreen';
import { EXPANDED_LESSON_COURSES } from './data/learnCatalog';
import {
  LESSON_COURSES,
  SAMPLE_FALLBACK_REELS,
  TOPICS,
  TOPIC_ORBITS,
} from './data/mockData';
// Using Supabase
import { rankSmartFeed } from './services/feedRanker';
import {
  DEFAULT_NOTIFICATION_PREFS,
  DbAiChatMessage,
  DbConversation,
  DbFeaturedItem,
  DbLearningProgress,
  DbMessage,
  DbNotification,
  DbPostDraft,
  DbPremiumRequest,
  DbProfile,
  DbTopicDoc,
  DbUserAccount,
  OWNER_EMAIL,
  addPostComment,
  blockUser,
  createPost,
  deleteOwnPost,
  deletePostDraft,
  ensureTopicsExist,
  ensureUserAccount,
  exportUserDataJson,
  formatClockTime,
  formatRelativeTime,
  getDeepLinkUrl,
  getTodayIsoDate,
  incrementPostShare,
  incrementReelView,
  isEffectivePremiumActive,
  logoutUser,
  mapDbProfile,
  markAllNotificationsRead,
  markConversationRead,
  markNotificationRead,
  notifyMentionsInText,
  profileToAuthor,
  saveLearningProgress,
  savePostDraft,
  sendChatMessage,
  startOrOpenConversation,
  toggleFollowTopic,
  toggleFollowUser,
  toggleLikePost,
  toggleMuteTopic,
  togglePinPost,
  toggleSavePost,
  trackAnalyticsEvent,
  unblockUser,
  updateNotificationPrefs,
  updateOwnProfile,
  updatePresence,
  updateSafetyPreferences,
  votePollOption,
} from './services/zynqDb';
import {
  AiActionMode,
  AiChatItem,
  AiContextAttachment,
  Author,
  ChatThread,
  FeedPost,
  LessonCourse,
  NavTab,
  NotificationItem,
  NotificationPrefs,
  ReportDraftTarget,
  TopicName,
  TopicOrbit,
} from './types/zynq';

type ScreenView = NavTab | 'messages' | 'notifications';

interface RawPostDoc {
  id: string;
  data: Record<string, unknown>;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function formatCompactCount(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(n);
}

export default function App() {
  // Authentication & Onboarding state
  const [authReady, setAuthReady] = useState(false);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<DbUserAccount | null>(null);
  const [accountLoaded, setAccountLoaded] = useState(false);

  // Real-time Firestore state
  const [profilesById, setProfilesById] = useState<Record<string, DbProfile>>({});
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [rawPosts, setRawPosts] = useState<RawPostDoc[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [pollVotesByPost, setPollVotesByPost] = useState<Record<string, string>>({});
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [topicDocs, setTopicDocs] = useState<Record<string, DbTopicDoc>>({});
  const [joinedTopics, setJoinedTopics] = useState<Set<TopicName>>(new Set());
  const [conversations, setConversations] = useState<DbConversation[]>([]);
  const [messagesList, setMessagesList] = useState<DbMessage[]>([]);
  const [rawNotifications, setRawNotifications] = useState<DbNotification[]>([]);
  const [learningProgress, setLearningProgress] = useState<DbLearningProgress | null>(null);

  // Phase 3 & 4 real-time collections
  const [rawAiChats, setRawAiChats] = useState<DbAiChatMessage[]>([]);
  const [drafts, setDrafts] = useState<DbPostDraft[]>([]);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [mutedTopics, setMutedTopics] = useState<Set<TopicName>>(new Set());
  const [featuredItems, setFeaturedItems] = useState<DbFeaturedItem[]>([]);
  const [userPremiumRequests, setUserPremiumRequests] = useState<DbPremiumRequest[]>([]);

  // Local state fallback interactions for sample demo reels (never sent to Firestore)
  const [sampleLikes, setSampleLikes] = useState<Record<string, boolean>>({});
  const [sampleSaves, setSampleSaves] = useState<Record<string, boolean>>({});

  // Navigation & UI state
  const [screen, setScreen] = useState<ScreenView>('pulse');
  const [feedMode, setFeedMode] = useState<'smart' | 'latest'>('smart');
  const [pulseTopic, setPulseTopic] = useState<TopicName | 'All'>('All');
  const [discoverTopicPage, setDiscoverTopicPage] = useState<TopicName | null>(null);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<LessonCourse | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Phase 3 & 4 modals & overlays
  const [reelsModalOpen, setReelsModalOpen] = useState(false);
  const [reelsInitialIndex, setReelsInitialIndex] = useState(0);
  const [aiContext, setAiContext] = useState<AiContextAttachment | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportDraftTarget | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKind>(null);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const [pendingReferral, setPendingReferral] = useState<string>(() => {
    const refParam = new URLSearchParams(window.location.search).get('ref');
    if (refParam) {
      const clean = refParam.replace(/^@+/, '').toLowerCase().slice(0, 40);
      try {
        localStorage.setItem('zynq_ref', clean);
      } catch {
        // Ignore storage restrictions
      }
      return clean;
    }
    try {
      return localStorage.getItem('zynq_ref') || '';
    } catch {
      return '';
    }
  });

  const [pendingDeepLink, setPendingDeepLink] = useState<{
    post?: string | null;
    reel?: string | null;
    profile?: string | null;
    topic?: string | null;
    view?: string | null;
  } | null>(() => {
    const p = new URLSearchParams(window.location.search);
    const post = p.get('post');
    const reel = p.get('reel');
    const profile = p.get('profile');
    const topic = p.get('topic');
    const view = p.get('view');
    if (post || reel || profile || topic || view) {
      return { post, reel, profile, topic, view };
    }
    return null;
  });

  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [composerSeed, setComposerSeed] = useState<{
    text: string;
    topic: TopicName;
    mode?: ComposerMode;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const seenNotifIdsRef = useRef<Set<string> | null>(null);
  const activeAuthUidRef = useRef<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2400);
  };

  // 1. Auth State Listener (Supabase) - single deduplicated fast path
  useEffect(() => {
    let isMounted = true;

    const bootstrapUserSession = async (user: User | null) => {
      if (!isMounted) return;
      if (!user) {
        activeAuthUidRef.current = null;
        setSupabaseUser(null);
        setAuthReady(true);
        setUserAccount(null);
        setAccountLoaded(true);
        setProfileLoaded(true);
        setProfilesById({});
        setRawPosts([]);
        setConversations([]);
        setMessagesList([]);
        setRawNotifications([]);
        setLearningProgress(null);
        setRawAiChats([]);
        setDrafts([]);
        setBlockedIds(new Set());
        setMutedTopics(new Set());
        setFeaturedItems([]);
        setUserPremiumRequests([]);
        return;
      }

      const alreadySameUser = activeAuthUidRef.current === user.id;
      activeAuthUidRef.current = user.id;
      setSupabaseUser(user);
      setAuthReady(true);

      if (alreadySameUser) {
        return;
      }

      seenNotifIdsRef.current = null;
      setAccountLoaded(false);
      setProfileLoaded(false);

      try {
        const acct = await ensureUserAccount(user);
        if (!isMounted) return;
        setUserAccount(acct);
        if (acct.profile) {
          setProfilesById((prev) => ({
            ...prev,
            [user.id]: acct.profile!,
          }));
        }
      } catch (err) {
        console.error('Failed to bootstrap user account:', err);
      } finally {
        if (isMounted) {
          setAccountLoaded(true);
          setProfileLoaded(true);
        }
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      void bootstrapUserSession(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED') return;
      void bootstrapUserSession(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const uid = supabaseUser?.id ?? null;

  // 2. Bootstrap topics & manage online presence once logged in + onboarded
  const onboardingComplete = Boolean(userAccount?.onboardingComplete);

  useEffect(() => {
    if (!authReady || !uid || !onboardingComplete) return;
    void ensureTopicsExist();
    void updatePresence(uid, true);

    const handleBeforeUnload = () => {
      void updatePresence(uid, false);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [authReady, uid, onboardingComplete]);

  // 3. Progressive Supabase Data Loading & Debounced Table-Targeted Realtime Subscription
  useEffect(() => {
    if (!authReady || !uid) return;

    let isMounted = true;

    const loadProfiles = async () => {
      const { data } = await supabase.from('profiles').select('*').limit(80);
      if (!isMounted || !data) return;
      const map: Record<string, DbProfile> = {};
      for (const p of data) {
        map[p.uid] = mapDbProfile(p);
      }
      setProfilesById((prev) => ({ ...prev, ...map }));
    };

    const loadPosts = async () => {
      try {
        const { data } = await supabase
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(60);
        if (!isMounted || !data) return;
        setRawPosts(
          data.map((p) => ({
            id: p.id,
            data: {
              ...p,
              authorId: p.author_id,
              authorName: p.author_name,
              authorHandle: p.author_handle,
              authorInitials: p.author_initials,
              authorAvatarUrl: p.author_avatar_url,
              verifiedRole: p.verified_role,
              imageUrl: p.image_url,
              imageAspect: p.image_aspect,
              videoUrl: p.video_url,
              videoDuration: p.video_duration,
              videoPosterUrl: p.video_poster_url,
              videoVisualMode: p.video_visual_mode,
              isReel: p.is_reel,
              pollQuestion: p.poll_question,
              pollOptions: p.poll_options,
              pollVotes: p.poll_votes,
              questionPrompt: p.question_prompt,
              likesCount: p.likes_count,
              commentsCount: p.comments_count,
              savesCount: p.saves_count,
              sharesCount: p.shares_count,
              viewsCount: p.views_count,
              isPinned: p.is_pinned,
              createdAt: p.created_at,
            },
          }))
        );
      } finally {
        if (isMounted) setLoadingPosts(false);
      }
    };

    const loadLikes = async () => {
      const { data } = await supabase.from('likes').select('post_id').eq('user_id', uid).limit(200);
      if (isMounted && data) setLikedIds(new Set(data.map((l) => String(l.post_id))));
    };

    const loadSaves = async () => {
      const { data } = await supabase.from('saves').select('post_id').eq('user_id', uid).limit(200);
      if (isMounted && data) setSavedIds(new Set(data.map((s) => String(s.post_id))));
    };

    const loadPollVotes = async () => {
      const { data } = await supabase.from('poll_votes').select('post_id, option_id').eq('user_id', uid).limit(200);
      if (!isMounted || !data) return;
      const map: Record<string, string> = {};
      for (const v of data) map[String(v.post_id)] = String(v.option_id);
      setPollVotesByPost(map);
    };

    const loadFollows = async () => {
      const { data } = await supabase.from('follows').select('target_id').eq('follower_id', uid).limit(200);
      if (isMounted && data) setFollowingIds(new Set(data.map((f) => String(f.target_id))));
    };

    const loadTopics = async () => {
      const { data } = await supabase.from('topics').select('*').limit(15);
      if (!isMounted || !data) return;
      const map: Record<string, DbTopicDoc> = {};
      for (const t of data) {
        map[t.name] = {
          name: t.name,
          summary: t.summary,
          followersCount: t.followers_count,
          postsCount: t.posts_count,
          updatedAt: t.updated_at,
        };
      }
      setTopicDocs(map);
    };

    const loadTopicFollows = async () => {
      const { data } = await supabase.from('topic_follows').select('topic_name').eq('user_id', uid).limit(20);
      if (isMounted && data) setJoinedTopics(new Set(data.map((tf) => tf.topic_name as TopicName)));
    };

    const loadConversations = async () => {
      const { data } = await supabase.from('conversations').select('*').contains('participant_ids', [uid]).limit(50);
      if (!isMounted || !data) return;
      setConversations(
        data.map((c) => ({
          id: c.id,
          participantIds: c.participant_ids,
          participantA: c.participant_a,
          participantB: c.participant_b,
          lastMessage: c.last_message,
          lastSenderId: c.last_sender_id,
          unreadByA: c.unread_by_a,
          unreadByB: c.unread_by_b,
          updatedAt: c.updated_at,
          createdAt: c.created_at,
        }))
      );
    };

    const loadMessages = async () => {
      const { data } = await supabase.from('messages').select('*').contains('participant_ids', [uid]).limit(250);
      if (!isMounted || !data) return;
      setMessagesList(
        data.map((m) => ({
          id: m.id,
          conversationId: m.conversation_id,
          participantIds: m.participant_ids,
          senderId: m.sender_id,
          recipientId: m.recipient_id,
          text: m.text,
          createdAt: m.created_at,
        }))
      );
    };

    const loadNotifications = async () => {
      const { data } = await supabase.from('notifications').select('*').eq('recipient_id', uid).limit(50);
      if (!isMounted || !data) return;
      setRawNotifications(
        data.map((n) => ({
          id: n.id,
          recipientId: n.recipient_id,
          actorId: n.actor_id,
          actorName: n.actor_name,
          actorHandle: n.actor_handle,
          actorInitials: n.actor_initials,
          type: n.type,
          message: n.message,
          postId: n.post_id,
          read: n.read,
          createdAt: n.created_at,
        }))
      );
    };

    const loadLearningProgress = async () => {
      const { data: lr } = await supabase.from('learning_progress').select('*').eq('user_id', uid).maybeSingle();
      if (!isMounted || !lr) return;
      setLearningProgress({
        userId: lr.user_id,
        xp: lr.xp,
        nextLevelXp: lr.next_level_xp,
        level: lr.level,
        streakDays: lr.streak_days,
        lastDailyDate: lr.last_daily_date,
        completedLessonIds: lr.completed_lesson_ids || [],
        solvedQuizIds: lr.solved_quiz_ids || [],
        totalQuizzesAttempted: lr.total_quizzes_attempted,
        totalQuizzesCorrect: lr.total_quizzes_correct,
        updatedAt: lr.updated_at,
      });
    };

    const loadAiChats = async () => {
      const { data } = await supabase
        .from('ai_chats')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(40);
      if (!isMounted || !data) return;
      setRawAiChats(
        [...data].reverse().map((ac) => ({
          id: ac.id,
          userId: ac.user_id,
          role: ac.role,
          mode: ac.mode,
          topic: ac.topic,
          text: ac.text,
          contextLabel: ac.context_label,
          quizData: ac.quiz_data,
          createdAt: ac.created_at,
        }))
      );
    };

    const loadDrafts = async () => {
      const { data } = await supabase.from('drafts').select('*').eq('author_id', uid).limit(30);
      if (!isMounted || !data) return;
      setDrafts(
        data.map((dr) => ({
          id: dr.id,
          authorId: dr.author_id,
          kind: dr.kind,
          topic: dr.topic,
          caption: dr.caption,
          pollQuestion: dr.poll_question,
          pollOptions: dr.poll_options,
          questionPrompt: dr.question_prompt,
          lessonTitle: dr.lesson_title,
          lessonTakeaway: dr.lesson_takeaway,
          videoDuration: dr.video_duration,
          createdAt: dr.created_at,
          updatedAt: dr.updated_at,
        }))
      );
    };

    const loadBlocks = async () => {
      const { data } = await supabase.from('blocks').select('target_id').eq('user_id', uid).limit(100);
      if (isMounted && data) setBlockedIds(new Set(data.map((b) => String(b.target_id))));
    };

    const loadMutedTopics = async () => {
      const { data } = await supabase.from('muted_topics').select('topic_name').eq('user_id', uid).limit(20);
      if (isMounted && data) setMutedTopics(new Set(data.map((mt) => mt.topic_name as TopicName)));
    };

    const loadFeaturedItems = async () => {
      const { data } = await supabase.from('featured_items').select('*').limit(30);
      if (!isMounted || !data) return;
      setFeaturedItems(
        data.map((fi) => ({
          id: fi.id,
          itemType: fi.item_type,
          itemKey: fi.item_key,
          title: fi.title,
          subtitle: fi.subtitle,
          featuredBy: fi.featured_by,
          createdAt: fi.created_at,
        }))
      );
    };

    const loadPremiumRequests = async () => {
      const { data } = await supabase.from('premium_requests').select('*').eq('user_id', uid).limit(10);
      if (!isMounted || !data) return;
      setUserPremiumRequests(
        data.map((pr) => ({
          id: pr.id,
          userId: pr.user_id,
          username: pr.username,
          userEmail: pr.user_email,
          plan: pr.plan,
          amountGhs: pr.amount_ghs,
          paymentMethod: pr.payment_method,
          telecelNumber: pr.telecel_number,
          accountName: pr.account_name,
          transactionRef: pr.transaction_ref,
          status: pr.status,
          adminNote: pr.admin_note,
          premiumStartedAt: pr.premium_started_at,
          premiumExpiresAt: pr.premium_expires_at,
          createdAt: pr.created_at,
          updatedAt: pr.updated_at,
        }))
      );
    };

    const tableRefreshers: Record<string, () => Promise<void>> = {
      profiles: loadProfiles,
      posts: loadPosts,
      likes: loadLikes,
      saves: loadSaves,
      poll_votes: loadPollVotes,
      follows: loadFollows,
      topics: loadTopics,
      topic_follows: loadTopicFollows,
      conversations: loadConversations,
      messages: loadMessages,
      notifications: loadNotifications,
      learning_progress: loadLearningProgress,
      ai_chats: loadAiChats,
      drafts: loadDrafts,
      blocks: loadBlocks,
      muted_topics: loadMutedTopics,
      featured_items: loadFeaturedItems,
      premium_requests: loadPremiumRequests,
    };

    // Wave 1: Primary feed, profiles, and interaction state (resolves independently)
    void Promise.allSettled([
      loadPosts(),
      loadProfiles(),
      loadLikes(),
      loadSaves(),
      loadPollVotes(),
      loadFollows(),
      loadTopics(),
      loadTopicFollows(),
    ]);

    // Wave 2: Secondary collections (messages, notifications, learning, AI, safety)
    void Promise.allSettled([
      loadConversations(),
      loadMessages(),
      loadNotifications(),
      loadLearningProgress(),
      loadAiChats(),
      loadDrafts(),
      loadBlocks(),
      loadMutedTopics(),
      loadFeaturedItems(),
      loadPremiumRequests(),
    ]);

    const pendingTimers: Record<string, number> = {};
    const scheduleTableRefresh = (table: string) => {
      const fn = tableRefreshers[table];
      if (!fn) return;
      if (pendingTimers[table]) {
        window.clearTimeout(pendingTimers[table]);
      }
      pendingTimers[table] = window.setTimeout(() => {
        delete pendingTimers[table];
        if (isMounted) {
          void fn().catch(() => {});
        }
      }, 450);
    };

    const channel = supabase
      .channel('public-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        if (payload.table) {
          scheduleTableRefresh(payload.table);
        }
      })
      .subscribe();

    return () => {
      isMounted = false;
      Object.values(pendingTimers).forEach((id) => window.clearTimeout(id));
      supabase.removeChannel(channel);
    };
  }, [authReady, uid]);

  // Capture PWA beforeinstallprompt event
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const currentProfile = uid ? profilesById[uid] ?? null : null;
  const notificationPrefs: NotificationPrefs =
    currentProfile?.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS;

  // Browser Push Notification hook for newly arriving unread notifications
  useEffect(() => {
    if (!uid) return;
    if (seenNotifIdsRef.current === null) {
      seenNotifIdsRef.current = new Set(rawNotifications.map((n) => n.id));
      return;
    }

    for (const n of rawNotifications) {
      if (seenNotifIdsRef.current.has(n.id)) continue;
      seenNotifIdsRef.current.add(n.id);
      if (!n.read && notificationPrefs.pushEnabled && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          try {
            new Notification(`${n.actorName} (@${n.actorHandle})`, {
              body: n.message,
            });
          } catch {
            // Ignore restricted browser notification contexts
          }
        }
      }
    }
  }, [rawNotifications, uid, notificationPrefs.pushEnabled]);

  // Derived UI Models
  const people: Author[] = useMemo(() => {
    return Object.values(profilesById).map((p) => profileToAuthor(p, followingIds));
  }, [profilesById, followingIds]);

  const visiblePeople = useMemo(() => {
    return people.filter((p) => !blockedIds.has(p.id));
  }, [people, blockedIds]);

  const blockedUsers: Author[] = useMemo(() => {
    return Array.from(blockedIds)
      .map((id) => profilesById[id])
      .filter((p): p is DbProfile => Boolean(p))
      .map((p) => profileToAuthor(p, followingIds));
  }, [blockedIds, profilesById, followingIds]);

  const allRealPosts: FeedPost[] = useMemo(() => {
    return rawPosts.map((item) => {
      const d = item.data;
      const authorId = String(d.authorId || '');
      const liveAuthor = profilesById[authorId];
      const author: Author = liveAuthor
        ? profileToAuthor(liveAuthor, followingIds)
        : {
            id: authorId,
            name: String(d.authorName || 'Orbit Member'),
            handle: String(d.authorHandle || 'orbit'),
            avatarUrl: d.authorAvatarUrl ? String(d.authorAvatarUrl) : undefined,
            initials: String(d.authorInitials || 'OM'),
            bio: '',
            followers: 0,
            following: 0,
            isFollowing: followingIds.has(authorId),
          };

      const createdAtStr = d.createdAt as string | undefined;
      const createdAtMs = createdAtStr ? new Date(createdAtStr).getTime() : Date.now();
      return {
        id: item.id,
        kind: (d.kind as FeedPost['kind']) || 'text',
        topic: (d.topic as TopicName) || 'Technology',
        author,
        timeAgo: formatRelativeTime(createdAtStr),
        createdAtMs,
        caption: String(d.caption || ''),
        imageUrl: d.imageUrl ? String(d.imageUrl) : undefined,
        imageAspect: d.imageAspect as FeedPost['imageAspect'],
        videoUrl: d.videoUrl ? String(d.videoUrl) : undefined,
        videoDuration: d.videoDuration ? String(d.videoDuration) : undefined,
        videoPosterUrl: d.videoPosterUrl ? String(d.videoPosterUrl) : undefined,
        videoVisualMode: d.videoVisualMode as FeedPost['videoVisualMode'],
        isReel: Boolean(d.isReel),
        isPinned:
          Boolean(d.isPinned) ||
          Boolean(liveAuthor?.pinnedPostId && liveAuthor.pinnedPostId === item.id),
        hashtags: Array.isArray(d.hashtags) ? (d.hashtags as string[]) : undefined,
        mentions: Array.isArray(d.mentions) ? (d.mentions as string[]) : undefined,
        pollQuestion: d.pollQuestion ? String(d.pollQuestion) : undefined,
        pollOptions: Array.isArray(d.pollOptions)
          ? (d.pollOptions as FeedPost['pollOptions'])
          : undefined,
        votedOptionId: pollVotesByPost[item.id] ?? null,
        questionPrompt: d.questionPrompt ? String(d.questionPrompt) : undefined,
        lesson: d.lesson as FeedPost['lesson'],
        likes: Number(d.likesCount ?? 0),
        liked: likedIds.has(item.id),
        commentsCount: Number(d.commentsCount ?? 0),
        comments: [],
        shares: Number(d.sharesCount ?? 0),
        views: Number(d.viewsCount ?? 0),
        saved: savedIds.has(item.id),
      };
    });
  }, [rawPosts, profilesById, followingIds, likedIds, savedIds, pollVotesByPost]);

  // Real posts filtered for safety (blocks & muted topics)
  const safePosts = useMemo(() => {
    return allRealPosts.filter(
      (p) => !blockedIds.has(p.author.id) && !mutedTopics.has(p.topic)
    );
  }, [allRealPosts, blockedIds, mutedTopics]);

  // Smart vs Latest ranked stream for Pulse
  const pulsePosts = useMemo(() => {
    if (feedMode === 'latest' || !uid) return safePosts;
    return rankSmartFeed(safePosts, {
      joinedTopics,
      followingIds,
      blockedIds,
      mutedTopics,
      currentUserId: uid,
    });
  }, [safePosts, feedMode, joinedTopics, followingIds, blockedIds, mutedTopics, uid]);

  // Reels list: real video reels first, falling back to SAMPLE_FALLBACK_REELS only if zero real reels exist
  const reelsList: FeedPost[] = useMemo(() => {
    const realReels = safePosts.filter((p) => p.kind === 'video');
    if (realReels.length > 0) return realReels;
    return SAMPLE_FALLBACK_REELS.map((s) => ({
      ...s,
      liked: Boolean(sampleLikes[s.id]),
      likes: s.likes + (sampleLikes[s.id] ? 1 : 0),
      saved: Boolean(sampleSaves[s.id]),
    }));
  }, [safePosts, sampleLikes, sampleSaves]);

  const aiChatItems: AiChatItem[] = useMemo(() => {
    return rawAiChats.map((m) => ({
      id: m.id,
      role: m.role,
      mode: m.mode,
      topic: m.topic,
      text: m.text,
      contextLabel: m.contextLabel,
      quizData: m.quizData,
      timeAgo: formatRelativeTime(m.createdAt),
    }));
  }, [rawAiChats]);

  const orbits: TopicOrbit[] = useMemo(() => {
    return TOPIC_ORBITS.map((base) => {
      const live = topicDocs[base.name];
      const followersCount = live?.followersCount ?? 0;
      const postsCount = live?.postsCount ?? 0;
      return {
        name: base.name,
        summary: live?.summary || base.summary,
        followersCount,
        postsCount,
        followers: formatCompactCount(followersCount),
        activeToday: `${postsCount} ${postsCount === 1 ? 'post' : 'posts'}`,
        isJoined: joinedTopics.has(base.name),
      };
    });
  }, [topicDocs, joinedTopics]);

  const lessons: LessonCourse[] = useMemo(() => {
    const completed = new Set(learningProgress?.completedLessonIds ?? []);
    return [...LESSON_COURSES, ...EXPANDED_LESSON_COURSES].map((l) => ({
      ...l,
      progress: completed.has(l.id) ? 100 : 0,
    }));
  }, [learningProgress]);

  const chats: ChatThread[] = useMemo(() => {
    if (!uid) return [];
    const byConv: Record<string, DbMessage[]> = {};
    for (const m of messagesList) {
      if (!byConv[m.conversationId]) byConv[m.conversationId] = [];
      byConv[m.conversationId].push(m);
    }

    return conversations
      .map((conv) => {
        const otherUid =
          conv.participantA === uid ? conv.participantB : conv.participantA;
        if (blockedIds.has(otherUid)) return null;
        const otherProfile = profilesById[otherUid];
        const contact: Author = otherProfile
          ? profileToAuthor(otherProfile, followingIds)
          : {
              id: otherUid,
              name: 'Orbit Member',
              handle: otherUid.slice(0, 8),
              initials: 'OM',
              bio: '',
              followers: 0,
              following: 0,
            };

        const threadMsgs = (byConv[conv.id] ?? []).map((m) => ({
          id: m.id,
          senderId: m.senderId,
          text: m.text,
          time: formatClockTime(m.createdAt),
        }));

        const unreadCount =
          conv.participantA === uid ? conv.unreadByA : conv.unreadByB;

        return {
          id: conv.id,
          contact,
          online: Boolean(otherProfile?.isOnline),
          unreadCount,
          lastTime: formatClockTime(conv.updatedAt),
          lastMessagePreview: conv.lastMessage,
          messages: threadMsgs,
        } as ChatThread;
      })
      .filter((c): c is ChatThread => Boolean(c));
  }, [conversations, messagesList, profilesById, followingIds, uid, blockedIds]);

  const notifications: NotificationItem[] = useMemo(() => {
    return rawNotifications
      .filter((n) => {
        if (n.actorId && blockedIds.has(n.actorId)) return false;
        if (n.type === 'like' && !notificationPrefs.likes) return false;
        if (n.type === 'comment' && !notificationPrefs.comments) return false;
        if (n.type === 'mention' && !notificationPrefs.mentions) return false;
        if (n.type === 'follow' && !notificationPrefs.follows) return false;
        if (n.type === 'message' && !notificationPrefs.messages) return false;
        if (n.type === 'learn' && !notificationPrefs.dailyLearn) return false;
        return true;
      })
      .map((n) => ({
        id: n.id,
        type: n.type,
        actorId: n.actorId,
        actorName: n.actorName,
        actorHandle: n.actorHandle,
        actorInitials: n.actorInitials,
        message: n.message,
        timeAgo: formatRelativeTime(n.createdAt),
        unread: !n.read,
        postId: n.postId,
      }));
  }, [rawNotifications, blockedIds, notificationPrefs]);

  const totalUnreadMessages = useMemo(
    () => chats.reduce((sum, c) => sum + c.unreadCount, 0),
    [chats]
  );

  const totalUnreadNotifications = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  // Deep link resolver once signed in + onboarded
  useEffect(() => {
    if (!onboardingComplete || !currentProfile || !pendingDeepLink) return;

    if (pendingDeepLink.view === 'premium') {
      setPremiumOpen(true);
    } else if (pendingDeepLink.view === 'learn') {
      setScreen('learn');
    } else if (pendingDeepLink.topic) {
      const matched = TOPICS.find(
        (t) => t.toLowerCase() === pendingDeepLink.topic?.toLowerCase()
      );
      if (matched) {
        setDiscoverTopicPage(matched);
        setScreen('discover');
      }
    } else if (pendingDeepLink.profile) {
      if (pendingDeepLink.profile === currentProfile.uid) {
        setScreen('you');
      } else {
        setViewingUserId(pendingDeepLink.profile);
      }
    } else if (pendingDeepLink.reel) {
      const idx = reelsList.findIndex((r) => r.id === pendingDeepLink.reel);
      if (idx >= 0) {
        setReelsInitialIndex(idx);
        setReelsModalOpen(true);
      }
    } else if (pendingDeepLink.post) {
      setScreen('pulse');
      setCommentPostId(pendingDeepLink.post);
    }

    setPendingDeepLink(null);
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [onboardingComplete, currentProfile, pendingDeepLink, reelsList]);

  // Branded Orbit Splash Screen while checking Auth / Profile
  if (!authReady || (supabaseUser && (!accountLoaded || !profileLoaded))) {
    return (
      <div className="min-h-[100dvh] bg-[#0A0A0A] text-[#F5F2EA] flex flex-col items-center justify-center gap-3 px-4">
        <OrbitLogoMark size={40} />
        <div className="font-heading text-[18px] font-bold tracking-[0.08em] text-[#F5F2EA]">
          ZYNQ
        </div>
        <Loader2 className="w-4 h-4 animate-spin text-[#FF6B35]" />
      </div>
    );
  }

  if (!supabaseUser) {
    return <AuthGate />;
  }

  if (!userAccount?.onboardingComplete || !currentProfile) {
    return (
      <ProfileSetupModal
        user={supabaseUser}
        initialReferralCode={pendingReferral}
        onComplete={(destination) => {
          setPendingReferral('');
          try {
            localStorage.removeItem('zynq_ref');
          } catch {
            // Ignore
          }
          void ensureUserAccount(supabaseUser).then((acct) => {
            setUserAccount(acct);
            if (acct.profile) {
              setProfilesById((prev) => ({ ...prev, [supabaseUser.id]: acct.profile! }));
            }
          });
          if (destination === 'learn') {
            setScreen('learn');
          }
          showToast('Welcome to ZYNQ');
        }}
      />
    );
  }

  // Strictly the single Owner account: sessuman421@gmail.com
  const isOwner = Boolean(
    supabaseUser.email?.toLowerCase() === OWNER_EMAIL
  );

  // Enforce suspension/ban screen for restricted non-owner accounts
  if (
    !isOwner &&
    (currentProfile.accountStatus === 'suspended' ||
      currentProfile.accountStatus === 'banned')
  ) {
    return (
      <AccountStatusBlockerScreen
        status={currentProfile.accountStatus}
        reason={currentProfile.suspensionReason}
        handle={currentProfile.username}
        onLogout={() => void logoutUser(currentProfile.uid)}
      />
    );
  }

  const isPremiumActive = isEffectivePremiumActive(currentProfile);
  const isPremiumOrOwner = isPremiumActive || isOwner;
  const todayIso = getTodayIsoDate();
  const aiUsedToday = rawAiChats.filter((m) => {
    if (m.role !== 'user') return false;
    const ms = m.createdAt ? new Date(m.createdAt).getTime() : 0;
    if (!ms) return true;
    return new Date(ms).toISOString().slice(0, 10) === todayIso;
  }).length;

  // Action Handlers (Connected to Firestore)
  const youProfile = {
    name: currentProfile.displayName,
    handle: currentProfile.username,
    bio: currentProfile.bio,
    avatarUrl: currentProfile.avatarUrl || undefined,
    initials: currentProfile.initials,
    followers: currentProfile.followersCount,
    following: currentProfile.followingCount,
    xp: learningProgress?.xp ?? currentProfile.xp,
    nextLevelXp: learningProgress?.nextLevelXp ?? 500,
    level: learningProgress?.level ?? currentProfile.level,
    streakDays: learningProgress?.streakDays ?? currentProfile.streakDays,
    interests: currentProfile.interests,
    studyTopics: currentProfile.studyTopics ?? [],
  };

  const yesterdayIso = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const dailySolved = learningProgress?.lastDailyDate === todayIso;
  const solvedQuizIds = learningProgress?.solvedQuizIds ?? [];
  const totalQuizzesAttempted = learningProgress?.totalQuizzesAttempted ?? solvedQuizIds.length;
  const totalQuizzesCorrect = learningProgress?.totalQuizzesCorrect ?? solvedQuizIds.length;

  const awardLearnProgress = async (opts: {
    xpGain: number;
    markDaily?: boolean;
    completedLessonId?: string;
    solvedQuizId?: string;
    quizAttempted?: boolean;
    quizCorrect?: boolean;
  }) => {
    const prevXp = learningProgress?.xp ?? currentProfile.xp ?? 0;
    const prevNext = learningProgress?.nextLevelXp ?? 500;
    const prevLevel = learningProgress?.level ?? currentProfile.level ?? 1;
    const prevStreak = learningProgress?.streakDays ?? currentProfile.streakDays ?? 1;
    const prevLessons = learningProgress?.completedLessonIds ?? [];
    const prevQuizzes = learningProgress?.solvedQuizIds ?? [];
    const prevAttempted = learningProgress?.totalQuizzesAttempted ?? prevQuizzes.length;
    const prevCorrect = learningProgress?.totalQuizzesCorrect ?? prevQuizzes.length;

    const nextXp = prevXp + opts.xpGain;
    const leveledUp = nextXp >= prevNext;
    const nextLevel = leveledUp ? prevLevel + 1 : prevLevel;
    const nextLevelXp = leveledUp ? prevNext + 600 : prevNext;
    const nextLessons =
      opts.completedLessonId && !prevLessons.includes(opts.completedLessonId)
        ? [...prevLessons, opts.completedLessonId]
        : prevLessons;
    const nextQuizzes =
      opts.solvedQuizId && !prevQuizzes.includes(opts.solvedQuizId)
        ? [...prevQuizzes, opts.solvedQuizId]
        : prevQuizzes;

    let nextStreak = prevStreak;
    if (opts.markDaily && !dailySolved) {
      if (learningProgress?.lastDailyDate === yesterdayIso) {
        nextStreak = prevStreak + 1;
      } else if (!learningProgress?.lastDailyDate) {
        nextStreak = Math.max(1, prevStreak);
      } else {
        nextStreak = 1;
      }
    }

    await saveLearningProgress(currentProfile.uid, {
      xp: nextXp,
      nextLevelXp,
      level: nextLevel,
      streakDays: nextStreak,
      lastDailyDate: opts.markDaily ? todayIso : learningProgress?.lastDailyDate,
      completedLessonIds: nextLessons,
      solvedQuizIds: nextQuizzes,
      totalQuizzesAttempted: prevAttempted + (opts.quizAttempted ? 1 : 0),
      totalQuizzesCorrect: prevCorrect + (opts.quizCorrect ? 1 : 0),
    });
  };

  const findPostOrSample = (postId: string) =>
    allRealPosts.find((p) => p.id === postId) ??
    reelsList.find((p) => p.id === postId);

  const handleToggleLike = (postId: string) => {
    const post = findPostOrSample(postId);
    if (!post) return;
    if (post.isFallbackSample) {
      setSampleLikes((prev) => ({ ...prev, [postId]: !prev[postId] }));
      return;
    }
    void toggleLikePost(post, currentProfile, Boolean(post.liked));
  };

  const handleToggleSave = async (postId: string) => {
    const post = findPostOrSample(postId);
    if (!post) return;
    if (post.isFallbackSample) {
      const next = !sampleSaves[postId];
      setSampleSaves((prev) => ({ ...prev, [postId]: next }));
      showToast(next ? 'Bookmarked locally' : 'Removed bookmark');
      return;
    }
    const nextSaved = !post.saved;
    await toggleSavePost(postId, currentProfile.uid, Boolean(post.saved));
    showToast(nextSaved ? 'Bookmarked to You' : 'Removed from Bookmarks');
  };

  const handleVotePoll = (postId: string, optionId: string) => {
    const post = allRealPosts.find((p) => p.id === postId);
    if (!post) return;
    void votePollOption(post, currentProfile.uid, optionId, post.votedOptionId ?? null);
  };

  const handleAddComment = async (postId: string, text: string) => {
    const post = allRealPosts.find((p) => p.id === postId);
    if (!post) return;
    await addPostComment(post, currentProfile, text);
    await notifyMentionsInText(text, currentProfile, profilesById, post.id);
  };

  const handleShare = async (postId: string) => {
    const post = findPostOrSample(postId);
    const shareUrl = getDeepLinkUrl(
      post?.kind === 'video' ? { reel: postId } : { post: postId }
    );
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Share link copied');
    } catch {
      showToast('Shared');
    }
    if (post && !post.isFallbackSample) {
      await incrementPostShare(postId);
    }
  };

  const handleOpenPremium = () => {
    setPremiumOpen(true);
    void trackAnalyticsEvent(currentProfile.uid, 'premium_viewed');
  };

  const handleDeletePost = async (post: FeedPost) => {
    if (post.isFallbackSample) return;
    const topicPostsCount = topicDocs[post.topic]?.postsCount ?? 0;
    await deleteOwnPost(post.id, post.topic, topicPostsCount);
    showToast('Post deleted');
  };

  const handlePinPost = async (post: FeedPost) => {
    if (post.isFallbackSample) return;
    await togglePinPost(
      currentProfile.uid,
      post.id,
      Boolean(post.isPinned),
      currentProfile.pinnedPostId
    );
    showToast(post.isPinned ? 'Unpinned from profile' : 'Pinned to profile');
  };

  const handleOpenReels = (target?: FeedPost) => {
    if (reelsList.length === 0) return;
    const idx = target ? Math.max(0, reelsList.findIndex((r) => r.id === target.id)) : 0;
    setReelsInitialIndex(idx);
    setReelsModalOpen(true);
  };

  const handleViewReel = (reel: FeedPost) => {
    if (reel.isFallbackSample) return;
    void incrementReelView(reel.id);
  };

  const handleAskAiPost = (post: FeedPost) => {
    const body = [
      post.caption,
      post.questionPrompt ? `Question: ${post.questionPrompt}` : '',
      post.lesson ? `Lesson "${post.lesson.title}": ${post.lesson.takeaway}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    setAiContext({
      label: `@${post.author.handle}'s ${post.topic} ${post.kind}`,
      topic: post.topic,
      text: body,
      defaultMode: post.kind === 'lesson' ? 'summarize' : 'explain',
    });
  };

  const handleAskAiLesson = (lesson: LessonCourse, mode: AiActionMode) => {
    const text = `${lesson.title} — ${lesson.subtitle}\n${lesson.sections
      .map((s) => `${s.heading}: ${s.body}`)
      .join('\n')}`;
    setAiContext({
      label: lesson.title,
      topic: lesson.topic,
      text,
      defaultMode: mode,
    });
  };

  const handleSelectMention = (handle: string) => {
    const match = Object.values(profilesById).find(
      (p) => p.username.toLowerCase() === handle.toLowerCase()
    );
    if (!match) {
      showToast(`@${handle} not found`);
      return;
    }
    if (match.uid === currentProfile.uid) {
      setScreen('you');
    } else {
      setViewingUserId(match.uid);
    }
  };

  const handleBlockUser = async (targetUid: string, handle: string) => {
    if (targetUid === currentProfile.uid) return;
    await blockUser(currentProfile.uid, targetUid);
    if (viewingUserId === targetUid) setViewingUserId(null);
    showToast(`Blocked @${handle}`);
  };

  const handleMuteTopic = async (topic: TopicName) => {
    const currentlyMuted = mutedTopics.has(topic);
    await toggleMuteTopic(currentProfile.uid, topic, currentlyMuted);
    showToast(currentlyMuted ? `Unmuted ${topic}` : `Muted ${topic}`);
  };

  const handleOpenPostLesson = (post: FeedPost) => {
    if (!post.lesson) return;
    const completed = (learningProgress?.completedLessonIds ?? []).includes(
      `post-lesson-${post.id}`
    );
    setActiveLesson({
      id: `post-lesson-${post.id}`,
      topic: post.topic,
      title: post.lesson.title,
      subtitle: post.lesson.takeaway,
      duration: post.lesson.duration,
      progress: completed ? 100 : 50,
      xpReward: 75,
      level: post.lesson.difficulty,
      sections: post.lesson.steps.map((step, i) => ({
        heading: `Step ${i + 1}`,
        body: step,
      })),
    });
  };

  const handleQuickPost = async (text: string, topic: TopicName) => {
    const postId = await createPost(currentProfile, {
      kind: 'text',
      topic,
      caption: text,
    });
    await notifyMentionsInText(text, currentProfile, profilesById, postId);
    void trackAnalyticsEvent(currentProfile.uid, 'post_created', topic);
    showToast('Posted to Pulse');
  };

  const handlePublishPost = async (payload: NewPostPayload) => {
    const mappedKind =
      payload.kind === 'post'
        ? payload.imageUrl
          ? 'image'
          : 'text'
        : payload.kind;

    const newPostId = await createPost(currentProfile, {
      kind: mappedKind,
      topic: payload.topic,
      caption: payload.caption,
      imageUrl: payload.imageUrl,
      imageAspect: payload.imageUrl ? '4:3' : undefined,
      videoUrl: payload.videoUrl,
      videoDuration: payload.videoDuration,
      videoPosterUrl: payload.videoPosterUrl,
      videoVisualMode: payload.kind === 'video' ? 'tactics' : undefined,
      isReel: payload.kind === 'video',
      pollQuestion: payload.pollQuestion,
      pollOptions: payload.pollOptions,
      questionPrompt: payload.questionPrompt,
      lesson:
        payload.kind === 'lesson' && payload.lessonTitle
          ? {
              title: payload.lessonTitle,
              duration: '2 min read',
              takeaway: payload.lessonTakeaway ?? payload.caption,
              difficulty: 'Intro',
              steps: [
                payload.lessonTakeaway ?? payload.caption,
                payload.caption,
              ],
            }
          : undefined,
    });

    await notifyMentionsInText(
      `${payload.caption} ${payload.questionPrompt || ''}`,
      currentProfile,
      profilesById,
      newPostId
    );

    if (payload.activeDraftId) {
      await deletePostDraft(payload.activeDraftId).catch(() => {});
    }

    void trackAnalyticsEvent(
      currentProfile.uid,
      payload.kind === 'video' ? 'reel_uploaded' : 'post_created',
      payload.topic
    );

    setComposerSeed(null);
    setPulseTopic('All');
    setScreen('pulse');
    showToast('Published to Pulse');
  };

  const handleToggleJoinOrbit = async (topic: TopicName) => {
    const currentlyJoined = joinedTopics.has(topic);
    const currentCount = topicDocs[topic]?.followersCount ?? 0;
    await toggleFollowTopic(currentProfile.uid, topic, currentlyJoined, currentCount);
  };

  const handleToggleFollowPerson = async (authorId: string) => {
    const target = profilesById[authorId];
    if (!target || target.uid === currentProfile.uid) return;
    await toggleFollowUser(currentProfile, target, followingIds.has(authorId));
  };

  const handleStartMessage = async (targetUid: string) => {
    if (targetUid === currentProfile.uid) return;
    const convId = await startOrOpenConversation(currentProfile.uid, targetUid);
    setViewingUserId(null);
    setActiveChatId(convId);
    setScreen('messages');
  };

  const handleSendMessage = async (
    chatId: string,
    recipientUid: string,
    text: string
  ) => {
    const conv = conversations.find((c) => c.id === chatId);
    if (!conv) return;
    await sendChatMessage(conv, currentProfile, recipientUid, text);
  };

  const handleMarkChatRead = (chatId: string) => {
    const conv = conversations.find((c) => c.id === chatId);
    if (!conv) return;
    void markConversationRead(conv, currentProfile.uid);
  };

  const handleCompleteLesson = async (lessonId: string, xpReward: number) => {
    const alreadyDone = (learningProgress?.completedLessonIds ?? []).includes(lessonId);
    if (!alreadyDone) {
      await awardLearnProgress({ xpGain: xpReward, completedLessonId: lessonId });
      void trackAnalyticsEvent(currentProfile.uid, 'lesson_completed', lessonId);
      showToast(`Lesson completed · +${xpReward} XP`);
    }
  };

  const handleClickNotification = async (notif: NotificationItem) => {
    if (notif.unread) {
      await markNotificationRead(notif.id);
    }
    setNotificationsOpen(false);
    if (notif.type === 'message') {
      if (notif.actorId) {
        const convId = await startOrOpenConversation(currentProfile.uid, notif.actorId);
        setActiveChatId(convId);
      }
      setScreen('messages');
    } else if (notif.type === 'follow' && notif.actorId) {
      setViewingUserId(notif.actorId);
    } else if (notif.postId) {
      setScreen('pulse');
      setCommentPostId(notif.postId);
    } else if (notif.type === 'learn') {
      setScreen('learn');
    }
  };

  const handleMarkAllNotificationsRead = () => {
    const unreadIds = rawNotifications.filter((n) => !n.read).map((n) => n.id);
    void markAllNotificationsRead(unreadIds);
  };

  const activeCommentPost = findPostOrSample(commentPostId ?? '') ?? null;

  const viewingPerson = viewingUserId
    ? (() => {
        const p = profilesById[viewingUserId];
        if (!p) return null;
        return {
          ...profileToAuthor(p, followingIds),
          interests: p.interests,
          level: p.level,
          xp: p.xp,
        };
      })()
    : null;

  const suggestedPeople = visiblePeople
    .filter((p) => p.id !== currentProfile.uid)
    .slice(0, 3);
  const trendingOrbits = [...orbits]
    .sort((a, b) => (b.postsCount ?? 0) * 2 + b.followersCount - ((a.postsCount ?? 0) * 2 + a.followersCount))
    .slice(0, 4);

  const mobileNavItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'pulse', label: 'Pulse', icon: <Activity className="w-[18px] h-[18px]" /> },
    { id: 'discover', label: 'Discover', icon: <Compass className="w-[18px] h-[18px]" /> },
    { id: 'create', label: 'Create', icon: <Plus className="w-[18px] h-[18px]" /> },
    { id: 'learn', label: 'Learn', icon: <BookOpen className="w-[18px] h-[18px]" /> },
    { id: 'you', label: 'You', icon: <UserIcon className="w-[18px] h-[18px]" /> },
  ];

  const desktopNavItems: {
    id: ScreenView;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'pulse', label: 'Pulse', icon: <Activity className="w-[22px] h-[22px]" /> },
    { id: 'discover', label: 'Discover', icon: <Compass className="w-[22px] h-[22px]" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-[22px] h-[22px]" />,
      badge: totalUnreadNotifications,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <MessageSquare className="w-[22px] h-[22px]" />,
      badge: totalUnreadMessages,
    },
    { id: 'learn', label: 'Learn', icon: <BookOpen className="w-[22px] h-[22px]" /> },
    { id: 'you', label: 'You', icon: <UserIcon className="w-[22px] h-[22px]" /> },
  ];

  const isMessagesView = screen === 'messages';

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-clip bg-[#0A0A0A] text-[#F5F2EA]">
      {/* Mobile / Tablet Top Header */}
      <header className="lg:hidden sticky top-0 z-30 pt-safe bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#262626]">
        <div className="h-[52px] px-3 sm:px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setScreen('pulse');
              setDiscoverTopicPage(null);
            }}
            className="min-h-[44px] px-1 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <OrbitLogoMark size={20} />
            <span className="font-heading text-[16px] font-bold tracking-[0.06em] text-[#F5F2EA]">
              ZYNQ
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setScreen(screen === 'messages' ? 'pulse' : 'messages')}
              aria-label="Open messages"
              className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
                screen === 'messages'
                  ? 'text-[#FF6B35]'
                  : 'text-[#A8A29E] hover:text-[#F5F2EA]'
              }`}
            >
              <MessageSquare className="w-[19px] h-[19px]" />
              {totalUnreadMessages > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B35] text-[#0A0A0A] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {totalUnreadMessages}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Open notifications"
              className="relative w-11 h-11 rounded-full flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] transition-colors"
            >
              <Bell className="w-[19px] h-[19px]" />
              {totalUnreadNotifications > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#FF6B35]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* X-Style 3-Column Desktop / Single-Column Mobile Layout */}
      <div className="w-full max-w-[1240px] mx-auto flex justify-center">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex flex-col justify-between w-[72px] xl:w-[248px] shrink-0 h-screen sticky top-0 px-2 xl:px-3 py-3 border-r border-[#262626]">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setScreen('pulse');
                setDiscoverTopicPage(null);
              }}
              className="px-3 py-2.5 rounded-full hover:bg-[#141414] inline-flex items-center gap-2.5 transition-colors"
            >
              <OrbitLogoMark size={24} />
              <span className="hidden xl:inline font-heading text-[17px] font-bold tracking-[0.06em] text-[#F5F2EA]">
                ZYNQ
              </span>
            </button>

            <nav aria-label="Primary desktop navigation" className="space-y-1 pt-1">
              {desktopNavItems.map((item) => {
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id !== 'discover') setDiscoverTopicPage(null);
                      setScreen(item.id);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3.5 text-[16px] tracking-[-0.015em] transition-colors border ${
                      active
                        ? 'bg-[#141414] border-[#262626] font-bold text-[#F5F2EA]'
                        : 'border-transparent font-medium text-[#A8A29E] hover:text-[#F5F2EA] hover:bg-[#141414]/60'
                    }`}
                  >
                    <span className={`relative ${active ? 'text-[#FF6B35]' : ''}`}>
                      {item.icon}
                      {item.badge && item.badge > 0 ? (
                        <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B35] text-[#0A0A0A] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                          {item.badge}
                        </span>
                      ) : null}
                    </span>
                    <span className="hidden xl:inline whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3">
              <button
                type="button"
                onClick={() => {
                  setComposerSeed(null);
                  setScreen('create');
                }}
                className="w-11 h-11 xl:w-full xl:h-10 rounded-xl bg-[#FF6B35] text-[#0A0A0A] font-heading font-semibold text-[14px] flex items-center justify-center hover:bg-[#ff7c4d] transition-colors"
              >
                <Plus className="w-5 h-5 xl:hidden" />
                <span className="hidden xl:inline">New Entry</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setScreen('you')}
              className="flex-1 min-w-0 p-2.5 rounded-xl hover:bg-[#141414] border border-transparent hover:border-[#262626] flex items-center gap-2.5 transition-colors text-left"
            >
              <UserAvatar
                name={youProfile.name}
                initials={youProfile.initials}
                avatarUrl={youProfile.avatarUrl}
                size="md"
              />
              <div className="hidden xl:block min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold text-[#F5F2EA] truncate">
                  {youProfile.name}
                </div>
                <div className="text-[11.5px] text-[#A8A29E] truncate tabular-nums">
                  Lv. {youProfile.level} · {youProfile.xp.toLocaleString()} XP
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => logoutUser(currentProfile.uid)}
              aria-label="Log out"
              title="Log out"
              className="hidden xl:flex w-9 h-9 rounded-xl items-center justify-center text-[#8A8580] hover:text-[#F5F2EA] hover:bg-[#141414] transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Center Stream (or Wide Messages Pane) */}
        <main
          className={`min-w-0 w-full ${
            isMessagesView
              ? 'flex-1 max-w-[940px] pb-[var(--mobile-nav-h)] lg:pb-0'
              : 'max-w-[600px] pb-[calc(var(--mobile-nav-h)+1.25rem)] lg:pb-8 lg:border-r border-[#262626]'
          }`}
        >
          {screen === 'pulse' && (
            <PulseScreen
              posts={pulsePosts}
              loadingPosts={loadingPosts}
              currentUserId={currentProfile.uid}
              activeTopic={pulseTopic}
              feedMode={feedMode}
              hasReels={reelsList.length > 0}
              userProfile={youProfile}
              onChangeFeedMode={setFeedMode}
              onOpenReels={handleOpenReels}
              onSelectTopic={setPulseTopic}
              onQuickPost={handleQuickPost}
              onOpenFullComposer={(mode) => {
                setComposerSeed({
                  text: '',
                  topic: pulseTopic === 'All' ? 'Technology' : pulseTopic,
                  mode: mode ?? 'post',
                });
                setScreen('create');
              }}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onVotePoll={handleVotePoll}
              onOpenComments={(id) => setCommentPostId(id)}
              onShare={handleShare}
              onOpenLesson={handleOpenPostLesson}
              onJumpToDiscoverTopic={(topic) => {
                setDiscoverTopicPage(topic);
                setScreen('discover');
              }}
              onSelectAuthor={(authorId) => {
                if (authorId === currentProfile.uid) {
                  setScreen('you');
                } else {
                  setViewingUserId(authorId);
                }
              }}
              onSelectMention={handleSelectMention}
              onDeletePost={handleDeletePost}
              onPinPost={handlePinPost}
              onAskAiPost={handleAskAiPost}
              onReportPost={(target) => setReportTarget(target)}
              onBlockUser={handleBlockUser}
              onMuteTopic={handleMuteTopic}
            />
          )}

          {screen === 'discover' && (
            <DiscoverScreen
              currentUserId={currentProfile.uid}
              posts={safePosts}
              reels={reelsList}
              orbits={orbits}
              lessons={lessons}
              people={visiblePeople}
              externalQuery={sidebarSearch}
              selectedTopicPage={discoverTopicPage}
              onSelectTopicPage={setDiscoverTopicPage}
              onToggleJoinOrbit={handleToggleJoinOrbit}
              onToggleFollowPerson={handleToggleFollowPerson}
              onSelectAuthor={(authorId) => {
                if (authorId === currentProfile.uid) {
                  setScreen('you');
                } else {
                  setViewingUserId(authorId);
                }
              }}
              onSelectMention={handleSelectMention}
              onOpenLessonCourse={(lesson) => setActiveLesson(lesson)}
              onOpenPostComments={(id) => setCommentPostId(id)}
              onOpenReel={handleOpenReels}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onVotePoll={handleVotePoll}
              onShare={handleShare}
              onOpenPostLesson={handleOpenPostLesson}
              onDeletePost={handleDeletePost}
              onPinPost={handlePinPost}
              onAskAiPost={handleAskAiPost}
              onReportPost={(target) => setReportTarget(target)}
              onBlockUser={handleBlockUser}
              onMuteTopic={handleMuteTopic}
            />
          )}

          {screen === 'create' && (
            <CreateScreen
              key={
                composerSeed
                  ? `${composerSeed.mode ?? 'post'}-${composerSeed.topic}-${composerSeed.text}`
                  : 'default'
              }
              userId={currentProfile.uid}
              drafts={drafts}
              onPublish={handlePublishPost}
              onSaveDraft={async (draftInput) => {
                const id = await savePostDraft(currentProfile.uid, draftInput);
                showToast('Draft saved');
                return id;
              }}
              onDeleteDraft={async (draftId) => {
                await deletePostDraft(draftId);
                showToast('Draft deleted');
              }}
              initialPromptIdea={composerSeed?.text}
              initialTopic={composerSeed?.topic}
              initialMode={composerSeed?.mode ?? 'post'}
            />
          )}

          {screen === 'learn' && (
            <LearnScreen
              currentUserId={currentProfile.uid}
              lessons={lessons}
              people={people}
              xp={youProfile.xp}
              nextLevelXp={youProfile.nextLevelXp}
              level={youProfile.level}
              streakDays={youProfile.streakDays}
              dailySolved={dailySolved}
              solvedQuizIds={solvedQuizIds}
              totalQuizzesAttempted={totalQuizzesAttempted}
              totalQuizzesCorrect={totalQuizzesCorrect}
              studyTopics={currentProfile.studyTopics}
              interests={currentProfile.interests}
              featuredItems={featuredItems}
              isPremiumActive={isPremiumOrOwner}
              onOpenPremium={handleOpenPremium}
              onAiUsed={(meta) =>
                void trackAnalyticsEvent(currentProfile.uid, 'ai_used', meta)
              }
              onCompleteDaily={async (xpGain) => {
                await awardLearnProgress({ xpGain, markDaily: true });
                showToast(`Daily challenge solved · +${xpGain} XP`);
              }}
              onAwardQuizXp={async (quizId, xpGain, wasCorrect) => {
                await awardLearnProgress({
                  xpGain,
                  solvedQuizId: wasCorrect ? quizId : undefined,
                  quizAttempted: true,
                  quizCorrect: wasCorrect,
                });
                if (wasCorrect) {
                  showToast(`Correct · +${xpGain} XP`);
                }
              }}
              onOpenLesson={(lesson) => setActiveLesson(lesson)}
            />
          )}

          {screen === 'you' && (
            <YouScreen
              userId={currentProfile.uid}
              isOwner={isOwner}
              premiumStatus={
                isPremiumActive ? 'active' : currentProfile.premiumStatus ?? 'free'
              }
              referralsCount={currentProfile.referralsCount ?? 0}
              ageBracket={currentProfile.ageBracket ?? '18+'}
              safeContentMode={Boolean(currentProfile.safeContentMode)}
              canInstallPwa={Boolean(deferredInstallPrompt)}
              onInstallPwa={async () => {
                if (!deferredInstallPrompt) return;
                await deferredInstallPrompt.prompt();
                setDeferredInstallPrompt(null);
              }}
              profile={youProfile}
              notificationPrefs={notificationPrefs}
              blockedUsers={blockedUsers}
              mutedTopics={Array.from(mutedTopics)}
              completedLessonsCount={(learningProgress?.completedLessonIds ?? []).length}
              posts={allRealPosts}
              onUpdateProfile={async (next) => {
                await updateOwnProfile(currentProfile.uid, {
                  displayName: next.name,
                  username: next.handle,
                  bio: next.bio,
                  avatarUrl: next.avatarUrl,
                  interests: next.interests,
                  studyTopics: next.studyTopics,
                });
                showToast('Profile updated');
              }}
              onUpdateNotificationPrefs={async (next) => {
                await updateNotificationPrefs(currentProfile.uid, next);
                showToast('Notification settings updated');
              }}
              onUpdateSafetyPrefs={async (next) => {
                await updateSafetyPreferences(currentProfile.uid, next);
                showToast('Safety preferences updated');
              }}
              onExportData={async () => {
                await exportUserDataJson(currentProfile.uid, currentProfile.username);
                showToast('Account data exported (JSON)');
              }}
              onOpenDeleteAccount={() => setDeleteAccountOpen(true)}
              onOpenLegalDoc={(kind) => setLegalDoc(kind)}
              onOpenPremium={handleOpenPremium}
              onCopyReferralLink={async () => {
                const refUrl = getDeepLinkUrl({ ref: currentProfile.username });
                try {
                  await navigator.clipboard.writeText(refUrl);
                } catch {
                  // Ignore clipboard failure
                }
                showToast(`Invite link copied (@${currentProfile.username})`);
              }}
              onShareProfile={async () => {
                const profileUrl = getDeepLinkUrl({ profile: currentProfile.uid });
                try {
                  await navigator.clipboard.writeText(profileUrl);
                } catch {
                  // Ignore clipboard failure
                }
                showToast('Profile link copied');
              }}
              onUnblockUser={async (targetUid) => {
                await unblockUser(currentProfile.uid, targetUid);
                showToast('User unblocked');
              }}
              onUnmuteTopic={async (t) => {
                await toggleMuteTopic(currentProfile.uid, t, true);
                showToast(`Unmuted ${t}`);
              }}
              onOpenAdminPanel={() => setAdminOpen(true)}
              onLogout={() => logoutUser(currentProfile.uid)}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onVotePoll={handleVotePoll}
              onOpenComments={(id) => setCommentPostId(id)}
              onShare={handleShare}
              onOpenLesson={handleOpenPostLesson}
              onOpenReel={handleOpenReels}
              onPinPost={handlePinPost}
              onAskAiPost={handleAskAiPost}
              onDeletePost={handleDeletePost}
            />
          )}

          {screen === 'notifications' && (
            <section aria-label="Notifications">
              <div className="sticky top-[var(--mobile-header-h)] lg:top-0 z-20 bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#262626] px-4 py-2.5 flex items-center justify-between gap-2">
                <h2 className="text-[17px] font-heading font-bold text-[#F5F2EA]">
                  Notifications
                </h2>
                {totalUnreadNotifications > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllNotificationsRead}
                    className="min-h-[44px] px-2 text-[13px] text-[#D6C7B2] hover:text-[#F5F2EA] inline-flex items-center"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length > 0 ? (
                <div className="divide-y divide-[#262626]">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => void handleClickNotification(n)}
                      className="w-full min-h-[56px] text-left px-4 py-3.5 hover:bg-[#111111]/70 flex items-start gap-3 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#1C1B1A] border border-[#262626] flex items-center justify-center text-[11px] font-heading font-semibold text-[#D6C7B2] shrink-0">
                        {n.actorInitials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] text-[#F5F2EA] leading-snug break-words">
                          <span className="font-semibold">{n.actorName}</span> {n.message}
                        </p>
                        <span className="text-[12px] text-[#A8A29E] tabular-nums mt-1 block">
                          {n.timeAgo}
                        </span>
                      </div>
                      {n.unread && (
                        <span className="w-2 h-2 rounded-full bg-[#FF6B35] mt-2 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-4 py-12 text-center border-b border-[#262626]">
                  <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
                    No notifications yet
                  </p>
                  <p className="text-[12.5px] text-[#A8A29E] mt-1">
                    Likes, comments, @mentions, follows, and messages appear here.
                  </p>
                </div>
              )}
            </section>
          )}

          {screen === 'messages' && (
            <MessagesScreen
              currentUserId={currentProfile.uid}
              chats={chats}
              people={visiblePeople}
              activeChatId={activeChatId}
              onSelectChat={setActiveChatId}
              onSendMessage={handleSendMessage}
              onMarkChatRead={handleMarkChatRead}
              onStartConversation={async (targetUid) => {
                const convId = await startOrOpenConversation(
                  currentProfile.uid,
                  targetUid
                );
                setActiveChatId(convId);
              }}
              onSelectAuthor={(authorId) => {
                if (authorId === currentProfile.uid) {
                  setScreen('you');
                } else {
                  setViewingUserId(authorId);
                }
              }}
              onReportChat={(target) => setReportTarget(target)}
              onBlockUser={handleBlockUser}
              onBackToFeed={() => setScreen('pulse')}
            />
          )}
        </main>

        {/* Desktop Contextual Orbit Rail */}
        {!isMessagesView && (
          <aside className="hidden lg:block w-[320px] shrink-0 pl-6 pr-4 py-3">
            <div className="sticky top-3 space-y-3.5">
              {/* Search */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setDiscoverTopicPage(null);
                  setScreen('discover');
                }}
                className="relative"
              >
                <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                  placeholder="Search topics, people, ideas…"
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#141414] border border-[#262626] text-[13.5px] text-[#F5F2EA] placeholder:text-[#78716C] focus:outline-none focus:border-[#D6C7B2] transition-colors"
                />
              </form>

              {/* Daily Challenge Nudge */}
              <div className="bg-[#141414] border border-[#262626] rounded-xl p-4">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-heading font-bold text-[#F5F2EA]">
                    Daily Orbit
                  </span>
                  <span className="text-[#D6C7B2] tabular-nums">
                    {youProfile.streakDays}d streak
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] text-[#A8A29E] leading-relaxed">
                  {dailySolved
                    ? 'Today’s probability challenge is complete.'
                    : 'Today’s 60 XP Mathematics challenge is open in Learn.'}
                </p>
                <button
                  type="button"
                  onClick={() => setScreen('learn')}
                  className="mt-3 w-full py-1.5 rounded-lg bg-[#1A1A1A] border border-[#262626] text-[12px] font-semibold text-[#F5F2EA] hover:border-[#FF6B35] transition-colors"
                >
                  {dailySolved ? 'Open Learn' : 'Try Daily Challenge'}
                </button>
              </div>

              {/* Active Orbits */}
              <div className="bg-[#141414] border border-[#262626] rounded-xl overflow-hidden">
                <div className="px-4 pt-3.5 pb-2 flex items-center justify-between">
                  <h3 className="text-[14px] font-heading font-bold text-[#F5F2EA]">
                    Active Orbits
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscoverTopicPage(null);
                      setScreen('discover');
                    }}
                    className="text-[12px] text-[#A8A29E] hover:text-[#F5F2EA]"
                  >
                    Explore
                  </button>
                </div>
                <div className="divide-y divide-[#1E1E1E]">
                  {trendingOrbits.map((orbit) => (
                    <button
                      key={orbit.name}
                      type="button"
                      onClick={() => {
                        setDiscoverTopicPage(orbit.name);
                        setScreen('discover');
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[#191919] transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#F5F2EA]">
                          {orbit.name}
                        </div>
                        <div className="text-[11.5px] text-[#8A8580] tabular-nums">
                          {orbit.activeToday}
                        </div>
                      </div>
                      <span className="text-[11.5px] text-[#A8A29E] tabular-nums shrink-0">
                        {orbit.followers}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Voices in Orbit */}
              <div className="bg-[#141414] border border-[#262626] rounded-xl overflow-hidden">
                <div className="px-4 pt-3.5 pb-2">
                  <h3 className="text-[14px] font-heading font-bold text-[#F5F2EA]">
                    Voices in Orbit
                  </h3>
                </div>
                {suggestedPeople.length > 0 ? (
                  <div className="divide-y divide-[#1E1E1E]">
                    {suggestedPeople.map((person) => (
                      <div
                        key={person.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-2.5 hover:bg-[#191919] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setViewingUserId(person.id)}
                          className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                        >
                          <UserAvatar
                            name={person.name}
                            initials={person.initials}
                            avatarUrl={person.avatarUrl}
                            size="sm"
                            online={person.isOnline}
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#F5F2EA] truncate hover:underline">
                              {person.name}
                            </div>
                            <div className="text-[11.5px] text-[#8A8580] truncate">
                              @{person.handle}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFollowPerson(person.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold shrink-0 border transition-colors ${
                            person.isFollowing
                              ? 'bg-[#1A1A1A] border-[#262626] text-[#D6C7B2]'
                              : 'bg-[#F5F2EA] border-[#F5F2EA] text-[#0A0A0A] hover:bg-[#D6C7B2]'
                          }`}
                        >
                          {person.isFollowing ? 'Following' : 'Follow'}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 pb-4 text-[12px] text-[#8A8580]">
                    New community profiles appear here as people join ZYNQ.
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Slim Mobile/Tablet Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#0A0A0A]/95 backdrop-blur-md border-t border-[#262626]"
      >
        <div className="max-w-lg mx-auto h-[58px] grid grid-cols-5 items-center px-1 sm:px-2">
          {mobileNavItems.map((item) => {
            const active = screen === item.id;

            if (item.id === 'create') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setComposerSeed(null);
                    setScreen('create');
                  }}
                  aria-label="Create"
                  className="h-full min-h-[44px] flex flex-col items-center justify-center"
                >
                  <span
                    className={`relative w-9 h-9 -mt-1.5 rounded-full bg-[#141414] border flex items-center justify-center transition-colors ${
                      active
                        ? 'border-[#FF6B35] text-[#FF6B35]'
                        : 'border-[#2E2C29] text-[#F5F2EA]'
                    }`}
                  >
                    <svg
                      width="38"
                      height="38"
                      viewBox="0 0 42 42"
                      fill="none"
                      aria-hidden="true"
                      className="absolute inset-0 -m-[1px] pointer-events-none"
                    >
                      <ellipse
                        cx="21"
                        cy="21"
                        rx="19.5"
                        ry="12"
                        transform="rotate(-24 21 21)"
                        stroke={active ? '#FF6B35' : '#3A3734'}
                        strokeWidth="1"
                      />
                    </svg>
                    <Plus className="w-4 h-4 relative z-10" />
                  </span>
                  <span
                    className={`text-[10.5px] leading-none mt-0.5 font-medium ${
                      active ? 'text-[#FF6B35]' : 'text-[#A8A29E]'
                    }`}
                  >
                    Create
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'discover') setDiscoverTopicPage(null);
                  setScreen(item.id);
                }}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#FF6B35]' : 'text-[#A8A29E] hover:text-[#F5F2EA]'
                }`}
              >
                {item.icon}
                <span className="text-[10.5px] leading-none font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Floating AI Orbit Button + Connected Panel */}
      <AiOrbitSheet
        userId={currentProfile.uid}
        chatHistory={aiChatItems}
        externalContext={aiContext}
        isPremiumOrOwner={isPremiumOrOwner}
        aiUsedToday={aiUsedToday}
        liftAboveComposer={isMessagesView}
        onOpenPremium={handleOpenPremium}
        onAiUsed={(meta) =>
          void trackAnalyticsEvent(currentProfile.uid, 'ai_used', meta)
        }
        onMessagesSaved={(items) =>
          setRawAiChats((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            return [...prev, ...items.filter((m) => !seen.has(m.id))];
          })
        }
        onHistoryCleared={() => setRawAiChats([])}
        onClearExternalContext={() => setAiContext(null)}
        onSendIdeaToCreate={(ideaText, topic) => {
          setComposerSeed({ text: ideaText, topic, mode: 'post' });
          setScreen('create');
        }}
      />

      {/* Full-Screen Vertical Reels Viewer */}
      <ReelsViewerModal
        reels={reelsList}
        initialIndex={reelsInitialIndex}
        open={reelsModalOpen}
        onClose={() => setReelsModalOpen(false)}
        onViewReel={handleViewReel}
        onToggleLike={handleToggleLike}
        onToggleSave={handleToggleSave}
        onOpenComments={(id) => setCommentPostId(id)}
        onShare={handleShare}
        onSelectAuthor={(authorId) => {
          if (authorId === currentProfile.uid) {
            setScreen('you');
          } else {
            setViewingUserId(authorId);
          }
        }}
        onSelectTopic={(t) => {
          setDiscoverTopicPage(t);
          setScreen('discover');
        }}
        onSelectMention={handleSelectMention}
        onAskAi={handleAskAiPost}
        onReport={(target) => setReportTarget(target)}
      />

      {/* Interactive Modals & Drawers */}
      <CommentsModal
        post={activeCommentPost}
        currentUserId={currentProfile.uid}
        onClose={() => setCommentPostId(null)}
        onAddComment={handleAddComment}
        onSelectTopic={(t) => {
          setDiscoverTopicPage(t);
          setScreen('discover');
        }}
        onSelectMention={handleSelectMention}
        onReportComment={(target) => setReportTarget(target)}
      />

      <LessonReaderModal
        lesson={activeLesson}
        onClose={() => setActiveLesson(null)}
        onCompleteLesson={handleCompleteLesson}
        onAskAiLesson={handleAskAiLesson}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        notifications={notifications}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onClickNotification={handleClickNotification}
      />

      <UserProfileModal
        person={viewingPerson}
        posts={allRealPosts}
        isOwnProfile={viewingPerson?.id === currentProfile.uid}
        isBlocked={Boolean(viewingPerson && blockedIds.has(viewingPerson.id))}
        onClose={() => setViewingUserId(null)}
        onToggleFollow={handleToggleFollowPerson}
        onStartMessage={handleStartMessage}
        onShareProfile={async (targetUid, handle) => {
          const url = getDeepLinkUrl({ profile: targetUid });
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            // Ignore clipboard fallback
          }
          showToast(`Copied @${handle}'s profile link`);
        }}
        onBlockToggle={async (targetUid, handle, currentlyBlocked) => {
          if (currentlyBlocked) {
            await unblockUser(currentProfile.uid, targetUid);
            showToast(`Unblocked @${handle}`);
          } else {
            await handleBlockUser(targetUid, handle);
          }
        }}
        onReportUser={(target) => setReportTarget(target)}
        onToggleLike={handleToggleLike}
        onToggleSave={handleToggleSave}
        onVotePoll={handleVotePoll}
        onOpenComments={(id) => setCommentPostId(id)}
        onShare={handleShare}
        onOpenLesson={handleOpenPostLesson}
        onOpenReel={handleOpenReels}
        onAskAiPost={handleAskAiPost}
        onDeletePost={handleDeletePost}
      />

      {/* Safety, Monetization, Legal & Owner Modals */}
      <ReportModal
        reporterId={currentProfile.uid}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={() => showToast('Report submitted for review')}
      />

      <PremiumModal
        open={premiumOpen}
        user={supabaseUser}
        profile={currentProfile}
        userRequests={userPremiumRequests}
        aiUsedToday={aiUsedToday}
        onClose={() => setPremiumOpen(false)}
        onToast={showToast}
      />

      <LegalDocModal docKind={legalDoc} onClose={() => setLegalDoc(null)} />

      <DeleteAccountModal
        open={deleteAccountOpen}
        user={supabaseUser}
        handle={currentProfile.username}
        onClose={() => setDeleteAccountOpen(false)}
        onDeleted={() => {
          setDeleteAccountOpen(false);
          showToast('Account deleted');
        }}
      />

      {isOwner && (
        <AdminDashboardModal
          open={adminOpen}
          isOwnerVerified={isOwner}
          ownerEmail={supabaseUser.email}
          ownerProfile={currentProfile}
          profilesById={profilesById}
          posts={allRealPosts}
          featuredItems={featuredItems}
          onClose={() => setAdminOpen(false)}
          onToast={showToast}
        />
      )}

      {/* Quiet Toast */}
      {toast && (
        <div
          role="status"
          className="fixed top-[calc(var(--mobile-header-h)+0.75rem)] lg:top-16 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-full bg-[#141414] border border-[#262626] text-[13px] text-[#F5F2EA] text-center break-words shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
