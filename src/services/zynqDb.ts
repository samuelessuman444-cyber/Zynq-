import { supabase } from '../supabase';
import {
  ALL_STUDY_TOPICS,
  PREMIUM_PLANS,
  TELECEL_CASH_DETAILS,
} from '../data/learnCatalog';
import { TOPIC_ORBITS } from '../data/mockData';
import {
  AccountStatus,
  AgeBracket,
  AiActionMode,
  AiQuizData,
  AnalyticsEventName,
  Author,
  CommentItem,
  FeedPost,
  LessonSnippet,
  NotificationPrefs,
  PollOption,
  PostKind,
  PremiumPlanId,
  PremiumStatus,
  ReportReason,
  ReportTargetType,
  StudyTopicName,
  TopicName,
  ZipAuditLogEntry,
} from '../types/zynq';

export const OWNER_EMAIL = 'sessuman421@gmail.com';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  likes: true,
  comments: true,
  mentions: true,
  follows: true,
  messages: true,
  dailyLearn: true,
  pushEnabled: false,
};

export interface DbUserAccount {
  uid: string;
  email: string;
  onboardingComplete: boolean;
  profile?: DbProfile;
  createdAt?: string;
  updatedAt?: string;
}

export function mapDbProfile(p: Record<string, any>): DbProfile {
  return {
    uid: String(p.uid || ''),
    username: String(p.username || 'orbit'),
    displayName: String(p.display_name || p.displayName || 'Orbit User'),
    bio: String(p.bio || ''),
    avatarUrl: String(p.avatar_url || p.avatarUrl || ''),
    initials: String(p.initials || 'ZO'),
    interests: Array.isArray(p.interests) ? p.interests : [],
    studyTopics: Array.isArray(p.study_topics) ? p.study_topics : Array.isArray(p.studyTopics) ? p.studyTopics : [],
    followersCount: Number(p.followers_count ?? p.followersCount ?? 0),
    followingCount: Number(p.following_count ?? p.followingCount ?? 0),
    xp: Number(p.xp ?? 0),
    level: Number(p.level ?? 1),
    streakDays: Number(p.streak_days ?? p.streakDays ?? 1),
    isOnline: Boolean(p.is_online ?? p.isOnline ?? true),
    pinnedPostId: p.pinned_post_id || p.pinnedPostId || undefined,
    notificationPrefs: p.notification_prefs || p.notificationPrefs || undefined,
    accountStatus: p.account_status || p.accountStatus || 'active',
    suspensionReason: p.suspension_reason || p.suspensionReason || undefined,
    premiumStatus: p.premium_status || p.premiumStatus || 'free',
    premiumPlan: p.premium_plan || p.premiumPlan || undefined,
    premiumStartedAt: p.premium_started_at || p.premiumStartedAt || undefined,
    premiumExpiresAt: p.premium_expires_at || p.premiumExpiresAt || undefined,
    referralCode: p.referral_code || p.referralCode || undefined,
    referredBy: p.referred_by || p.referredBy || undefined,
    referralsCount: Number(p.referrals_count ?? p.referralsCount ?? 0),
    ageBracket: p.age_bracket || p.ageBracket || undefined,
    safeContentMode: p.safe_content_mode ?? p.safeContentMode ?? true,
    phoneVerified: Boolean(p.phone_verified ?? p.phoneVerified ?? false),
    phoneNumber: String(p.phone_number || p.phoneNumber || ''),
    lastActiveAt: p.last_active_at || p.lastActiveAt || undefined,
    createdAt: p.created_at || p.createdAt || undefined,
    updatedAt: p.updated_at || p.updatedAt || undefined,
  };
}

export interface DbProfile {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  initials: string;
  interests: TopicName[];
  studyTopics?: StudyTopicName[];
  followersCount: number;
  followingCount: number;
  xp: number;
  level: number;
  streakDays: number;
  isOnline: boolean;
  pinnedPostId?: string;
  notificationPrefs?: NotificationPrefs;
  accountStatus?: AccountStatus;
  suspensionReason?: string;
  premiumStatus?: PremiumStatus;
  premiumPlan?: PremiumPlanId;
  premiumStartedAt?: string;
  premiumExpiresAt?: string;
  referralCode?: string;
  referredBy?: string;
  referralsCount?: number;
  ageBracket?: AgeBracket;
  safeContentMode?: boolean;
  phoneVerified?: boolean;
  phoneNumber?: string;
  lastActiveAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DbLearningProgress {
  userId: string;
  xp: number;
  nextLevelXp: number;
  level: number;
  streakDays: number;
  lastDailyDate?: string;
  completedLessonIds: string[];
  solvedQuizIds: string[];
  totalQuizzesAttempted?: number;
  totalQuizzesCorrect?: number;
  updatedAt?: string;
}

export interface DbConversation {
  id: string;
  participantIds: [string, string];
  participantA: string;
  participantB: string;
  lastMessage: string;
  lastSenderId?: string;
  unreadByA: number;
  unreadByB: number;
  updatedAt?: string;
  createdAt?: string;
}

export interface DbMessage {
  id: string;
  conversationId: string;
  participantIds: string[];
  senderId: string;
  recipientId: string;
  text: string;
  createdAt?: string;
}

export interface DbNotification {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorHandle: string;
  actorInitials: string;
  type: 'like' | 'comment' | 'follow' | 'message' | 'mention' | 'learn' | 'premium';
  message: string;
  postId?: string;
  read: boolean;
  createdAt?: string;
}

export interface DbTopicDoc {
  name: TopicName;
  summary: string;
  followersCount: number;
  postsCount: number;
  updatedAt?: string;
}

export interface DbAiChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  mode: AiActionMode;
  topic: string;
  text: string;
  contextLabel?: string;
  quizData?: AiQuizData;
  createdAt?: string;
}

export interface DbPostDraft {
  id: string;
  authorId: string;
  kind: 'post' | 'image' | 'video' | 'poll' | 'question' | 'lesson';
  topic: TopicName;
  caption: string;
  pollQuestion?: string;
  pollOptions?: string[];
  questionPrompt?: string;
  lessonTitle?: string;
  lessonTakeaway?: string;
  videoDuration?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DbModerationReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetAuthorId?: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'reviewed' | 'dismissed';
  createdAt?: string;
  updatedAt?: string;
}

export interface DbPremiumRequest {
  id: string;
  userId: string;
  username: string;
  userEmail: string;
  plan: PremiumPlanId;
  amountGhs: number;
  paymentMethod: 'telecel_cash';
  telecelNumber: string;
  accountName: string;
  transactionRef: string;
  status: 'pending' | 'active' | 'rejected' | 'expired';
  adminNote?: string;
  premiumStartedAt?: string;
  premiumExpiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DbFeaturedItem {
  id: string;
  itemType: 'topic' | 'lesson';
  itemKey: string;
  title: string;
  subtitle?: string;
  featuredBy: string;
  createdAt?: string;
}

export interface DbAnalyticsEvent {
  id: string;
  userId: string;
  eventName: AnalyticsEventName;
  meta?: string;
  createdAt?: string;
}

export interface CreatePostInput {
  kind: PostKind;
  topic: TopicName;
  caption: string;
  imageUrl?: string;
  imageAspect?: '4:3' | '3:4' | '16:9';
  videoUrl?: string;
  videoDuration?: string;
  videoPosterUrl?: string;
  videoVisualMode?: 'synth' | 'tactics' | 'sketch';
  isReel?: boolean;
  pollQuestion?: string;
  pollOptions?: string[];
  questionPrompt?: string;
  lesson?: LessonSnippet;
}

// ==========================================
// Authentication helpers (Supabase Auth)
// ==========================================
export async function signUpWithEmail(email: string, pass: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: pass,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  if (data?.session?.user) {
    savePersistentSession(
      data.session.user,
      data.session.access_token,
      data.session.refresh_token
    );
  }
  return data;
}

export async function signInWithEmail(email: string, pass: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: pass,
  });
  if (error) throw error;
  if (data?.session?.user) {
    savePersistentSession(
      data.session.user,
      data.session.access_token,
      data.session.refresh_token
    );
  }
  return data;
}

export async function sendMagicLinkOrOtp(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      emailRedirectTo: window.location.origin,
      shouldCreateUser: true,
    },
  });
  if (error) throw error;
  return data;
}

export async function verifyEmailOtp(email: string, token: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
  if (data?.session?.user) {
    savePersistentSession(
      data.session.user,
      data.session.access_token,
      data.session.refresh_token
    );
  } else if (data?.user) {
    savePersistentSession(data.user);
  }
  return data;
}

export async function resendVerificationEmail(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.resend({
    type: 'signup',
    email: cleanEmail,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return data;
}

export async function sendPasswordResetEmail(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo: window.location.origin,
  });
  if (error) throw error;
  return data;
}

export async function updateUserPassword(newPassword: string) {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
  return data;
}

export async function getGoogleAuthUrl(): Promise<string> {
  const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });
  if (error) throw error;
  if (!data?.url) {
    throw new Error('Could not build Google sign-in URL.');
  }
  return data.url;
}

export async function signInWithGoogle() {
  const inIframe = typeof window !== 'undefined' && window.self !== window.top;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      skipBrowserRedirect: inIframe,
    },
  });
  if (error) throw error;
  return data;
}

export async function sendRealtimeEmailOtp(email: string): Promise<string> {
  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch('/api/auth/send-email-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: cleanEmail,
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to send verification code.');
  }
  return data.message || `Verification email & code sent to ${cleanEmail}.`;
}

export async function verifyRealtimeEmailOtp(email: string, code: string): Promise<any> {
  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch('/api/auth/verify-email-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: cleanEmail, code: code.trim() }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error || 'Invalid or expired code.');
  }
  const data = await res.json();
  if (data?.session?.access_token && data?.session?.refresh_token) {
    try {
      await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
    } catch {}
  }
  if (data?.user) {
    savePersistentSession(
      data.user,
      data?.session?.access_token,
      data?.session?.refresh_token
    );
  }
  return data?.user;
}

const SESSION_STORAGE_KEY = 'zynq_persistent_session';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface PersistentSessionData {
  user: {
    id: string;
    email: string;
    user_metadata?: Record<string, any>;
  };
  token?: string;
  refreshToken?: string;
  savedAt: number;
}

