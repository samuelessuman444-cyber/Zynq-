import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Crown,
  Flame,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import {
  ALL_STUDY_TOPICS,
  EXPANDED_LEARNING_PATHS,
  EXPANDED_QUIZ_BANK,
  STUDY_CATEGORIES,
  STUDY_TOPIC_CATALOG,
} from '../data/learnCatalog';
import {
  DAILY_CHALLENGE,
  LEARNING_PATHS,
  PREVIEW_QUIZ,
  TOPICS,
} from '../data/mockData';
import { DbFeaturedItem, askOrbitAi } from '../services/zynqDb';
import {
  AiQuizData,
  Author,
  LessonCourse,
  StudyCategory,
  StudyTopicName,
  TopicName,
} from '../types/zynq';
import { UserAvatar } from './OrbitMark';

type LearnSubView = 'overview' | 'paths' | 'quiz' | 'leaderboard';
type CategoryFilter = 'All' | 'Recommended' | StudyCategory;
type LevelFilter = 'All' | 'Intro' | 'Intermediate' | 'Deep Dive';

interface LearnScreenProps {
  currentUserId: string;
  lessons: LessonCourse[];
  people: Author[];
  xp: number;
  nextLevelXp: number;
  level: number;
  streakDays: number;
  dailySolved: boolean;
  solvedQuizIds: string[];
  totalQuizzesAttempted: number;
  totalQuizzesCorrect: number;
  studyTopics?: StudyTopicName[];
  interests?: TopicName[];
  featuredItems?: DbFeaturedItem[];
  isPremiumActive?: boolean;
  onOpenPremium?: () => void;
  onAiUsed?: (meta?: string) => void;
  onCompleteDaily: (xpGain: number) => void;
  onAwardQuizXp: (quizId: string, xpGain: number, wasCorrect: boolean) => void;
  onOpenLesson: (lesson: LessonCourse) => void;
}

