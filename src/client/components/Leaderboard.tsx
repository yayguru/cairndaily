import { useId, useState } from 'react';
import { formatTime } from '../../shared/score';
import type { LeaderboardEntry } from '../../shared/types';

type LeaderboardProps = {
  entries: LeaderboardEntry[];
  streaks?: { username: string; count: number }[];
  you?: string;
  status?: 'idle' | 'loading' | 'ready' | 'error';
};

type Tab = 'today' | 'trails';

/** The summit register: today's fastest clean stacks, and the longest daily trails. */
export const Leaderboard = ({
  entries,
  streaks = [],
  you,
  status = 'ready',
}: LeaderboardProps) => {
  const [tab, setTab] = useState<Tab>('today');
  const id = useId();
  const tabs: { key: Tab; label: string }[] = [
    { key: 'today', label: 'Today’s register' },
    { key: 'trails', label: 'Longest trails' },
  ];

  return (
    <section className="logbook" aria-label="Logbook">
      <div className="logbook-tabs" role="tablist" aria-label="Logbook pages">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`${id}-${t.key}-tab`}
            aria-selected={tab === t.key}
            aria-controls={`${id}-${t.key}`}
            className="logbook-tab"
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${id}-${tab}`}
        aria-labelledby={`${id}-${tab}-tab`}
        className="logbook-page"
      >
        {tab === 'today' ? (
          entries.length === 0 ? (
            <p className="logbook-empty">
              {status === 'loading'
                ? 'Opening the book…'
                : status === 'error'
                  ? 'The register is out of reach right now.'
                  : 'No names in the book yet. The first one is yours.'}
            </p>
          ) : (
            <ol className="register">
              {entries.map((entry, index) => (
                <li
                  key={`${entry.username}-${index}`}
                  className={`register-row ${entry.username === you ? 'is-you' : ''}`}
                >
                  <span className="register-rank">{index + 1}</span>
                  <span className="register-name">u/{entry.username}</span>
                  <span
                    className="register-topples"
                    aria-label={`${entry.topples} topples`}
                  >
                    {entry.topples === 0 ? 'clean' : `${entry.topples}×`}
                  </span>
                  <span className="register-time tabular">
                    {formatTime(entry.timeMs)}
                  </span>
                </li>
              ))}
            </ol>
          )
        ) : streaks.length === 0 ? (
          <p className="logbook-empty">
            {status === 'loading'
              ? 'Opening the book…'
              : 'No trails yet. Come back tomorrow and start one.'}
          </p>
        ) : (
          <ol className="register">
            {streaks.map((entry, index) => (
              <li
                key={`${entry.username}-${index}`}
                className={`register-row ${entry.username === you ? 'is-you' : ''}`}
              >
                <span className="register-rank">{index + 1}</span>
                <span className="register-name">u/{entry.username}</span>
                <span className="register-trail" aria-hidden="true">
                  {Array.from({ length: Math.min(entry.count, 7) }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
                <span className="register-time tabular">
                  {entry.count} {entry.count === 1 ? 'day' : 'days'}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
};

/** The player's own run of days, ending today (or yesterday if today is still open). */
export const TrailMarkers = ({
  streak,
  doneToday,
}: {
  streak: number;
  doneToday: boolean;
}) => {
  const days = 7;
  const filledEnd = doneToday ? days : days - 1;
  const filledStart = Math.max(0, filledEnd - streak);
  return (
    <span className="trail" aria-label={`${streak}-day trail`}>
      {Array.from({ length: days }, (_, i) => (
        <i
          key={i}
          className={`${i >= filledStart && i < filledEnd ? 'on' : ''} ${i === days - 1 ? 'today' : ''}`}
        />
      ))}
    </span>
  );
};
