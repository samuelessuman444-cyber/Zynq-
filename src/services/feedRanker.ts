import { FeedPost, PostKind, TopicName } from '../types/zynq';

export interface SmartFeedContext {
  joinedTopics: Set<TopicName>;
  followingIds: Set<string>;
  blockedIds: Set<string>;
  mutedTopics: Set<TopicName>;
  currentUserId: string;
}

/**
 * Ranks posts by followed topics, followed users, engagement (likes, comments, shares, views),
 * and recency, then applies a diversity pass so the same content kind doesn't repeat excessively.
 */
export function rankSmartFeed(
  posts: FeedPost[],
  ctx: SmartFeedContext
): FeedPost[] {
  const now = Date.now();

  const visible = posts.filter((post) => {
    if (ctx.blockedIds.has(post.author.id)) return false;
    if (ctx.mutedTopics.has(post.topic)) return false;
    return true;
  });

  const scored = visible.map((post) => {
    const createdMs = post.createdAtMs ?? now;
    const ageHours = Math.max(0.1, (now - createdMs) / 3_600_000);
    const recencyScore = 48 / Math.pow(ageHours + 1.5, 0.72);

    const topicBonus = ctx.joinedTopics.has(post.topic) ? 26 : 0;
    const followBonus = ctx.followingIds.has(post.author.id) ? 32 : 0;
    const selfFreshBonus =
      post.author.id === ctx.currentUserId && ageHours < 1 ? 35 : 0;

    const engagementScore =
      Math.log1p(post.likes) * 6 +
      Math.log1p(post.commentsCount) * 8.5 +
      Math.log1p(post.shares) * 9 +
      Math.log1p(post.views ?? 0) * 2.5;

    const total =
      recencyScore + topicBonus + followBonus + selfFreshBonus + engagementScore;

    return { post, score: total };
  });

  scored.sort((a, b) => b.score - a.score);

  // Diversity pass: avoid >2 consecutive items of the exact same PostKind
  const pool = scored.map((item) => item.post);
  const arranged: FeedPost[] = [];
  const lastKinds: PostKind[] = [];

  while (pool.length > 0) {
    const streakSame =
      lastKinds.length >= 2 &&
      lastKinds[lastKinds.length - 1] === lastKinds[lastKinds.length - 2];
    const forbiddenKind = streakSame ? lastKinds[lastKinds.length - 1] : null;

    let pickIdx = 0;
    if (forbiddenKind) {
      const altIdx = pool.findIndex((p) => p.kind !== forbiddenKind);
      if (altIdx !== -1 && altIdx <= 5) {
        pickIdx = altIdx;
      }
    }

    const [chosen] = pool.splice(pickIdx, 1);
    arranged.push(chosen);
    lastKinds.push(chosen.kind);
  }

  return arranged;
}
