import { applyPlacement, compactPuzzleBounds, emptyBoard, tryPlace } from './board';
import { rotateCells } from './geometry';
import { hashString, mulberry32, pick, randInt, shuffle } from './rng';
import { findSolution, measureDifficulty } from './solver';
import { STONE_COLORS, STONE_SHAPES, makeStone, shapesOfSize } from './stones';
import type { Cell, Placement, Puzzle, Rotation, StoneColor, StoneDef } from './types';

export const GENERATOR_VERSION = 'cairn-v1';

export function targetDifficulty(date: string): 1 | 2 | 3 | 4 | 5 {
  const r = hashString(`diff:${GENERATOR_VERSION}:${date}`) % 100;
  if (r < 15) return 1;
  if (r < 40) return 2;
  if (r < 70) return 3;
  if (r < 90) return 4;
  return 5;
}

type GenParams = {
  stones: number;
  width: number;
  height: number;
  minSize: number;
  maxSize: number;
  scrambleRotations: boolean;
};

function paramsForBand(band: 1 | 2 | 3 | 4 | 5, rng: () => number): GenParams {
  switch (band) {
    case 1:
      return { stones: 3, width: randInt(rng, 5, 6), height: 8, minSize: 2, maxSize: 4, scrambleRotations: false };
    case 2:
      return { stones: 4, width: 6, height: 9, minSize: 2, maxSize: 4, scrambleRotations: false };
    case 3:
      return { stones: 5, width: randInt(rng, 6, 7), height: 10, minSize: 3, maxSize: 5, scrambleRotations: true };
    case 4:
      return { stones: 6, width: 7, height: 11, minSize: 3, maxSize: 5, scrambleRotations: true };
    default:
      return { stones: 7, width: randInt(rng, 7, 8), height: 12, minSize: 3, maxSize: 5, scrambleRotations: true };
  }
}

function pickShape(rng: () => number, minSize: number, maxSize: number): Cell[] {
  const options = STONE_SHAPES.filter(
    (shape) => shape.cells.length >= minSize && shape.cells.length <= maxSize
  );
  const pool = options.length > 0 ? options : STONE_SHAPES;
  return pick(rng, pool).cells.map((cell) => ({ ...cell }));
}

function colorFor(index: number, rng: () => number): StoneColor {
  const rotated = STONE_COLORS.slice(index % STONE_COLORS.length).concat(
    STONE_COLORS.slice(0, index % STONE_COLORS.length)
  );
  return pick(rng, rotated);
}

function scrambleBase(cells: Cell[], rng: () => number): Cell[] {
  const rot = randInt(rng, 0, 3) as Rotation;
  return rotateCells(cells, rot);
}