export function savePersistentSession(
  user: { id: string; email?: string; user_metadata?: Record<string, any> },
  token?: string,
  refreshToken?: string
) {
  try {
    if (!user?.id || !UUID_REGEX.test(user.id)) return;
    const existing = loadPersistentSession();
    const data: PersistentSessionData = {
      user: {
        id: user.id,
        email: user.email || '',
        user_metadata: user.user_metadata || {},
      },
      token: token || (existing?.user?.id === user.id ? existing.token : undefined),
      refreshToken:
        refreshToken || (existing?.user?.id === user.id ? existing.refreshToken : undefined),
      savedAt: Date.now(),
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('zynq-auth');
      ch.postMessage({ type: 'session-updated', userId: user.id });
      ch.close();
    }
  } catch {}
}

export function loadPersistentSession(): PersistentSessionData | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistentSessionData;
    if (!parsed?.user?.id || !UUID_REGEX.test(parsed.user.id)) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPersistentSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {}
}

export async function logoutUser(_uid?: string) {
  clearPersistentSession();
  try {
    await supabase.auth.signOut();
  } catch {}
}

// ==========================================
// User Account & Profile Setup
// ==========================================
const inFlightEnsureAccount = new Map<string, Promise<DbUserAccount>>();
let topicsEnsured = false;

export async function ensureUserAccount(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, any>;
}): Promise<DbUserAccount> {
  const uid = user.id;
  const email = (user.email || '').trim().toLowerCase();
  const existingPromise = inFlightEnsureAccount.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async (): Promise<DbUserAccount> => {
    let profileRow: Record<string, any> | null = null;
    try {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('uid', uid)
        .maybeSingle();
      profileRow = existingProfile;
    } catch {
      profileRow = null;
    }

    if (!profileRow) {
      const metaName =
        typeof user.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name.trim()
          : '';
      const metaAvatar =
        typeof user.user_metadata?.avatar_url === 'string'
          ? user.user_metadata.avatar_url.trim()
          : '';
      const fallbackName = metaName || email.split('@')[0] || 'Orbit User';
      const handle = sanitizeUsername(fallbackName, uid);
      const initials = computeInitials(fallbackName);
      const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();

      const newProfile = {
        uid,
        username: handle,
        display_name: fallbackName,
        bio: 'Exploring ideas and circles on ZYNQ.',
        avatar_url: metaAvatar,
        initials,
        interests: ['Mathematics', 'Technology'],
        followers_count: 0,
        following_count: 0,
        xp: 120,
        level: 1,
        streak_days: 1,
        is_online: true,
        referral_code: referralCode,
        safe_content_mode: true,
        last_active_at: new Date().toISOString(),
      };

      try {
        const { data: inserted } = await supabase
          .from('profiles')
          .upsert([newProfile], { onConflict: 'uid' })
          .select('*')
          .maybeSingle();
        profileRow = inserted || newProfile;
      } catch {
        profileRow = newProfile;
      }
    }

    const mappedProfile = mapDbProfile(profileRow || { uid });

    return {
      uid,
      email,
      onboardingComplete: Boolean(mappedProfile.username && mappedProfile.displayName),
      profile: mappedProfile,
    };
  })().finally(() => {
    inFlightEnsureAccount.delete(uid);
  });

  inFlightEnsureAccount.set(uid, run);
  return run;
}

export async function ensureTopicsExist(): Promise<void> {
  if (topicsEnsured) return;
  topicsEnsured = true;

  try {
    const { data: existing } = await supabase.from('topics').select('name');
    const existingNames = new Set((existing || []).map((t: any) => String(t.name)));
    const missing = TOPIC_ORBITS.filter((t) => !existingNames.has(t.name)).map((t) => ({
      name: t.name,
      summary: t.summary || '',
      followers_count: 0,
      posts_count: 0,
    }));

    if (missing.length > 0) {
      await supabase.from('topics').upsert(missing, {
        onConflict: 'name',
        ignoreDuplicates: true,
      });
    }
  } catch {
    // Non-critical seed check; allow retry later if it failed
    topicsEnsured = false;
  }
}

export async function updateOwnProfile(
  uid: string,
  patch: Partial<DbProfile>
): Promise<DbProfile | null> {
  const updatePayload: Record<string, any> = { updated_at: new Date().toISOString() };
  if (patch.username !== undefined) updatePayload.username = patch.username;
  if (patch.displayName !== undefined) {
    updatePayload.display_name = patch.displayName;
    updatePayload.initials = computeInitials(patch.displayName);
  }
  if (patch.bio !== undefined) updatePayload.bio = patch.bio;
  if (patch.avatarUrl !== undefined) updatePayload.avatar_url = patch.avatarUrl;
  if (patch.interests !== undefined) updatePayload.interests = patch.interests;
  if (patch.studyTopics !== undefined) updatePayload.study_topics = patch.studyTopics;
  if (patch.pinnedPostId !== undefined) updatePayload.pinned_post_id = patch.pinnedPostId;
  if (patch.safeContentMode !== undefined) updatePayload.safe_content_mode = patch.safeContentMode;
  if (patch.ageBracket !== undefined) updatePayload.age_bracket = patch.ageBracket;
  if (patch.phoneVerified !== undefined) updatePayload.phone_verified = patch.phoneVerified;
  if (patch.phoneNumber !== undefined) updatePayload.phone_number = patch.phoneNumber;

  let { data, error } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('uid', uid)
    .select('*')
    .maybeSingle();

  if (error && (error.message.includes('column') || error.message.includes('schema') || error.message.includes('cache'))) {
    const fallbackPayload = { ...updatePayload };
    delete fallbackPayload.phone_verified;
    delete fallbackPayload.phone_number;
    const retry = await supabase
      .from('profiles')
      .update(fallbackPayload)
      .eq('uid', uid)
      .select('*')
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(extractErrorMessage(error, 'Failed to update profile.'));
  }

  // Keep authored posts & Supabase auth metadata aligned best-effort
  const postAuthorPatch: Record<string, any> = {};
  if (patch.avatarUrl !== undefined) postAuthorPatch.author_avatar_url = patch.avatarUrl || null;
  if (patch.displayName !== undefined) {
    postAuthorPatch.author_name = patch.displayName;
    postAuthorPatch.author_initials = computeInitials(patch.displayName);
  }
  if (patch.username !== undefined) postAuthorPatch.author_handle = patch.username;
  if (Object.keys(postAuthorPatch).length > 0) {
    void supabase.from('posts').update(postAuthorPatch).eq('author_id', uid).then(() => {}, () => {});
  }

  const authMetaPatch: Record<string, any> = {};
  if (patch.avatarUrl !== undefined) authMetaPatch.avatar_url = patch.avatarUrl || '';
  if (patch.phoneVerified !== undefined) authMetaPatch.phone_verified = patch.phoneVerified;
  if (patch.phoneNumber !== undefined) authMetaPatch.phone_number = patch.phoneNumber;
  if (Object.keys(authMetaPatch).length > 0) {
    void supabase.auth.updateUser({ data: authMetaPatch }).catch(() => {});
  }

  const mapped = data ? mapDbProfile(data) : null;
  if (mapped) {
    if (patch.phoneVerified !== undefined) mapped.phoneVerified = patch.phoneVerified;
    if (patch.phoneNumber !== undefined) mapped.phoneNumber = patch.phoneNumber;
  }
  return mapped;
}

export async function updatePresence(uid: string, isOnline: boolean): Promise<void> {
  try {
    await supabase
      .from('profiles')
      .update({ is_online: isOnline, last_active_at: new Date().toISOString() })
      .eq('uid', uid);
  } catch {
    // Ignore transient offline/beforeunload aborts
  }
}

export async function completeProfileSetup(
  user: { id?: string; uid?: string },
  input: {
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string;
    interests: TopicName[];
    studyTopics: StudyTopicName[];
    referredBy?: string;
    referredByCode?: string;
    ageBracket: AgeBracket;
    safeContentMode?: boolean;
  }
): Promise<void> {
  const uid = user.id || user.uid || '';
  await supabase.from('profiles').update({
    username: sanitizeUsername(input.username, uid),
    display_name: input.displayName,
    bio: input.bio,
    avatar_url: input.avatarUrl,
    initials: computeInitials(input.displayName),
    interests: input.interests,
    study_topics: input.studyTopics,
    referred_by: input.referredBy || input.referredByCode || null,
    age_bracket: input.ageBracket,
    safe_content_mode: input.safeContentMode ?? true,
    updated_at: new Date().toISOString(),
  }).eq('uid', uid);
}

// ==========================================
// Posts, Likes, Saves, Comments & Polls
// ==========================================
function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (err instanceof Error) return err.message || fallback;
  if (typeof err === 'object') {
    const e = err as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
    const msg = typeof e.message === 'string' ? e.message.trim() : '';
    const details = typeof e.details === 'string' ? e.details.trim() : '';
    const hint = typeof e.hint === 'string' ? e.hint.trim() : '';
    const combined = [msg, details, hint].filter(Boolean).join(' — ');
    if (combined) return combined;
  }
  if (typeof err === 'string' && err.trim()) return err.trim();
  return fallback;
}

export function isSupabasePermissionOrTableError(err: unknown): boolean {
  if (!err) return false;
  const e = typeof err === 'object' ? (err as { code?: unknown; status?: unknown }) : {};
  const code = typeof e.code === 'string' ? e.code : '';
  const status = typeof e.status === 'number' ? e.status : 0;
  const msg = extractErrorMessage(err, '');
  if (code === '42501' || code === '42P01' || code === 'PGRST205') return true;
  if (status === 401 || status === 403) return true;
  return /permission denied|insufficient_privilege|GRANT SELECT|row-level security|Could not find the table|relation .* does not exist/i.test(
    msg
  );
}

async function serverDbFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error('Please sign in to continue.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, { ...init, headers });
  const raw = await res.text().catch(() => '');
  let parsed: Record<string, any> = {};
  if (raw) {
    try {
      parsed = JSON.parse(raw) as Record<string, any>;
    } catch {
      // Ignore non-JSON
    }
  }
  if (!res.ok) {
    throw new Error(parsed.error || parsed.message || `Server request failed (${res.status}).`);
  }
  return parsed as T;
}

export async function fetchServerPosts(opts?: {
  limit?: number;
  before?: string;
  authorId?: string;
}): Promise<Record<string, any>[]> {
  try {
    const params = new URLSearchParams();
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.before) params.set('before', opts.before);
    if (opts?.authorId) params.set('authorId', opts.authorId);
    const qs = params.toString();
    const res = await serverDbFetch<{ posts?: Record<string, any>[] }>(
      `/api/posts${qs ? `?${qs}` : ''}`
    );
    return Array.isArray(res.posts) ? res.posts : [];
  } catch {
    return [];
  }
}

