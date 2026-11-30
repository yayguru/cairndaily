import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateSolution } from '../shared/board';
import { findSolution } from '../shared/solver';
import {
  handleInit,
  handleShare,
  handleSolve,
  handleStart,
  handleSubmitCairn,
} from './core/handlers';
import { MemoryRedis } from './core/memory-redis';
import type { RedditLike, Runtime } from './core/runtime';

function makeRuntime(opts: {
  redis: MemoryRedis;
  userId?: string;
  username?: string;
  now: number;
  postId?: string;
  comments?: string[];
}): Runtime {
  const comments = opts.comments ?? [];
  const reddit: RedditLike = {
    async getCurrentUsername() {
      return opts.username ?? 'tester';
    },
    async submitComment({ text }) {
      comments.push(text);
    },
    async setUserFlair() {
      // no-op in tests
    },
    async submitCustomPost({ title }) {
      return { id: `post-${title}` };
    },
  };
  return {
    redis: opts.redis,
    reddit,
    context: {
      postId: opts.postId ?? 't3_preview',
      userId: opts.userId,
      subredditName: 'cairndaily',
      postDate: '2026-12-01',
    },
    now: () => opts.now,
  };
}

describe('server handlers', () => {
  it('scores a first solve, keeps streaks, and is idempotent', async () => {
    const redis = new MemoryRedis();
    const comments: string[] = [];
    const day1 = makeRuntime({
      redis,
      userId: 'u1',
      username: 'stone',
      now: Date.parse('2026-12-01T00:05:00.000Z'),
      comments,
    });
    const init = await handleInit(day1);
    assert.equal(init.status, 200);
    if (init.body.status === 'error') throw new Error(init.body.message);
    const start = await handleStart(day1);
    assert.equal(start.status, 200);

    const later: Runtime = { ...day1, now: () => Date.parse('2026-12-01T00:05:18.000Z') };
    const puzzle = init.body.puzzle;
    const solution = findSolution(puzzle);
    assert.ok(solution);
    assert.deepEqual(validateSolution(puzzle, solution ?? []), { ok: true });
    const solved = await handleSolve(later, { placements: solution ?? [], topples: 1 });
    assert.equal(solved.status, 200);
    if (solved.body.status === 'error') throw new Error(solved.body.message);
    assert.equal(solved.body.alreadySolved, false);
    assert.equal(solved.body.streak, 1);
    assert.equal(solved.body.timeMs, 18_000);
    assert.equal(solved.body.topples, 1);

    const again = await handleSolve(later, { placements: solution ?? [], topples: 9 });
    if (again.body.status === 'error') throw new Error(again.body.message);
    assert.equal(again.body.alreadySolved, true);
    assert.equal(again.body.timeMs, 18_000);
    assert.equal(again.body.topples, 1);

    const share = await handleShare(later);
    if (share.body.status === 'error') throw new Error(share.body.message);
    assert.equal(share.body.posted, true);
    assert.ok(comments[0]?.includes('Cairn — 2026-12-01'));

    const day2redis = redis;
    const day2 = makeRuntime({
      redis: day2redis,
      userId: 'u1',
      username: 'stone',
      now: Date.parse('2026-12-02T00:01:00.000Z'),
    });
    day2.context.postDate = '2026-12-02';
    const init2 = await handleInit(day2);
    if (init2.body.status === 'error') throw new Error(init2.body.message);
    await handleStart(day2);
    const later2: Runtime = { ...day2, now: () => Date.parse('2026-12-02T00:01:12.000Z') };
    const solution2 = findSolution(init2.body.puzzle);
    const solved2 = await handleSolve(later2, { placements: solution2 ?? [], topples: 0 });
    if (solved2.body.status === 'error') throw new Error(solved2.body.message);
    assert.equal(solved2.body.streak, 2);
  });

  it('queues a community cairn after a valid workshop stack', async () => {
    const redis = new MemoryRedis();
    const rt = makeRuntime({
      redis,
      userId: 'u2',
      username: 'hiker',
      now: Date.parse('2026-12-01T12:00:00.000Z'),
    });
    const result = await handleSubmitCairn(rt, {
      submission: {
        width: 4,
        height: 3,
        stones: [
          { id: 'a', color: 'sandstone', cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }] },
          { id: 'b', color: 'slate', cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }] },
          { id: 'c', color: 'moss', cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }] },
        ],
        placements: [
          { stoneId: 'a', rotation: 0, origin: { x: 0, y: 0 } },
          { stoneId: 'b', rotation: 0, origin: { x: 2, y: 0 } },
          { stoneId: 'c', rotation: 0, origin: { x: 1, y: 1 } },
        ],
      },
    });
    assert.equal(result.status, 200);
    if (result.body.status === 'error') throw new Error(result.body.message);
    assert.equal(result.body.accepted, true);
    assert.equal(result.body.queueLength, 1);
  });
});
