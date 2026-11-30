import { Hono } from 'hono';
import type { ErrorResponse, SolveRequest, SubmitCairnRequest } from '../../shared/api';
import { devvitRuntime } from '../core/devvit-runtime';
import {
  handleInit,
  handleLeaderboard,
  handleShare,
  handleSolve,
  handleStart,
  handleSubmitCairn,
  handleWorkshopPalette,
} from '../core/handlers';

export const api = new Hono();

api.get('/init', async (c) => {
  const result = await handleInit(devvitRuntime());
  return c.json(result.body, result.status);
});

api.post('/start', async (c) => {
  const result = await handleStart(devvitRuntime());
  return c.json(result.body, result.status);
});

api.post('/solve', async (c) => {
  const request = await c.req.json<SolveRequest & { topples?: number }>();
  const result = await handleSolve(devvitRuntime(), request);
  return c.json(result.body, result.status);
});

api.post('/share', async (c) => {
  const result = await handleShare(devvitRuntime());
  return c.json(result.body, result.status);
});

api.post('/submit-cairn', async (c) => {
  const request = await c.req.json<SubmitCairnRequest>();
  const result = await handleSubmitCairn(devvitRuntime(), request);
  return c.json(result.body, result.status);
});

api.get('/leaderboard', async (c) => {
  const result = await handleLeaderboard(devvitRuntime());
  return c.json(result.body, result.status);
});

api.get('/workshop', async (c) => {
  const result = await handleWorkshopPalette(devvitRuntime());
  return c.json(result.body, result.status);
});

void ({} as ErrorResponse);
