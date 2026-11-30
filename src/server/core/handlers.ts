import { utcDateKey, isValidDateKey, formatDisplayDate } from '../../shared/date';
import { generateDaily, workshopPalette } from '../../shared/generator';
import { flairText, nextStreak, shareText } from '../../shared/score';
import { validateSolution } from '../../shared/board';
import { workshopToPuzzle } from '../../shared/workshop';
import type {
  ErrorResponse,
  InitResponse,
  LeaderboardResponse,
  ShareResponse,
  SolveRequest,
  SolveResponse,
  StartResponse,
  SubmitCairnRequest,
  SubmitCairnResponse,
} from '../../shared/api';
import type { PlayerDaily } from '../../shared/types';
import type { Runtime } from './runtime';
import {
  dailyLeaderboard,
  enqueueCairn,
  getOrCreatePuzzle,
  getPlayer,
  getPostId,
  getStreak,
  queueLength,
  recordSolve,
  rememberUsername,
  setPlayer,
  setPostId,
  setStreak,
  solveCount,
  streakLeaderboard,
} from './store';

export type HttpStatus = 200 | 400 | 401 | 404 | 500;
export type JsonResult<T> = { status: HttpStatus; body: T | ErrorResponse };

function error(status: HttpStatus, message: string): JsonResult<never> {
  return { status, body: { status: 'error', message } };
}

export function dateFromRuntime(rt: Runtime): string {
  const fromPost = rt.context.postDate;
  if (fromPost && isValidDateKey(fromPost)) {
    return fromPost;
  }
  return utcDateKey(new Date(rt.now()));
}

export async function handleInit(rt: Runtime): Promise<JsonResult<InitResponse>> {
  const date = dateFromRuntime(rt);
  const puzzle = await getOrCreatePuzzle(rt.redis, date);
  const username = (await rt.reddit.getCurrentUsername()) ?? 'anonymous';
  const loggedIn = Boolean(rt.context.userId);
  if (rt.context.userId) {
    await rememberUsername(rt.redis, rt.context.userId, username);
  }
  const player = rt.context.userId
    ? await getPlayer(rt.redis, date, rt.context.userId)
    : null;
  const streak = rt.context.userId
    ? ((await getStreak(rt.redis, rt.context.userId))?.count ?? 0)
    : 0;
  const leaderboard = await dailyLeaderboard(rt.redis, date);
  const todaySolves = await solveCount(rt.redis, date);

  return {
    status: 200,
    body: {
      type: 'init',
      postId: rt.context.postId ?? 'preview',
      date,
      username,
      loggedIn,
      puzzle,
      player,
      streak,
      solvedCount: todaySolves,
      leaderboard,
      todaySolves,
    },
  };
}

export async function handleStart(rt: Runtime): Promise<JsonResult<StartResponse>> {
  if (!rt.context.userId) {
    return error(401, 'Log in to Reddit to save a run.');
  }
  const date = dateFromRuntime(rt);
  const existing = await getPlayer(rt.redis, date, rt.context.userId);
  if (existing?.startedAt) {
    return { status: 200, body: { type: 'start', startedAt: existing.startedAt } };
  }
  const startedAt = rt.now();
  const player: PlayerDaily = existing
    ? { ...existing, startedAt }
    : { startedAt, solvedAt: null, placements: [], topples: 0, timeMs: null };
  await setPlayer(rt.redis, date, rt.context.userId, player);
  return { status: 200, body: { type: 'start', startedAt } };
}

export async function handleSolve(
  rt: Runtime,
  request: SolveRequest & { topples?: number }
): Promise<JsonResult<SolveResponse>> {
  if (!rt.context.userId) {
    return error(401, 'Log in to Reddit to submit a solve.');
  }
  const date = dateFromRuntime(rt);
  const puzzle = await getOrCreatePuzzle(rt.redis, date);
  const existing = await getPlayer(rt.redis, date, rt.context.userId);
  const startedAt = existing?.startedAt ?? rt.now();
  const timeMs = Math.max(1_000, rt.now() - startedAt);

  if (existing?.solvedAt && existing.timeMs !== null) {
    const streak = (await getStreak(rt.redis, rt.context.userId))?.count ?? 0;
    return {
      status: 200,
      body: {
        type: 'solve',
        timeMs: existing.timeMs,
        topples: existing.topples,
        streak,
        alreadySolved: true,
        leaderboard: await dailyLeaderboard(rt.redis, date),
        share: shareText({
          puzzle,
          timeMs: existing.timeMs,
          topples: existing.topples,
          streak,
        }),
        flair: flairText(streak),
      },
    };
  }

  const verdict = validateSolution(puzzle, request.placements ?? []);
  if (!verdict.ok) {
    return error(400, `That stack is not a solution (${verdict.reason}).`);
  }

  const topples = Math.max(0, Math.floor(request.topples ?? 0));
  const streak = nextStreak(await getStreak(rt.redis, rt.context.userId), date);
  const player: PlayerDaily = {
    startedAt,
    solvedAt: rt.now(),
    placements: request.placements,
    topples,
    timeMs,
  };
  await setPlayer(rt.redis, date, rt.context.userId, player);
  await setStreak(rt.redis, rt.context.userId, streak);
  await recordSolve(rt.redis, date, rt.context.userId, timeMs, topples);

  const username = (await rt.reddit.getCurrentUsername()) ?? 'player';
  await rememberUsername(rt.redis, rt.context.userId, username);
  if (rt.context.subredditName) {
    try {
      await rt.reddit.setUserFlair({
        subredditName: rt.context.subredditName,
        username,
        text: flairText(streak.count),
      });
    } catch (err) {
      console.warn('setUserFlair failed', err);
    }
  }

  return {
    status: 200,
    body: {
      type: 'solve',
      timeMs,
      topples,
      streak: streak.count,
      alreadySolved: false,
      leaderboard: await dailyLeaderboard(rt.redis, date),
      share: shareText({ puzzle, timeMs, topples, streak: streak.count }),
      flair: flairText(streak.count),
    },
  };
}

