import { boundsOf, rotateCells } from '../../shared/geometry';
import type { Rotation, StoneDef } from '../../shared/types';

type StonePieceProps = {
  stone: StoneDef;
  rotation?: Rotation;
  cell?: number;
  selected?: boolean;
  muted?: boolean;
  shaking?: boolean;
};

export const StonePiece = ({
  stone,
  rotation = 0,
  cell = 18,
  selected = false,
  muted = false,
  shaking = false,
}: StonePieceProps) => {
  const cells = rotateCells(stone.cells, rotation);
  const box = boundsOf(cells);
  const gap = 2;
  return (
    <div
      className={`relative ${shaking ? 'shake' : ''} ${muted ? 'opacity-40' : ''}`}
      style={{
        width: box.width * cell + (box.width - 1) * gap,
        height: box.height * cell + (box.height - 1) * gap,
        outline: selected ? '2px solid var(--ink)' : 'none',
        outlineOffset: 3,
        borderRadius: 8,
      }}
    >
      {cells.map((entry) => (
        <div
          key={`${entry.x},${entry.y}`}
          className={`cell-stone absolute stone-${stone.color}`}
          style={{
            width: cell,
            height: cell,
            left: entry.x * (cell + gap),
            bottom: entry.y * (cell + gap),
          }}
        />
      ))}
    </div>
  );
};
