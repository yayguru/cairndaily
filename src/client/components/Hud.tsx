import { formatDisplayDate } from '../../shared/date';
import { formatTime } from '../../shared/score';

type HudProps = {
  date: string;
  timeMs: number;
  topples: number;
  streak: number;
  difficulty: number;
  onRotate: () => void;
  onUndo: () => void;
  onReset: () => void;
  canUndo: boolean;
};

export const Hud = ({
  date,
  timeMs,
  topples,
  streak,
  difficulty,
  onRotate,
  onUndo,
  onReset,
  canUndo,
}: HudProps) => {
  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="wordmark text-2xl leading-none">Cairn</div>
          <div className="text-sm" style={{ color: 'var(--ink-soft)' }}>
            {formatDisplayDate(date)} · difficulty {difficulty}/5
          </div>
        </div>
        <div className="text-right text-sm tabular-nums" style={{ color: 'var(--ink-soft)' }}>
          <div>time {formatTime(timeMs)}</div>
          <div>
            {topples} {topples === 1 ? 'topple' : 'topples'} · streak {streak}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        <button type="button" className="ghost-btn" onClick={onRotate}>
          Rotate
        </button>
        <button type="button" className="ghost-btn" onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" className="ghost-btn" onClick={onReset}>
          Reset
        </button>
      </div>
    </div>
  );
};
