import { formatTime } from '../../shared/score';
import { shortDate } from '../art/format';
import { Wordmark } from '../art/Wordmark';
import { Grade } from './Grade';

type HudProps = {
  date: string;
  timeMs: number;
  topples: number;
  streak: number;
  difficulty: number;
  onLog?: () => void;
};

export const Hud = ({
  date,
  timeMs,
  topples,
  streak,
  difficulty,
  onLog,
}: HudProps) => (
  <header className="hud">
    <div className="hud-id">
      <Wordmark as="h1" />
      <p className="hud-date">
        <time dateTime={date}>{shortDate(date)}</time>
        <Grade difficulty={difficulty} />
      </p>
    </div>
    <dl className="hud-stats">
      <div>
        <dt>Time</dt>
        <dd className="tabular">{formatTime(timeMs)}</dd>
      </div>
      <div>
        <dt>Topples</dt>
        <dd className={`tabular ${topples > 0 ? 'has-topples' : ''}`}>
          {topples}
        </dd>
      </div>
      <div>
        <dt>Trail</dt>
        <dd className="tabular">{streak}</dd>
      </div>
    </dl>
    {onLog ? (
      <button type="button" className="text-btn hud-log" onClick={onLog}>
        Logbook
      </button>
    ) : null}
  </header>
);

type ToolbarProps = {
  onRotate: () => void;
  onUndo: () => void;
  onReset: () => void;
  canUndo: boolean;
  canReset: boolean;
};

export const Toolbar = ({
  onRotate,
  onUndo,
  onReset,
  canUndo,
  canReset,
}: ToolbarProps) => (
  <div className="toolbar" role="toolbar" aria-label="Stone tools">
    <button
      type="button"
      className="tool"
      onClick={onRotate}
      aria-keyshortcuts="R"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5V8h-3.5" />
      </svg>
      <span>Turn</span>
    </button>
    <button
      type="button"
      className="tool"
      onClick={onUndo}
      disabled={!canUndo}
      aria-keyshortcuts="Control+Z Meta+Z"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12" />
      </svg>
      <span>Lift last</span>
    </button>
    <button
      type="button"
      className="tool"
      onClick={onReset}
      disabled={!canReset}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19h16M6.5 15.5c0-1.4 1.6-2.3 3.5-2.3s3.4.9 3.4 2.3M13.8 16.2c.3-1.1 1.6-1.8 3-1.7 1.5.1 2.6.9 2.5 2M9 9.5c.2-1.2 1.4-2 2.8-1.9" />
      </svg>
      <span>Clear</span>
    </button>
  </div>
);
