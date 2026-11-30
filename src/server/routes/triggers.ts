import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { utcDateKey } from '../../shared/date';
import { devvitRuntime } from '../core/devvit-runtime';
import { handleCreateDailyPost } from '../core/handlers';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const input = await c.req.json<OnAppInstallRequest>();
    const rt = devvitRuntime();
    const date = utcDateKey();
    const result = await handleCreateDailyPost(
      { ...rt, context: { ...rt.context, postDate: date } },
      false
    );
    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Cairn post ${result.postId} in r/${context.subredditName} (${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'Failed to create the first Cairn post' },
      400
    );
  }
});