export async function fetchServerPostInteractions(): Promise<{
  likes: string[];
  saves: string[];
  pollVotes: Record<string, string>;
}> {
  try {
    const res = await serverDbFetch<{
      likes?: string[];
      saves?: string[];
      pollVotes?: Record<string, string>;
    }>('/api/posts/interactions/me');
    return {
      likes: Array.isArray(res.likes) ? res.likes : [],
      saves: Array.isArray(res.saves) ? res.saves : [],
      pollVotes: res.pollVotes && typeof res.pollVotes === 'object' ? res.pollVotes : {},
    };
  } catch {
    return { likes: [], saves: [], pollVotes: {} };
  }
}

export async function fetchServerComments(postId: string): Promise<CommentItem[]> {
  const res = await serverDbFetch<{ comments?: Record<string, any>[] }>(
    `/api/posts/${encodeURIComponent(postId)}/comments`
  );
  return (res.comments || []).map((c) => ({
    id: String(c.id),
    authorId: String(c.author_id || ''),
    authorName: String(c.author_name || 'Member'),
    authorHandle: String(c.author_handle || 'orbit'),
    authorInitials: String(c.author_initials || 'OM'),
    text: String(c.text || ''),
    timeAgo: formatRelativeTime(c.created_at),
    likes: 0,
  }));
}

export async function createPost(
  arg1: DbProfile | CreatePostInput,
  arg2?: DbProfile | CreatePostInput
): Promise<string> {
  const currentProfile = ('uid' in arg1 ? arg1 : arg2) as DbProfile;
  const input = ('kind' in arg1 ? arg1 : arg2) as CreatePostInput;

  const prevSpamEntry = recentSubmissions.get('create_post');
  assertNotSpam('create_post', input.caption);

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const authorUid = sessionData.session?.user?.id || currentProfile.uid;
    const { hashtags, mentions } = extractHashtagsAndMentions(
      `${input.caption} ${input.questionPrompt || ''}`
    );

    const payload: Record<string, unknown> = {
      author_id: authorUid,
      author_name: currentProfile.displayName || 'Orbit Member',
      author_handle: currentProfile.username || sanitizeUsername(currentProfile.displayName || 'orbit', authorUid),
      author_initials: currentProfile.initials || 'ZO',
      author_avatar_url: currentProfile.avatarUrl || null,
      verified_role: currentProfile.interests?.[0] || null,
      kind: input.kind,
      topic: input.topic,
      caption: input.caption.trim(),
      hashtags,
      mentions,
      image_url: input.imageUrl || null,
      image_aspect: input.imageAspect || '4:3',
      video_url: input.videoUrl || null,
      video_duration: input.videoDuration || null,
      video_poster_url: input.videoPosterUrl || null,
      video_visual_mode: input.videoVisualMode || null,
      is_reel: Boolean(input.isReel),
      poll_question: input.pollQuestion || null,
      poll_options: input.pollOptions
        ? input.pollOptions.map((opt, i) => ({
            id: `opt_${i}`,
            label: opt,
            text: opt,
            votes: 0,
          }))
        : null,
      question_prompt: input.questionPrompt || null,
      lesson: input.lesson || null,
      likes_count: 0,
      comments_count: 0,
      saves_count: 0,
      shares_count: 0,
      views_count: 0,
      is_pinned: false,
    };

    const fullPayload = { ...payload };
    let ensuredProfile = false;
    let skipSelectAfterInsert = false;

    for (let attempt = 0; attempt < 16; attempt += 1) {
      const insertQuery = skipSelectAfterInsert
        ? supabase.from('posts').insert([payload])
        : supabase.from('posts').insert([payload]).select('id').maybeSingle();

      const { data, error } = await insertQuery;
      if (!error) {
        const createdId =
          (data && typeof data === 'object' && 'id' in data && data.id ? String(data.id) : '') ||
          (payload.id ? String(payload.id) : `post_${Date.now()}`);
        return createdId;
      }

      if (isSupabasePermissionOrTableError(error)) {
        const saved = await serverDbFetch<{ id?: string }>('/api/posts', {
          method: 'POST',
          body: JSON.stringify(fullPayload),
        });
        if (!saved?.id) {
          throw new Error('Server post store did not return a post ID.');
        }
        return saved.id;
      }

      const code = typeof (error as any).code === 'string' ? (error as any).code : '';
      const msg = extractErrorMessage(error, 'Failed to publish post.');

      // 1. Missing column in Supabase schema cache (PGRST204 or 42703)
      const missingColMatch =
        msg.match(/Could not find the '([^']+)' column/i) ||
        msg.match(/column "([^"]+)" of relation "posts" does not exist/i) ||
        msg.match(/column '([^']+)' does not exist/i);
      if ((code === 'PGRST204' || code === '42703' || missingColMatch) && missingColMatch?.[1]) {
        const badCol = missingColMatch[1];
        if (badCol in payload) {
          delete payload[badCol];
          continue;
        }
      }

      // 2. posts.id has no default value (NOT NULL violation on id)
      if (
        !payload.id &&
        (code === '23502' || /null value in column "id"/i.test(msg))
      ) {
        payload.id =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `post_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        continue;
      }

      // 3. Foreign key to profiles(uid) missing -> upsert profile first
      if (
        !ensuredProfile &&
        (code === '23503' || /foreign key constraint/i.test(msg))
      ) {
        ensuredProfile = true;
        await supabase.from('profiles').upsert(
          [
            {
              uid: authorUid,
              username: payload.author_handle,
              display_name: payload.author_name,
              initials: payload.author_initials,
              bio: currentProfile.bio || 'Exploring ideas and circles on ZYNQ.',
              avatar_url: currentProfile.avatarUrl || '',
              interests: currentProfile.interests || ['Technology'],
            },
          ],
          { onConflict: 'uid' }
        );
        continue;
      }

      // 4. SELECT after INSERT blocked (PGRST116 or read-back RLS) -> retry insert without .select()
      if (!skipSelectAfterInsert && (code === 'PGRST116' || /coerce the result/i.test(msg))) {
        skipSelectAfterInsert = true;
        continue;
      }

      throw new Error(msg);
    }

    throw new Error('Failed to publish post after retrying schema compatibility.');
  } catch (err) {
    // Allow immediate retry when a publish attempt fails
    if (prevSpamEntry) {
      recentSubmissions.set('create_post', prevSpamEntry);
    } else {
      recentSubmissions.delete('create_post');
    }
    throw err instanceof Error ? err : new Error(extractErrorMessage(err, 'Failed to publish post.'));
  }
}

export async function deleteOwnPost(
  postId: string,
  _topic?: TopicName,
  _currentPostsCount?: number
): Promise<void> {
  if (postId.startsWith('srv_')) {
    await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
    return;
  }
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) {
    if (isSupabasePermissionOrTableError(error)) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
      return;
    }
    throw new Error(extractErrorMessage(error, 'Failed to delete post.'));
  }
}

export async function toggleLikePost(
  postOrId: FeedPost | string,
  currentProfileOrUid: DbProfile | string,
  currentlyLiked?: boolean
): Promise<void> {
  const postId = typeof postOrId === 'string' ? postOrId : postOrId.id;
  const uid = typeof currentProfileOrUid === 'string' ? currentProfileOrUid : currentProfileOrUid.uid;
  const isLiked = currentlyLiked !== undefined ? currentlyLiked : typeof postOrId === 'object' ? Boolean(postOrId.liked) : false;

  if (postId.startsWith('srv_')) {
    await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/like`, {
      method: 'POST',
      body: JSON.stringify({ liked: isLiked }),
    });
    return;
  }

  const likeId = `${uid}_${postId}`;

  if (isLiked) {
    const { error } = await supabase.from('likes').delete().eq('id', likeId);
    if (error) {
      if (isSupabasePermissionOrTableError(error)) {
        await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/like`, {
          method: 'POST',
          body: JSON.stringify({ liked: true }),
        });
        return;
      }
      throw new Error(extractErrorMessage(error, 'Failed to unlike post.'));
    }
    const { data } = await supabase.from('posts').select('likes_count').eq('id', postId).maybeSingle();
    if (data) {
      await supabase
        .from('posts')
        .update({ likes_count: Math.max(0, Number(data.likes_count || 1) - 1) })
        .eq('id', postId);
    }
  } else {
    const { error } = await supabase
      .from('likes')
      .upsert([{ id: likeId, post_id: postId, user_id: uid }], { onConflict: 'id' });
    if (error) {
      if (isSupabasePermissionOrTableError(error)) {
        await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/like`, {
          method: 'POST',
          body: JSON.stringify({ liked: false }),
        });
        return;
      }
      throw new Error(extractErrorMessage(error, 'Failed to like post.'));
    }
    const { data } = await supabase.from('posts').select('likes_count').eq('id', postId).maybeSingle();
    if (data) {
      await supabase
        .from('posts')
        .update({ likes_count: Number(data.likes_count || 0) + 1 })
        .eq('id', postId);
    }
  }
}

