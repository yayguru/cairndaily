import { reddit } from '@devvit/web/server';
import { utcDateKey } from '../../shared/date';
import { postTitle } from './handlers';

export const createPost = async (date = utcDateKey()): Promise<{ id: string }> => {
  const post = await reddit.submitCustomPost({
    title: postTitle(date),
    postData: { date },
  });
  return { id: post.id };
};
