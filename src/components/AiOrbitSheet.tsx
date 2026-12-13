import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Crown,
  HelpCircle,
  Lightbulb,
  ListFilter,
  Loader2,
  Square,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { ALL_STUDY_TOPICS, FREE_DAILY_AI_LIMIT } from '../data/learnCatalog';
import { TOPICS } from '../data/mockData';
import {
  DbAiChatMessage,
  askOrbitAiStream,
  clearAiChatHistory,
  saveAiChatMessage,
} from '../services/zynqDb';
import {
  AiActionMode,
  AiChatItem,
  AiContextAttachment,
  AiQuizData,
  StudyTopicName,
  TopicName,
} from '../types/zynq';

interface AiOrbitSheetProps {
  userId: string;
  chatHistory: AiChatItem[];
  externalContext: AiContextAttachment | null;
  isPremiumOrOwner?: boolean;
  aiUsedToday?: number;
  liftAboveComposer?: boolean;
  onOpenPremium?: () => void;
  onAiUsed?: (meta?: string) => void;
  onMessagesSaved?: (items: DbAiChatMessage[]) => void;
  onHistoryCleared?: () => void;
  onClearExternalContext: () => void;
  onSendIdeaToCreate: (ideaText: string, topic: TopicName) => void;
}

const ACTIONS: { id: AiActionMode; label: string; icon: React.ReactNode }[] = [
  { id: 'explain', label: 'Explain', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'summarize', label: 'Summarize', icon: <ListFilter className="w-3.5 h-3.5" /> },
  { id: 'quiz', label: 'Quiz me', icon: <HelpCircle className="w-3.5 h-3.5" /> },
  { id: 'idea', label: 'Create idea', icon: <Lightbulb className="w-3.5 h-3.5" /> },
];

const AI_SPEED_STORAGE_KEY = 'zynq_ai_speed_mode';

function readStoredSpeedMode(): 'fast' | 'deep' {
  try {
    return window.localStorage.getItem(AI_SPEED_STORAGE_KEY) === 'deep' ? 'deep' : 'fast';
  } catch {
    return 'fast';
  }
}