export async function toggleSavePost(
  postOrId: FeedPost | string,
  currentProfileOrUid: DbProfile | string,
  currentlySaved?: boolean
): Promise<void> {
  const postId = typeof postOrId === 'string' ? postOrId : postOrId.id;
  const uid = typeof currentProfileOrUid === 'string' ? currentProfileOrUid : currentProfileOrUid.uid;
  const isSaved = currentlySaved !== undefined ? currentlySaved : typeof postOrId === 'object' ? Boolean(postOrId.saved) : false;

  if (postId.startsWith('srv_')) {
    await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/save`, {
      method: 'POST',
      body: JSON.stringify({ saved: isSaved }),
    });
    return;
  }

  const saveId = `${uid}_${postId}`;

  if (isSaved) {
    const { error } = await supabase.from('saves').delete().eq('id', saveId);
    if (error) {
      if (isSupabasePermissionOrTableError(error)) {
        await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/save`, {
          method: 'POST',
          body: JSON.stringify({ saved: true }),
        });
        return;
      }
      throw new Error(extractErrorMessage(error, 'Failed to remove bookmark.'));
    }
    const { data } = await supabase.from('posts').select('saves_count').eq('id', postId).maybeSingle();
    if (data) {
      await supabase
        .from('posts')
        .update({ saves_count: Math.max(0, Number(data.saves_count || 1) - 1) })
        .eq('id', postId);
    }
  } else {
    const { error } = await supabase
      .from('saves')
      .upsert([{ id: saveId, post_id: postId, user_id: uid }], { onConflict: 'id' });
    if (error) {
      if (isSupabasePermissionOrTableError(error)) {
        await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/save`, {
          method: 'POST',
          body: JSON.stringify({ saved: false }),
        });
        return;
      }
      throw new Error(extractErrorMessage(error, 'Failed to save bookmark.'));
    }
    const { data } = await supabase.from('posts').select('saves_count').eq('id', postId).maybeSingle();
    if (data) {
      await supabase
        .from('posts')
        .update({ saves_count: Number(data.saves_count || 0) + 1 })
        .eq('id', postId);
    }
  }
}

export async function votePollOption(
  postOrId: FeedPost | string,
  currentProfileOrUidOrOption: DbProfile | string,
  optionIdArg?: string,
  previousOptionId?: string | null
): Promise<void> {
  const postId = typeof postOrId === 'string' ? postOrId : postOrId.id;
  let uid = '';
  let optionId = '';

  if (optionIdArg !== undefined) {
    uid = typeof currentProfileOrUidOrOption === 'string' ? currentProfileOrUidOrOption : currentProfileOrUidOrOption.uid;
    optionId = optionIdArg;
  } else {
    optionId = typeof currentProfileOrUidOrOption === 'string' ? currentProfileOrUidOrOption : '';
    uid = typeof postOrId === 'object' ? postOrId.author?.id || '' : '';
  }

  if (previousOptionId === optionId) return;

  if (postId.startsWith('srv_')) {
    await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionId, previousOptionId }),
    });
    return;
  }

  const voteId = `${uid}_${postId}`;
  const { error } = await supabase
    .from('poll_votes')
    .upsert([{ id: voteId, post_id: postId, user_id: uid, option_id: optionId }], { onConflict: 'id' });
  if (error) {
    if (isSupabasePermissionOrTableError(error)) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId, previousOptionId }),
      });
      return;
    }
    throw new Error(extractErrorMessage(error, 'Failed to submit poll vote.'));
  }

  const { data: postRow } = await supabase
    .from('posts')
    .select('poll_options')
    .eq('id', postId)
    .maybeSingle();

  const sourceOptions = Array.isArray(postRow?.poll_options)
    ? (postRow.poll_options as Array<Record<string, any>>)
    : typeof postOrId === 'object' && Array.isArray(postOrId.pollOptions)
    ? postOrId.pollOptions
    : null;

  if (sourceOptions) {
    const nextOptions = sourceOptions.map((opt) => {
      const rawOpt = opt as Record<string, any>;
      const id = String(rawOpt.id || '');
      const text = String(rawOpt.label ?? rawOpt.text ?? '');
      let votes = Number(rawOpt.votes ?? 0);
      if (previousOptionId && id === previousOptionId) {
        votes = Math.max(0, votes - 1);
      }
      if (id === optionId) {
        votes += 1;
      }
      return {
        id,
        label: text,
        text,
        votes,
      };
    });

    await supabase
      .from('posts')
      .update({ poll_options: nextOptions })
      .eq('id', postId);
  }
}

export async function addPostComment(
  post: FeedPost,
  arg2: DbProfile | string,
  arg3?: string | DbProfile
): Promise<void> {
  const profile = (typeof arg2 === 'object' ? arg2 : typeof arg3 === 'object' ? arg3 : null) as DbProfile | null;
  const text = typeof arg2 === 'string' ? arg2 : typeof arg3 === 'string' ? arg3 : '';

  assertNotSpam('comment', text);

  if (post.id.startsWith('srv_')) {
    await serverDbFetch(`/api/posts/${encodeURIComponent(post.id)}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        author_name: profile?.displayName || 'Member',
        author_handle: profile?.username || 'orbit',
        author_initials: profile?.initials || 'OM',
        author_avatar_url: profile?.avatarUrl || null,
        text: text.trim(),
      }),
    });
    return;
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const authorUid = sessionData.session?.user?.id || profile?.uid || '';

  const { error } = await supabase.from('comments').insert([{
    post_id: post.id,
    author_id: authorUid,
    author_name: profile?.displayName || 'Member',
    author_handle: profile?.username || 'orbit',
    author_initials: profile?.initials || 'OM',
    author_avatar_url: profile?.avatarUrl || null,
    text: text.trim(),
  }]);
  if (error) {
    if (isSupabasePermissionOrTableError(error)) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(post.id)}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          author_name: profile?.displayName || 'Member',
          author_handle: profile?.username || 'orbit',
          author_initials: profile?.initials || 'OM',
          author_avatar_url: profile?.avatarUrl || null,
          text: text.trim(),
        }),
      });
      return;
    }
    throw new Error(extractErrorMessage(error, 'Failed to post comment.'));
  }

  const { data: postRow } = await supabase
    .from('posts')
    .select('comments_count')
    .eq('id', post.id)
    .maybeSingle();
  const baseCount = postRow
    ? Number(postRow.comments_count || 0)
    : post.commentsCount || post.comments?.length || 0;
  await supabase
    .from('posts')
    .update({ comments_count: baseCount + 1 })
    .eq('id', post.id);
}

export async function incrementPostShare(postId: string): Promise<void> {
  try {
    if (postId.startsWith('srv_')) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/share`, { method: 'POST' }).catch(() => {});
      return;
    }
    const { data, error } = await supabase.from('posts').select('shares_count').eq('id', postId).maybeSingle();
    if (error && isSupabasePermissionOrTableError(error)) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/share`, { method: 'POST' }).catch(() => {});
      return;
    }
    if (data) {
      await supabase
        .from('posts')
        .update({ shares_count: Number(data.shares_count || 0) + 1 })
        .eq('id', postId);
    }
  } catch {}
}

export async function incrementReelView(reelId: string): Promise<void> {
  try {
    if (reelId.startsWith('srv_')) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(reelId)}/view`, { method: 'POST' }).catch(() => {});
      return;
    }
    const { data, error } = await supabase.from('posts').select('views_count').eq('id', reelId).maybeSingle();
    if (error && isSupabasePermissionOrTableError(error)) {
      await serverDbFetch(`/api/posts/${encodeURIComponent(reelId)}/view`, { method: 'POST' }).catch(() => {});
      return;
    }
    if (data) {
      await supabase
        .from('posts')
        .update({ views_count: Number(data.views_count || 0) + 1 })
        .eq('id', reelId);
    }
  } catch {}
}

export async function togglePinPost(
  postIdOrUid: string,
  currentPinnedIdOrPostId?: string,
  uidOrIsPinned?: string | boolean,
  currentPinnedId?: string
): Promise<void> {
  let uid = '';
  let postId = '';
  let isPinned = false;

  if (typeof uidOrIsPinned === 'boolean') {
    uid = postIdOrUid;
    postId = currentPinnedIdOrPostId || '';
    isPinned = uidOrIsPinned;
  } else {
    postId = postIdOrUid;
    uid = (typeof uidOrIsPinned === 'string' ? uidOrIsPinned : '') || '';
    isPinned = currentPinnedId === postId;
  }

  const newPinned = isPinned ? null : postId;

  if (postId.startsWith('srv_')) {
    await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/pin`, {
      method: 'POST',
      body: JSON.stringify({ isPinned }),
    });
    if (uid) {
      await supabase.from('profiles').update({ pinned_post_id: newPinned }).eq('uid', uid).then(() => {}, () => {});
    }
    return;
  }

  const { error: profileErr } = await supabase
    .from('profiles')
    .update({ pinned_post_id: newPinned })
    .eq('uid', uid);
  if (profileErr) {
    throw new Error(extractErrorMessage(profileErr, 'Failed to update pinned post.'));
  }
  await supabase.from('posts').update({ is_pinned: false }).eq('author_id', uid);
  if (newPinned) {
    const { error: pinErr } = await supabase
      .from('posts')
      .update({ is_pinned: true })
      .eq('id', newPinned);
    if (pinErr) {
      if (isSupabasePermissionOrTableError(pinErr)) {
        await serverDbFetch(`/api/posts/${encodeURIComponent(postId)}/pin`, {
          method: 'POST',
          body: JSON.stringify({ isPinned }),
        });
        return;
      }
      throw new Error(extractErrorMessage(pinErr, 'Failed to pin post.'));
    }
  }
}

export function getDeepLinkUrl(
  params?: string | { post?: string; reel?: string; profile?: string; ref?: string }
): string {
  if (!params) return window.location.origin;
  if (typeof params === 'string') return `${window.location.origin}?post=${params}`;
  if (params.ref) return `${window.location.origin}?ref=${params.ref}`;
  if (params.profile) return `${window.location.origin}?profile=${params.profile}`;
  if (params.reel) return `${window.location.origin}?reel=${params.reel}`;
  if (params.post) return `${window.location.origin}?post=${params.post}`;
  return window.location.origin;
}

export async function notifyMentionsInText(
  text: string,
  currentProfile: DbProfile,
  profilesByIdOrPostId?: Record<string, DbProfile> | string,
  postId?: string
): Promise<void> {
  try {
    const { mentions } = extractHashtagsAndMentions(text);
    const realPostId = typeof profilesByIdOrPostId === 'string' ? profilesByIdOrPostId : postId;
    for (const m of mentions) {
      const { data: targetProfile } = await supabase
        .from('profiles')
        .select('uid')
        .eq('username', m)
        .maybeSingle();
      if (targetProfile && targetProfile.uid !== currentProfile.uid) {
        await supabase.from('notifications').insert([{
          recipient_id: targetProfile.uid,
          actor_id: currentProfile.uid,
          actor_name: currentProfile.displayName,
          actor_handle: currentProfile.username,
          actor_initials: currentProfile.initials,
          type: 'mention',
          message: `@${currentProfile.username} mentioned you in a post.`,
          post_id: realPostId || null,
          read: false,
        }]);
      }
    }
  } catch {
    // Non-critical notification lookup must never fail publishing
  }
}