function tryBuild(rng: () => number, params: GenParams): Puzzle | null {
  const stones: StoneDef[] = [];
  const placements: Placement[] = [];
  let state = emptyBoard();

  const openPuzzle = (current: StoneDef[]): Puzzle => ({
    date: '0000-00-00',
    difficulty: 1,
    width: params.width,
    height: params.height,
    silhouette: allCells(params.width, params.height),
    stones: current,
    source: { type: 'generated' },
  });

  for (let i = 0; i < params.stones; i += 1) {
    let placed = false;
    const currentStones = stones.slice();
    for (let attempt = 0; attempt < 120 && !placed; attempt += 1) {
      let cells = pickShape(rng, params.minSize, params.maxSize);
      if (params.scrambleRotations) {
        cells = scrambleBase(cells, rng);
      }
      const stone = makeStone(`s${i}`, colorFor(i, rng), cells);
      const trialStones = [...currentStones, stone];
      const puzzle = openPuzzle(trialStones);
      const candidates: Placement[] = [];

      for (const rotation of [0, 1, 2, 3] as const) {
        for (let x = 0; x < params.width; x += 1) {
          for (let startY = 0; startY < params.height; startY += 1) {
            const result = tryPlace(puzzle, state, stone.id, rotation, { x, y: startY });
            if (!result.ok) continue;
            const exists = candidates.some(
              (c) =>
                c.rotation === result.placement.rotation &&
                c.origin.x === result.placement.origin.x &&
                c.origin.y === result.placement.origin.y
            );
            if (!exists) {
              candidates.push(result.placement);
            }
          }
        }
      }

      if (candidates.length === 0) {
        continue;
      }

      // Prefer lower stones early, some variety later.
      candidates.sort((a, b) => a.origin.y - b.origin.y || a.origin.x - b.origin.x);
      const cutoff = Math.max(1, Math.ceil(candidates.length * (i === 0 ? 0.4 : 0.7)));
      const chosen = pick(rng, candidates.slice(0, cutoff));
      stones.push(stone);
      placements.push(chosen);
      state = applyPlacement(state, puzzle, chosen);
      placed = true;
    }
    if (!placed) {
      return null;
    }
  }

  const looseSilhouette = [...state.occupied].map((key) => {
    const [x, y] = key.split(',').map(Number);
    return { x: x ?? 0, y: y ?? 0 };
  });

  const compact = compactPuzzleBounds(
    params.width,
    params.height,
    looseSilhouette,
    placements
  );

  const shuffled = shuffle(rng, stones);
  return {
    date: '0000-00-00',
    difficulty: 1,
    width: compact.width,
    height: Math.max(compact.height, compact.height + 0),
    silhouette: compact.silhouette,
    stones: shuffled,
    source: { type: 'generated' },
  };
}

function allCells(width: number, height: number): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      cells.push({ x, y });
    }
  }
  return cells;
}

export function generateDaily(date: string): Puzzle {
  const seed0 = hashString(`${GENERATOR_VERSION}:${date}`);
  const band = targetDifficulty(date);

  let fallback: Puzzle | null = null;
  for (let i = 0; i < 220; i += 1) {
    const rng = mulberry32((seed0 + i * 10007) >>> 0);
    const params = paramsForBand(band, rng);
    const built = tryBuild(rng, params);
    if (!built) continue;
    const puzzle: Puzzle = { ...built, date, source: { type: 'generated' } };
    const solution = findSolution(puzzle, 20_000);
    if (!solution) continue;
    const measured = measureDifficulty(puzzle);
    puzzle.difficulty = measured.band;
    if (!fallback) {
      fallback = puzzle;
    }
    if (measured.band === band) {
      return puzzle;
    }
    if (i > 90 && Math.abs(measured.band - band) <= 1) {
      return puzzle;
    }
  }

  if (fallback) {
    return fallback;
  }

  return hardCodedFallback(date, band);
}

function hardCodedFallback(date: string, band: 1 | 2 | 3 | 4 | 5): Puzzle {
  const s0 = makeStone('s0', 'sandstone', [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ]);
  const s1 = makeStone('s1', 'slate', [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ]);
  const s2 = makeStone('s2', 'moss', [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ]);
  void band;
  return {
    date,
    difficulty: 1,
    width: 4,
    height: 2,
    silhouette: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
    stones: [s0, s1, s2],
    source: { type: 'generated' },
  };
}

export function workshopPalette(date: string): StoneDef[] {
  const rng = mulberry32(hashString(`workshop:${GENERATOR_VERSION}:${date}`));
  const count = 6;
  const stones: StoneDef[] = [];
  const used = new Set<string>();
  let i = 0;
  while (stones.length < count && i < 40) {
    const shape = pick(rng, STONE_SHAPES);
    const signature = shape.name;
    if (used.has(signature) && stones.length < STONE_SHAPES.length) {
      i += 1;
      continue;
    }
    used.add(signature);
    stones.push(makeStone(`w${stones.length}`, colorFor(stones.length, rng), shape.cells));
    i += 1;
  }
  return stones;
}

export { measureDifficulty, shapesOfSize };
