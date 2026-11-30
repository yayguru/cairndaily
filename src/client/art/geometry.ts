import { cellKey } from '../../shared/geometry';
import type { Cell } from '../../shared/types';

export type Rect = { x: number; y: number; w: number; h: number; r: number };

/** Gap left between neighbouring stones, in cell units. */
export const STONE_INSET = 0.055;
const ROUND = 0.24;

/**
 * Turns a polyomino into a handful of rects that read as one pebble:
 * every cell is a rounded square, and bridges fill the seams between cells
 * of the same stone so only the outer corners stay rounded.
 * `rows` flips the y axis (cells count up from the ground, SVG counts down).
 */
export function stoneRects(cells: readonly Cell[], rows: number): Rect[] {
  const set = new Set(cells.map((cell) => cellKey(cell.x, cell.y)));
  const g = STONE_INSET;
  const out: Rect[] = [];
  for (const cell of cells) {
    const sy = rows - 1 - cell.y;
    out.push({
      x: cell.x + g,
      y: sy + g,
      w: 1 - 2 * g,
      h: 1 - 2 * g,
      r: ROUND,
    });
    const right = set.has(cellKey(cell.x + 1, cell.y));
    const up = set.has(cellKey(cell.x, cell.y + 1));
    if (right)
      out.push({ x: cell.x + 0.5, y: sy + g, w: 1, h: 1 - 2 * g, r: 0 });
    if (up) out.push({ x: cell.x + g, y: sy - 0.5, w: 1 - 2 * g, h: 1, r: 0 });
    if (right && up && set.has(cellKey(cell.x + 1, cell.y + 1))) {
      out.push({ x: cell.x + 0.5, y: sy - 0.5, w: 1, h: 1, r: 0 });
    }
  }
  return out;
}

/** Outline of a set of cells as one SVG path (outer and inner edges). */
export function outlinePath(cells: readonly Cell[], rows: number): string {
  const set = new Set(cells.map((cell) => cellKey(cell.x, cell.y)));
  const parts: string[] = [];
  for (const cell of cells) {
    const x = cell.x;
    const y = rows - 1 - cell.y;
    if (!set.has(cellKey(cell.x, cell.y + 1))) parts.push(`M${x} ${y}h1`);
    if (!set.has(cellKey(cell.x, cell.y - 1))) parts.push(`M${x} ${y + 1}h1`);
    if (!set.has(cellKey(cell.x - 1, cell.y))) parts.push(`M${x} ${y}v1`);
    if (!set.has(cellKey(cell.x + 1, cell.y))) parts.push(`M${x + 1} ${y}v1`);
  }
  return parts.join('');
}

/** Which way a stone tips when it topples: toward the side its centre hangs over. */
export function tipDirection(
  occupied: ReadonlySet<string>,
  world: readonly Cell[]
): -1 | 1 {
  const piece = new Set(world.map((cell) => cellKey(cell.x, cell.y)));
  const support: number[] = [];
  for (const cell of world) {
    const below = cellKey(cell.x, cell.y - 1);
    if (cell.y === 0 || (occupied.has(below) && !piece.has(below)))
      support.push(cell.x + 0.5);
  }
  const com =
    world.reduce((sum, cell) => sum + cell.x + 0.5, 0) /
    Math.max(1, world.length);
  if (support.length === 0) return 1;
  const mid = support.reduce((a, b) => a + b, 0) / support.length;
  return com >= mid ? 1 : -1;
}
