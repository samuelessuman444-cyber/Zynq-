import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Play, Search } from 'lucide-react';
import {
  Author,
  FeedPost,
  LessonCourse,
  ReportDraftTarget,
  TopicName,
  TopicOrbit,
} from '../types/zynq';
import { ResolvedImg, UserAvatar } from './OrbitMark';
import { PostCard } from './PostCard';

type DiscoverTab = 'All' | 'Videos' | 'Posts' | 'Learn' | 'People';

interface DiscoverScreenProps {
  currentUserId: string;
  posts: FeedPost[];
  reels: FeedPost[];
  orbits: TopicOrbit[];
  lessons: LessonCourse[];
  people: Author[];
  externalQuery?: string;
  selectedTopicPage: TopicName | null;
  onSelectTopicPage: (topic: TopicName | null) => void;
  onToggleJoinOrbit: (topic: TopicName) => void;
  onToggleFollowPerson: (authorId: string) => void;
  onSelectAuthor: (authorId: string) => void;
  onSelectMention: (handle: string) => void;
  onOpenLessonCourse: (lesson: LessonCourse) => void;
  onOpenPostComments: (postId: string) => void;
  onOpenReel: (reel: FeedPost) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onShare: (postId: string) => void;
  onOpenPostLesson: (post: FeedPost) => void;
  onDeletePost: (post: FeedPost) => void;
  onPinPost: (post: FeedPost) => void;
  onAskAiPost: (post: FeedPost) => void;
  onReportPost: (target: ReportDraftTarget) => void;
  onBlockUser: (authorId: string, handle: string) => void;
  onMuteTopic: (topic: TopicName) => void;
}

const TABS: DiscoverTab[] = ['All', 'Videos', 'Posts', 'Learn', 'People'];

