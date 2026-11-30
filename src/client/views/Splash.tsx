import { requestExpandedMode } from '@devvit/web/client';
import { useEffect, useState } from 'react';
import type { InitResponse } from '../../shared/api';
import { formatDisplayDate } from '../../shared/date';
import { SilhouetteMark } from '../components/SilhouetteMark';

export const Splash = () => {
  const [data, setData] = useState<InitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/init');
        const json = (await res.json()) as InitResponse | { status: 'error'; message: string };
        if (!res.ok || !('type' in json)) {
          throw new Error('message' in json ? json.message : 'Could not load Cairn');
        }
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load Cairn');
      }
    };
    void load();
  }, []);

  const solved = Boolean(data?.player?.solvedAt);
  const attribution =
    data?.puzzle.source.type === 'community'
      ? `Left by u/${data.puzzle.source.username}`
      : 'A new cairn every UTC day';

  return (
    <div className="cairn-shell flex flex-col items-center justify-center min-h-full px-5 py-6 gap-4 text-center">
      <p className="wordmark text-4xl m-0">Cairn</p>
      <p className="text-base m-0 max-w-sm" style={{ color: 'var(--ink-soft)' }}>
        Stack today’s stones. Leave one for tomorrow.
      </p>
      {data ? (
        <>
          <div style={{ color: 'var(--ink)' }}>
            <SilhouetteMark puzzle={data.puzzle} className="mx-auto" />
          </div>
          <p className="text-sm m-0" style={{ color: 'var(--ink-soft)' }}>
            {formatDisplayDate(data.date)} · {attribution}
          </p>
          <p className="text-sm m-0" style={{ color: 'var(--ink-soft)' }}>
            {data.todaySolves} stacked today
            {data.loggedIn ? ` · your streak ${data.streak}` : ''}
            {solved ? ' · you already stacked this one' : ''}
          </p>
        </>
      ) : (
        <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
          {error ?? 'Lifting today’s stones…'}
        </p>
      )}
      <button
        type="button"
        className="primary-btn"
        onClick={(event) => requestExpandedMode(event.nativeEvent, 'game')}
      >
        {solved ? 'See your stack' : 'Stack today’s cairn'}
      </button>
    </div>
  );
};
