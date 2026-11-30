import { useCallback, useState } from 'react';
import type { LeaderboardResponse } from '../../shared/api';
import type { LeaderboardEntry } from '../../shared/types';

type Logbook = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  entries: LeaderboardEntry[];
  streaks: { username: string; count: number }[];
};

/** Fetches today's register and the longest trails on demand. */
export function useLogbook(initial: LeaderboardEntry[]) {
  const [book, setBook] = useState<Logbook>({
    status: 'idle',
    entries: initial,
    streaks: [],
  });
  const refresh = useCallback(async () => {
    setBook((prev) => ({
      ...prev,
      status: prev.status === 'ready' ? 'ready' : 'loading',
    }));
    try {
      const res = await fetch('/api/leaderboard');
      const data = (await res.json()) as
        LeaderboardResponse | { status: 'error'; message: string };
      if (!res.ok || !('type' in data)) throw new Error('leaderboard failed');
      setBook({
        status: 'ready',
        entries: data.entries,
        streaks: data.streaks,
      });
    } catch {
      setBook((prev) => ({ ...prev, status: 'error' }));
    }
  }, []);
  return { ...book, refresh };
}
