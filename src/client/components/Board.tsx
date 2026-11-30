import { cellKey, rotateCells, translateCells } from '../../shared/geometry';
import type { Cell, Placement, Puzzle, Rotation, StoneDef } from '../../shared/types';
import { stoneById, worldCellsFor } from '../../shared/board';

type Ghost = {
  stone: StoneDef;
  rotation: Rotation;
  origin: Cell;
  valid: boolean;
  topple: boolean;
};

type BoardProps = {
  puzzle: Puzzle;
  placements: Placement[];
  ghost: Ghost | null;
  shakingId: string | null;
  onHover: (origin: Cell | null) => void;
  onDrop: (origin: Cell) => void;
};

function colorClass(color: string): string {
  return `stone-${color}`;
}

export const Board = ({
  puzzle,
  placements,
  ghost,
  shakingId,
  onHover,
  onDrop,
}: BoardProps) => {
  const silhouette = new Set(puzzle.silhouette.map((cell) => cellKey(cell.x, cell.y)));
  const placedCells = new Map<string, { color: string; id: string }>();
  for (const placement of placements) {
    const stone = stoneById(puzzle, placement.stoneId);
    if (!stone) continue;
    for (const cell of worldCellsFor(stone, placement.rotation, placement.origin)) {
      placedCells.set(cellKey(cell.x, cell.y), { color: stone.color, id: stone.id });
    }
  }

  const ghostCells = new Set<string>();
  if (ghost) {
    for (const cell of translateCells(rotateCells(ghost.stone.cells, ghost.rotation), ghost.origin)) {
      ghostCells.add(cellKey(cell.x, cell.y));
    }
  }

  const cellPx = puzzle.width >= 8 ? 26 : puzzle.width >= 7 ? 30 : 34;

  return (
    <div
      role="application"
      aria-label="Cairn board"
      className="inline-block rounded-2xl p-3"
      style={{ background: 'var(--paper-deep)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)' }}
      onMouseLeave={() => onHover(null)}
    >
      <div
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${puzzle.width}, ${cellPx}px)`,
          gridTemplateRows: `repeat(${puzzle.height}, ${cellPx}px)`,
          gap: 3,
        }}
      >
        {Array.from({ length: puzzle.height }, (_, rowFromTop) => {
          const y = puzzle.height - 1 - rowFromTop;
          return Array.from({ length: puzzle.width }, (_, x) => {
            const key = cellKey(x, y);
            const inSil = silhouette.has(key);
            const placed = placedCells.get(key);
            const isGhost = ghostCells.has(key);
            return (
              <button
                key={key}
                type="button"
                className={`relative ${inSil ? 'cell-outline' : ''}`}
                style={{
                  width: cellPx,
                  height: cellPx,
                  border: inSil ? undefined : '0',
                  background: inSil ? undefined : 'transparent',
                  padding: 0,
                  cursor: inSil ? 'pointer' : 'default',
                }}
                onMouseEnter={() => onHover({ x, y })}
                onClick={() => onDrop({ x, y })}
                aria-label={inSil ? `cell ${x},${y}` : undefined}
              >
                {placed ? (
                  <span
                    className={`absolute inset-0 cell-stone ${colorClass(placed.color)} ${shakingId === placed.id ? 'shake' : ''}`}
                  />
                ) : null}
                {isGhost && ghost ? (
                  <span
                    className={`absolute inset-0 cell-stone ${colorClass(ghost.stone.color)}`}
                    style={{
                      opacity: ghost.topple ? 0.4 : ghost.valid ? 0.7 : 0.3,
                      outline: ghost.topple
                        ? '2px solid var(--danger)'
                        : ghost.valid
                          ? '2px solid var(--ok)'
                          : '2px solid var(--ink-soft)',
                    }}
                  />
                ) : null}
              </button>
            );
          });
        })}
      </div>
    </div>
  );
};
