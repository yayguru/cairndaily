import type { RedisLike } from './redis-like';

export type RedditLike = {
  getCurrentUsername(): Promise<string | undefined>;
  submitComment(opts: { id: string; text: string }): Promise<void>;
  setUserFlair(opts: {
    subredditName: string;
    username: string;
    text: string;
  }): Promise<void>;
  submitCustomPost(opts: {
    title: string;
    entry?: string;
    postData?: Record<string, string>;
  }): Promise<{ id: string }>;
};

export type AppContext = {
  postId?: string;
  userId?: string;
  subredditName?: string;
  postDate?: string;
};

export type Runtime = {
  redis: RedisLike;
  reddit: RedditLike;
  context: AppContext;
  now: () => number;
};