export const DiscoverScreen: React.FC<DiscoverScreenProps> = ({
  currentUserId,
  posts,
  reels,
  orbits,
  lessons,
  people,
  externalQuery = '',
  selectedTopicPage,
  onSelectTopicPage,
  onToggleJoinOrbit,
  onToggleFollowPerson,
  onSelectAuthor,
  onSelectMention,
  onOpenLessonCourse,
  onOpenPostComments,
  onOpenReel,
  onToggleLike,
  onToggleSave,
  onVotePoll,
  onShare,
  onOpenPostLesson,
  onDeletePost,
  onPinPost,
  onAskAiPost,
  onReportPost,
  onBlockUser,
  onMuteTopic,
}) => {
  const [query, setQuery] = useState(externalQuery);
  const [activeTab, setActiveTab] = useState<DiscoverTab>('All');

  useEffect(() => {
    setQuery(externalQuery);
  }, [externalQuery]);

  const normalizedQuery = query.trim().toLowerCase();

  // Sort orbits dynamically by real activity (postsCount & followersCount)
  const filteredOrbits = useMemo(() => {
    const sorted = [...orbits].sort((a, b) => {
      const scoreA = (a.postsCount ?? 0) * 2 + a.followersCount;
      const scoreB = (b.postsCount ?? 0) * 2 + b.followersCount;
      return scoreB - scoreA;
    });
    if (!normalizedQuery) return sorted;
    return sorted.filter(
      (o) =>
        o.name.toLowerCase().includes(normalizedQuery) ||
        o.summary.toLowerCase().includes(normalizedQuery)
    );
  }, [orbits, normalizedQuery]);

  const scopedPosts = useMemo(() => {
    const source = activeTab === 'Videos' ? reels : posts;
    return source.filter((p) => {
      if (selectedTopicPage && p.topic !== selectedTopicPage) return false;
      if (activeTab === 'Posts' && p.kind === 'video') return false;
      if (normalizedQuery) {
        return (
          p.caption.toLowerCase().includes(normalizedQuery) ||
          p.topic.toLowerCase().includes(normalizedQuery) ||
          p.author.name.toLowerCase().includes(normalizedQuery) ||
          p.author.handle.toLowerCase().includes(normalizedQuery) ||
          (p.questionPrompt ?? '').toLowerCase().includes(normalizedQuery) ||
          (p.pollQuestion ?? '').toLowerCase().includes(normalizedQuery) ||
          (p.lesson?.title ?? '').toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    });
  }, [posts, reels, selectedTopicPage, activeTab, normalizedQuery]);

  const scopedLessons = useMemo(() => {
    return lessons.filter((l) => {
      if (selectedTopicPage && l.topic !== selectedTopicPage) return false;
      if (normalizedQuery) {
        return (
          l.title.toLowerCase().includes(normalizedQuery) ||
          l.subtitle.toLowerCase().includes(normalizedQuery) ||
          l.topic.toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    });
  }, [lessons, selectedTopicPage, normalizedQuery]);

  const scopedPeople = useMemo(() => {
    return people.filter((person) => {
      if (person.id === currentUserId) return false;
      if (
        selectedTopicPage &&
        person.interests &&
        person.interests.length > 0 &&
        !person.interests.includes(selectedTopicPage)
      ) {
        return false;
      }
      if (normalizedQuery) {
        return (
          person.name.toLowerCase().includes(normalizedQuery) ||
          person.handle.toLowerCase().includes(normalizedQuery) ||
          person.bio.toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    });
  }, [people, currentUserId, selectedTopicPage, normalizedQuery]);

  const currentOrbit = selectedTopicPage
    ? orbits.find((o) => o.name === selectedTopicPage)
    : null;

  return (
    <section aria-label="Discover topics and ideas" className="w-full min-w-0">
      {/* Search Header */}
      <div className="lg:sticky lg:top-0 z-20 bg-[#0A0A0A]/92 backdrop-blur-md border-b border-[#262626]">
        <div className="px-3 sm:px-4 py-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics, people, ideas…"
              className="w-full min-h-[44px] h-11 pl-10 pr-4 rounded-xl bg-[#141414] border border-[#262626] text-[16px] sm:text-[14px] text-[#F5F2EA] placeholder:text-[#78716C] focus:outline-none focus:border-[#D6C7B2] transition-colors"
            />
          </div>
        </div>

        {/* Topic Tabs */}
        <div className="flex items-center overflow-x-auto no-scrollbar">
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className="relative flex-1 min-w-[68px] min-h-[44px] py-2.5 text-[13.5px] font-medium whitespace-nowrap text-center hover:bg-[#141414]/60 transition-colors"
              >
                <span className={active ? 'text-[#F5F2EA] font-semibold' : 'text-[#A8A29E]'}>
                  {tab === 'Videos' ? 'Reels' : tab}
                </span>
                {active && (
                  <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#FF6B35]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic Header or Trending Orbits List */}
      {currentOrbit ? (
        <div className="px-3 sm:px-4 py-4 border-b border-[#262626]">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  onSelectTopicPage(null);
                  setActiveTab('All');
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 text-[13px] text-[#A8A29E] hover:text-[#F5F2EA] -mt-2 mb-1"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Explore
              </button>
              <h2 className="text-[19px] font-heading font-bold text-[#F5F2EA] break-words">
                {currentOrbit.name}
              </h2>
              <p className="text-[13.5px] text-[#A8A29E] mt-1 break-words">
                {currentOrbit.summary}
              </p>
              <div className="mt-2 flex items-center gap-2 flex-wrap text-[12px] text-[#A8A29E] tabular-nums">
                <span>
                  {currentOrbit.followers}{' '}
                  {currentOrbit.followersCount === 1 ? 'member' : 'members'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentOrbit.activeToday}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleJoinOrbit(currentOrbit.name)}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                currentOrbit.isJoined
                  ? 'bg-[#141414] border-[#262626] text-[#D6C7B2] hover:border-[#3A3734]'
                  : 'bg-[#FF6B35] border-[#FF6B35] text-[#0A0A0A] hover:bg-[#ff7c4d]'
              }`}
            >
              {currentOrbit.isJoined ? 'Joined' : 'Join Orbit'}
            </button>
          </div>
        </div>
      ) : (
        activeTab === 'All' && (
          <div className="border-b border-[#262626]">
            <div className="px-3 sm:px-4 pt-3.5 pb-1 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-heading font-bold text-[#F5F2EA]">
                Topic Orbits
              </h2>
              <span className="text-[12px] text-[#8A8580]">Trending by activity</span>
            </div>

            {filteredOrbits.length > 0 ? (
              <div>
                {filteredOrbits.map((orbit) => (
                  <div
                    key={orbit.name}
                    className="px-3 sm:px-4 py-3 hover:bg-[#111111]/65 transition-colors flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTopicPage(orbit.name)}
                      className="text-left flex-1 min-w-0 min-h-[44px]"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[14.5px] font-heading font-semibold text-[#F5F2EA]">
                          {orbit.name}
                        </span>
                        <span className="text-[11.5px] text-[#8A8580] tabular-nums">
                          {orbit.activeToday}
                        </span>
                      </div>
                      <div className="text-[12.5px] text-[#A8A29E] mt-0.5 line-clamp-1 break-words">
                        {orbit.summary}
                      </div>
                      <div className="text-[11.5px] text-[#8A8580] mt-0.5 tabular-nums">
                        {orbit.followers} {orbit.followersCount === 1 ? 'member' : 'members'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleJoinOrbit(orbit.name)}
                      className={`min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold shrink-0 border transition-colors ${
                        orbit.isJoined
                          ? 'bg-[#141414] border-[#262626] text-[#D6C7B2]'
                          : 'bg-[#F5F2EA] border-[#F5F2EA] text-[#0A0A0A] hover:bg-[#D6C7B2]'
                      }`}
                    >
                      {orbit.isJoined ? 'Joined' : 'Join'}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-6 text-[13px] text-[#A8A29E]">
                No topics match “{query}”.
              </div>
            )}
          </div>
        )
      )}

      {/* Search matching People summary inside All tab */}
      {activeTab === 'All' && normalizedQuery && scopedPeople.length > 0 && (
        <div className="border-b border-[#262626]">
          <div className="px-4 pt-3 pb-1 text-[13px] font-heading font-semibold text-[#D6C7B2]">
            People
          </div>
          {scopedPeople.slice(0, 4).map((person) => (
            <div
              key={person.id}
              className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#111111]/70 transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectAuthor(person.id)}
                className="flex items-center gap-3 min-w-0 text-left flex-1"
              >
                <UserAvatar
                  name={person.name}
                  initials={person.initials}
                  avatarUrl={person.avatarUrl}
                  size="sm"
                  online={person.isOnline}
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#F5F2EA] truncate">
                    {person.name}
                  </div>
                  <div className="text-[12px] text-[#A8A29E] truncate">
                    @{person.handle}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onToggleFollowPerson(person.id)}
                className={`min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold shrink-0 border transition-colors ${
                  person.isFollowing
                    ? 'bg-[#141414] border-[#262626] text-[#D6C7B2]'
                    : 'bg-[#F5F2EA] border-[#F5F2EA] text-[#0A0A0A]'
                }`}
              >
                {person.isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* People Tab */}
      {activeTab === 'People' && (
        <div>
          {scopedPeople.length > 0 ? (
            scopedPeople.map((person) => (
              <div
                key={person.id}
                className="px-3 sm:px-4 py-3.5 border-b border-[#262626] flex items-start justify-between gap-3 hover:bg-[#111111]/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectAuthor(person.id)}
                  className="flex items-start gap-3 min-w-0 text-left flex-1"
                >
                  <UserAvatar
                    name={person.name}
                    initials={person.initials}
                    avatarUrl={person.avatarUrl}
                    size="md"
                    online={person.isOnline}
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#F5F2EA] truncate">
                      {person.name}
                    </div>
                    <div className="text-[12.5px] text-[#A8A29E] truncate">
                      @{person.handle}
                      {person.verifiedRole ? ` · ${person.verifiedRole}` : ''}
                    </div>
                    {person.bio && (
                      <p className="text-[13px] text-[#F5F2EA]/90 mt-1 line-clamp-2 break-words">
                        {person.bio}
                      </p>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFollowPerson(person.id)}
                  className={`min-h-[44px] sm:min-h-[34px] px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold shrink-0 border transition-colors ${
                    person.isFollowing
                      ? 'bg-[#141414] border-[#262626] text-[#D6C7B2]'
                      : 'bg-[#F5F2EA] border-[#F5F2EA] text-[#0A0A0A]'
                  }`}
                >
                  {person.isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            ))
          ) : (
            <div className="px-4 py-12 text-center border-b border-[#262626]">
              <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
                No people found
              </p>
              <p className="text-[12.5px] text-[#A8A29E] mt-1">
                Try a different name or @handle.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Learn Tab */}
      {activeTab === 'Learn' && (
        <div>
          {scopedLessons.length > 0 ? (
            scopedLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLessonCourse(lesson)}
                className="w-full min-h-[56px] text-left px-3 sm:px-4 py-3.5 border-b border-[#262626] hover:bg-[#111111]/70 transition-colors"
              >
                <div className="flex items-center gap-2 flex-wrap text-[11.5px] text-[#A8A29E]">
                  <span className="text-[#D6C7B2]">{lesson.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.duration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lesson.level}</span>
                </div>
                <h3 className="mt-1 text-[14.5px] font-heading font-semibold text-[#F5F2EA] break-words">
                  {lesson.title}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#A8A29E] leading-relaxed break-words">
                  {lesson.subtitle}
                </p>
              </button>
            ))
          ) : (
            <div className="px-4 py-12 text-center border-b border-[#262626]">
              <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
                No matching lessons
              </p>
            </div>
          )}
        </div>
      )}

      {/* Explore Grid / Stream */}
      {(activeTab === 'All' || activeTab === 'Videos' || activeTab === 'Posts') && (
        <div>
          {activeTab === 'Videos' && (
            scopedPosts.length > 0 ? (
              <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-[#262626]">
                {scopedPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onOpenReel(post)}
                    className="w-full text-left bg-[#141414] border border-[#262626] rounded-xl overflow-hidden hover:border-[#FF6B35] transition-colors"
                  >
                    <div className="relative aspect-[16/10] sm:aspect-[9/16] max-h-[280px] w-full bg-[#101010] flex items-center justify-center">
                      {post.videoPosterUrl ? (
                        <ResolvedImg
                          src={post.videoPosterUrl}
                          alt={post.caption.slice(0, 50)}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : post.videoUrl ? (
                        <video
                          src={post.videoUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[12px] text-[#D6C7B2] px-3 text-center">
                          {post.topic} Reel
                        </span>
                      )}
                      <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <span className="w-9 h-9 rounded-full bg-[#0A0A0A]/80 border border-[#262626] flex items-center justify-center text-[#F5F2EA]">
                          <Play className="w-4 h-4 ml-0.5" />
                        </span>
                      </span>
                      {post.isFallbackSample && (
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#0A0A0A]/85 border border-[#262626] text-[10px] text-[#D6C7B2]">
                          Sample
                        </span>
                      )}
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[#0A0A0A]/85 text-[11px] text-[#F5F2EA] tabular-nums">
                        {post.videoDuration ?? '0:45'}
                      </span>
                    </div>
                    <div className="p-2.5">
                      <div className="text-[11px] text-[#A8A29E] truncate">
                        @{post.author.handle} · {(post.views ?? 0).toLocaleString()} views
                      </div>
                      <p className="text-[12px] text-[#F5F2EA] line-clamp-2 mt-0.5">
                        {post.caption}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-12 text-center border-b border-[#262626]">
                <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
                  No reels match right now
                </p>
              </div>
            )
          )}

          {activeTab !== 'Videos' &&
            (scopedPosts.length > 0 ? (
              scopedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={currentUserId}
                  onToggleLike={onToggleLike}
                  onToggleSave={onToggleSave}
                  onVotePoll={onVotePoll}
                  onOpenComments={onOpenPostComments}
                  onShare={onShare}
                  onSelectTopic={(t) => onSelectTopicPage(t)}
                  onSelectMention={onSelectMention}
                  onOpenLesson={onOpenPostLesson}
                  onSelectAuthor={onSelectAuthor}
                  onDeletePost={onDeletePost}
                  onPinPost={onPinPost}
                  onOpenReel={onOpenReel}
                  onAskAi={onAskAiPost}
                  onReport={onReportPost}
                  onBlockAuthor={onBlockUser}
                  onMuteTopic={onMuteTopic}
                />
              ))
            ) : (
              <div className="px-4 py-12 text-center border-b border-[#262626]">
                <p className="text-[14px] font-heading font-medium text-[#F5F2EA]">
                  {normalizedQuery
                    ? `No results for “${query}”`
                    : selectedTopicPage
                    ? `No posts in ${selectedTopicPage} yet`
                    : 'No community posts yet'}
                </p>
                <p className="text-[12.5px] text-[#A8A29E] mt-1">
                  Try another search or publish the first post to this topic.
                </p>
              </div>
            ))}
        </div>
      )}
    </section>
  );
};
