import { useRef, type CSSProperties, type Ref } from 'react';
import { cellKey, rotateCells, translateCells } from '../../shared/geometry';
import type {
  Cell,
  Placement,
  Puzzle,
  Rotation,
  StoneDef,
} from '../../shared/types';
import { stoneById, worldCellsFor } from '../../shared/board';
import { outlinePath } from '../art/geometry';
import { Scene } from '../art/Scene';
import { StoneBody } from '../art/StoneArt';
import { useElementSize } from '../hooks/useElementSize';

export type Ghost = {
  stone: StoneDef;
  rotation: Rotation;
  origin: Cell;
  valid: boolean;
  topple: boolean;
  /** Row the stone is held at, before gravity; draws a plumb line down to `origin`. */
  fromY?: number;
};

export type Landing = { stoneId: string; fall: number; key: number };

export type Toppling = {
  stone: StoneDef;
  rotation: Rotation;
  origin: Cell;
  dir: -1 | 1;
  key: number;
};

type BoardProps = {
  puzzle: Puzzle;
  placements: Placement[];
  ghost: Ghost | null;
  shakingId: string | null;
  onHover: (origin: Cell | null) => void;
  onDrop: (origin: Cell) => void;
  gridRef?: Ref<HTMLDivElement>;
  landing?: Landing | null;
  toppling?: Toppling | null;
  solved?: boolean;
  seed?: string;
  /** Upper bound for the board's own height, so it fits short expanded views. */
  maxHeight?: number;
  label?: string;
};

const HEADROOM = 1.2;

