import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { utcDateKey } from '../../shared/date';
import { handleCreateDailyPost } from '../core/handlers';
import { devvitRuntime } from '../core/devvit-runtime';
import { setPostId } from '../core/store';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const rt = devvitRuntime();
    const date = utcDateKey();
    const result = await handleCreateDailyPost(
      { ...rt, context: { ...rt.context, postDate: date } },
      true
    );
    await setPostId(rt.redis, date, result.postId);
    return c.json<UiResponse>(
      {
        navigateTo: `https://www.reddit.com/r/${context.subredditName}/comments/${result.postId}`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<UiResponse>({ showToast: 'Failed to create today’s Cairn post' }, 400);
  }
});
