import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { utcDateKey } from '../../shared/date';
import { devvitRuntime } from '../core/devvit-runtime';
import { handleCreateDailyPost } from '../core/handlers';

export const scheduler = new Hono();

scheduler.post('/daily-post', async (c) => {
  try {
    const rt = devvitRuntime();
    const date = utcDateKey();
    const result = await handleCreateDailyPost(
      { ...rt, context: { ...rt.context, postDate: date } },
      false
    );
    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: result.created
          ? `Posted ${result.title} (${result.postId})`
          : `Already posted ${result.title}`,
      },
      200
    );
  } catch (error) {
    console.error(`daily-post failed: ${error}`);
    return c.json<TriggerResponse>(
      { status: 'error', message: 'Failed to post today’s cairn' },
      400
    );
  }
});
