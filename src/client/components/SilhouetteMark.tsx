import { boundsOf, cellKey } from '../../shared/geometry';
import type { Puzzle } from '../../shared/types';

type SilhouetteMarkProps = {
  puzzle: Puzzle;
  className?: string;
};

export const SilhouetteMark = ({ puzzle, className }: SilhouetteMarkProps) => {
  const box = boundsOf(puzzle.silhouette);
  const set = new Set(puzzle.silhouette.map((cell) => cellKey(cell.x, cell.y)));
  const size = 10;
  const pad = 2;
  const width = box.width * size + pad * 2;
  const height = box.height * size + pad * 2;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
    >
      {puzzle.silhouette.map((cell) => {
        const x = pad + (cell.x - box.minX) * size;
        const y = pad + (box.maxY - cell.y) * size;
        return (
          <rect
            key={cellKey(cell.x, cell.y)}
            x={x + 0.6}
            y={y + 0.6}
            width={size - 1.2}
            height={size - 1.2}
            rx={2}
            fill={set.has(cellKey(cell.x, cell.y)) ? 'currentColor' : 'none'}
          />
        );
      })}
    </svg>
  );
};
