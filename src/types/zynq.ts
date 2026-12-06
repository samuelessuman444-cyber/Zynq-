export type TopicName =
  | 'Mathematics'
  | 'Football'
  | 'Music'
  | 'Technology'
  | 'Fashion'
  | 'Comedy';

export type StudyCategory =
  | 'Programming'
  | 'Science'
  | 'Core & STEM'
  | 'Business & Humanities'
  | 'Arts & Lifestyle';

export type StudyTopicName =
  | TopicName
  | 'Python'
  | 'JavaScript'
  | 'HTML'
  | 'CSS'
  | 'Java'
  | 'C++'
  | 'PHP'
  | 'SQL'
  | 'Biology'
  | 'Chemistry'
  | 'Physics'
  | 'Astronomy'
  | 'Environment'
  | 'General Science'
  | 'Business & Entrepreneurship'
  | 'Languages'
  | 'Design'
  | 'History'
  | 'Geography'
  | 'Health'
  | 'Exam Preparation'
  | 'Personal Development'
  | 'Arts & Creativity';

export type NavTab = 'pulse' | 'discover' | 'create' | 'learn' | 'you';

export type PostKind =
  | 'image'
  | 'video'
  | 'text'
  | 'poll'
  | 'question'
  | 'lesson';

export type AccountStatus = 'active' | 'suspended' | 'banned';
export type PremiumStatus = 'free' | 'pending' | 'active' | 'expired' | 'rejected';
export type PremiumPlanId = 'monthly' | 'quarterly' | 'annual';
export type AgeBracket = '13-15' | '16-17' | '18+';

export interface NotificationPrefs {
  likes: boolean;
  comments: boolean;
  mentions: boolean;
  follows: boolean;
  messages: boolean;
  dailyLearn: boolean;
  pushEnabled: boolean;
}

export interface Author {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  initials: string;
  bio: string;
  followers: number;
  following: number;
  isFollowing?: boolean;
  verifiedRole?: string;
  interests?: TopicName[];
  studyTopics?: StudyTopicName[];
  isOnline?: boolean;
  xp?: number;
  level?: number;
  streakDays?: number;
  pinnedPostId?: string;
  accountStatus?: AccountStatus;
  premiumStatus?: PremiumStatus;
  premiumPlan?: PremiumPlanId;
  referralCode?: string;
  referralsCount?: number;
}

export interface CommentItem {
  id: string;
  authorId?: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  text: string;
  timeAgo: string;
  likes: number;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface LessonSnippet {
  title: string;
  duration: string;
  takeaway: string;
  difficulty: 'Intro' | 'Intermediate' | 'Deep Dive';
  steps: string[];
}

export interface FeedPost {
  id: string;
  kind: PostKind;
  topic: TopicName;
  author: Author;
  timeAgo: string;
  createdAtMs?: number;
  caption: string;
  imageUrl?: string;
  imageAspect?: '4:3' | '3:4' | '16:9';
  videoUrl?: string;
  videoDuration?: string;
  videoPosterUrl?: string;
  videoVisualMode?: 'synth' | 'tactics' | 'sketch';
  isReel?: boolean;
  isPinned?: boolean;
  isFallbackSample?: boolean;
  hashtags?: string[];
  mentions?: string[];
  pollQuestion?: string;
  pollOptions?: PollOption[];
  votedOptionId?: string | null;
  questionPrompt?: string;
  lesson?: LessonSnippet;
  likes: number;
  liked?: boolean;
  commentsCount: number;
  comments: CommentItem[];
  shares: number;
  views?: number;
  saved?: boolean;
}

export interface TopicOrbit {
  name: TopicName;
  followers: string;
  followersCount: number;
  postsCount?: number;
  activeToday: string;
  summary: string;
  isJoined: boolean;
}

export interface StudyTopicMeta {
  name: StudyTopicName;
  category: StudyCategory;
  summary: string;
  levels: ('Intro' | 'Intermediate' | 'Deep Dive')[];
}

export interface LessonCourse {
  id: string;
  topic: StudyTopicName;
  category?: StudyCategory;
  title: string;
  subtitle: string;
  duration: string;
  progress: number;
  xpReward: number;
  level: 'Intro' | 'Intermediate' | 'Deep Dive';
  isPro?: boolean;
  sections: {
    heading: string;
    body: string;
    note?: string;
  }[];
}

export interface LearningPath {
  id: string;
  topic: StudyTopicName;
  category?: StudyCategory;
  title: string;
  description: string;
  lessonIds: string[];
  badgeName: string;
}

export interface QuizQuestion {
  id: string;
  topic: StudyTopicName;
  category?: StudyCategory;
  difficulty?: 'Intro' | 'Intermediate' | 'Deep Dive';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xpReward: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  time: string;
}

export interface ChatThread {
  id: string;
  contact: Author;
  online: boolean;
  unreadCount: number;
  lastTime: string;
  lastMessagePreview?: string;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'learn' | 'message' | 'mention' | 'premium';
  actorId?: string;
  actorName: string;
  actorHandle: string;
  actorInitials: string;
  message: string;
  timeAgo: string;
  unread: boolean;
  postId?: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  earnedDate: string;
  unlocked: boolean;
  progressLabel: string;
}

export type AiActionMode = 'explain' | 'summarize' | 'quiz' | 'idea' | 'chat';

export interface AiQuizData {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AiChatItem {
  id: string;
  role: 'user' | 'assistant';
  mode: AiActionMode;
  topic: string;
  text: string;
  contextLabel?: string;
  quizData?: AiQuizData;
  timeAgo: string;
}

export interface AiContextAttachment {
  label: string;
  topic: StudyTopicName;
  text: string;
  defaultMode?: AiActionMode;
}

export type ReportTargetType = 'post' | 'reel' | 'comment' | 'message' | 'user';
export type ReportReason =
  | 'Spam'
  | 'Harassment'
  | 'Misinformation'
  | 'Inappropriate'
  | 'Other';

export interface ReportDraftTarget {
  targetType: ReportTargetType;
  targetId: string;
  targetAuthorId?: string;
  previewLabel: string;
}

export type AnalyticsEventName =
  | 'signup'
  | 'post_created'
  | 'reel_uploaded'
  | 'lesson_completed'
  | 'ai_used'
  | 'premium_viewed'
  | 'premium_payment_started'
  | 'premium_activated';

export interface PremiumPlanSpec {
  id: PremiumPlanId;
  name: string;
  priceGhs: number;
  durationDays: number;
  billingLabel: string;
  badgeText?: string;
  description: string;
}

export interface ZipAuditLogEntry {
  timestamp: string;
  email: string;
  uid: string;
  status: 'allowed' | 'denied' | 'rate_limited';
  reason: string;
}
