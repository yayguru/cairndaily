import type { Cell, Rotation } from './types';

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function keyToCell(key: string): Cell {
  const [x, y] = key.split(',').map(Number);
  return { x: x ?? 0, y: y ?? 0 };
}

function compareCells(a: Cell, b: Cell): number {
  return a.y - b.y || a.x - b.x;
}

export function normalizeCells(cells: readonly Cell[]): Cell[] {
  if (cells.length === 0) {
    return [];
  }
  let minX = cells[0]!.x;
  let minY = cells[0]!.y;
  for (const cell of cells) {
    if (cell.x < minX) minX = cell.x;
    if (cell.y < minY) minY = cell.y;
  }
  const seen = new Set<string>();
  const out: Cell[] = [];
  for (const cell of cells) {
    const next = { x: cell.x - minX, y: cell.y - minY };
    const key = cellKey(next.x, next.y);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(next);
    }
  }
  out.sort(compareCells);
  return out;
}

export function rotateCells(cells: readonly Cell[], rotation: Rotation): Cell[] {
  let current = cells.map((cell) => ({ x: cell.x, y: cell.y }));
  for (let i = 0; i < rotation; i += 1) {
    current = current.map(({ x, y }) => ({ x: -y, y: x }));
  }
  return normalizeCells(current);
}

export function translateCells(cells: readonly Cell[], origin: Cell): Cell[] {
  return cells.map((cell) => ({ x: cell.x + origin.x, y: cell.y + origin.y }));
}

export function boundsOf(cells: readonly Cell[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
} {
  if (cells.length === 0) {
    return { minX: 0, minY: 0, maxX: -1, maxY: -1, width: 0, height: 0 };
  }
  let minX = cells[0]!.x;
  let minY = cells[0]!.y;
  let maxX = cells[0]!.x;
  let maxY = cells[0]!.y;
  for (const cell of cells) {
    if (cell.x < minX) minX = cell.x;
    if (cell.y < minY) minY = cell.y;
    if (cell.x > maxX) maxX = cell.x;
    if (cell.y > maxY) maxY = cell.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
}

export function cellsEqual(a: readonly Cell[], b: readonly Cell[]): boolean {
  const left = normalizeCells(a);
  const right = normalizeCells(b);
  if (left.length !== right.length) {
    return false;
  }
  return left.every((cell, i) => cell.x === right[i]!.x && cell.y === right[i]!.y);
}

export function toCellSet(cells: readonly Cell[]): Set<string> {
  return new Set(cells.map((cell) => cellKey(cell.x, cell.y)));
}

export function uniqueRotations(cells: readonly Cell[]): Rotation[] {
  const seen: string[] = [];
  const rots: Rotation[] = [];
  for (const rotation of [0, 1, 2, 3] as const) {
    const signature = rotateCells(cells, rotation)
      .map((cell) => cellKey(cell.x, cell.y))
      .join(';');
    if (!seen.includes(signature)) {
      seen.push(signature);
      rots.push(rotation);
    }
  }
  return rots;
}