// ==========================================
// Follows & Connections
// ==========================================
export async function toggleFollowUser(
  currentProfile: DbProfile,
  target: Author | DbProfile,
  isFollowing: boolean
): Promise<void> {
  const targetId = 'id' in target ? target.id : target.uid;
  const targetFollowers = 'followers' in target ? target.followers : target.followersCount || 0;
  const followId = `${currentProfile.uid}_${targetId}`;
  if (isFollowing) {
    await supabase.from('follows').delete().eq('id', followId);
    await supabase.from('profiles').update({ following_count: Math.max(0, (currentProfile.followingCount || 0) - 1) }).eq('uid', currentProfile.uid);
    await supabase.from('profiles').update({ followers_count: Math.max(0, targetFollowers - 1) }).eq('uid', targetId);
  } else {
    await supabase.from('follows').insert([{ id: followId, follower_id: currentProfile.uid, target_id: targetId }]);
    await supabase.from('profiles').update({ following_count: (currentProfile.followingCount || 0) + 1 }).eq('uid', currentProfile.uid);
    await supabase.from('profiles').update({ followers_count: targetFollowers + 1 }).eq('uid', targetId);
  }
}

export async function toggleFollowTopic(
  uidOrProfile: string | DbProfile,
  topicName: TopicName,
  currentlyJoined?: boolean,
  currentCount = 0
): Promise<number> {
  const uid = typeof uidOrProfile === 'string' ? uidOrProfile : uidOrProfile.uid;
  const followId = `${uid}_${topicName}`;

  if (currentlyJoined) {
    await supabase.from('topic_follows').delete().eq('id', followId);
  } else {
    await supabase.from('topic_follows').upsert([{ id: followId, user_id: uid, topic_name: topicName }]);
  }

  const nextCount = currentlyJoined
    ? Math.max(0, currentCount - 1)
    : currentCount + 1;

  await supabase
    .from('topics')
    .update({
      followers_count: nextCount,
      updated_at: new Date().toISOString(),
    })
    .eq('name', topicName);

  return nextCount;
}

// ==========================================
// Messages & Notifications
// ==========================================
export async function startOrOpenConversation(currentUid: string, targetUid: string): Promise<string> {
  const convId = [currentUid, targetUid].sort().join('_');
  const { data } = await supabase.from('conversations').select('id').eq('id', convId).single();
  if (!data) {
    await supabase.from('conversations').insert([{
      id: convId,
      participant_ids: [currentUid, targetUid],
      participant_a: currentUid,
      participant_b: targetUid,
      last_message: 'Started conversation',
      unread_by_a: 0,
      unread_by_b: 0,
    }]);
  }
  return convId;
}

export async function sendChatMessage(
  convOrId: DbConversation | string,
  sender: DbProfile | string,
  recipientId: string,
  text: string
): Promise<void> {
  const convId = typeof convOrId === 'string' ? convOrId : convOrId.id;
  const senderId = typeof sender === 'string' ? sender : sender.uid;

  assertNotSpam('chat', text);
  await supabase.from('messages').insert([{
    conversation_id: convId,
    participant_ids: [senderId, recipientId],
    sender_id: senderId,
    recipient_id: recipientId,
    text: text.trim(),
  }]);
  await supabase.from('conversations').update({
    last_message: text.trim(),
    last_sender_id: senderId,
    updated_at: new Date().toISOString(),
  }).eq('id', convId);
}

export async function markConversationRead(
  convOrId: DbConversation | string,
  uidOrIsUserA: string | boolean
): Promise<void> {
  try {
    const convId = typeof convOrId === 'string' ? convOrId : convOrId.id;
    let isUserA = typeof uidOrIsUserA === 'boolean' ? uidOrIsUserA : true;
    if (typeof convOrId !== 'string' && typeof uidOrIsUserA === 'string') {
      isUserA = convOrId.participantA === uidOrIsUserA;
    }
    const patch = isUserA ? { unread_by_a: 0 } : { unread_by_b: 0 };
    await supabase.from('conversations').update(patch).eq('id', convId);
  } catch {}
}

export async function markNotificationRead(notifId: string): Promise<void> {
  try {
    await supabase.from('notifications').update({ read: true }).eq('id', notifId);
  } catch {}
}

export async function markAllNotificationsRead(uidOrIds: string | string[]): Promise<void> {
  try {
    if (Array.isArray(uidOrIds)) {
      if (uidOrIds.length > 0) {
        await supabase.from('notifications').update({ read: true }).in('id', uidOrIds);
      }
    } else {
      await supabase.from('notifications').update({ read: true }).eq('recipient_id', uidOrIds);
    }
  } catch {}
}

// ==========================================
// Learning & AI Orbit Assistant
// ==========================================
export async function saveLearningProgress(
  uid: string,
  progressOrXp: number | Partial<DbLearningProgress>,
  completedLessonId?: string,
  solvedQuizId?: string
): Promise<void> {
  if (typeof progressOrXp === 'object') {
    const payload = {
      user_id: uid,
      xp: progressOrXp.xp,
      next_level_xp: progressOrXp.nextLevelXp,
      level: progressOrXp.level,
      streak_days: progressOrXp.streakDays,
      last_daily_date: progressOrXp.lastDailyDate,
      completed_lesson_ids: progressOrXp.completedLessonIds || [],
      solved_quiz_ids: progressOrXp.solvedQuizIds || [],
      total_quizzes_attempted: progressOrXp.totalQuizzesAttempted,
      total_quizzes_correct: progressOrXp.totalQuizzesCorrect,
      updated_at: new Date().toISOString(),
    };
    await supabase.from('learning_progress').upsert([payload]);
    if (progressOrXp.xp !== undefined || progressOrXp.level !== undefined) {
      await supabase.from('profiles').update({
        xp: progressOrXp.xp,
        level: progressOrXp.level,
        streak_days: progressOrXp.streakDays,
      }).eq('uid', uid);
    }
    return;
  }

  const xpDelta = progressOrXp;
  const { data: current } = await supabase.from('learning_progress').select('*').eq('user_id', uid).maybeSingle();
  const newXp = (current?.xp || 120) + xpDelta;
  const newLevel = Math.floor(newXp / 300) + 1;
  const lessons = current?.completed_lesson_ids || [];
  if (completedLessonId && !lessons.includes(completedLessonId)) lessons.push(completedLessonId);
  const quizzes = current?.solved_quiz_ids || [];
  if (solvedQuizId && !quizzes.includes(solvedQuizId)) quizzes.push(solvedQuizId);

  await supabase.from('learning_progress').upsert([{
    user_id: uid,
    xp: newXp,
    level: newLevel,
    completed_lesson_ids: lessons,
    solved_quiz_ids: quizzes,
    updated_at: new Date().toISOString(),
  }]);

  await supabase.from('profiles').update({ xp: newXp, level: newLevel }).eq('uid', uid);
}

