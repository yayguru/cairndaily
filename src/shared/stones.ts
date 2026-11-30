import { normalizeCells } from './geometry';
import type { Cell, StoneColor, StoneDef } from './types';

type ShapeSpec = {
  name: string;
  cells: Cell[];
};

export const STONE_COLORS: StoneColor[] = [
  'slate',
  'sandstone',
  'granite',
  'iron',
  'moss',
  'flint',
  'clay',
  'quartz',
];

const C = (x: number, y: number): Cell => ({ x, y });

export const STONE_SHAPES: ShapeSpec[] = [
  { name: 'pebble', cells: [C(0, 0), C(1, 0)] },
  { name: 'slab', cells: [C(0, 0), C(1, 0), C(2, 0)] },
  { name: 'brick', cells: [C(0, 0), C(1, 0), C(0, 1), C(1, 1)] },
  { name: 'ell', cells: [C(0, 0), C(0, 1), C(0, 2), C(1, 0)] },
  { name: 'jay', cells: [C(1, 0), C(1, 1), C(1, 2), C(0, 0)] },
  { name: 'tee', cells: [C(0, 0), C(1, 0), C(2, 0), C(1, 1)] },
  { name: 'ess', cells: [C(1, 0), C(2, 0), C(0, 1), C(1, 1)] },
  { name: 'zee', cells: [C(0, 0), C(1, 0), C(1, 1), C(2, 1)] },
  { name: 'wedge', cells: [C(0, 0), C(1, 0), C(0, 1)] },
  { name: 'step', cells: [C(0, 0), C(1, 0), C(1, 1), C(2, 1)] },
  { name: 'block', cells: [C(0, 0), C(1, 0), C(2, 0), C(0, 1), C(1, 1)] },
  { name: 'plus', cells: [C(1, 0), C(0, 1), C(1, 1), C(2, 1), C(1, 2)] },
  { name: 'arch', cells: [C(0, 0), C(2, 0), C(0, 1), C(1, 1), C(2, 1)] },
  { name: 'tall', cells: [C(0, 0), C(0, 1), C(0, 2)] },
  { name: 'seat', cells: [C(0, 0), C(1, 0), C(2, 0), C(2, 1)] },
  { name: 'thumb', cells: [C(0, 0), C(1, 0), C(0, 1), C(0, 2)] },
].map((shape) => ({ ...shape, cells: normalizeCells(shape.cells) }));

export function shapeByName(name: string): Cell[] {
  const found = STONE_SHAPES.find((shape) => shape.name === name);
  if (!found) {
    throw new Error(`unknown stone shape: ${name}`);
  }
  return found.cells.map((cell) => ({ ...cell }));
}

export function makeStone(
  id: string,
  color: StoneColor,
  cells: readonly Cell[]
): StoneDef {
  return {
    id,
    color,
    cells: normalizeCells(cells),
  };
}

export function shapesOfSize(size: number): Cell[][] {
  return STONE_SHAPES.filter((shape) => shape.cells.length === size).map(
    (shape) => shape.cells.map((cell) => ({ ...cell }))
  );
}