export const LearnScreen: React.FC<LearnScreenProps> = ({
  currentUserId,
  lessons,
  people,
  xp,
  nextLevelXp,
  level,
  streakDays,
  dailySolved,
  solvedQuizIds,
  totalQuizzesAttempted,
  totalQuizzesCorrect,
  studyTopics = [],
  interests = [],
  featuredItems = [],
  isPremiumActive = false,
  onOpenPremium,
  onAiUsed,
  onCompleteDaily,
  onAwardQuizXp,
  onOpenLesson,
}) => {
  const [subView, setSubView] = useState<LearnSubView>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [topicFilter, setTopicFilter] = useState<StudyTopicName | 'All'>('All');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('All');

  const [dailyChoice, setDailyChoice] = useState<number | null>(
    dailySolved ? DAILY_CHALLENGE.correctIndex : null
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizTopicFilter, setQuizTopicFilter] = useState<StudyTopicName | 'All'>('All');

  const [aiQuiz, setAiQuiz] = useState<AiQuizData | null>(null);
  const [aiQuizChoice, setAiQuizChoice] = useState<number | null>(null);
  const [loadingAiQuiz, setLoadingAiQuiz] = useState(false);
  const [aiQuizError, setAiQuizError] = useState<string | null>(null);

  useEffect(() => {
    if (dailySolved) {
      setDailyChoice(DAILY_CHALLENGE.correctIndex);
    }
  }, [dailySolved]);

  const recommendedTopicsSet = useMemo(() => {
    const combined = new Set<StudyTopicName>([...studyTopics, ...interests]);
    if (combined.size === 0) {
      combined.add('Python');
      combined.add('Mathematics');
      combined.add('Physics');
    }
    return combined;
  }, [studyTopics, interests]);

  const featuredLessonKeys = useMemo(
    () =>
      new Set(
        featuredItems
          .filter((f) => f.itemType === 'lesson')
          .map((f) => f.itemKey)
      ),
    [featuredItems]
  );

  const visibleCatalogTopics = useMemo(() => {
    return STUDY_TOPIC_CATALOG.filter((meta) => {
      if (categoryFilter === 'Recommended') return recommendedTopicsSet.has(meta.name);
      if (categoryFilter !== 'All' && meta.category !== categoryFilter) return false;
      return true;
    });
  }, [categoryFilter, recommendedTopicsSet]);

  const allPaths = useMemo(
    () => [...LEARNING_PATHS, ...EXPANDED_LEARNING_PATHS],
    []
  );

  const allQuizzes = useMemo(
    () => [...PREVIEW_QUIZ, ...EXPANDED_QUIZ_BANK],
    []
  );

  const scopedQuizzes = useMemo(
    () =>
      quizTopicFilter === 'All'
        ? allQuizzes
        : allQuizzes.filter((q) => q.topic === quizTopicFilter),
    [allQuizzes, quizTopicFilter]
  );

  const safeQuizIndex =
    scopedQuizzes.length > 0 ? quizIndex % scopedQuizzes.length : 0;
  const currentQuiz = scopedQuizzes[safeQuizIndex] ?? allQuizzes[0];
  const alreadySolvedCurrentQuiz = solvedQuizIds.includes(currentQuiz.id);

  useEffect(() => {
    if (alreadySolvedCurrentQuiz) {
      setQuizChoice(currentQuiz.correctIndex);
    } else {
      setQuizChoice(null);
    }
  }, [safeQuizIndex, quizTopicFilter, alreadySolvedCurrentQuiz, currentQuiz.correctIndex]);

  const continueLesson =
    lessons.find((l) => l.progress > 0 && l.progress < 100) ??
    lessons.find((l) => recommendedTopicsSet.has(l.topic)) ??
    lessons[0];

  const topicCategoryMap = useMemo(() => {
    const map = new Map<StudyTopicName, StudyCategory>();
    for (const item of STUDY_TOPIC_CATALOG) {
      map.set(item.name, item.category);
    }
    return map;
  }, []);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lessons
      .filter((l) => {
        const cat = l.category ?? topicCategoryMap.get(l.topic);
        if (categoryFilter === 'Recommended' && !recommendedTopicsSet.has(l.topic)) {
          return false;
        }
        if (
          categoryFilter !== 'All' &&
          categoryFilter !== 'Recommended' &&
          cat !== categoryFilter
        ) {
          return false;
        }
        if (topicFilter !== 'All' && l.topic !== topicFilter) return false;
        if (levelFilter !== 'All' && l.level !== levelFilter) return false;
        if (q) {
          return (
            l.title.toLowerCase().includes(q) ||
            l.subtitle.toLowerCase().includes(q) ||
            l.topic.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aFeat = featuredLessonKeys.has(a.id) ? 1 : 0;
        const bFeat = featuredLessonKeys.has(b.id) ? 1 : 0;
        return bFeat - aFeat;
      });
  }, [
    lessons,
    searchQuery,
    categoryFilter,
    topicFilter,
    levelFilter,
    recommendedTopicsSet,
    featuredLessonKeys,
    topicCategoryMap,
  ]);

  const levelPct = Math.min(100, Math.round((xp / nextLevelXp) * 100));

  const accuracyPct =
    totalQuizzesAttempted > 0
      ? Math.round((totalQuizzesCorrect / totalQuizzesAttempted) * 100)
      : 0;

  const leaderboard = useMemo(() => {
    return [...people]
      .sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0))
      .slice(0, 20);
  }, [people]);

  const handleDailySelect = (idx: number) => {
    setDailyChoice(idx);
    if (!dailySolved && idx === DAILY_CHALLENGE.correctIndex) {
      onCompleteDaily(DAILY_CHALLENGE.xpReward);
    }
  };

  const handleQuizSelect = (idx: number) => {
    if (quizChoice !== null) return;
    setQuizChoice(idx);
    const correct = idx === currentQuiz.correctIndex;
    if (!alreadySolvedCurrentQuiz) {
      onAwardQuizXp(currentQuiz.id, correct ? currentQuiz.xpReward : 0, correct);
    }
  };

  const handleGenerateAiQuiz = async () => {
    if (loadingAiQuiz) return;
    setLoadingAiQuiz(true);
    setAiQuizChoice(null);
    setAiQuizError(null);
    try {
      const targetTopic =
        quizTopicFilter === 'All'
          ? ALL_STUDY_TOPICS[Math.floor(Math.random() * ALL_STUDY_TOPICS.length)]
          : quizTopicFilter;
      const preferredSpeed =
        typeof window !== 'undefined' &&
        window.localStorage.getItem('zynq_ai_speed_mode') === 'deep'
          ? 'deep'
          : 'fast';
      const res = await askOrbitAi({
        mode: 'quiz',
        topic: targetTopic,
        prompt: `Create a fresh multiple-choice quiz question on ${targetTopic}.`,
        speed: preferredSpeed,
      });
      if (!res.quiz) {
        throw new Error('Could not generate a structured quiz question. Please try again.');
      }
      setAiQuiz(res.quiz);
      onAiUsed?.(`learn-quiz:${targetTopic}`);
    } catch (err) {
      setAiQuizError(err instanceof Error ? err.message : 'Could not generate AI quiz right now.');
    } finally {
      setLoadingAiQuiz(false);
    }
  };

  const handleLessonTap = (lesson: LessonCourse) => {
    if (lesson.isPro && !isPremiumActive) {
      onOpenPremium?.();
      return;
    }
    onOpenLesson(lesson);
  };

  return (
    <section aria-label="Learn hub">
      {/* Header + Sub-views (scrolls naturally on mobile to preserve viewport height, sticky on desktop) */}
      <div className="lg:sticky lg:top-0 z-20 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#262626]">
        <div className="px-3 sm:px-4 py-3 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-[17px] font-heading font-bold text-[#F5F2EA]">
              Learn
            </h2>
            <span className="text-[11px] text-[#8A8580] tabular-nums">
              {STUDY_TOPIC_CATALOG.length} subjects
            </span>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-3 text-[12px] tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#D6C7B2]">
              <Flame className="w-3.5 h-3.5 text-[#FF6B35]" />
              {streakDays}d
            </span>
            <span className="text-[#A8A29E]">
              Lv.{level} · {xp.toLocaleString()} XP
            </span>
          </div>
        </div>

        <div className="flex items-center overflow-x-auto no-scrollbar border-t border-[#1D1D1D]">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'paths', label: 'Paths' },
              { id: 'quiz', label: 'Quiz Studio' },
              { id: 'leaderboard', label: 'Leaderboard' },
            ] as { id: LearnSubView; label: string }[]
          ).map((tab) => {
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className="relative flex-1 min-w-[82px] min-h-[44px] py-2.5 text-[13px] font-medium whitespace-nowrap text-center hover:bg-[#141414]/60"
              >
                <span className={active ? 'text-[#F5F2EA] font-semibold' : 'text-[#A8A29E]'}>
                  {tab.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#FF6B35]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level + 7-Day Streak Progress Strip */}
      <div className="px-4 py-3.5 border-b border-[#262626] space-y-2.5">
        <div className="flex items-center justify-between text-[12px] text-[#A8A29E] tabular-nums">
          <span>Level {level} progress</span>
          <span>
            {xp.toLocaleString()} / {nextLevelXp.toLocaleString()} XP
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-[#1C1C1C] overflow-hidden">
          <div
            className="h-full bg-[#FF6B35] transition-all duration-300"
            style={{ width: `${levelPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-[#8A8580]">7-day streak activity</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: 7 }).map((_, i) => {
              const filled = i < Math.min(7, streakDays);
              return (
                <span
                  key={i}
                  className={`w-3.5 h-1.5 rounded-sm ${
                    filled ? 'bg-[#FF6B35]' : 'bg-[#262626]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {subView === 'overview' && (
        <>
          {/* Subject Search + Category & Level Filters */}
          <div className="px-3 sm:px-4 py-3 border-b border-[#262626] space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#A8A29E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Python, Biology, Exam Prep, Business…"
                className="w-full min-h-[44px] h-11 sm:h-9 pl-9 pr-3 rounded-lg bg-[#141414] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#78716C] focus:outline-none focus:border-[#D6C7B2]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {(['All', 'Recommended', ...STUDY_CATEGORIES] as CategoryFilter[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setTopicFilter('All');
                  }}
                  className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:min-h-[30px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded-md text-[12px] sm:text-[11.5px] whitespace-nowrap border transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA] font-semibold'
                      : 'bg-[#101010] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Subject Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setTopicFilter('All')}
                className={`min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded text-[12px] sm:text-[11.5px] whitespace-nowrap ${
                  topicFilter === 'All'
                    ? 'bg-[#1A1A1A] text-[#F5F2EA] font-semibold'
                    : 'text-[#A8A29E] hover:text-[#F5F2EA]'
                }`}
              >
                All subjects
              </button>
              {visibleCatalogTopics.map((meta) => (
                <button
                  key={meta.name}
                  type="button"
                  onClick={() => setTopicFilter(meta.name)}
                  className={`min-h-[44px] sm:min-h-[30px] px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded text-[12px] sm:text-[11.5px] whitespace-nowrap ${
                    topicFilter === meta.name
                      ? 'bg-[#1A1A1A] text-[#FF6B35] font-semibold'
                      : 'text-[#A8A29E] hover:text-[#F5F2EA]'
                  }`}
                >
                  {meta.name}
                </button>
              ))}
            </div>

            {/* Difficulty Filter */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(['All', 'Intro', 'Intermediate', 'Deep Dive'] as LevelFilter[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:min-h-[28px] px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-lg sm:rounded text-[12px] sm:text-[11px] border whitespace-nowrap ${
                      levelFilter === lvl
                        ? 'border-[#D6C7B2] text-[#F5F2EA] bg-[#141414]'
                        : 'border-transparent text-[#8A8580] hover:text-[#F5F2EA]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              {!isPremiumActive && onOpenPremium && (
                <button
                  type="button"
                  onClick={onOpenPremium}
                  className="min-h-[44px] sm:min-h-[28px] px-2 text-[12px] sm:text-[11px] text-[#FF6B35] font-semibold inline-flex items-center gap-1 hover:underline"
                >
                  <Crown className="w-3.5 h-3.5" />
                  Unlock Pro tracks
                </button>
              )}
            </div>
          </div>

          {/* Featured Highlights Strip (from Owner Admin) */}
          {featuredItems.length > 0 && (
            <div className="px-4 py-3 border-b border-[#262626] bg-[#101010]">
              <div className="text-[11px] font-heading font-semibold text-[#FF6B35] inline-flex items-center gap-1 mb-1.5">
                <Star className="w-3 h-3 fill-[#FF6B35]" />
                Featured in Learn
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {featuredItems.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.itemType === 'lesson') {
                        const match = lessons.find((l) => l.id === item.itemKey);
                        if (match) handleLessonTap(match);
                      } else {
                        setTopicFilter(item.itemKey as StudyTopicName);
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#FF6B35] text-left shrink-0 max-w-[230px]"
                  >
                    <div className="text-[12.5px] font-semibold text-[#F5F2EA] truncate">
                      {item.title}
                    </div>
                    {item.subtitle && (
                      <div className="text-[11px] text-[#A8A29E] truncate">
                        {item.subtitle}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Continue Learning Row */}
          {continueLesson && (
            <div className="px-3 sm:px-4 py-4 border-b border-[#262626]">
              <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-[#A8A29E]">
                <span className="text-[#D6C7B2] font-medium">Continue Learning</span>
                <span className="tabular-nums">
                  {continueLesson.topic} · {continueLesson.duration}
                </span>
              </div>
              <h3 className="mt-1 text-[16px] font-heading font-semibold text-[#F5F2EA] break-words">
                {continueLesson.title}
              </h3>
              <p className="mt-0.5 text-[13px] text-[#A8A29E] break-words">
                {continueLesson.subtitle}
              </p>
              <div className="mt-3 flex items-center justify-between gap-4">
                <div className="flex-1 h-1.5 rounded-full bg-[#222222] overflow-hidden">
                  <div
                    className="h-full bg-[#D6C7B2]"
                    style={{ width: `${continueLesson.progress}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleLessonTap(continueLesson)}
                  className="min-h-[44px] sm:min-h-[34px] px-4 py-2 sm:py-1.5 rounded-full bg-[#FF6B35] text-[#0A0A0A] text-[13px] sm:text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#ff7c4d] shrink-0"
                >
                  {continueLesson.progress === 100 ? 'Review' : 'Resume'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Daily Challenge Row */}
          <div className="px-3 sm:px-4 py-4 border-b border-[#262626]">
            <div className="flex items-center justify-between text-[11px] text-[#A8A29E]">
              <span className="text-[#D6C7B2] font-medium">Daily Challenge</span>
              <span className="tabular-nums text-[#FF6B35] font-medium">
                {dailySolved ? 'Completed' : `+${DAILY_CHALLENGE.xpReward} XP`}
              </span>
            </div>
            <p className="mt-1.5 text-[14px] font-heading font-medium text-[#F5F2EA] leading-snug break-words">
              {DAILY_CHALLENGE.prompt}
            </p>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DAILY_CHALLENGE.options.map((opt, idx) => {
                const selected = dailyChoice === idx;
                const isCorrect = idx === DAILY_CHALLENGE.correctIndex;
                const showResult = dailyChoice !== null;

                let style =
                  'bg-[#141414] border-[#262626] text-[#F5F2EA] hover:border-[#3A3734]';
                if (showResult && isCorrect) {
                  style = 'bg-[#171D17] border-[#4D7C52] text-[#F5F2EA]';
                } else if (showResult && selected && !isCorrect) {
                  style = 'bg-[#211514] border-[#B45349] text-[#F5F2EA]';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleDailySelect(idx)}
                    className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-left text-[13.5px] sm:text-[13px] flex items-center justify-between gap-2 transition-colors ${style}`}
                  >
                    <span className="break-words">{opt}</span>
                    {showResult && isCorrect && (
                      <Check className="w-3.5 h-3.5 text-[#7BB47F] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
            {dailyChoice !== null && (
              <p className="mt-2.5 text-[12.5px] text-[#A8A29E] leading-relaxed break-words">
                {DAILY_CHALLENGE.explanation}
              </p>
            )}
          </div>

          {/* Lessons Stream */}
          <div className="divide-y divide-[#262626] border-b border-[#262626]">
            {filteredLessons.length > 0 ? (
              filteredLessons.map((lesson) => {
                const locked = Boolean(lesson.isPro && !isPremiumActive);
                const isFeatured = featuredLessonKeys.has(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => handleLessonTap(lesson)}
                    className="w-full min-h-[44px] text-left px-3 sm:px-4 py-3.5 hover:bg-[#111111]/70 transition-colors flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-[#A8A29E] flex-wrap">
                        <span className="text-[#D6C7B2]">{lesson.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{lesson.duration}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.level}</span>
                        {lesson.isPro && (
                          <span className="px-1.5 py-0.5 rounded bg-[#1F1A17] border border-[#FF6B35]/60 text-[10px] font-semibold text-[#FF6B35] inline-flex items-center gap-0.5">
                            {locked && <Lock className="w-2.5 h-2.5" />}
                            Pro
                          </span>
                        )}
                        {isFeatured && (
                          <span className="px-1.5 py-0.5 rounded bg-[#141414] border border-[#D6C7B2]/40 text-[10px] text-[#D6C7B2]">
                            Featured
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-[14.5px] font-heading font-semibold text-[#F5F2EA] break-words">
                        {lesson.title}
                      </h3>
                      <p className="mt-0.5 text-[13px] text-[#A8A29E] break-words">
                        {lesson.subtitle}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-[12px] text-[#D6C7B2] font-medium">
                        {locked
                          ? 'Premium'
                          : lesson.progress === 100
                          ? 'Done'
                          : `${lesson.progress}%`}
                      </div>
                      <div className="text-[11px] text-[#A8A29E]">+{lesson.xpReward} XP</div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-12 text-center">
                <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
                  No lessons match your current filter
                </p>
                <p className="text-[12.5px] text-[#A8A29E] mt-1">
                  Try resetting your subject or level filter to browse all 29 study tracks.
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Topic-Based Learning Paths */}
      {subView === 'paths' && (
        <div className="divide-y divide-[#262626] border-b border-[#262626]">
          {allPaths.map((path) => {
            const pathLessons = lessons.filter((l) => path.lessonIds.includes(l.id));
            const doneCount = pathLessons.filter((l) => l.progress === 100).length;
            const totalCount = pathLessons.length;
            const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
            const unlocked = doneCount > 0 && doneCount === totalCount;

            return (
              <div key={path.id} className="px-3 sm:px-4 py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2.5 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-[#D6C7B2] font-medium">
                      {path.topic} Path
                    </div>
                    <h3 className="text-[15px] font-heading font-semibold text-[#F5F2EA] mt-0.5 break-words">
                      {path.title}
                    </h3>
                    <p className="text-[12.5px] text-[#A8A29E] mt-0.5 break-words">
                      {path.description}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-md border text-[11px] inline-flex items-center gap-1 shrink-0 ${
                      unlocked
                        ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                        : 'bg-[#141414] border-[#262626] text-[#A8A29E]'
                    }`}
                  >
                    <Award className="w-3 h-3 text-[#FF6B35]" />
                    {path.badgeName}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-1.5 rounded-full bg-[#1C1C1C] overflow-hidden">
                    <div
                      className="h-full bg-[#FF6B35] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11.5px] text-[#A8A29E] tabular-nums">
                    {doneCount}/{totalCount} lessons
                  </span>
                </div>

                <div className="space-y-1.5 pt-1">
                  {pathLessons.map((l) => {
                    const locked = Boolean(l.isPro && !isPremiumActive);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => handleLessonTap(l)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#3A3734] flex items-center justify-between gap-2 text-left"
                      >
                        <span className="text-[13px] text-[#F5F2EA] min-w-0 inline-flex items-center gap-1.5">
                          {locked && <Lock className="w-3 h-3 text-[#FF6B35] shrink-0" />}
                          <span className="break-words">{l.title}</span>
                        </span>
                        <span className="text-[11px] text-[#D6C7B2] shrink-0">
                          {locked
                            ? 'Pro'
                            : l.progress === 100
                            ? 'Completed'
                            : `+${l.xpReward} XP`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quiz Studio */}
      {subView === 'quiz' && (
        <div className="divide-y divide-[#262626] border-b border-[#262626]">
          <div className="px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
            <span className="text-[#A8A29E] tabular-nums">
              Solved {solvedQuizIds.length} · Accuracy {accuracyPct}% ({totalQuizzesCorrect}/
              {totalQuizzesAttempted})
            </span>
            <select
              aria-label="Filter quizzes by topic"
              value={quizTopicFilter}
              onChange={(e) => {
                setQuizTopicFilter(e.target.value as StudyTopicName | 'All');
                setQuizIndex(0);
              }}
              className="min-h-[44px] sm:min-h-[32px] px-3 sm:px-2 py-1 rounded-lg sm:rounded bg-[#141414] border border-[#262626] text-[#D6C7B2] text-[16px] sm:text-[11.5px] w-full sm:w-auto sm:max-w-[180px]"
            >
              <option value="All">All subjects</option>
              {Array.from(new Set([...TOPICS, ...ALL_STUDY_TOPICS])).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="px-3 sm:px-4 py-4">
            {scopedQuizzes.length > 0 ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] text-[#D6C7B2] font-medium inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
                    {currentQuiz.topic} · +{currentQuiz.xpReward} XP
                  </div>
                  <span className="text-[11px] text-[#A8A29E] tabular-nums">
                    {safeQuizIndex + 1} / {scopedQuizzes.length}
                  </span>
                </div>
                <h3 className="mt-1.5 text-[15px] font-heading font-semibold text-[#F5F2EA] break-words">
                  {currentQuiz.prompt}
                </h3>

                <div className="mt-3 space-y-2">
                  {currentQuiz.options.map((opt, idx) => {
                    const selected = quizChoice === idx;
                    const isCorrect = idx === currentQuiz.correctIndex;
                    const revealed = quizChoice !== null;

                    let cls =
                      'bg-[#141414] border-[#262626] text-[#F5F2EA] hover:border-[#3A3734]';
                    if (revealed && isCorrect) {
                      cls = 'bg-[#171D17] border-[#4D7C52] text-[#F5F2EA]';
                    } else if (revealed && selected && !isCorrect) {
                      cls = 'bg-[#211514] border-[#B45349] text-[#F5F2EA]';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleQuizSelect(idx)}
                        className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl border text-left text-[13.5px] sm:text-[13px] transition-colors flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span className="break-words">{opt}</span>
                        {revealed && isCorrect && (
                          <Check className="w-3.5 h-3.5 text-[#7BB47F] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-[12.5px] sm:text-[12px] text-[#A8A29E] break-words">
                    {quizChoice !== null
                      ? currentQuiz.explanation
                      : 'Select an option to check your understanding.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuizIndex((i) => i + 1)}
                    className="min-h-[44px] sm:min-h-[34px] px-4 py-2 sm:py-1.5 rounded-full border border-[#262626] text-[13px] sm:text-[12px] font-medium text-[#F5F2EA] hover:bg-[#141414] shrink-0 self-end sm:self-auto"
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <p className="text-[13px] text-[#A8A29E] py-4 break-words">
                No preset questions for {quizTopicFilter} yet — tap &ldquo;New AI Quiz&rdquo; below to generate one instantly.
              </p>
            )}
          </div>

          {/* On-demand Orbit AI Quiz Generator */}
          <div className="px-3 sm:px-4 py-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="text-[13px] font-heading font-semibold text-[#F5F2EA]">
                  AI Practice Question
                </div>
                <div className="text-[11.5px] text-[#A8A29E] break-words">
                  Generate a fresh question on{' '}
                  {quizTopicFilter === 'All' ? 'any Orbit subject' : quizTopicFilter}
                </div>
              </div>
              <button
                type="button"
                onClick={handleGenerateAiQuiz}
                disabled={loadingAiQuiz}
                className="min-h-[44px] sm:min-h-[34px] px-3.5 py-2 sm:py-1.5 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#FF6B35] text-[13px] sm:text-[12px] font-medium text-[#F5F2EA] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
              >
                {loadingAiQuiz ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B35]" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
                )}
                New AI Quiz
              </button>
            </div>

            {aiQuizError && (
              <p className="text-[12px] text-[#B45349] break-words">{aiQuizError}</p>
            )}

            {aiQuiz && (
              <div className="p-3.5 rounded-xl bg-[#141414] border border-[#262626] space-y-2">
                <p className="text-[13.5px] font-heading font-semibold text-[#F5F2EA] break-words">
                  {aiQuiz.question}
                </p>
                <div className="space-y-1.5">
                  {aiQuiz.options.map((opt, idx) => {
                    const selected = aiQuizChoice === idx;
                    const isCorrect = idx === aiQuiz.correctIndex;
                    const revealed = aiQuizChoice !== null;
                    let cls =
                      'bg-[#0A0A0A] border-[#262626] text-[#F5F2EA] hover:border-[#3A3734]';
                    if (revealed && isCorrect) {
                      cls = 'bg-[#171D17] border-[#4D7C52] text-[#F5F2EA]';
                    } else if (revealed && selected && !isCorrect) {
                      cls = 'bg-[#211514] border-[#B45349] text-[#F5F2EA]';
                    }
                    return (
                      <button
                        key={`${idx}-${opt}`}
                        type="button"
                        onClick={() => {
                          if (aiQuizChoice !== null) return;
                          setAiQuizChoice(idx);
                          const ok = idx === aiQuiz.correctIndex;
                          onAwardQuizXp(`ai-${Date.now()}`, ok ? 25 : 0, ok);
                        }}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-lg border text-left text-[13px] sm:text-[12.5px] flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span className="break-words">{opt}</span>
                        {revealed && isCorrect && (
                          <Check className="w-3.5 h-3.5 text-[#7BB47F] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {aiQuizChoice !== null && (
                  <p className="text-[12.5px] text-[#A8A29E] pt-1 break-words">
                    {aiQuiz.explanation}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* XP Leaderboard */}
      {subView === 'leaderboard' && (
        <div className="divide-y divide-[#262626] border-b border-[#262626]">
          <div className="px-4 py-3 flex items-center justify-between">
            <span className="text-[13px] font-heading font-semibold text-[#F5F2EA] inline-flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#FF6B35]" />
              Orbit XP Leaderboard
            </span>
            <span className="text-[11.5px] text-[#A8A29E]">Live community ranks</span>
          </div>

          {leaderboard.map((person, idx) => {
            const isMe = person.id === currentUserId;
            return (
              <div
                key={person.id}
                className={`px-4 py-3 flex items-center justify-between gap-3 ${
                  isMe ? 'bg-[#171311]' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 text-[13px] font-heading font-bold tabular-nums shrink-0 ${
                      idx === 0
                        ? 'text-[#FF6B35]'
                        : idx < 3
                        ? 'text-[#D6C7B2]'
                        : 'text-[#8A8580]'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <UserAvatar
                    name={person.name}
                    initials={person.initials}
                    avatarUrl={person.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#F5F2EA] truncate flex items-center gap-1.5">
                      <span className="truncate">
                        {person.name} {isMe ? '(You)' : ''}
                      </span>
                      {person.premiumStatus === 'active' && (
                        <Crown className="w-3 h-3 text-[#FF6B35] shrink-0" />
                      )}
                    </div>
                    <div className="text-[11.5px] text-[#8A8580] truncate">
                      @{person.handle} · Lv.{person.level ?? 1} · {person.streakDays ?? 1}d streak
                    </div>
                  </div>
                </div>

                <span className="text-[13px] font-semibold text-[#D6C7B2] tabular-nums shrink-0">
                  {(person.xp ?? 0).toLocaleString()} XP
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