async function getAiAuthToken(forceRefresh = false): Promise<string> {
  if (forceRefresh) {
    const { data } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
    if (data?.session?.access_token) {
      savePersistentSession(
        data.session.user,
        data.session.access_token,
        data.session.refresh_token
      );
      return data.session.access_token;
    }
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (token) return token;

  const persistent = loadPersistentSession();
  if (persistent?.token && persistent?.refreshToken) {
    try {
      const { data } = await supabase.auth.setSession({
        access_token: persistent.token,
        refresh_token: persistent.refreshToken,
      });
      if (data?.session?.access_token) {
        savePersistentSession(
          data.session.user,
          data.session.access_token,
          data.session.refresh_token
        );
        return data.session.access_token;
      }
    } catch {}
  }

  const { data: refreshedData } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
  if (refreshedData?.session?.access_token) {
    savePersistentSession(
      refreshedData.session.user,
      refreshedData.session.access_token,
      refreshedData.session.refresh_token
    );
    return refreshedData.session.access_token;
  }

  const fallbackToken = persistent?.token;
  if (!fallbackToken) {
    throw new Error('Please sign in to use Orbit AI.');
  }
  return fallbackToken;
}

function createLinkedAbortController(
  externalSignal?: AbortSignal,
  timeoutMs = 26_000
): { controller: AbortController; didTimeout: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  return {
    controller,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

export async function askOrbitAi(
  arg1:
    | string
    | {
        mode: AiActionMode;
        topic: string;
        prompt: string;
        contextText?: string;
        history?: { role: string; text: string }[];
        speed?: 'fast' | 'deep';
        signal?: AbortSignal;
      },
  modeArg?: AiActionMode,
  topicArg?: string
): Promise<{ text: string; quiz?: AiQuizData }> {
  const mode = typeof arg1 === 'object' ? arg1.mode : modeArg || 'explain';
  const topic = typeof arg1 === 'object' ? arg1.topic : topicArg || 'Technology';
  const prompt = typeof arg1 === 'object' ? arg1.prompt : arg1;
  const contextText = typeof arg1 === 'object' ? arg1.contextText : undefined;
  const history = typeof arg1 === 'object' ? arg1.history : undefined;
  const speed = typeof arg1 === 'object' ? arg1.speed || 'fast' : 'fast';
  const externalSignal = typeof arg1 === 'object' ? arg1.signal : undefined;

  const { controller, didTimeout, cleanup } = createLinkedAbortController(
    externalSignal,
    speed === 'deep' ? 70_000 : 48_000
  );

  const executeFetch = async (token: string) =>
    fetch('/api/ai/assist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ mode, topic, prompt, contextText, history, speed }),
      signal: controller.signal,
    });

  try {
    let res: Response;
    try {
      let token = await getAiAuthToken(false);
      res = await executeFetch(token);
      if (res.status === 401) {
        token = await getAiAuthToken(true);
        res = await executeFetch(token);
      }
    } catch (err) {
      if (didTimeout()) {
        throw new Error('Orbit AI took too long to respond. Please try again.');
      }
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      const msg = err instanceof Error ? err.message : 'Network error';
      if (msg.includes('Please sign in')) throw err;
      throw new Error(`Could not reach Orbit AI service (${msg}).`);
    }

    const rawText = await res.text().catch(() => '');
    let parsedBody: { text?: string; quiz?: AiQuizData; error?: string; message?: string } = {};
    if (rawText) {
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        // Non-JSON error response
      }
    }

    if (res.status === 401) {
      throw new Error('Your session expired. Please sign out and sign back in to use Orbit AI.');
    }

    if (res.status === 405) {
      throw new Error(
        'Orbit AI endpoint returned 405 (Method Not Allowed). This site is deployed as a static host without the server API running. On Render, deploy as a Node Web Service (npm start) instead of a Static Site and set GEMINI_API_KEY; on Netlify, deploy the full repo with Netlify Functions and GEMINI_API_KEY.'
      );
    }

    if (!res.ok) {
      throw new Error(
        parsedBody.error ||
          parsedBody.message ||
          `Orbit AI request failed (${res.status}).`
      );
    }

    if (!parsedBody.text && !parsedBody.quiz) {
      throw new Error('Orbit AI returned an empty response. Please try again.');
    }

    return {
      text: parsedBody.text || '',
      quiz: parsedBody.quiz,
    };
  } finally {
    cleanup();
  }
}

export async function askOrbitAiStream(opts: {
  mode: AiActionMode;
  topic: string;
  prompt: string;
  contextText?: string;
  history?: { role: string; text: string }[];
  speed?: 'fast' | 'deep';
  signal?: AbortSignal;
  onDelta?: (partialText: string) => void;
}): Promise<{ text: string; quiz?: AiQuizData }> {
  const speed = opts.speed || 'fast';
  if (opts.mode === 'quiz') {
    return askOrbitAi({ ...opts, speed });
  }

  const { controller, didTimeout, cleanup } = createLinkedAbortController(
    opts.signal,
    speed === 'deep' ? 70_000 : 48_000
  );

  const executeFetch = async (token: string) =>
    fetch('/api/ai/assist/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        mode: opts.mode,
        topic: opts.topic,
        prompt: opts.prompt,
        contextText: opts.contextText,
        history: opts.history,
        speed,
      }),
      signal: controller.signal,
    });

  try {
    let res: Response;
    try {
      let token = await getAiAuthToken(false);
      res = await executeFetch(token);
      if (res.status === 401) {
        token = await getAiAuthToken(true);
        res = await executeFetch(token);
      }
    } catch (err) {
      if (didTimeout()) {
        throw new Error('Orbit AI took too long to respond. Please try again.');
      }
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      const msg = err instanceof Error ? err.message : 'Network error';
      if (msg.includes('Please sign in')) throw err;
      throw new Error(`Could not reach Orbit AI service (${msg}).`);
    }

    if (res.status === 401) {
      throw new Error('Your session expired. Please sign out and sign back in to use Orbit AI.');
    }

    if (res.status === 405) {
      throw new Error(
        'Orbit AI endpoint returned 405 (Method Not Allowed). This site is deployed as a static host without the server API running. On Render, deploy as a Node Web Service (npm start) instead of a Static Site and set GEMINI_API_KEY; on Netlify, deploy the full repo with Netlify Functions and GEMINI_API_KEY.'
      );
    }

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('text/event-stream') || !res.body) {
      const rawText = await res.text().catch(() => '');
      let errMsg = `Orbit AI request failed (${res.status}).`;
      if (rawText) {
        try {
          const parsed = JSON.parse(rawText) as { error?: string; message?: string; text?: string; quiz?: AiQuizData };
          if (res.ok && (parsed.text || parsed.quiz)) {
            return { text: parsed.text || '', quiz: parsed.quiz };
          }
          errMsg = parsed.error || parsed.message || errMsg;
        } catch {
          // ignore parse error
        }
      }
      throw new Error(errMsg);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let finalResult: { text: string; quiz?: AiQuizData } | null = null;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith('data:')) continue;
          const jsonStr = trimmedLine.slice(5).trim();
          if (!jsonStr) continue;

          let evt: { delta?: string; done?: boolean; text?: string; quiz?: AiQuizData; error?: string };
          try {
            evt = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (evt.error) {
            throw new Error(evt.error);
          }
          if (evt.delta) {
            accumulated += evt.delta;
            opts.onDelta?.(accumulated);
          }
          if (evt.done) {
            finalResult = {
              text: (evt.text || accumulated).trim(),
              quiz: evt.quiz,
            };
          }
        }
      }
    } catch (err) {
      if (didTimeout()) {
        if (accumulated.trim().length > 0) {
          return { text: accumulated.trim() };
        }
        throw new Error('Orbit AI took too long to respond. Please try again.');
      }
      throw err;
    } finally {
      reader.releaseLock();
    }

    if (finalResult && (finalResult.text || finalResult.quiz)) {
      return finalResult;
    }

    const trimmedAcc = accumulated.trim();
    if (!trimmedAcc) {
      return askOrbitAi({ ...opts, speed });
    }
    return { text: trimmedAcc };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const msg = err instanceof Error ? err.message : '';
    const isAuthOrQuotaError =
      msg.includes('Please sign in') ||
      msg.includes('session expired') ||
      msg.includes('Invalid or expired session') ||
      msg.includes('Authentication required') ||
      msg.includes('Too many Orbit AI requests') ||
      msg.includes('GEMINI_API_KEY') ||
      msg.includes('405') ||
      msg.includes('Method Not Allowed') ||
      msg.includes('401') ||
      msg.includes('429');
    if (!didTimeout() && !isAuthOrQuotaError && !opts.signal?.aborted) {
      return askOrbitAi({ ...opts, speed });
    }
    throw err;
  } finally {
    cleanup();
  }
}

export async function saveAiChatMessage(
  arg1:
    | string
    | {
        userId: string;
        role: 'user' | 'assistant';
        mode: AiActionMode;
        topic: string;
        text: string;
        contextLabel?: string;
        quizData?: AiQuizData;
      },
  roleArg?: 'user' | 'assistant',
  modeArg?: AiActionMode,
  topicArg?: string,
  textArg?: string,
  contextLabelArg?: string,
  quizDataArg?: AiQuizData
): Promise<DbAiChatMessage> {
  const payload =
    typeof arg1 === 'object'
      ? {
          user_id: arg1.userId,
          role: arg1.role,
          mode: arg1.mode,
          topic: arg1.topic,
          text: arg1.text,
          context_label: arg1.contextLabel || null,
          quiz_data: arg1.quizData || null,
        }
      : {
          user_id: arg1,
          role: roleArg || 'user',
          mode: modeArg || 'explain',
          topic: topicArg || 'Technology',
          text: textArg || '',
          context_label: contextLabelArg || null,
          quiz_data: quizDataArg || null,
        };

  let data: Record<string, any> | null = null;
  try {
    const res = await Promise.race([
      supabase
        .from('ai_chats')
        .insert([payload])
        .select('*')
        .maybeSingle(),
      new Promise<{ data: null }>((resolve) =>
        setTimeout(() => resolve({ data: null }), 5000)
      ),
    ]);
    data = (res as { data: Record<string, any> | null }).data;
  } catch {
    data = null;
  }

  return {
    id: data?.id ? String(data.id) : `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: String(data?.user_id || payload.user_id),
    role: (data?.role || payload.role) as 'user' | 'assistant',
    mode: (data?.mode || payload.mode) as AiActionMode,
    topic: String(data?.topic || payload.topic),
    text: String(data?.text || payload.text),
    contextLabel: data?.context_label || payload.context_label || undefined,
    quizData: (data?.quiz_data || payload.quiz_data || undefined) as AiQuizData | undefined,
    createdAt: String(data?.created_at || new Date().toISOString()),
  };
}

export async function clearAiChatHistory(idsOrUid: string[] | string): Promise<void> {
  if (Array.isArray(idsOrUid)) {
    const persistentIds = idsOrUid.filter((id) => !id.startsWith('local-'));
    if (persistentIds.length > 0) {
      await supabase.from('ai_chats').delete().in('id', persistentIds);
    }
  } else {
    await supabase.from('ai_chats').delete().eq('user_id', idsOrUid);
  }
}

// ==========================================
// Drafts, Reports, Blocks & Monetization
// ==========================================
export async function savePostDraft(
  arg1: string | Partial<DbPostDraft>,
  arg2?: Partial<DbPostDraft>
): Promise<string> {
  const uid = typeof arg1 === 'string' ? arg1 : arg1.authorId || '';
  const input = typeof arg1 === 'string' ? (arg2 || {}) : arg1;

  if (input.id) {
    await supabase.from('drafts').update({
      caption: input.caption,
      topic: input.topic,
      updated_at: new Date().toISOString(),
    }).eq('id', input.id);
    return input.id;
  } else {
    const { data, error } = await supabase.from('drafts').insert([{
      author_id: uid,
      kind: input.kind || 'post',
      topic: input.topic || 'Mathematics',
      caption: input.caption || '',
    }]).select().single();
    if (error) throw error;
    return data.id;
  }
}

export async function deletePostDraft(draftId: string): Promise<void> {
  await supabase.from('drafts').delete().eq('id', draftId);
}

export async function uploadReelVideo(file: File, uid: string): Promise<{ url: string; storageProvider: string }> {
  return uploadReelMedia(file, uid);
}

export async function submitModerationReport(
  input: {
    reporterId?: string;
    targetType: ReportTargetType;
    targetId: string;
    targetAuthorId?: string;
    reason: ReportReason;
    details: string;
  },
  reporterIdArg?: string
): Promise<void> {
  const repId = input.reporterId || reporterIdArg || '';
  await supabase.from('reports').insert([{
    reporter_id: repId,
    target_type: input.targetType,
    target_id: input.targetId,
    target_author_id: input.targetAuthorId || null,
    reason: input.reason,
    details: input.details,
    status: 'open',
  }]);
}

export async function blockUser(uid: string, targetUid: string): Promise<void> {
  const blockId = `${uid}_${targetUid}`;
  await supabase.from('blocks').upsert([{ id: blockId, user_id: uid, target_id: targetUid }]);
}

export async function unblockUser(uid: string, targetUid: string): Promise<void> {
  const blockId = `${uid}_${targetUid}`;
  await supabase.from('blocks').delete().eq('id', blockId);
}

export async function toggleMuteTopic(
  uid: string,
  topicName: TopicName,
  currentlyMuted?: boolean
): Promise<void> {
  const muteId = `${uid}_${topicName}`;
  if (currentlyMuted) {
    await supabase.from('muted_topics').delete().eq('id', muteId);
  } else {
    await supabase.from('muted_topics').upsert([{ id: muteId, user_id: uid, topic_name: topicName }]);
  }
}

export async function updateSafetyPreferences(
  uid: string,
  arg2: boolean | { safeContentMode?: boolean; ageBracket?: AgeBracket },
  arg3?: AgeBracket
): Promise<void> {
  const patch: Record<string, any> = {};
  if (typeof arg2 === 'object') {
    if (arg2.safeContentMode !== undefined) patch.safe_content_mode = arg2.safeContentMode;
    if (arg2.ageBracket !== undefined) patch.age_bracket = arg2.ageBracket;
  } else {
    patch.safe_content_mode = arg2;
    if (arg3) patch.age_bracket = arg3;
  }
  await supabase.from('profiles').update(patch).eq('uid', uid);
}

export async function updateNotificationPrefs(uid: string, prefs: NotificationPrefs): Promise<void> {
  await supabase.from('profiles').update({ notification_prefs: prefs }).eq('uid', uid);
}

export async function trackAnalyticsEvent(uid: string, eventName: AnalyticsEventName, meta?: string): Promise<void> {
  try {
    await supabase.from('analytics_events').insert([{ user_id: uid, event_name: eventName, meta: meta || null }]);
  } catch {
    // Non-critical telemetry
  }
}

export function buildTelecelWhatsAppUrl(
  arg1:
    | {
        username: string;
        planName?: string;
        amountGhs?: number;
        transactionRef: string;
      }
    | PremiumPlanId,
  telecelNumber?: string,
  accountName?: string,
  transactionRef?: string
): string {
  if (typeof arg1 === 'object') {
    const text = encodeURIComponent(`Hello Isaac Nhyira Essuman, I have paid GHS ${arg1.amountGhs || 25} for ZYNQ Premium (${arg1.planName || 'Orbit Premium'}). Username: @${arg1.username}, Ref: ${arg1.transactionRef}. Please activate my account.`);
    return `https://wa.me/233204704510?text=${text}`;
  }

  const planSpec = PREMIUM_PLANS.find((p) => p.id === arg1) || PREMIUM_PLANS[0];
  const text = encodeURIComponent(`Hello Isaac Nhyira Essuman, I have paid GHS ${planSpec.priceGhs} for ZYNQ Premium (${planSpec.name}). Telecel Number: ${telecelNumber || ''}, Account Name: ${accountName || ''}, Ref: ${transactionRef || ''}. Please activate my account.`);
  return `https://wa.me/233204704510?text=${text}`;
}