const AiMiniQuizCard: React.FC<{ quiz: AiQuizData }> = ({ quiz }) => {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="mt-2 p-2.5 rounded-lg bg-[#141414] border border-[#262626] space-y-1.5">
      <p className="text-[12px] font-semibold text-[#F5F2EA]">{quiz.question}</p>
      <div className="space-y-1">
        {quiz.options.map((opt, idx) => {
          const isCorrect = idx === quiz.correctIndex;
          const selected = picked === idx;
          const revealed = picked !== null;
          let style =
            'bg-[#0A0A0A] border-[#262626] text-[#F5F2EA] hover:border-[#3A3734]';
          if (revealed && isCorrect) {
            style = 'bg-[#171D17] border-[#4D7C52] text-[#F5F2EA]';
          } else if (revealed && selected && !isCorrect) {
            style = 'bg-[#211514] border-[#B45349] text-[#F5F2EA]';
          }
          return (
            <button
              key={`${idx}-${opt}`}
              type="button"
              onClick={() => setPicked(idx)}
              className={`w-full min-h-[44px] sm:min-h-[34px] px-2.5 py-2 sm:py-1.5 rounded border text-left text-[12px] sm:text-[11.5px] flex items-center justify-between gap-2 ${style}`}
            >
              <span className="break-words">{opt}</span>
              {revealed && isCorrect && <Check className="w-3.5 h-3.5 text-[#7BB47F] shrink-0" />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <p className="text-[11px] text-[#A8A29E] leading-snug pt-0.5">
          {quiz.explanation}
        </p>
      )}
    </div>
  );
};

export const AiOrbitSheet: React.FC<AiOrbitSheetProps> = ({
  userId,
  chatHistory,
  externalContext,
  isPremiumOrOwner = false,
  aiUsedToday = 0,
  liftAboveComposer = false,
  onOpenPremium,
  onAiUsed,
  onMessagesSaved,
  onHistoryCleared,
  onClearExternalContext,
  onSendIdeaToCreate,
}) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AiActionMode>('explain');
  const [topic, setTopic] = useState<StudyTopicName>('Mathematics');
  const [speedMode, setSpeedMode] = useState<'fast' | 'deep'>(readStoredSpeedMode);
  const [customPrompt, setCustomPrompt] = useState('');
  const [activeContext, setActiveContext] = useState<AiContextAttachment | null>(null);
  const [thinking, setThinking] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const activeRunIdRef = useRef(0);

  const topicChoices = Array.from(new Set([...TOPICS, ...ALL_STUDY_TOPICS]));
  const quotaReached = !isPremiumOrOwner && aiUsedToday >= FREE_DAILY_AI_LIMIT;

  const toggleSpeedMode = () => {
    setSpeedMode((prev) => {
      const next = prev === 'fast' ? 'deep' : 'fast';
      try {
        window.localStorage.setItem(AI_SPEED_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleStopRequest = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    activeRunIdRef.current += 1;
    setThinking(false);
    setPendingPrompt(null);
    setStreamingText('');
  };

  const runAiRequest = async (opts: {
    selectedMode: AiActionMode;
    selectedTopic: StudyTopicName;
    promptText: string;
    context?: AiContextAttachment | null;
    clearInputOnSuccess?: boolean;
  }) => {
    if (!isPremiumOrOwner && aiUsedToday >= FREE_DAILY_AI_LIMIT) {
      setError(`Daily free limit of ${FREE_DAILY_AI_LIMIT} AI messages reached.`);
      return;
    }

    // Cancel any previous in-flight request cleanly so new triggers always work
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = ++activeRunIdRef.current;

    const trimmedPrompt = opts.promptText.trim();
    const userDisplay =
      trimmedPrompt ||
      (opts.selectedMode === 'explain'
        ? `Explain a core concept in ${opts.selectedTopic}`
        : opts.selectedMode === 'summarize'
        ? `Summarize what matters most in ${opts.selectedTopic}`
        : opts.selectedMode === 'quiz'
        ? `Quiz me on ${opts.selectedTopic}`
        : opts.selectedMode === 'idea'
        ? `Give me an original post idea for ${opts.selectedTopic}`
        : `Tell me something insightful about ${opts.selectedTopic}`);

    setThinking(true);
    setPendingPrompt(userDisplay);
    setStreamingText('');
    setError(null);
    if (opts.clearInputOnSuccess && trimmedPrompt) {
      setCustomPrompt('');
    }

    try {
      const recentHistory = chatHistory.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const reply = await askOrbitAiStream({
        mode: opts.selectedMode,
        topic: opts.selectedTopic,
        prompt: trimmedPrompt || userDisplay,
        contextText: opts.context?.text,
        history: recentHistory,
        speed: speedMode,
        signal: controller.signal,
        onDelta: (partial) => {
          if (activeRunIdRef.current === runId) {
            setStreamingText(partial);
          }
        },
      });

      if (activeRunIdRef.current !== runId) return;

      const savedUser = await saveAiChatMessage({
        userId,
        role: 'user',
        mode: opts.selectedMode,
        topic: opts.selectedTopic,
        text: userDisplay,
        contextLabel: opts.context?.label,
      });

      const savedAssistant = await saveAiChatMessage({
        userId,
        role: 'assistant',
        mode: opts.selectedMode,
        topic: opts.selectedTopic,
        text: reply.text,
        contextLabel: opts.context?.label,
        quizData: reply.quiz,
      });

      onMessagesSaved?.([savedUser, savedAssistant]);
      onAiUsed?.(`${opts.selectedMode}:${opts.selectedTopic}:${speedMode}`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (activeRunIdRef.current === runId) {
        if (opts.clearInputOnSuccess && trimmedPrompt) {
          setCustomPrompt((curr) => curr || trimmedPrompt);
        }
        setError(err instanceof Error ? err.message : 'Orbit AI could not respond.');
      }
    } finally {
      if (activeRunIdRef.current === runId) {
        abortRef.current = null;
        setPendingPrompt(null);
        setStreamingText('');
        setThinking(false);
      }
    }
  };

  useEffect(() => {
    if (!externalContext) return;
    setOpen(true);
    setTopic(externalContext.topic);
    setActiveContext(externalContext);
    const targetMode = externalContext.defaultMode ?? 'explain';
    setMode(targetMode);
    void runAiRequest({
      selectedMode: targetMode,
      selectedTopic: externalContext.topic,
      promptText:
        targetMode === 'summarize'
          ? `Summarize: ${externalContext.label}`
          : targetMode === 'quiz'
          ? `Quiz me on: ${externalContext.label}`
          : `Explain clearly: ${externalContext.label}`,
      context: externalContext,
    });
    onClearExternalContext();
  }, [externalContext]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: streamingText ? 'auto' : 'smooth' });
    }
  }, [open, chatHistory.length, thinking, streamingText]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (thinking || quotaReached) return;
    const promptText = customPrompt.trim();
    await runAiRequest({
      selectedMode: promptText ? 'chat' : mode,
      selectedTopic: topic,
      promptText,
      context: activeContext,
      clearInputOnSuccess: Boolean(promptText),
    });
  };

  const handleQuickAction = (actId: AiActionMode) => {
    if (thinking || quotaReached) return;
    setMode(actId);
    const typed = customPrompt.trim();
    void runAiRequest({
      selectedMode: actId,
      selectedTopic: topic,
      promptText: typed,
      context: activeContext,
      clearInputOnSuccess: Boolean(typed),
    });
  };

  return (
    <>
      {/* Small Floating AI Orbit Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open Orbit AI"
        aria-expanded={open}
        className={`fixed right-3 sm:right-4 lg:bottom-6 lg:right-6 z-40 w-11 h-11 rounded-full bg-[#141414] border border-[#262626] flex items-center justify-center text-[#F5F2EA] hover:border-[#FF6B35] transition-colors ${
          liftAboveComposer
            ? 'bottom-[calc(var(--mobile-nav-h)+4.5rem)]'
            : 'bottom-[calc(var(--mobile-nav-h)+0.75rem)]'
        }`}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" stroke="#3A3734" strokeWidth="1.2" />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="4"
            transform="rotate(-22 12 12)"
            stroke="#D6C7B2"
            strokeWidth="1.1"
          />
          <circle cx="18.2" cy="8.8" r="1.7" fill="#FF6B35" />
          <text
            x="12"
            y="14.5"
            textAnchor="middle"
            fill="#F5F2EA"
            fontSize="7"
            fontWeight="700"
            fontFamily="-apple-system, BlinkMacSystemFont, Roboto, sans-serif"
          >
            AI
          </text>
        </svg>
      </button>

      {/* Quiet Compact AI Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Orbit AI assistant"
          className={`fixed right-3 left-3 sm:left-auto sm:right-4 sm:w-[375px] lg:bottom-20 lg:right-6 z-[65] bg-[#141414] border border-[#262626] rounded-xl p-3.5 sm:p-4 flex flex-col max-h-[72dvh] shadow-2xl ${
            liftAboveComposer
              ? 'bottom-[calc(var(--mobile-nav-h)+8rem)]'
              : 'bottom-[calc(var(--mobile-nav-h)+4.25rem)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#222222] shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-heading font-semibold text-[#F5F2EA]">
                  Orbit Companion
                </h3>
                <span className="text-[10.5px] text-[#D6C7B2] tabular-nums">
                  {isPremiumOrOwner
                    ? 'Unlimited'
                    : `${Math.min(aiUsedToday, FREE_DAILY_AI_LIMIT)}/${FREE_DAILY_AI_LIMIT} today`}
                </span>
              </div>
              <p className="text-[11px] text-[#A8A29E] truncate">
                Explain posts, recap lessons, quiz, or spark ideas
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleSpeedMode}
                aria-label={speedMode === 'fast' ? 'AI Speed: Fast mode enabled' : 'AI Speed: Deep mode enabled'}
                title={speedMode === 'fast' ? 'Instant Fast AI enabled (click for Deep reasoning)' : 'Deep reasoning enabled (click for Fast AI)'}
                className={`min-h-[36px] sm:min-h-[30px] px-2 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  speedMode === 'fast'
                    ? 'bg-[#1F1A17] border-[#FF6B35] text-[#FF6B35]'
                    : 'bg-[#101010] border-[#262626] text-[#D6C7B2] hover:border-[#3A3734]'
                }`}
              >
                <Zap className="w-3 h-3" />
                <span>{speedMode === 'fast' ? 'Fast' : 'Deep'}</span>
              </button>
              {chatHistory.length > 0 && (
                <button
                  type="button"
                  disabled={clearing}
                  onClick={async () => {
                    setClearing(true);
                    try {
                      await clearAiChatHistory(chatHistory.map((m) => m.id));
                      onHistoryCleared?.();
                      setError(null);
                    } finally {
                      setClearing(false);
                    }
                  }}
                  aria-label="Clear AI history"
                  title="Clear AI history"
                  className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Orbit AI"
                className="w-10 h-10 sm:w-8 sm:h-8 -mr-1.5 sm:mr-0 rounded-lg flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA]"
              >
                <X className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>

          {/* 4 Core Quick Actions */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 shrink-0">
            {ACTIONS.map((act) => {
              const active = mode === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  disabled={thinking || quotaReached}
                  onClick={() => handleQuickAction(act.id)}
                  className={`min-h-[44px] sm:min-h-[34px] px-2.5 py-1.5 rounded-lg border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                    active
                      ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                      : 'bg-[#101010] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
                  }`}
                >
                  <span className={active ? 'text-[#FF6B35]' : 'text-[#A8A29E]'}>
                    {act.icon}
                  </span>
                  {act.label}
                </button>
              );
            })}
          </div>

          {/* Topic Selector */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 py-0.5">
            {topicChoices.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className={`min-h-[36px] sm:min-h-[28px] px-2.5 sm:px-2 py-1 rounded text-[11.5px] sm:text-[11px] whitespace-nowrap shrink-0 border ${
                  topic === t
                    ? 'bg-[#1B1B1B] border-[#D6C7B2] text-[#F5F2EA]'
                    : 'bg-[#101010] border-[#262626] text-[#A8A29E]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Attached Post / Lesson Context Banner */}
          {activeContext && (
            <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#1A1411] border border-[#3A2B24] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] text-[#D6C7B2] truncate">
                Context: {activeContext.label}
              </span>
              <button
                type="button"
                onClick={() => setActiveContext(null)}
                aria-label="Detach AI context"
                className="w-6 h-6 rounded flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Saved Conversation Thread */}
          <div className="mt-2.5 flex-1 min-h-[150px] overflow-y-auto space-y-2 p-2.5 rounded-lg bg-[#0E0E0E] border border-[#262626]">
            {chatHistory.length === 0 && !thinking && (
              <p className="text-[12.5px] text-[#A8A29E] leading-relaxed">
                Pick an action above or ask anything about {topic}.{' '}
                {speedMode === 'fast'
                  ? 'Fast streaming AI is enabled'
                  : 'Deep reasoning AI is enabled'}{' '}
                and your chat history stays saved to your account.
              </p>
            )}

            {chatHistory.map((item) => {
              const isUser = item.role === 'user';
              const isValidTopic = TOPICS.includes(item.topic as TopicName);
              const targetTopic = isValidTopic ? (item.topic as TopicName) : 'Technology';
              return (
                <div
                  key={item.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  {item.contextLabel && !isUser && (
                    <span className="text-[10px] text-[#D6C7B2] mb-0.5">
                      {item.contextLabel}
                    </span>
                  )}
                  <div
                    className={`max-w-[92%] px-3 py-2 rounded-lg text-[12.5px] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] ${
                      isUser
                        ? 'bg-[#1F1A17] border border-[#3A2B24] text-[#F5F2EA]'
                        : 'bg-[#141414] border border-[#242424] text-[#F5F2EA]'
                    }`}
                  >
                    {item.text}

                    {item.quizData && <AiMiniQuizCard quiz={item.quizData} />}

                    {!isUser && item.mode === 'idea' && (
                      <button
                        type="button"
                        onClick={() => {
                          onSendIdeaToCreate(item.text, targetTopic);
                          setOpen(false);
                        }}
                        className="mt-2 min-h-[44px] sm:min-h-0 inline-flex items-center gap-1 text-[12px] sm:text-[11.5px] font-medium text-[#FF6B35] hover:underline"
                      >
                        Use in Create
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {pendingPrompt && (
              <div className="flex flex-col items-end">
                <div className="max-w-[92%] px-3 py-2 rounded-lg text-[12.5px] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] bg-[#1F1A17] border border-[#3A2B24] text-[#F5F2EA]">
                  {pendingPrompt}
                </div>
              </div>
            )}

            {thinking && streamingText && (
              <div className="flex flex-col items-start">
                <div className="max-w-[92%] px-3 py-2 rounded-lg text-[12.5px] leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] bg-[#141414] border border-[#242424] text-[#F5F2EA]">
                  {streamingText}
                  <span className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-[#FF6B35] animate-pulse" />
                </div>
              </div>
            )}

            {thinking && !streamingText && (
              <div className="flex items-center gap-2 text-[12px] text-[#A8A29E] py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B35]" />
                <span>Orbit AI is thinking…</span>
              </div>
            )}

            {error && (
              <p className="text-[11.5px] text-[#B45349] py-1 break-words">{error}</p>
            )}

            {quotaReached && onOpenPremium && (
              <div className="p-3 rounded-lg bg-[#1A1411] border border-[#FF6B35]/60 space-y-2">
                <p className="text-[12px] text-[#F5F2EA]">
                  You have used all {FREE_DAILY_AI_LIMIT} free Orbit AI messages for today.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenPremium();
                  }}
                  className="w-full min-h-[44px] py-2 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5" />
                  Upgrade to ZYNQ Premium
                </button>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Quick Prompt Input */}
          <form onSubmit={handleAsk} className="mt-2.5 flex items-center gap-2 shrink-0">
            <input
              ref={inputRef}
              type="text"
              value={customPrompt}
              disabled={quotaReached}
              enterKeyHint="send"
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder={
                quotaReached
                  ? 'Daily free AI limit reached'
                  : activeContext
                  ? `Ask about ${activeContext.label}…`
                  : `Ask about ${topic}…`
              }
              className="flex-1 min-w-0 min-h-[44px] h-11 sm:h-9 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[12px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2] disabled:opacity-50"
            />
            {thinking ? (
              <button
                key="stop-ai-btn"
                type="button"
                onClick={handleStopRequest}
                aria-label="Stop AI response"
                className="min-h-[44px] h-11 sm:h-9 px-3.5 rounded-lg bg-[#1F1A17] border border-[#FF6B35] text-[13px] sm:text-[12px] font-medium text-[#FF6B35] inline-flex items-center gap-1.5 shrink-0"
              >
                <Square className="w-3 h-3 fill-current" />
                Stop
              </button>
            ) : (
              <button
                key="ask-ai-btn"
                type="submit"
                disabled={quotaReached}
                className="min-h-[44px] h-11 sm:h-9 px-3.5 rounded-lg bg-[#1B1B1B] border border-[#262626] text-[13px] sm:text-[12px] font-medium text-[#F5F2EA] hover:border-[#FF6B35] transition-colors disabled:opacity-50 shrink-0"
              >
                Ask
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
};
