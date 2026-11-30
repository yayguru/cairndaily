import { formatTime } from '../../shared/score';
import type { LeaderboardEntry } from '../../shared/types';

type LeaderboardProps = {
  entries: LeaderboardEntry[];
  streaks?: { username: string; count: number }[];
};

export const Leaderboard = ({ entries, streaks = [] }: LeaderboardProps) => {
  return (
    <div className="grid gap-4 sm:grid-cols-2 w-full text-sm">
      <section>
        <h2 className="wordmark text-lg mb-2">Today</h2>
        {entries.length === 0 ? (
          <p style={{ color: 'var(--ink-soft)' }}>No stacks recorded yet.</p>
        ) : (
          <ol className="space-y-1">
            {entries.map((entry, index) => (
              <li key={`${entry.username}-${index}`} className="flex justify-between gap-3">
                <span>
                  {index + 1}. u/{entry.username}
                </span>
                <span className="tabular-nums">
                  {formatTime(entry.timeMs)} · {entry.topples}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
      {streaks.length > 0 ? (
        <section>
          <h2 className="wordmark text-lg mb-2">Streaks</h2>
          <ol className="space-y-1">
            {streaks.map((entry, index) => (
              <li key={`${entry.username}-${index}`} className="flex justify-between gap-3">
                <span>
                  {index + 1}. u/{entry.username}
                </span>
                <span className="tabular-nums">{entry.count}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
};
