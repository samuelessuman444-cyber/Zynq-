import React, { useState } from 'react';
import {
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { TOPICS } from '../data/mockData';
import {
  DbPostDraft,
  generateVideoThumbnailAndDuration,
  uploadImageAsset,
  uploadReelVideo,
} from '../services/zynqDb';
import { PostKind, TopicName } from '../types/zynq';
import { ResolvedImg, useResolvedMediaUrl } from './OrbitMark';

export type ComposerMode = 'post' | 'image' | 'video' | 'poll' | 'question' | 'lesson';

export interface NewPostPayload {
  kind: Exclude<PostKind, 'text'> | 'post';
  topic: TopicName;
  caption: string;
  imageUrl?: string;
  videoUrl?: string;
  videoPosterUrl?: string;
  pollQuestion?: string;
  pollOptions?: string[];
  questionPrompt?: string;
  lessonTitle?: string;
  lessonTakeaway?: string;
  videoDuration?: string;
  activeDraftId?: string;
}

interface CreateScreenProps {
  userId: string;
  drafts: DbPostDraft[];
  onPublish: (payload: NewPostPayload) => Promise<void> | void;
  onSaveDraft: (draft: {
    draftId?: string;
    kind: ComposerMode;
    topic: TopicName;
    caption: string;
    pollQuestion?: string;
    pollOptions?: string[];
    questionPrompt?: string;
    lessonTitle?: string;
    lessonTakeaway?: string;
    videoDuration?: string;
  }) => Promise<string>;
  onDeleteDraft: (draftId: string) => Promise<void> | void;
  initialPromptIdea?: string;
  initialTopic?: TopicName;
  initialMode?: ComposerMode;
}

const COMPOSER_MODES: { id: ComposerMode; label: string }[] = [
  { id: 'post', label: 'Post' },
  { id: 'image', label: 'Image' },
  { id: 'video', label: 'Reel Video' },
  { id: 'poll', label: 'Poll' },
  { id: 'question', label: 'Question' },
  { id: 'lesson', label: 'Lesson Card' },
];

export const CreateScreen: React.FC<CreateScreenProps> = ({
  userId,
  drafts,
  onPublish,
  onSaveDraft,
  onDeleteDraft,
  initialPromptIdea = '',
  initialTopic = 'Mathematics',
  initialMode = 'post',
}) => {
  const [mode, setMode] = useState<ComposerMode>(initialMode);
  const [topic, setTopic] = useState<TopicName>(initialTopic);
  const [caption, setCaption] = useState(initialPromptIdea);
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Reel video state
  const [videoUrl, setVideoUrl] = useState('');
  const { resolved: resolvedVideoPreview } = useResolvedMediaUrl(videoUrl);
  const [videoPosterUrl, setVideoPosterUrl] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [storageLabel, setStorageLabel] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState('0:45');

  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonTakeaway, setLessonTakeaway] = useState('');

  const [activeDraftId, setActiveDraftId] = useState<string | undefined>(undefined);
  const [showDrafts, setShowDrafts] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    !submitting &&
    !uploadingImage &&
    !uploadingVideo &&
    !uploadingThumb &&
    caption.trim().length > 0 &&
    (mode !== 'image' || imageUrl.trim().length > 0) &&
    (mode !== 'video' || videoUrl.trim().length > 0) &&
    (mode !== 'poll' ||
      (pollQuestion.trim().length > 0 &&
        pollOptions.filter((o) => o.trim().length > 0).length >= 2)) &&
    (mode !== 'question' || questionPrompt.trim().length > 0) &&
    (mode !== 'lesson' || (lessonTitle.trim().length > 0 && lessonTakeaway.trim().length > 0));

  const formatErr = (err: unknown, fallback: string) => {
    if (err instanceof Error && err.message) return err.message;
    if (err && typeof err === 'object' && 'message' in err && typeof (err as any).message === 'string') {
      const details = typeof (err as any).details === 'string' ? (err as any).details : '';
      return details ? `${(err as any).message} — ${details}` : (err as any).message;
    }
    return fallback;
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    try {
      const url = await uploadImageAsset(file, userId, 'posts');
      setImageUrl(url);
      if (mode === 'post') setMode('image');
    } catch (err) {
      setError(formatErr(err, 'Failed to upload image.'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    setError(null);
    setStorageLabel(null);
    try {
      const [{ thumbnailFile, durationLabel }, uploaded] = await Promise.all([
        generateVideoThumbnailAndDuration(file),
        uploadReelVideo(file, userId),
      ]);
      setVideoUrl(uploaded.url);
      setVideoDuration(durationLabel);
      setStorageLabel(uploaded.storageProvider);

      if (thumbnailFile && !videoPosterUrl) {
        const poster = await uploadImageAsset(thumbnailFile, userId, 'posts').catch(
          () => ''
        );
        if (poster) setVideoPosterUrl(poster);
      }
    } catch (err) {
      setError(formatErr(err, 'Failed to upload reel video.'));
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleThumbnailFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    setError(null);
    try {
      const url = await uploadImageAsset(file, userId, 'posts');
      setVideoPosterUrl(url);
    } catch (err) {
      setError(formatErr(err, 'Failed to upload thumbnail.'));
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleSaveCurrentDraft = async () => {
    if (!caption.trim() || savingDraft) return;
    setSavingDraft(true);
    setError(null);
    try {
      const id = await onSaveDraft({
        draftId: activeDraftId,
        kind: mode,
        topic,
        caption: caption.trim(),
        pollQuestion: mode === 'poll' ? pollQuestion.trim() : undefined,
        pollOptions: mode === 'poll' ? pollOptions.filter((o) => o.trim()) : undefined,
        questionPrompt: mode === 'question' ? questionPrompt.trim() : undefined,
        lessonTitle: mode === 'lesson' ? lessonTitle.trim() : undefined,
        lessonTakeaway: mode === 'lesson' ? lessonTakeaway.trim() : undefined,
        videoDuration: mode === 'video' ? videoDuration : undefined,
      });
      setActiveDraftId(id);
    } catch (err) {
      setError(formatErr(err, 'Could not save draft.'));
    } finally {
      setSavingDraft(false);
    }
  };

  const loadDraftIntoComposer = (d: DbPostDraft) => {
    setActiveDraftId(d.id);
    setMode(d.kind);
    setTopic(d.topic);
    setCaption(d.caption);
    setPollQuestion(d.pollQuestion || '');
    setPollOptions(
      d.pollOptions && d.pollOptions.length >= 2 ? d.pollOptions : ['', '']
    );
    setQuestionPrompt(d.questionPrompt || '');
    setLessonTitle(d.lessonTitle || '');
    setLessonTakeaway(d.lessonTakeaway || '');
    if (d.videoDuration) setVideoDuration(d.videoDuration);
    setShowDrafts(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);

    try {
      await onPublish({
        kind: mode,
        topic,
        caption: caption.trim(),
        imageUrl: imageUrl.trim() || undefined,
        videoUrl: mode === 'video' ? videoUrl.trim() || undefined : undefined,
        videoPosterUrl:
          mode === 'video' ? videoPosterUrl.trim() || undefined : undefined,
        pollQuestion: mode === 'poll' ? pollQuestion.trim() : undefined,
        pollOptions:
          mode === 'poll'
            ? pollOptions.map((o) => o.trim()).filter(Boolean)
            : undefined,
        questionPrompt: mode === 'question' ? questionPrompt.trim() : undefined,
        lessonTitle: mode === 'lesson' ? lessonTitle.trim() : undefined,
        lessonTakeaway: mode === 'lesson' ? lessonTakeaway.trim() : undefined,
        videoDuration: mode === 'video' ? videoDuration : undefined,
        activeDraftId,
      });

      setCaption('');
      setImageUrl('');
      setVideoUrl('');
      setVideoPosterUrl('');
      setStorageLabel(null);
      setPollQuestion('');
      setPollOptions(['', '']);
      setQuestionPrompt('');
      setLessonTitle('');
      setLessonTakeaway('');
      setActiveDraftId(undefined);
    } catch (err) {
      setError(formatErr(err, 'Failed to publish post.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Compose post" className="w-full min-w-0">
      <div className="lg:sticky lg:top-0 z-20 bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#262626] px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[17px] font-heading font-bold text-[#F5F2EA] truncate">
            Compose
          </h2>
          {activeDraftId && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-[#141414] border border-[#262626] text-[#D6C7B2] shrink-0">
              Editing draft
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowDrafts((s) => !s)}
          className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[12.5px] text-[#D6C7B2] hover:border-[#D6C7B2] inline-flex items-center gap-1.5 shrink-0"
        >
          <FileText className="w-3.5 h-3.5" />
          Drafts ({drafts.length})
        </button>
      </div>

      {/* Saved Drafts Panel */}
      {showDrafts && (
        <div className="border-b border-[#262626] bg-[#101010] px-3 sm:px-4 py-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-heading font-semibold text-[#F5F2EA]">
              Saved Drafts
            </span>
            <button
              type="button"
              onClick={() => setShowDrafts(false)}
              className="min-h-[44px] sm:min-h-[30px] px-2 text-[12px] text-[#A8A29E] hover:text-[#F5F2EA]"
            >
              Close
            </button>
          </div>
          {drafts.length > 0 ? (
            <div className="space-y-1.5">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="p-2.5 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => loadDraftIntoComposer(d)}
                    className="text-left min-w-0 min-h-[44px] flex-1"
                  >
                    <div className="text-[11px] text-[#D6C7B2]">
                      {d.topic} · {d.kind}
                    </div>
                    <div className="text-[13px] text-[#F5F2EA] truncate">
                      {d.caption}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteDraft(d.id)}
                    aria-label="Delete draft"
                    className="w-11 h-11 flex items-center justify-center text-[#A8A29E] hover:text-[#B45349] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[12.5px] text-[#A8A29E] py-2">
              No saved drafts yet. Write a note below and tap Save draft.
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-3 sm:p-4 space-y-4 border-b border-[#262626]">
        {/* Format Selector */}
        <div className="flex flex-wrap gap-1.5">
          {COMPOSER_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors ${
                mode === m.id
                  ? 'bg-[#1F1A17] border-[#FF6B35] text-[#F5F2EA]'
                  : 'bg-[#141414] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Topic Selector */}
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`min-h-[44px] sm:min-h-[32px] px-3 py-1.5 rounded-lg text-[12.5px] border transition-colors ${
                topic === t
                  ? 'bg-[#1B1B1B] border-[#D6C7B2] text-[#F5F2EA]'
                  : 'bg-[#101010] border-[#262626] text-[#A8A29E] hover:text-[#F5F2EA]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Main Caption */}
        <textarea
          id="composer-caption"
          rows={5}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={
            mode === 'lesson'
              ? 'Why does this concept matter in practice? Use @handle or #topic…'
              : mode === 'video'
              ? 'Describe your reel… mention @people or #topics'
              : 'What is happening in your orbit? Try @handle or #Mathematics…'
          }
          className="w-full py-2 bg-transparent text-[16px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none resize-none"
        />

        {/* Image Upload Setup */}
        {(mode === 'image' || imageUrl) && (
          <div className="p-3.5 rounded-2xl bg-[#141414] border border-[#262626] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-[#D6C7B2] inline-flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#FF6B35]" />
                Image Attachment
              </span>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="min-h-[44px] sm:min-h-[30px] px-2 text-[12px] text-[#A8A29E] hover:text-[#F5F2EA] inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>

            {imageUrl ? (
              <div className="overflow-hidden rounded-xl border border-[#262626] bg-[#0A0A0A]">
                <ResolvedImg
                  src={imageUrl}
                  alt="Upload preview"
                  className="w-full max-h-[320px] object-cover"
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="w-full min-h-[110px] py-6 px-3 rounded-xl border border-dashed border-[#3A3734] bg-[#0A0A0A] hover:border-[#D6C7B2] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors text-center">
                  {uploadingImage ? (
                    <Loader2 className="w-5 h-5 text-[#FF6B35] animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-[#D6C7B2]" />
                  )}
                  <span className="text-[13px] font-medium text-[#F5F2EA]">
                    {uploadingImage ? 'Uploading image…' : 'Upload an image from device'}
                  </span>
                  <span className="text-[11.5px] text-[#8A8580]">
                    JPG, PNG, or WebP
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                </label>

                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste an image URL (https://…)"
                  className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>
            )}
          </div>
        )}

        {/* Reel Short Video Upload Setup */}
        {mode === 'video' && (
          <div className="p-3.5 rounded-2xl bg-[#141414] border border-[#262626] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[12.5px] font-medium text-[#D6C7B2] inline-flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-[#FF6B35]" />
                Vertical Reel Upload
              </span>
              <span className="text-[11.5px] text-[#A8A29E] tabular-nums">
                {videoDuration} · Max 35 MB
              </span>
            </div>

            {videoUrl ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#A8A29E]">
                  <span className="truncate">
                    Stored via {storageLabel || 'cloud storage'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVideoUrl('');
                      setStorageLabel(null);
                    }}
                    className="min-h-[44px] sm:min-h-[30px] px-2 text-[#A8A29E] hover:text-[#F5F2EA] inline-flex items-center gap-1 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" /> Remove video
                  </button>
                </div>

                <video
                  src={resolvedVideoPreview}
                  controls
                  playsInline
                  className="w-full max-h-[340px] aspect-[9/16] rounded-xl border border-[#262626] bg-[#0A0A0A] object-cover"
                />

                {/* Thumbnail Controls */}
                <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    {videoPosterUrl ? (
                      <ResolvedImg
                        src={videoPosterUrl}
                        alt="Reel thumbnail"
                        className="w-10 h-14 rounded object-cover border border-[#262626] shrink-0"
                      />
                    ) : null}
                    <span className="text-[12px] text-[#A8A29E] truncate">
                      {videoPosterUrl
                        ? 'Thumbnail ready'
                        : 'Optional custom cover thumbnail'}
                    </span>
                  </div>
                  <label className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[12px] text-[#F5F2EA] hover:border-[#D6C7B2] cursor-pointer shrink-0 inline-flex items-center gap-1.5">
                    {uploadingThumb && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {videoPosterUrl ? 'Change cover' : 'Upload cover'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <label className="w-full min-h-[110px] py-6 px-3 rounded-xl border border-dashed border-[#3A3734] bg-[#0A0A0A] hover:border-[#D6C7B2] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors text-center">
                  {uploadingVideo ? (
                    <Loader2 className="w-5 h-5 text-[#FF6B35] animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-[#D6C7B2]" />
                  )}
                  <span className="text-[13px] font-medium text-[#F5F2EA]">
                    {uploadingVideo
                      ? 'Uploading reel & generating thumbnail…'
                      : 'Upload vertical video (MP4, WebM, MOV)'}
                  </span>
                  <span className="text-[11.5px] text-[#8A8580]">
                    Only video URL & metadata are stored in database
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleVideoFile}
                    className="hidden"
                  />
                </label>

                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="Or paste an external MP4/WebM video URL (https://…)"
                  className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>
            )}
          </div>
        )}

        {/* Poll Setup */}
        {mode === 'poll' && (
          <div className="p-3.5 rounded-2xl bg-[#141414] border border-[#262626] space-y-2.5">
            <input
              type="text"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              placeholder="Ask a question…"
              className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13.5px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
            />
            {pollOptions.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const next = [...pollOptions];
                    next[idx] = e.target.value;
                    setPollOptions(next);
                  }}
                  placeholder={`Choice ${idx + 1}`}
                  className="flex-1 min-w-0 min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13.5px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
                />
                {pollOptions.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPollOptions(pollOptions.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove poll option"
                    className="w-11 h-11 flex items-center justify-center text-[#A8A29E] hover:text-[#F5F2EA] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {pollOptions.length < 4 && (
              <button
                type="button"
                onClick={() => setPollOptions([...pollOptions, ''])}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-2 text-[13px] text-[#D6C7B2] hover:text-[#F5F2EA]"
              >
                <Plus className="w-4 h-4" />
                Add choice
              </button>
            )}
          </div>
        )}

        {/* Question Setup */}
        {mode === 'question' && (
          <div className="p-3.5 rounded-2xl bg-[#141414] border border-[#262626]">
            <input
              type="text"
              value={questionPrompt}
              onChange={(e) => setQuestionPrompt(e.target.value)}
              placeholder="Core question prompt…"
              className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13.5px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
            />
          </div>
        )}

        {/* Lesson Card Setup */}
        {mode === 'lesson' && (
          <div className="p-3.5 rounded-2xl bg-[#141414] border border-[#262626] space-y-2.5">
            <input
              type="text"
              value={lessonTitle}
              onChange={(e) => setLessonTitle(e.target.value)}
              placeholder="Mini-lesson title"
              className="w-full min-h-[44px] h-11 px-3 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13.5px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35]"
            />
            <textarea
              rows={2}
              value={lessonTakeaway}
              onChange={(e) => setLessonTakeaway(e.target.value)}
              placeholder="Core takeaway…"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0A0A0A] border border-[#262626] text-[16px] sm:text-[13.5px] text-[#F5F2EA] placeholder:text-[#6B6661] focus:outline-none focus:border-[#FF6B35] resize-none"
            />
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="p-2.5 rounded-lg bg-[#211514] border border-[#B45349] text-[12.5px] text-[#F5F2EA] break-words"
          >
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-[#262626] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <span className="text-[12.5px] text-[#A8A29E]">
            Publishing to <span className="text-[#D6C7B2]">{topic}</span>
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={!caption.trim() || savingDraft}
              onClick={handleSaveCurrentDraft}
              className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-lg bg-[#141414] border border-[#262626] text-[13px] font-medium text-[#D6C7B2] hover:border-[#D6C7B2] disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
            >
              {savingDraft ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save draft
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 sm:flex-none min-h-[44px] px-5 py-2 rounded-lg bg-[#FF6B35] text-[#0A0A0A] text-[13.5px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#ff7c4d] transition-colors inline-flex items-center justify-center gap-1.5"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Publish
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};
