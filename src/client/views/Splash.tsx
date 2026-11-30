import { requestExpandedMode } from '@devvit/web/client';
import { useEffect, useState, type MouseEvent } from 'react';
import type { InitResponse } from '../../shared/api';
import { formatTime } from '../../shared/score';
import { countWord, shortDate } from '../art/format';
import { Scene } from '../art/Scene';
import { CairnDefs } from '../art/StoneArt';
import { Wordmark } from '../art/Wordmark';
import { CairnPortrait } from '../components/CairnPortrait';
import { Grade } from '../components/Grade';

export const Splash = () => {
  const [data, setData] = useState<InitResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/init');
        const json = (await res.json()) as
          InitResponse | { status: 'error'; message: string };
        if (!res.ok || !('type' in json)) {
          throw new Error(
            'message' in json ? json.message : 'Could not load Cairn'
          );
        }
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load Cairn');
      }
    };
    void load();
  }, []);

  const solved = Boolean(data?.player?.solvedAt);
  const open = (event: MouseEvent) =>
    requestExpandedMode(event.nativeEvent, 'game');
  const stones = data?.puzzle.stones.length ?? 0;
  const headline = solved
    ? 'You reached the top.'
    : `${countWord(stones)} stones. One outline.`;
  const attribution =
    data?.puzzle.source.type === 'community'
      ? `Left by u/${data.puzzle.source.username}`
      : null;

  return (
    <div className="cairn-shell splash">
      <CairnDefs />
      <Scene
        seed={data?.date ?? 'cairn'}
        horizon={0.9}
        className="splash-scene"
      />
      <div className="splash-grid">
        <header className="splash-top">
          <Wordmark />
          {data ? (
            <p className="splash-date">
              <time dateTime={data.date}>{shortDate(data.date)}</time>
              <Grade difficulty={data.puzzle.difficulty} />
            </p>
          ) : null}
        </header>

        <div
          className="splash-stage"
          onClick={data ? open : undefined}
          aria-hidden="true"
        >
          {data ? (
            <CairnPortrait
              puzzle={data.puzzle}
              placements={solved ? (data.player?.placements ?? null) : null}
              animate
              className="splash-portrait"
            />
          ) : (
            <div className="splash-loading">{error ? '' : <span />}</div>
          )}
        </div>

        <div className="splash-copy">
          {data ? (
            <>
              <h2 className="splash-headline">{headline}</h2>
              <p className="splash-sub">
                {solved && data.player?.timeMs != null ? (
                  <>
                    Stacked in{' '}
                    <b className="tabular">{formatTime(data.player.timeMs)}</b>
                    {data.player.topples === 0
                      ? ', clean'
                      : `, ${data.player.topples} fell`}
                    {data.loggedIn && data.streak > 0
                      ? ` · ${data.streak}-day trail`
                      : ''}
                  </>
                ) : (
                  <>
                    Fit them, keep them standing.{' '}
                    <span className="splash-count">
                      {data.todaySolves === 0
                        ? 'Be the first up today.'
                        : `${data.todaySolves} ${data.todaySolves === 1 ? 'redditor has' : 'redditors have'} topped it.`}
                    </span>
                  </>
                )}
              </p>
            </>
          ) : (
            <p className="splash-sub">
              {error ?? 'Carrying today’s stones up…'}
            </p>
          )}
          <button
            type="button"
            className="slab slab-cta"
            onClick={open}
            disabled={!data}
          >
            {solved ? 'See your cairn' : 'Start stacking'}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h13M13 6.5 18.5 12 13 17.5" />
            </svg>
          </button>
          {attribution ? <p className="splash-credit">{attribution}</p> : null}
        </div>
      </div>
    </div>
  );
};