export async function handleShare(rt: Runtime): Promise<JsonResult<ShareResponse>> {
  if (!rt.context.userId || !rt.context.postId) {
    return error(401, 'Log in on a Reddit post to share a comment.');
  }
  const date = dateFromRuntime(rt);
  const puzzle = await getOrCreatePuzzle(rt.redis, date);
  const player = await getPlayer(rt.redis, date, rt.context.userId);
  if (!player?.solvedAt || player.timeMs === null) {
    return error(400, 'Solve today’s cairn before sharing a result.');
  }
  const streak = (await getStreak(rt.redis, rt.context.userId))?.count ?? 0;
  const text = shareText({
    puzzle,
    timeMs: player.timeMs,
    topples: player.topples,
    streak,
  });
  try {
    await rt.reddit.submitComment({ id: rt.context.postId, text });
    return {
      status: 200,
      body: {
        type: 'share',
        posted: true,
        text,
        message: 'Result posted as a comment.',
      },
    };
  } catch (err) {
    console.warn('submitComment failed', err);
    return {
      status: 200,
      body: {
        type: 'share',
        posted: false,
        text,
        message: 'Could not post a comment. Copy the result instead.',
      },
    };
  }
}

export async function handleSubmitCairn(
  rt: Runtime,
  request: SubmitCairnRequest
): Promise<JsonResult<SubmitCairnResponse>> {
  if (!rt.context.userId) {
    return error(401, 'Log in to leave a cairn for tomorrow.');
  }
  const username = (await rt.reddit.getCurrentUsername()) ?? 'anonymous';
  const id = `${rt.context.userId}-${rt.now()}`;
  const result = workshopToPuzzle(
    request.submission,
    dateFromRuntime(rt),
    username,
    id
  );
  if (!result.ok) {
    return {
      status: 200,
      body: {
        type: 'submit-cairn',
        accepted: false,
        message: result.reason,
        queueLength: await queueLength(rt.redis),
      },
    };
  }
  const length = await enqueueCairn(rt.redis, result.puzzle);
  return {
    status: 200,
    body: {
      type: 'submit-cairn',
      accepted: true,
      message: 'Your cairn is in the queue for a future day.',
      queueLength: length,
    },
  };
}

export async function handleLeaderboard(
  rt: Runtime
): Promise<JsonResult<LeaderboardResponse>> {
  const date = dateFromRuntime(rt);
  return {
    status: 200,
    body: {
      type: 'leaderboard',
      date,
      entries: await dailyLeaderboard(rt.redis, date),
      streaks: await streakLeaderboard(rt.redis),
    },
  };
}

export async function handleWorkshopPalette(
  rt: Runtime
): Promise<{ status: 200; body: { type: 'workshop-palette'; stones: ReturnType<typeof workshopPalette> } }> {
  const date = dateFromRuntime(rt);
  return {
    status: 200,
    body: { type: 'workshop-palette', stones: workshopPalette(date) },
  };
}

export async function handleCreateDailyPost(
  rt: Runtime,
  force = false
): Promise<{ postId: string; created: boolean; title: string }> {
  const date = dateFromRuntime(rt);
  const existing = await getPostId(rt.redis, date);
  if (existing && !force) {
    return { postId: existing, created: false, title: postTitle(date) };
  }
  await getOrCreatePuzzle(rt.redis, date);
  const post = await rt.reddit.submitCustomPost({
    title: postTitle(date),
    postData: { date },
  });
  await setPostId(rt.redis, date, post.id);
  return { postId: post.id, created: true, title: postTitle(date) };
}

export function postTitle(date: string): string {
  return `Cairn — ${formatDisplayDate(date)}`;
}

export { generateDaily };
