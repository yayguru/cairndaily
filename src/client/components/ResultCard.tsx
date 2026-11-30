import { formatTime } from '../../shared/score';
import type { LeaderboardEntry, Puzzle } from '../../shared/types';
import { Leaderboard } from './Leaderboard';
import { SilhouetteMark } from './SilhouetteMark';

type ResultCardProps = {
  puzzle: Puzzle;
  timeMs: number;
  topples: number;
  streak: number;
  share: string;
  loggedIn: boolean;
  leaderboard: LeaderboardEntry[];
  onShare: () => void;
  onCopy: () => void;
  onWorkshop: () => void;
  shareStatus: string | null;
};

export const ResultCard = ({
  puzzle,
  timeMs,
  topples,
  streak,
  share,
  loggedIn,
  leaderboard,
  onShare,
  onCopy,
  onWorkshop,
  shareStatus,
}: ResultCardProps) => {
  const leftBy =
    puzzle.source.type === 'community' ? `Left by u/${puzzle.source.username}` : 'Generated for today';

  return (
    <section
      className="rounded-2xl p-5 flex flex-col gap-4 w-full max-w-xl"
      style={{ background: 'var(--highlight)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="wordmark text-2xl">Stacked</h2>
          <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
            {formatTime(timeMs)} · {topples} {topples === 1 ? 'topple' : 'topples'} · streak {streak}
          </p>
          <p className="text-sm mt-1">{leftBy}</p>
        </div>
        <SilhouetteMark puzzle={puzzle} className="opacity-80" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="primary-btn" onClick={onShare} disabled={!loggedIn}>
          Comment this result
        </button>
        <button type="button" className="ghost-btn" onClick={onCopy}>
          Copy
        </button>
        <button type="button" className="ghost-btn" onClick={onWorkshop}>
          Leave a cairn for tomorrow
        </button>
      </div>
      {!loggedIn ? (
        <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
          Log in to Reddit to keep a streak, post a comment, and appear on the board.
        </p>
      ) : null}
      {shareStatus ? (
        <p className="text-sm">{shareStatus}</p>
      ) : null}
      <pre className="text-xs whitespace-pre-wrap m-0" style={{ color: 'var(--ink-soft)' }}>
        {share}
      </pre>
      <Leaderboard entries={leaderboard} />
    </section>
  );
};
