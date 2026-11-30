import { useMemo, useRef, useState } from 'react';
import {
  applyPlacement,
  emptyBoard,
  undoLast,
  tryPlace,
} from '../../shared/board';
import type { Cell, Placement, Rotation, StoneDef, WorkshopSubmission } from '../../shared/types';
import { haptic } from '../art/haptics';
import { useStoneDrag } from '../hooks/useStoneDrag';
import { Board } from './Board';
import { StonePiece } from './StonePiece';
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

  const placeAt = (origin: Cell, stone: StoneDef | null = selected) => {
    if (!stone) return;
    const result = tryPlace(openPuzzle, state, stone.id, rotation, origin);
    setHover(null);
    if (!result.ok) {
      haptic(result.reason === 'topple' ? 'topple' : 'tap');
      setMessage(
        result.reason === 'topple'
          ? 'That stone would fall. Give it more support.'
          : 'That placement does not fit.'
      );
      return;
    }
    haptic('settle');
    setMessage(null);
    setPlacements((prev) => [...prev, result.placement]);
    const next = remaining.filter((s) => s.id !== stone.id);
    setSelectedId(next[0]?.id ?? null);
  };

  const gridRef = useRef<HTMLDivElement>(null);
  const { drag, startDrag, consumeClick } = useStoneDrag({
    gridRef,
    cols: WIDTH,
    rows: HEIGHT,
    rotation,
    enabled: true,
    onSelect: setSelectedId,
    onHover: setHover,
    onLift: () => haptic('lift'),
    onRelease: (origin, stone) => placeAt(origin, stone),
  });

  return (
    <section className="workshop">
      <div className="workshop-head">
        <h2 className="workshop-title">Leave a cairn</h2>
        <p>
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
        onDrop={(origin) => placeAt(origin)}
        gridRef={gridRef}
      />
      <div className="toolbar">
        <button
          type="button"
          className="tool"
          onClick={() => setRotation(((rotation + 1) % 4) as Rotation)}
        >
          Rotate
        </button>
        <button
          type="button"
          className="tool"
          onClick={() => setPlacements((prev) => undoLast(openPuzzle, { placements: prev, occupied: new Set() }).placements)}
        >
          Undo
        </button>
        <button type="button" className="tool" onClick={() => setPlacements([])}>
          Clear
        </button>
      </div>
      <Tray
        stones={remaining}
        selectedId={selected?.id ?? null}
        rotation={rotation}
        onSelect={(id) => setSelectedId(id)}
        onRotate={() => setRotation(((rotation + 1) % 4) as Rotation)}
        onPointerDownStone={startDrag}
        liftedId={drag?.stone.id ?? null}
        consumeClick={consumeClick}
      />
      {drag ? (
        <div
          className={`drag-float ${drag.over ? 'is-over' : ''}`}
          style={{
            transform: `translate(${drag.left - drag.pitch * 0.15}px, ${drag.top - drag.pitch * 0.15}px)`,
          }}
          aria-hidden="true"
        >
          <div className="drag-tilt" style={{ rotate: `${drag.tilt}deg` }}>
            <StonePiece stone={drag.stone} rotation={rotation} cell={drag.pitch} />
          </div>
        </div>
      ) : null}
      <div className="result-actions">
        <button
          type="button"
          className="slab"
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
        <button type="button" className="slab slab-quiet" onClick={onCancel}>
          Back
        </button>
      </div>
      {message || status ? (
        <p className="field-note" role="status">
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
