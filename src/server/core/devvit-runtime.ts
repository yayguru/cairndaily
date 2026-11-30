import { context, reddit, redis } from '@devvit/web/server';
import type { RedisLike, ZMember } from './redis-like';
import type { RedditLike, Runtime } from './runtime';

function asRecord(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === 'string') out[key] = entry;
  }
  return out;
}

function postDateFromContext(): string | undefined {
  const bag = context as unknown as {
    postData?: unknown;
    post?: { postData?: unknown };
  };
  const record = asRecord(bag.postData) ?? asRecord(bag.post?.postData);
  return record?.date;
}

function commentId(id: string): `t3_${string}` | `t1_${string}` {
  if (id.startsWith('t1_')) {
    return id as `t1_${string}`;
  }
  if (id.startsWith('t3_')) {
    return id as `t3_${string}`;
  }
  return `t3_${id}`;
}

const redisAdapter: RedisLike = {
  async get(key) {
    const value = await redis.get(key);
    return value ?? undefined;
  },
  async set(key, value) {
    await redis.set(key, value);
  },
  async del(...keys) {
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  },
  async incrBy(key, n) {
    return redis.incrBy(key, n);
  },
  async zAdd(key, member: ZMember) {
    await redis.zAdd(key, member);
  },
  async zRange(key, start, stop, options) {
    const raw = await redis.zRange(key, start, stop, {
      by: 'rank',
      reverse: options?.reverse ?? false,
    });
    return raw.map((entry) => entry.member);
  },
  async zScore(key, member) {
    const value = await redis.zScore(key, member);
    return value ?? undefined;
  },
};

const redditAdapter: RedditLike = {
  async getCurrentUsername() {
    return (await reddit.getCurrentUsername()) ?? undefined;
  },
  async submitComment(opts) {
    await reddit.submitComment({ id: commentId(opts.id), text: opts.text });
  },
  async setUserFlair(opts) {
    await reddit.setUserFlair({
      subredditName: opts.subredditName,
      username: opts.username,
      text: opts.text,
    });
  },
  async submitCustomPost(opts) {
    const post = await reddit.submitCustomPost({
      title: opts.title,
      postData: opts.postData,
    });
    return { id: post.id };
  },
};

export function devvitRuntime(): Runtime {
  return {
    redis: redisAdapter,
    reddit: redditAdapter,
    context: {
      postId: context.postId,
      userId: context.userId,
      subredditName: context.subredditName,
      postDate: postDateFromContext(),
    },
    now: () => Date.now(),
  };
}
