import { cellKey } from './geometry';
import type { Cell } from './types';

const EDGE = 1e-6;

export function isStable(
  occupied: ReadonlySet<string>,
  pieceWorld: readonly Cell[]
): boolean {
  if (pieceWorld.length === 0) {
    return false;
  }
  const pieceSet = new Set(pieceWorld.map((cell) => cellKey(cell.x, cell.y)));
  const supportX: number[] = [];

  for (const cell of pieceWorld) {
    if (cell.y === 0) {
      supportX.push(cell.x);
      continue;
    }
    const below = cellKey(cell.x, cell.y - 1);
    if (occupied.has(below) && !pieceSet.has(below)) {
      supportX.push(cell.x);
    }
  }

  if (supportX.length === 0) {
    return false;
  }

  const com =
    pieceWorld.reduce((sum, cell) => sum + cell.x + 0.5, 0) / pieceWorld.length;
  const minS = Math.min(...supportX);
  const maxS = Math.max(...supportX);
  return com > minS + EDGE && com < maxS + 1 - EDGE;
}

export function isCantilever(occupied: ReadonlySet<string>, pieceWorld: readonly Cell[]): boolean {
  if (!isStable(occupied, pieceWorld)) {
    return false;
  }
  const pieceSet = new Set(pieceWorld.map((cell) => cellKey(cell.x, cell.y)));
  const supportX: number[] = [];
  for (const cell of pieceWorld) {
    if (cell.y === 0) {
      supportX.push(cell.x);
    } else {
      const below = cellKey(cell.x, cell.y - 1);
      if (occupied.has(below) && !pieceSet.has(below)) {
        supportX.push(cell.x);
      }
    }
  }
  const com =
    pieceWorld.reduce((sum, cell) => sum + cell.x + 0.5, 0) / pieceWorld.length;
  const minS = Math.min(...supportX);
  const maxS = Math.max(...supportX);
  const span = maxS + 1 - minS;
  const distLeft = com - minS;
  const distRight = maxS + 1 - com;
  return Math.min(distLeft, distRight) / span < 0.2;
}
