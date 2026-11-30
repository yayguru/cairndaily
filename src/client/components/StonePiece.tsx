import { boundsOf, rotateCells } from '../../shared/geometry';
import type { Rotation, StoneDef } from '../../shared/types';
import { StoneBody } from '../art/StoneArt';

type StonePieceProps = {
  stone: StoneDef;
  rotation?: Rotation;
  cell?: number;
  selected?: boolean;
  muted?: boolean;
  shaking?: boolean;
  className?: string;
};

/** One stone at its own size, drawn with the same pebble art as the board. */
export const StonePiece = ({
  stone,
  rotation = 0,
  cell = 18,
  selected = false,
  muted = false,
  shaking = false,
  className = '',
}: StonePieceProps) => {
  const cells = rotateCells(stone.cells, rotation);
  const box = boundsOf(cells);
  return (
    <svg
      className={`stone-piece ${shaking ? 'shake' : ''} ${muted ? 'is-muted' : ''} ${selected ? 'is-selected' : ''} ${className}`}
      viewBox={`-0.15 -0.15 ${box.width + 0.3} ${box.height + 0.35}`}
      width={(box.width + 0.3) * cell}
      height={(box.height + 0.35) * cell}
      aria-hidden="true"
      focusable="false"
    >
      <StoneBody cells={cells} rows={box.height} color={stone.color} />
    </svg>
  );
};
