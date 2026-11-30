import { boundsOf, rotateCells } from '../../shared/geometry';
import { stoneById, worldCellsFor } from '../../shared/board';
import type { Cell, Placement, Puzzle } from '../../shared/types';
import { outlinePath } from '../art/geometry';
import { StoneBody } from '../art/StoneArt';

type CairnPortraitProps = {
  puzzle: Puzzle;
  /** Finished stack to draw. Without it, the day's stones lie in the scree below the outline. */
  placements?: Placement[] | null;
  className?: string;
  animate?: boolean;
};

/** A still of the day's cairn, for the feed splash and the shareable result. */
export const CairnPortrait = ({
  puzzle,
  placements = null,
  className = '',
  animate = false,
}: CairnPortraitProps) => {
  const sil = boundsOf(puzzle.silhouette);
  const silCells: Cell[] = puzzle.silhouette.map((c) => ({
    x: c.x - sil.minX,
    y: c.y - sil.minY,
  }));
  const stacked = placements && placements.length > 0;

  // Scree layout: the day's stones in a row on the ground, as they'd be handed to you.
  const gap = 0.55;
  const scree = puzzle.stones.map((stone) => {
    const cells = rotateCells(stone.cells, 0);
    return { stone, cells, box: boundsOf(cells) };
  });
  const screeWidth =
    scree.reduce((sum, s) => sum + s.box.width, 0) +
    gap * Math.max(0, scree.length - 1);
  const screeHeight = stacked
    ? 0
    : Math.max(1, ...scree.map((s) => s.box.height));
  const lift = stacked ? 0 : screeHeight + 1.1;

  const width = Math.max(sil.width, stacked ? 0 : screeWidth) + 1.2;
  const rows = sil.height + lift;
  const silOffsetX = (width - sil.width) / 2;
  const height = rows + 0.9;

  let cursor = (width - screeWidth) / 2;
  const laid = scree.map((s) => {
    const x = cursor;
    cursor += s.box.width + gap;
    return { ...s, x };
  });

  const placedCells = (placements ?? []).flatMap((placement) => {
    const stone = stoneById(puzzle, placement.stoneId);
    if (!stone) return [];
    const cells = worldCellsFor(
      stone,
      placement.rotation,
      placement.origin
    ).map((c) => ({
      x: c.x - sil.minX,
      y: c.y - sil.minY,
    }));
    return [{ stone, cells }];
  });
  let summit: Cell | null = null;
  for (const entry of placedCells) {
    for (const c of entry.cells) {
      if (!summit || c.y > summit.y) summit = c;
    }
  }

  return (
    <svg
      className={`portrait ${animate ? 'is-animated' : ''} ${className}`}
      viewBox={`-0.6 -0.6 ${width + 0.6} ${height + 0.6}`}
      aria-hidden="true"
      focusable="false"
    >
      <line
        className="portrait-ground"
        x1={-0.6}
        x2={width}
        y1={rows + 0.03}
        y2={rows + 0.03}
      />
      <g transform={`translate(${silOffsetX} 0)`}>
        {!stacked ? (
          <g className="outline-fill">
            {silCells.map((c) => (
              <rect
                key={`${c.x},${c.y}`}
                x={c.x}
                y={sil.height - 1 - c.y}
                width={1}
                height={1}
                fill="url(#cairn-hatch)"
              />
            ))}
          </g>
        ) : null}
        <path className="outline-edge" d={outlinePath(silCells, sil.height)} />
        {placedCells.map(({ stone, cells }, i) => (
          <g
            key={stone.id}
            className="portrait-stone"
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <StoneBody cells={cells} rows={sil.height} color={stone.color} />
          </g>
        ))}
        {summit ? (
          <path
            className="blaze"
            pathLength={1}
            d={`M${summit.x + 0.24} ${sil.height - 1 - summit.y + 0.66} L${summit.x + 0.5} ${sil.height - 1 - summit.y + 0.36} L${summit.x + 0.76} ${sil.height - 1 - summit.y + 0.66}`}
          />
        ) : null}
      </g>
      {!stacked
        ? laid.map((s, i) => (
            <g
              key={s.stone.id}
              transform={`translate(${s.x} ${rows - s.box.height})`}
            >
              <g
                className="portrait-stone"
                style={{ animationDelay: `${180 + i * 110}ms` }}
              >
                <StoneBody
                  cells={s.cells}
                  rows={s.box.height}
                  color={s.stone.color}
                />
              </g>
            </g>
          ))
        : null}
    </svg>
  );
};