export async function submitTelecelPremiumRequest(
  arg1: {
    plan?: PremiumPlanId;
    planId?: PremiumPlanId;
    telecelNumber?: string;
    accountName?: string;
    transactionRef: string;
    user?: any;
    profile?: DbProfile;
  },
  profileArg?: DbProfile
): Promise<void> {
  const profile = arg1.profile || profileArg;
  const planId = arg1.planId || arg1.plan || 'monthly';
  const planSpec = PREMIUM_PLANS.find((p) => p.id === planId) || PREMIUM_PLANS[0];

  await supabase.from('premium_requests').insert([{
    user_id: profile?.uid || arg1.user?.id || '',
    username: profile?.username || 'orbit',
    user_email: `${profile?.username || 'orbit'}@zynq.orbit`,
    plan: planId,
    amount_ghs: planSpec.priceGhs,
    payment_method: 'telecel_cash',
    telecel_number: arg1.telecelNumber || TELECEL_CASH_DETAILS.telecelNumber,
    account_name: arg1.accountName || TELECEL_CASH_DETAILS.accountName,
    transaction_ref: arg1.transactionRef,
    status: 'pending',
  }]);
}

export async function approvePremiumRequest(
  arg: DbPremiumRequest | { request: DbPremiumRequest; ownerProfile?: DbProfile }
): Promise<void> {
  const req = 'request' in arg ? arg.request : arg;
  const now = new Date();
  const exp = new Date();
  if (req.plan === 'monthly') exp.setMonth(exp.getMonth() + 1);
  else if (req.plan === 'quarterly') exp.setMonth(exp.getMonth() + 3);
  else exp.setFullYear(exp.getFullYear() + 1);

  await supabase.from('premium_requests').update({
    status: 'active',
    premium_started_at: now.toISOString(),
    premium_expires_at: exp.toISOString(),
  }).eq('id', req.id);

  await supabase.from('profiles').update({
    premium_status: 'active',
    premium_plan: req.plan,
    premium_started_at: now.toISOString(),
    premium_expires_at: exp.toISOString(),
  }).eq('uid', req.userId);
}

export async function rejectPremiumRequest(
  arg: DbPremiumRequest | { request: DbPremiumRequest; ownerProfile?: DbProfile; reason?: string },
  note?: string
): Promise<void> {
  const req = 'request' in arg ? arg.request : arg;
  const adminNote = ('reason' in arg ? arg.reason : note) || 'Payment verification failed.';

  await supabase.from('premium_requests').update({
    status: 'rejected',
    admin_note: adminNote,
  }).eq('id', req.id);
}

export async function setUserAccountStatus(uid: string, status: AccountStatus, reason?: string): Promise<void> {
  await supabase.from('profiles').update({
    account_status: status,
    suspension_reason: reason || null,
  }).eq('uid', uid);
}

export async function toggleFeaturedItem(
  arg1:
    | {
        itemType: 'topic' | 'lesson';
        itemKey: string;
        title: string;
        subtitle?: string;
        ownerUid?: string;
        existingDocId?: string;
      }
    | ('topic' | 'lesson'),
  itemKey?: string,
  title?: string,
  subtitle?: string,
  featuredBy?: string
): Promise<void> {
  if (typeof arg1 === 'object') {
    if (arg1.existingDocId) {
      await supabase.from('featured_items').delete().eq('id', arg1.existingDocId);
    } else {
      const itemId = `${arg1.itemType}_${arg1.itemKey}`;
      await supabase.from('featured_items').upsert([{
        id: itemId,
        item_type: arg1.itemType,
        item_key: arg1.itemKey,
        title: arg1.title,
        subtitle: arg1.subtitle || null,
        featured_by: arg1.ownerUid || 'Admin',
      }]);
    }
    return;
  }

  const itemId = `${arg1}_${itemKey}`;
  const { data } = await supabase.from('featured_items').select('id').eq('id', itemId).single();
  if (data) {
    await supabase.from('featured_items').delete().eq('id', itemId);
  } else {
    await supabase.from('featured_items').insert([{
      id: itemId,
      item_type: arg1,
      item_key: itemKey,
      title: title || itemKey,
      subtitle: subtitle || null,
      featured_by: featuredBy || 'Admin',
    }]);
  }
}

export async function updateReportStatus(reportId: string, status: 'reviewed' | 'dismissed'): Promise<void> {
  await supabase.from('reports').update({ status }).eq('id', reportId);
}

export async function downloadOwnerSourceZip(): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const res = await fetch('/api/owner/source-zip', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) throw new Error('Unauthorized or ZIP generation failed.');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'zynq-source-code.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function fetchOwnerZipLogs(): Promise<ZipAuditLogEntry[]> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const res = await fetch('/api/owner/zip-logs', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { logs?: ZipAuditLogEntry[] } | ZipAuditLogEntry[];
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.logs) ? data.logs : [];
}

export async function exportUserDataJson(uid: string, _username?: string): Promise<string> {
  const { data: profile } = await supabase.from('profiles').select('*').eq('uid', uid).maybeSingle();
  const [{ data: posts }, serverPosts] = await Promise.all([
    supabase.from('posts').select('*').eq('author_id', uid),
    fetchServerPosts({ authorId: uid, limit: 100 }),
  ]);
  const allPosts = [...(posts || []), ...serverPosts];
  return JSON.stringify({ profile, posts: allPosts, exportedAt: new Date().toISOString() }, null, 2);
}

export async function deleteUserAccountCompletely(uid: string): Promise<void> {
  await supabase.from('profiles').delete().eq('uid', uid);
  await supabase.auth.signOut();
}

export async function deleteOwnZynqAccount(uid: string): Promise<void> {
  return deleteUserAccountCompletely(uid);
}

// ==========================================
// Utilities & Helpers
// ==========================================
export function extractHashtagsAndMentions(text: string): {
  hashtags: string[];
  mentions: string[];
} {
  const hashtags = Array.from(
    new Set(
      (text.match(/#([a-zA-Z0-9_]{2,30})/g) || []).map((t) =>
        t.slice(1).slice(0, 40)
      )
    )
  ).slice(0, 8);
  const mentions = Array.from(
    new Set(
      (text.match(/@([a-z0-9_.]{2,30})/gi) || []).map((m) =>
        m.slice(1).toLowerCase().slice(0, 40)
      )
    )
  ).slice(0, 8);
  return { hashtags, mentions };
}

const recentSubmissions = new Map<string, { text: string; at: number; burstCount: number }>();

export function assertNotSpam(bucket: string, text: string): void {
  const normalized = text.trim().toLowerCase();
  const now = Date.now();
  const linkMatches = normalized.match(/https?:\/\//g) || [];
  if (linkMatches.length > 4) {
    throw new Error('Please reduce the number of external links before publishing.');
  }

  const prev = recentSubmissions.get(bucket);
  if (prev) {
    if (prev.text === normalized && now - prev.at < 8_000) {
      throw new Error('Duplicate message detected. Please wait a moment.');
    }
    if (now - prev.at < 2_500 && prev.burstCount >= 3) {
      throw new Error('You are posting too quickly. Take a short pause.');
    }
    recentSubmissions.set(bucket, {
      text: normalized,
      at: now,
      burstCount: now - prev.at < 10_000 ? prev.burstCount + 1 : 1,
    });
  } else {
    recentSubmissions.set(bucket, { text: normalized, at: now, burstCount: 1 });
  }
}

export function sanitizeUsername(raw: string, fallbackUid: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 30);
  if (cleaned.length >= 2) return cleaned;
  return `orbit_${fallbackUid.slice(0, 6).toLowerCase()}`;
}

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ZO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase().slice(0, 4);
}

