import { generateDaily } from '../../shared/generator';
import type { LeaderboardEntry, PlayerDaily, Puzzle, StreakRecord } from '../../shared/types';
import type { RedisLike } from './redis-like';

const keys = {
  puzzle: (date: string) => `puzzle:${date}`,
  player: (date: string, userId: string) => `play:${date}:${userId}`,
  streak: (userId: string) => `streak:${userId}`,
  userName: (userId: string) => `user:${userId}`,
  lbTime: (date: string) => `lb:time:${date}`,
  lbTopples: (date: string) => `lb:topples:${date}`,
  lbStreak: () => 'lb:streak',
  solves: (date: string) => `stats:solves:${date}`,
  queue: () => 'queue:cairns',
  post: (date: string) => `post:${date}`,
};

export async function rememberUsername(
  redis: RedisLike,
  userId: string,
  username: string
): Promise<void> {
  await redis.set(keys.userName(userId), username);
}

export async function usernameOf(redis: RedisLike, userId: string): Promise<string> {
  return (await redis.get(keys.userName(userId))) ?? 'unknown';
}

export async function getOrCreatePuzzle(
  redis: RedisLike,
  date: string
): Promise<Puzzle> {
  const existing = await redis.get(keys.puzzle(date));
  if (existing) {
    return JSON.parse(existing) as Puzzle;
  }

  const queued = await readQueue(redis);
  const first = queued[0];
  if (first) {
    try {
      const community = JSON.parse(first) as Puzzle;
      community.date = date;
      await redis.set(keys.puzzle(date), JSON.stringify(community));
      await writeQueue(redis, queued.slice(1));
      return community;
    } catch {
      await writeQueue(redis, queued.slice(1));
    }
  }

  const generated = generateDaily(date);
  await redis.set(keys.puzzle(date), JSON.stringify(generated));
  return generated;
}

export async function getPlayer(
  redis: RedisLike,
  date: string,
  userId: string
): Promise<PlayerDaily | null> {
  const raw = await redis.get(keys.player(date, userId));
  if (!raw) return null;
  return JSON.parse(raw) as PlayerDaily;
}

export async function setPlayer(
  redis: RedisLike,
  date: string,
  userId: string,
  player: PlayerDaily
): Promise<void> {
  await redis.set(keys.player(date, userId), JSON.stringify(player));
}

export async function getStreak(redis: RedisLike, userId: string): Promise<StreakRecord | null> {
  const raw = await redis.get(keys.streak(userId));
  if (!raw) return null;
  return JSON.parse(raw) as StreakRecord;
}

export async function setStreak(
  redis: RedisLike,
  userId: string,
  streak: StreakRecord
): Promise<void> {
  await redis.set(keys.streak(userId), JSON.stringify(streak));
  await redis.zAdd(keys.lbStreak(), { member: userId, score: streak.count });
}

export async function recordSolve(
  redis: RedisLike,
  date: string,
  userId: string,
  timeMs: number,
  topples: number
): Promise<void> {
  const existing = await redis.zScore(keys.lbTime(date), userId);
  if (existing === undefined || timeMs < existing) {
    await redis.zAdd(keys.lbTime(date), { member: userId, score: timeMs });
    await redis.zAdd(keys.lbTopples(date), { member: userId, score: topples });
  }
  if (existing === undefined) {
    await redis.incrBy(keys.solves(date), 1);
  }
}

export async function dailyLeaderboard(
  redis: RedisLike,
  date: string,
  limit = 10
): Promise<LeaderboardEntry[]> {
  const userIds = await redis.zRange(keys.lbTime(date), 0, limit - 1);
  const entries: LeaderboardEntry[] = [];
  for (const userId of userIds) {
    const timeMs = (await redis.zScore(keys.lbTime(date), userId)) ?? 0;
    const topples = (await redis.zScore(keys.lbTopples(date), userId)) ?? 0;
    entries.push({
      username: await usernameOf(redis, userId),
      timeMs,
      topples,
    });
  }
  return entries;
}

export async function streakLeaderboard(
  redis: RedisLike,
  limit = 10
): Promise<{ username: string; count: number }[]> {
  const userIds = await redis.zRange(keys.lbStreak(), 0, limit - 1, { reverse: true });
  const entries: { username: string; count: number }[] = [];
  for (const userId of userIds) {
    const count = (await redis.zScore(keys.lbStreak(), userId)) ?? 0;
    entries.push({ username: await usernameOf(redis, userId), count });
  }
  return entries;
}

export async function solveCount(redis: RedisLike, date: string): Promise<number> {
  return Number((await redis.get(keys.solves(date))) ?? '0') || 0;
}

async function readQueue(redis: RedisLike): Promise<string[]> {
  const raw = await redis.get(keys.queue());
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

async function writeQueue(redis: RedisLike, items: string[]): Promise<void> {
  await redis.set(keys.queue(), JSON.stringify(items));
}

export async function enqueueCairn(redis: RedisLike, puzzle: Puzzle): Promise<number> {
  const items = await readQueue(redis);
  items.push(JSON.stringify(puzzle));
  await writeQueue(redis, items);
  return items.length;
}

export async function queueLength(redis: RedisLike): Promise<number> {
  return (await readQueue(redis)).length;
}

export async function getPostId(redis: RedisLike, date: string): Promise<string | undefined> {
  return redis.get(keys.post(date));
}

export async function setPostId(redis: RedisLike, date: string, postId: string): Promise<void> {
  await redis.set(keys.post(date), postId);
}