export const Board = ({
  puzzle,
  placements,
  ghost,
  shakingId,
  onHover,
  onDrop,
  gridRef,
  landing = null,
  toppling = null,
  solved = false,
  seed = puzzle.date,
  maxHeight = 560,
  label = 'Cairn board',
}: BoardProps) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(frameRef);
  const cols = puzzle.width;
  const rows = puzzle.height;
  const byWidth = width > 0 ? (width - 24) / cols : 40;
  const byHeight = maxHeight / (rows + HEADROOM + 0.6);
  const cell = Math.max(
    18,
    Math.min(52, Math.floor(Math.min(byWidth, byHeight)))
  );

  const silhouette = puzzle.silhouette;
  const silSet = new Set(silhouette.map((c) => cellKey(c.x, c.y)));
  const placed = placements.flatMap((placement) => {
    const stone = stoneById(puzzle, placement.stoneId);
    if (!stone) return [];
    return [
      {
        stone,
        cells: worldCellsFor(stone, placement.rotation, placement.origin),
      },
    ];
  });

  let summit: Cell | null = null;
  if (solved) {
    for (const entry of placed) {
      for (const c of entry.cells) {
        if (
          !summit ||
          c.y > summit.y ||
          (c.y === summit.y &&
            Math.abs(c.x - cols / 2) < Math.abs(summit.x - cols / 2))
        ) {
          summit = c;
        }
      }
    }
  }

  const ghostCells = ghost
    ? translateCells(
        rotateCells(ghost.stone.cells, ghost.rotation),
        ghost.origin
      )
    : [];
  const topplingCells = toppling
    ? translateCells(
        rotateCells(toppling.stone.cells, toppling.rotation),
        toppling.origin
      )
    : [];

  let plumb: { x: number; y1: number; y2: number } | null = null;
  if (ghost && ghost.fromY !== undefined && ghostCells.length > 0) {
    const top = Math.max(...ghostCells.map((c) => c.y)) + 1;
    const heldBottom = ghost.fromY;
    if (heldBottom - top > 0.2) {
      const x =
        ghostCells.reduce((s, c) => s + c.x + 0.5, 0) / ghostCells.length;
      plumb = { x, y1: rows - heldBottom, y2: rows - top };
    }
  }

  const svgStyle: CSSProperties = { width: cols * cell, height: rows * cell };
  const frameStyle = {
    '--cell': `${cell}px`,
    paddingTop: Math.round(cell * HEADROOM),
  } as CSSProperties;

  return (
    <div
      ref={frameRef}
      className={`board-frame ${solved ? 'is-solved' : ''}`}
      style={frameStyle}
    >
      <Scene seed={seed} horizon={0.86} className="board-scene" />
      <div className="board-stage" style={svgStyle}>
        <svg
          className="board-art"
          viewBox={`0 0 ${cols} ${rows}`}
          width={cols * cell}
          height={rows * cell}
          aria-hidden="true"
          focusable="false"
        >
          <g className="outline-fill">
            {silhouette.map((c) => (
              <rect
                key={cellKey(c.x, c.y)}
                x={c.x}
                y={rows - 1 - c.y}
                width={1}
                height={1}
                fill="url(#cairn-hatch)"
              />
            ))}
          </g>
          <path className="outline-edge" d={outlinePath(silhouette, rows)} />
          {plumb ? (
            <line
              className="plumb"
              x1={plumb.x}
              x2={plumb.x}
              y1={plumb.y1}
              y2={plumb.y2}
            />
          ) : null}
          {placed.map(({ stone, cells }) => {
            const isLanding = landing?.stoneId === stone.id;
            const style = isLanding
              ? ({ '--fall': landing.fall } as CSSProperties)
              : undefined;
            return (
              <g
                key={isLanding ? `${stone.id}-${landing.key}` : stone.id}
                className={`stone-placed ${isLanding ? 'is-landing' : ''} ${shakingId === stone.id ? 'shake' : ''}`}
                style={style}
              >
                <StoneBody cells={cells} rows={rows} color={stone.color} />
              </g>
            );
          })}
          {ghost ? (
            <g
              className={`ghost ${ghost.valid ? 'is-valid' : ghost.topple ? 'is-topple' : 'is-invalid'}`}
            >
              {ghost.valid || ghost.topple ? (
                <g className="ghost-body">
                  <StoneBody
                    cells={ghostCells}
                    rows={rows}
                    color={ghost.stone.color}
                    plain
                  />
                </g>
              ) : null}
              <path className="ghost-edge" d={outlinePath(ghostCells, rows)} />
            </g>
          ) : null}
          {toppling ? (
            <g
              key={toppling.key}
              className="stone-topple"
              style={
                {
                  '--dir': toppling.dir,
                  transformOrigin: toppling.dir > 0 ? '100% 100%' : '0% 100%',
                } as CSSProperties
              }
            >
              <StoneBody
                cells={topplingCells}
                rows={rows}
                color={toppling.stone.color}
              />
            </g>
          ) : null}
          {summit ? (
            <path
              className="blaze"
              d={`M${summit.x + 0.24} ${rows - 1 - summit.y + 0.66} L${summit.x + 0.5} ${rows - 1 - summit.y + 0.36} L${summit.x + 0.76} ${rows - 1 - summit.y + 0.66}`}
              pathLength={1}
            />
          ) : null}
        </svg>
        <div
          ref={gridRef}
          role="grid"
          aria-label={label}
          className="board-hit"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
          }}
          onMouseLeave={() => onHover(null)}
        >
          {Array.from({ length: rows }, (_, rowFromTop) => {
            const y = rows - 1 - rowFromTop;
            return (
              <div role="row" key={y} className="board-row">
                {Array.from({ length: cols }, (_, x) => {
                  const inSil = silSet.has(cellKey(x, y));
                  return (
                    <button
                      key={x}
                      type="button"
                      role="gridcell"
                      tabIndex={inSil ? 0 : -1}
                      className={`board-cell ${inSil ? 'in-outline' : ''}`}
                      onMouseEnter={() => onHover({ x, y })}
                      onFocus={() => onHover({ x, y })}
                      onClick={() => onDrop({ x, y })}
                      aria-label={
                        inSil
                          ? `Drop at column ${x + 1}, row ${y + 1}`
                          : `Column ${x + 1}, row ${y + 1}`
                      }
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="board-ledge" aria-hidden="true" />
    </div>
  );
};
