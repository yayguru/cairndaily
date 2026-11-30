import { forwardRef } from 'react';
import { formatTime } from '../../shared/score';
import type { LeaderboardEntry, Placement, Puzzle } from '../../shared/types';
import { gradeName, shortDate } from '../art/format';
import { CairnGlyph } from '../art/Wordmark';
import { CairnPortrait } from './CairnPortrait';
import { Leaderboard, TrailMarkers } from './Leaderboard';

type ResultCardProps = {
  puzzle: Puzzle;
  placements: Placement[];
  timeMs: number;
  topples: number;
  streak: number;
  share: string;
  loggedIn: boolean;
  username: string;
  leaderboard: LeaderboardEntry[];
  streaks?: { username: string; count: number }[];
  logStatus?: 'idle' | 'loading' | 'ready' | 'error';
  onShare: () => void;
  onCopy: () => void;
  onWorkshop: () => void;
  shareStatus: string | null;
};

function verdict(topples: number): string {
  if (topples === 0) return 'Not one stone fell.';
  if (topples === 1) return 'One stone fell along the way.';
  if (topples < 4) return `${topples} stones fell along the way.`;
  return `${topples} topples. The hill fought back.`;
}

export const ResultCard = forwardRef<HTMLElement, ResultCardProps>(
  function ResultCard(
    {
      puzzle,
      placements,
      timeMs,
      topples,
      streak,
      share,
      loggedIn,
      username,
      leaderboard,
      streaks = [],
      logStatus = 'ready',
      onShare,
      onCopy,
      onWorkshop,
      shareStatus,
    },
    ref
  ) {
    const rank = leaderboard.findIndex((entry) => entry.username === username);
    const leftBy =
      puzzle.source.type === 'community'
        ? `Left by u/${puzzle.source.username}`
        : 'Today’s outline';

    return (
      <section
        ref={ref}
        className="result"
        aria-labelledby="result-title"
        tabIndex={-1}
      >
        <article className="summit-card">
          <header className="summit-head">
            <span className="summit-brand">
              <CairnGlyph />
              Cairn
            </span>
            <time dateTime={puzzle.date}>{shortDate(puzzle.date)}</time>
          </header>
          <div className="summit-body">
            <CairnPortrait
              puzzle={puzzle}
              placements={placements}
              className="summit-portrait"
              animate
            />
            <div className="summit-copy">
              <h2 id="result-title" className="summit-title">
                Stacked
              </h2>
              <p className="summit-time tabular">{formatTime(timeMs)}</p>
              <p className="summit-verdict">{verdict(topples)}</p>
              <dl className="summit-facts">
                <div>
                  <dt>Grade</dt>
                  <dd>{gradeName(puzzle.difficulty)}</dd>
                </div>
                <div>
                  <dt>Trail</dt>
                  <dd>
                    <TrailMarkers streak={streak} doneToday /> {streak}
                  </dd>
                </div>
                {rank >= 0 ? (
                  <div>
                    <dt>Register</dt>
                    <dd>No. {rank + 1} today</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>
          <footer className="summit-foot">
            <span>{loggedIn ? `u/${username}` : 'Stacked on Reddit'}</span>
            <span>{leftBy}</span>
          </footer>
        </article>

        <div className="result-actions">
          <button
            type="button"
            className="slab"
            onClick={onShare}
            disabled={!loggedIn}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5.5h14v10H11l-4 3.5v-3.5H5z" />
            </svg>
            Comment your cairn
          </button>
          <button type="button" className="slab slab-quiet" onClick={onCopy}>
            Copy
          </button>
        </div>
        <p className="result-status" role="status">
          {shareStatus ??
            (!loggedIn
              ? 'Log in to Reddit to keep a trail, comment, and sign the register.'
              : '')}
        </p>

        <figure
          className="comment-preview"
          aria-label="What the comment will say"
        >
          <figcaption>
            <span className="comment-avatar" aria-hidden="true" />
            <strong>u/{loggedIn ? username : 'you'}</strong>
            <span>· your comment</span>
          </figcaption>
          <pre>{share}</pre>
        </figure>

        <Leaderboard
          entries={leaderboard}
          streaks={streaks}
          you={username}
          status={logStatus}
        />

        <aside className="workshop-invite">
          <p>
            <strong>Leave a cairn for tomorrow.</strong> Build one that stands
            on its own, and it may become the next day’s puzzle, signed with
            your name.
          </p>
          <button
            type="button"
            className="slab slab-quiet"
            onClick={onWorkshop}
          >
            Open the workshop
          </button>
        </aside>
      </section>
    );
  }
);