export function formatRelativeTime(isoString?: string | null): string {
  if (!isoString) return 'Just now';
  const ms = new Date(isoString).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatClockTime(isoString?: string | null): string {
  if (!isoString) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
  }
  const d = new Date(isoString);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return `${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}`;
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isEffectivePremiumActive(profile?: DbProfile | null): boolean {
  if (!profile) return false;
  if (profile.premiumStatus !== 'active') return false;
  if (profile.premiumExpiresAt) {
    return new Date(profile.premiumExpiresAt).getTime() > Date.now();
  }
  return true;
}

export function profileToAuthor(
  profile: DbProfile,
  followingIds: Set<string>
): Author {
  const raw = profile as any;
  const effectivePremium: PremiumStatus =
    profile.premiumStatus === 'active' &&
    profile.premiumExpiresAt &&
    new Date(profile.premiumExpiresAt).getTime() <= Date.now()
      ? 'expired'
      : profile.premiumStatus ?? 'free';

  return {
    id: profile.uid,
    name: profile.displayName || raw.display_name || 'User',
    handle: profile.username || 'orbit',
    avatarUrl: profile.avatarUrl || raw.avatar_url || undefined,
    initials: profile.initials || 'ZO',
    bio: profile.bio || '',
    followers: profile.followersCount || raw.followers_count || 0,
    following: profile.followingCount || raw.following_count || 0,
    isFollowing: followingIds.has(profile.uid),
    verifiedRole: profile.interests?.[0],
    interests: profile.interests || [],
    studyTopics: profile.studyTopics || raw.study_topics || [],
    isOnline: profile.isOnline ?? raw.is_online ?? true,
    xp: profile.xp || 0,
    level: profile.level || 1,
    streakDays: profile.streakDays || raw.streak_days || 0,
    pinnedPostId: profile.pinnedPostId || raw.pinned_post_id,
    accountStatus: profile.accountStatus || raw.account_status || 'active',
    premiumStatus: effectivePremium,
    premiumPlan: profile.premiumPlan || raw.premium_plan,
    referralCode: profile.referralCode || raw.referral_code,
    referralsCount: profile.referralsCount || raw.referrals_count || 0,
  };
}

async function compressImageForUpload(
  file: File,
  maxDim = 1440
): Promise<{ blob: Blob; contentType: string; dataUrl: string }> {
  const readAsDataUrl = (b: Blob) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(new Error('Could not read image.'));
      r.readAsDataURL(b);
    });

  const skipCompressThreshold = maxDim <= 600 ? 80_000 : 300_000;
  if (file.type === 'image/gif' || (file.size <= skipCompressThreshold && file.type.startsWith('image/'))) {
    const dataUrl = await readAsDataUrl(file);
    return { blob: file, contentType: file.type || 'image/jpeg', dataUrl };
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Invalid image'));
        el.src = objectUrl;
      });
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || maxDim, img.naturalHeight || maxDim));
      const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85)
        );
        if (compressed && compressed.size > 0) {
          const dataUrl = await readAsDataUrl(compressed);
          return { blob: compressed, contentType: 'image/jpeg', dataUrl };
        }
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // Fallback to raw image
  }

  const dataUrl = await readAsDataUrl(file);
  return { blob: file, contentType: file.type || 'image/jpeg', dataUrl };
}

const resolvedMediaCache = new Map<string, string>();

async function saveMediaToSupabaseTable(
  uid: string,
  dataUrl: string
): Promise<string | null> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const ownerUid = sessionData.session?.user?.id || uid;
    const payload: Record<string, unknown> = {
      owner_id: ownerUid,
      data_url: dataUrl,
    };

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const { data: mediaDoc, error } = await supabase
        .from('media')
        .insert([payload])
        .select('id')
        .maybeSingle();

      if (!error) {
        const id = mediaDoc?.id ? String(mediaDoc.id) : payload.id ? String(payload.id) : '';
        if (id) {
          const mediaRef = `media://${id}`;
          resolvedMediaCache.set(mediaRef, dataUrl);
          return mediaRef;
        }
        return null;
      }

      const code = typeof (error as any).code === 'string' ? (error as any).code : '';
      const msg = extractErrorMessage(error, '');
      if (!payload.id && (code === '23502' || /null value in column "id"/i.test(msg))) {
        payload.id =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `media_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        continue;
      }
      break;
    }
  } catch {
    // Ignore missing/restricted media table
  }
  return null;
}

export async function uploadImageAsset(
  file: File,
  uid: string,
  folder: 'avatars' | 'posts'
): Promise<string> {
  const maxDim = folder === 'avatars' ? 512 : 1440;
  const { blob, contentType, dataUrl } = await compressImageForUpload(file, maxDim);
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : contentType === 'image/gif' ? 'gif' : 'jpg';
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `zynq_${folder}/${uid}/${safeName}`;

  for (const bucket of ['zynq_storage', 'media']) {
    try {
      const { error } = await supabase.storage.from(bucket).upload(path, blob, {
        contentType,
        upsert: true,
      });
      if (!error) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        if (data?.publicUrl) {
          // Verify publicUrl is actually readable in the browser (private buckets fail public GET)
          const probe = await fetch(data.publicUrl, { method: 'HEAD' }).catch(() => null);
          if (probe && probe.ok) {
            return data.publicUrl;
          }
        }
      }
    } catch {
      // Try next storage bucket
    }
  }

  // Persist durably in Supabase `media` table when compressed payload fits safely
  if (blob.size <= 4_000_000) {
    const mediaRef = await saveMediaToSupabaseTable(uid, dataUrl);
    if (mediaRef) return mediaRef;
  }

  // Persist durably in server SQLite media_blobs (survives Supabase table restrictions)
  try {
    const token = await getAiAuthToken(false).catch(() => null);
    if (token) {
      const dbRes = await fetch('/api/media/db', {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
          Authorization: `Bearer ${token}`,
        },
        body: blob,
      });
      if (dbRes.ok) {
        const uploaded = (await dbRes.json()) as { url?: string };
        if (uploaded.url) return uploaded.url;
      }

      const uploadRes = await fetch('/api/media/upload', {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
          Authorization: `Bearer ${token}`,
        },
        body: blob,
      });
      if (uploadRes.ok) {
        const uploaded = (await uploadRes.json()) as { url?: string };
        if (uploaded.url) return uploaded.url;
      }
    }
  } catch {
    // Fall through to inline dataUrl
  }

  return dataUrl;
}

export async function uploadReelMedia(
  file: File,
  uid: string
): Promise<{ url: string; storageProvider: string }> {
  const contentType = file.type || 'video/mp4';
  const ext = contentType.includes('webm') ? 'webm' : contentType.includes('quicktime') ? 'mov' : 'mp4';
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = `zynq_reels/${uid}/${safeName}`;

  for (const bucket of ['zynq_storage', 'reels']) {
    try {
      const { error } = await supabase.storage.from(bucket).upload(path, file, {
        contentType,
        upsert: true,
      });
      if (!error) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        if (data?.publicUrl) {
          return { url: data.publicUrl, storageProvider: 'supabase-storage' };
        }
      }
    } catch {
      // Try next storage option
    }
  }

  const readFileAsDataUrl = () =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read video file.'));
      reader.readAsDataURL(file);
    });

  // Persist smaller clips (<= 3.5MB) durably in Supabase `media` table
  if (file.size <= 3_500_000) {
    try {
      const dataUrl = await readFileAsDataUrl();
      const mediaRef = await saveMediaToSupabaseTable(uid, dataUrl);
      if (mediaRef) {
        return { url: mediaRef, storageProvider: 'supabase-db' };
      }
    } catch {
      // Fall through to server upload
    }
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (token) {
      // Persist durably in server SQLite media_blobs (supports streaming HTTP Range)
      if (file.size <= 35_000_000) {
        const dbRes = await fetch('/api/media/db', {
          method: 'POST',
          headers: {
            'Content-Type': contentType,
            Authorization: `Bearer ${token}`,
          },
          body: file,
        });
        if (dbRes.ok) {
          const uploaded = (await dbRes.json()) as { url?: string; storageProvider?: string };
          if (uploaded.url) {
            return {
              url: uploaded.url,
              storageProvider: uploaded.storageProvider || 'server-db',
            };
          }
        }
      }

      const res = await fetch('/api/reels/upload', {
        method: 'POST',
        headers: {
          'Content-Type': contentType,
          Authorization: `Bearer ${token}`,
        },
        body: file,
      });
      if (res.ok) {
        const uploaded = (await res.json()) as { url?: string; storageProvider?: string };
        if (uploaded.url) {
          return {
            url: uploaded.url,
            storageProvider: uploaded.storageProvider || 'server-storage',
          };
        }
      } else {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        if (file.size > 1_500_000) {
          throw new Error(errBody.error || `Reel video upload failed (${res.status}).`);
        }
      }
    }
  } catch (err) {
    if (file.size > 1_500_000) {
      throw err instanceof Error ? err : new Error('Reel video upload failed.');
    }
  }

  if (file.size > 1_500_000) {
    throw new Error('Reel video is too large to embed directly. Check storage connection or try a smaller clip (under 35MB).');
  }

  const dataUrl = await readFileAsDataUrl();
  return { url: dataUrl, storageProvider: 'data-url-fallback' };
}

export async function resolveMediaUrl(url?: string): Promise<string | undefined> {
  if (!url) return undefined;
  if (!url.startsWith('media://')) return url;
  const cached = resolvedMediaCache.get(url);
  if (cached) return cached;
  const mediaId = url.slice('media://'.length);
  const { data } = await supabase
    .from('media')
    .select('data_url')
    .eq('id', mediaId)
    .maybeSingle();
  if (data?.data_url) {
    resolvedMediaCache.set(url, data.data_url);
    return data.data_url;
  }
  return undefined;
}

export async function generateVideoThumbnailAndDuration(
  videoFile: File
): Promise<{ thumbnailFile: File | null; durationLabel: string }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(videoFile);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (thumbnailFile: File | null, durationLabel: string) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      resolve({ thumbnailFile, durationLabel });
    };

    const timer = window.setTimeout(() => finish(null, '0:30'), 4500);

    video.onloadedmetadata = () => {
      const secs = Number.isFinite(video.duration) ? Math.max(1, Math.round(video.duration)) : 30;
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      const durationLabel = `${mins}:${String(rem).padStart(2, '0')}`;
      video.currentTime = Math.min(0.6, Math.max(0.1, secs * 0.15));

      video.onseeked = () => {
        window.clearTimeout(timer);
        try {
          const maxW = 540;
          const scale = Math.min(1, maxW / Math.max(1, video.videoWidth || maxW));
          const w = Math.max(180, Math.round((video.videoWidth || 360) * scale));
          const h = Math.max(240, Math.round((video.videoHeight || 640) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish(null, durationLabel);
            return;
          }
          ctx.drawImage(video, 0, 0, w, h);
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                finish(null, durationLabel);
                return;
              }
              const thumbFile = new File([blob], 'reel_thumb.jpg', {
                type: 'image/jpeg',
              });
              finish(thumbFile, durationLabel);
            },
            'image/jpeg',
            0.78
          );
        } catch {
          finish(null, durationLabel);
        }
      };
    };
    video.src = objectUrl;
  });
}

export async function sendPhoneOtp(phone: string): Promise<string> {
  const token = await getAiAuthToken(false);
  const res = await fetch('/api/phone/send-otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ phone }),
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error((errJson as any).error || 'Failed to send SMS verification code.');
  }
  const data = (await res.json()) as { testCode?: string };
  return data.testCode || '';
}

export async function verifyPhoneOtp(phone: string, code: string): Promise<void> {
  const token = await getAiAuthToken(false);
  const res = await fetch('/api/phone/verify-otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ phone, code }),
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error((errJson as any).error || 'Invalid or expired verification code.');
  }
}
