import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { STUDY_CATEGORIES, STUDY_TOPIC_CATALOG } from '../data/learnCatalog';
import { TOPICS } from '../data/mockData';
import {
  completeProfileSetup,
  computeInitials,
  sanitizeUsername,
  uploadImageAsset,
} from '../services/zynqDb';
import { AgeBracket, StudyTopicName, TopicName } from '../types/zynq';
import { OrbitLogoMark, UserAvatar } from './OrbitMark';

interface ProfileSetupModalProps {
  user: User;
  initialReferralCode?: string;
  onComplete: (destination?: 'pulse' | 'learn') => void;
}

const WELCOME_SLIDES = [
  {
    icon: <Compass className="w-4 h-4 text-[#FF6B35]" />,
    title: 'Pulse & Vertical Reels',
    body: 'Follow crisp notes, debates, polls, and vertical creator reels organized cleanly by Orbit.',
  },
  {
    icon: <BookOpen className="w-4 h-4 text-[#FF6B35]" />,
    title: 'Learn Studio Across 29 Subjects',
    body: 'Study Python, JavaScript, Chemistry, Physics, Business, Exam Prep, and more with XP & streaks.',
  },
  {
    icon: <Sparkles className="w-4 h-4 text-[#FF6B35]" />,
    title: 'Orbit AI Companion',
    body: 'Summarize lessons, explain complex posts, and generate practice quizzes on demand.',
  },
];

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({
  user,
  initialReferralCode = '',
  onComplete,
}) => {
  const metaName = (user.user_metadata?.full_name as string) || '';
  const metaAvatar = (user.user_metadata?.avatar_url as string) || '';
  const defaultName =
    metaName.trim() ||
    (user.email ? user.email.split('@')[0] : 'Orbit Member');

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [displayName, setDisplayName] = useState(defaultName);
  const [username, setUsername] = useState(sanitizeUsername(defaultName, user.id));
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(metaAvatar);
  const [referralCode, setReferralCode] = useState(initialReferralCode);

  const [interests, setInterests] = useState<TopicName[]>(['Mathematics', 'Technology']);
  const [studyTopics, setStudyTopics] = useState<StudyTopicName[]>([
    'Python',
    'Mathematics',
    'Physics',
  ]);
  const [ageBracket, setAgeBracket] = useState<AgeBracket>('18+');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (topic: TopicName) => {
    setInterests((prev) =>
      prev.includes(topic)
        ? prev.filter((t) => t !== topic)
        : prev.length < 6
        ? [...prev, topic]
        : prev
    );
  };

  const toggleStudyTopic = (topic: StudyTopicName) => {
    setStudyTopics((prev) =>
      prev.includes(topic)
        ? prev.filter((t) => t !== topic)
        : prev.length < 15
        ? [...prev, topic]
        : prev
    );
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await uploadImageAsset(file, user.id, 'avatars');
      setAvatarUrl(uploaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload avatar.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleFinalize = async (destination: 'pulse' | 'learn') => {
    const cleanHandle = sanitizeUsername(username, user.id);
    if (!displayName.trim() || cleanHandle.length < 2) {
      setError('Display name and a username (2+ characters) are required.');
      setStep(2);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await completeProfileSetup(user, {
        displayName: displayName.trim(),
        username: cleanHandle,
        bio: bio.trim(),
        avatarUrl,
        interests,
        studyTopics,
        referredByCode: referralCode.trim(),
        ageBracket,
      });
      onComplete(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] pt-safe pb-safe bg-[#0A0A0A] text-[#F5F2EA] flex items-center justify-center px-3 sm:px-4 py-6">
      <div className="w-full max-w-[520px] bg-[#141414] border border-[#262626] rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <OrbitLogoMark size={22} />
            <span className="font-heading text-[16px] font-bold tracking-[0.06em]">
              ZYNQ
            </span>
          </div>
          <span className="text-[12px] text-[#D6C7B2] tabular-nums">
            Step {step} of 4
          </span>
        </div>

        {/* Step Indicator Bar */}
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={`h-1 rounded-full transition-colors ${
                s <= step ? 'bg-[#FF6B35]' : 'bg-[#262626]'
              }`}
            />
          ))}
        </div>

        {/* STEP 1: Welcome Orbit */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-[20px] font-heading font-bold text-[#F5F2EA]">
                Welcome to your Orbit
              </h1>
              <p className="mt-1 text-[13.5px] text-[#A8A29E]">
                A calm, high-signal space to learn, create, and connect without noise.
              </p>
            </div>

            <div className="space-y-2.5">
              {WELCOME_SLIDES.map((slide) => (
                <div
                  key={slide.title}
                  className="p-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626] flex items-start gap-3"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#1F1A17] border border-[#3A2B24] flex items-center justify-center shrink-0">
                    {slide.icon}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-heading font-semibold text-[#F5F2EA]">
                      {slide.title}
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-[#A8A29E] leading-relaxed">
                      {slide.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full min-h-[44px] h-11 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[14px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#ff7c4d]"
            >
              Get started
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: Identity + Optional Referral */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-[19px] font-heading font-bold text-[#F5F2EA]">
                Set up your Orbit profile
              </h1>
              <p className="mt-1 text-[13.5px] text-[#A8A29E]">
                Choose your handle and how others recognize you across Pulse &amp; Messages.
              </p>
            </div>

            <div className="flex items-center gap-3.5">
              <UserAvatar
                name={displayName || 'User'}
                initials={computeInitials(displayName || 'ZO')}
                avatarUrl={avatarUrl || undefined}
                size="lg"
              />
              <div className="space-y-1.5 min-w-0">
                <label className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1A1A] border border-[#262626] text-[13px] font-medium text-[#F5F2EA] hover:border-[#D6C7B2] cursor-pointer transition-colors">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{uploading ? 'Uploading…' : 'Upload avatar'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="hidden"
                  />
                </label>
                <p className="text-[11.5px] text-[#8A8580]">
                  Optional. Uses crisp initials if skipped.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12.5px] text-[#A8A29E] mb-1">
                  Display name
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Maya Okafor"
                  className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] focus:outline-none focus:border-[#D6C7B2]"
                />
              </div>

              <div>
                <label className="block text-[12.5px] text-[#A8A29E] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '')
                    )
                  }
                  placeholder="maya.okafor"
                  className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] focus:outline-none focus:border-[#D6C7B2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] text-[#A8A29E] mb-1">Bio</label>
              <textarea
                rows={2}
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What are you building, learning, or following?"
                className="w-full px-3 py-2.5 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2] resize-none"
              />
            </div>

            <div>
              <label className="block text-[12.5px] text-[#A8A29E] mb-1">
                Invited by @handle (optional)
              </label>
              <input
                type="text"
                maxLength={40}
                value={referralCode}
                onChange={(e) =>
                  setReferralCode(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '')
                  )
                }
                placeholder="friend.handle"
                className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#D6C7B2]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[44px] px-4 rounded-lg border border-[#262626] text-[13.5px] text-[#A8A29E] hover:text-[#F5F2EA] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  const clean = sanitizeUsername(username, user.id);
                  if (!displayName.trim() || clean.length < 2) {
                    setError('Please enter a display name and 2+ character username.');
                    return;
                  }
                  setError(null);
                  setStep(3);
                }}
                className="min-h-[44px] px-5 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold inline-flex items-center gap-1.5"
              >
                Next: Topics
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Orbits + Study Topics + Age Bracket */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-[19px] font-heading font-bold text-[#F5F2EA]">
                Pick Orbits &amp; Study Subjects
              </h1>
              <p className="mt-1 text-[13.5px] text-[#A8A29E]">
                Personalizes your Smart Pulse feed and Learn recommendations.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12.5px] text-[#D6C7B2] font-semibold">
                  Feed Orbits ({interests.length} selected)
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TOPICS.map((topic) => {
                  const selected = interests.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleInterest(topic)}
                      className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-[12.5px] border transition-colors ${
                        selected
                          ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                          : 'bg-[#101010] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] text-[#D6C7B2] font-semibold">
                  Study Subjects ({studyTopics.length}/15)
                </span>
              </div>
              {STUDY_CATEGORIES.map((cat) => (
                <div key={cat} className="space-y-1.5">
                  <div className="text-[11.5px] text-[#8A8580]">{cat}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {STUDY_TOPIC_CATALOG.filter((t) => t.category === cat).map((t) => {
                      const selected = studyTopics.includes(t.name);
                      return (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => toggleStudyTopic(t.name)}
                          className={`min-h-[44px] min-w-[44px] sm:min-w-0 sm:min-h-[34px] px-2.5 py-1.5 rounded-lg text-[12px] border transition-colors ${
                            selected
                              ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                              : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <span className="block text-[12.5px] text-[#D6C7B2] font-semibold mb-1.5">
                Age-Appropriate Safety Profile
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: '13-15', label: '13–15 (Guided)' },
                    { id: '16-17', label: '16–17 (Student)' },
                    { id: '18+', label: '18+ (Standard)' },
                  ] as { id: AgeBracket; label: string }[]
                ).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setAgeBracket(b.id)}
                    className={`min-h-[44px] py-2 px-3 rounded-lg border text-[12.5px] font-medium ${
                      ageBracket === b.id
                        ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                        : 'bg-[#0A0A0A] border-[#262626] text-[#A8A29E]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[44px] px-4 rounded-lg border border-[#262626] text-[13.5px] text-[#A8A29E] hover:text-[#F5F2EA] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="min-h-[44px] px-5 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold inline-flex items-center gap-1.5"
              >
                Review &amp; Launch
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Ready to Launch */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <h1 className="text-[19px] font-heading font-bold text-[#F5F2EA]">
                You’re ready to enter ZYNQ
              </h1>
              <p className="mt-1 text-[13.5px] text-[#A8A29E]">
                Your Orbit profile, topic feeds, and personalized Learn tracks are ready.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#0A0A0A] border border-[#262626] space-y-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar
                  name={displayName}
                  initials={computeInitials(displayName)}
                  avatarUrl={avatarUrl || undefined}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-[14px] font-heading font-bold text-[#F5F2EA] truncate">
                    {displayName}
                  </div>
                  <div className="text-[12px] text-[#8A8580] truncate">
                    @{sanitizeUsername(username, user.id)} · Age {ageBracket}
                  </div>
                </div>
              </div>
              <div className="text-[12.5px] text-[#D6C7B2] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#FF6B35] shrink-0" />
                <span>{interests.length} feed orbits · {studyTopics.length} study subjects selected</span>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="p-2.5 rounded-lg bg-[#211514] border border-[#B45349] text-[12.5px] text-[#F5F2EA] break-words"
              >
                {error}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinalize('pulse')}
                className="w-full min-h-[44px] h-11 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[14px] font-semibold flex items-center justify-center gap-2 hover:bg-[#ff7c4d] disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Enter ZYNQ Pulse
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinalize('learn')}
                className="w-full min-h-[44px] h-11 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#D6C7B2] text-[13.5px] font-semibold text-[#F5F2EA] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                Start with Today’s +60 XP Challenge
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setStep(3)}
                className="w-full min-h-[44px] py-2 text-[13px] text-[#8A8580] hover:text-[#F5F2EA]"
              >
                Adjust topics
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
