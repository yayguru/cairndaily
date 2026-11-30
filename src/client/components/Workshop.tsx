import { useMemo, useState } from 'react';
import {
  applyPlacement,
  emptyBoard,
  undoLast,
  tryPlace,
} from '../../shared/board';
import type { Cell, Placement, Rotation, StoneDef, WorkshopSubmission } from '../../shared/types';
import { Board } from './Board';
import { Tray } from './Tray';

type WorkshopProps = {
  stones: StoneDef[];
  onSubmit: (submission: WorkshopSubmission) => void;
  onCancel: () => void;
  status: string | null;
};

const WIDTH = 8;
const HEIGHT = 10;

export const Workshop = ({ stones, onSubmit, onCancel, status }: WorkshopProps) => {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(stones[0]?.id ?? null);
  const [rotation, setRotation] = useState<Rotation>(0);
  const [hover, setHover] = useState<Cell | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const openPuzzle = useMemo(
    () => ({
      date: '0000-00-00',
      difficulty: 1 as const,
      width: WIDTH,
      height: HEIGHT,
      silhouette: allCells(WIDTH, HEIGHT),
      stones,
      source: { type: 'generated' as const },
    }),
    [stones]
  );

  const state = useMemo(() => {
    let current = emptyBoard();
    for (const placement of placements) {
      current = applyPlacement(current, openPuzzle, placement);
    }
    return current;
  }, [openPuzzle, placements]);

  const remaining = stones.filter((stone) => !placements.some((p) => p.stoneId === stone.id));
  const selected = remaining.find((stone) => stone.id === selectedId) ?? remaining[0] ?? null;

  const ghost = (() => {
    if (!selected || !hover) return null;
    const result = tryPlace(openPuzzle, state, selected.id, rotation, hover);
    if (result.ok) {
      return {
        stone: selected,
        rotation,
        origin: result.placement.origin,
        valid: true,
        topple: false,
      };
    }
    return {
      stone: selected,
      rotation,
      origin: hover,
      valid: false,
      topple: result.reason === 'topple',
    };
  })();

  return (
    <section className="flex flex-col items-center gap-4 w-full">
      <div className="text-center">
        <h2 className="wordmark text-2xl">Leave a cairn</h2>
        <p className="text-sm max-w-md" style={{ color: 'var(--ink-soft)' }}>
          Stack at least three stones so they stand on their own. If the queue takes it, tomorrow’s
          puzzle will be yours, credited to you.
        </p>
      </div>
      <Board
        puzzle={openPuzzle}
        placements={placements}
        ghost={ghost}
        shakingId={null}
        onHover={setHover}
        onDrop={(origin) => {
          if (!selected) return;
          const result = tryPlace(openPuzzle, state, selected.id, rotation, origin);
          if (!result.ok) {
            setMessage(
              result.reason === 'topple'
                ? 'That stone would fall. Give it more support.'
                : 'That placement does not fit.'
            );
            return;
          }
          setMessage(null);
          setPlacements((prev) => [...prev, result.placement]);
          const next = remaining.filter((stone) => stone.id !== selected.id);
          setSelectedId(next[0]?.id ?? null);
        }}
      />
      <div className="flex flex-wrap gap-2 justify-center">
        <button
          type="button"
          className="ghost-btn"
          onClick={() => setRotation(((rotation + 1) % 4) as Rotation)}
        >
          Rotate
        </button>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => setPlacements((prev) => undoLast(openPuzzle, { placements: prev, occupied: new Set() }).placements)}
        >
          Undo
        </button>
        <button type="button" className="ghost-btn" onClick={() => setPlacements([])}>
          Clear
        </button>
      </div>
      <Tray
        stones={remaining}
        selectedId={selected?.id ?? null}
        rotation={rotation}
        onSelect={(id) => setSelectedId(id)}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="primary-btn"
          onClick={() =>
            onSubmit({
              width: WIDTH,
              height: HEIGHT,
              stones,
              placements,
            })
          }
        >
          Leave this cairn
        </button>
        <button type="button" className="ghost-btn" onClick={onCancel}>
          Back
        </button>
      </div>
      {message || status ? (
        <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
          {status ?? message}
        </p>
      ) : null}
    </section>
  );
};

function allCells(width: number, height: number) {
  const cells: Cell[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      cells.push({ x, y });
    }
  }
  return cells;
}
