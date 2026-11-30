import { boundsOf, cellKey, rotateCells, toCellSet, translateCells } from './geometry';
import { isStable } from './stability';
import type {
  Cell,
  Placement,
  PlaceResult,
  Puzzle,
  Rotation,
  SolveVerdict,
  StoneDef,
} from './types';

export type BoardState = {
  placements: Placement[];
  occupied: Set<string>;
};

export function emptyBoard(): BoardState {
  return { placements: [], occupied: new Set() };
}

export function silhouetteSet(puzzle: Puzzle): Set<string> {
  return toCellSet(puzzle.silhouette);
}

export function stoneById(puzzle: Puzzle, stoneId: string): StoneDef | undefined {
  return puzzle.stones.find((stone) => stone.id === stoneId);
}

export function placedStoneIds(state: BoardState): Set<string> {
  return new Set(state.placements.map((placement) => placement.stoneId));
}

export function worldCellsFor(
  stone: StoneDef,
  rotation: Rotation,
  origin: Cell
): Cell[] {
  return translateCells(rotateCells(stone.cells, rotation), origin);
}

export function rebuildOccupied(puzzle: Puzzle, placements: readonly Placement[]): Set<string> {
  const occupied = new Set<string>();
  for (const placement of placements) {
    const stone = stoneById(puzzle, placement.stoneId);
    if (!stone) continue;
    for (const cell of worldCellsFor(stone, placement.rotation, placement.origin)) {
      occupied.add(cellKey(cell.x, cell.y));
    }
  }
  return occupied;
}

export function boardFromPlacements(
  puzzle: Puzzle,
  placements: readonly Placement[]
): BoardState {
  return {
    placements: placements.map((placement) => ({ ...placement, origin: { ...placement.origin } })),
    occupied: rebuildOccupied(puzzle, placements),
  };
}

export function snapDown(
  puzzle: Puzzle,
  occupied: ReadonlySet<string>,
  localCells: readonly Cell[],
  origin: Cell
): Cell | null {
  if (localCells.length === 0) {
    return null;
  }
  let y = origin.y;
  const x = origin.x;

  const blocked = (testY: number): boolean => {
    for (const cell of localCells) {
      const wx = cell.x + x;
      const wy = cell.y + testY;
      if (wx < 0 || wx >= puzzle.width || wy < 0) {
        return true;
      }
      // Cells above the board are air; only in-bounds cells can collide.
      if (wy < puzzle.height && occupied.has(cellKey(wx, wy))) {
        return true;
      }
    }
    return false;
  };

  if (blocked(y)) {
    return null;
  }

  while (!blocked(y - 1)) {
    y -= 1;
  }
  return { x, y };
}

export function tryPlace(
  puzzle: Puzzle,
  state: BoardState,
  stoneId: string,
  rotation: Rotation,
  origin: Cell
): PlaceResult {
  const stone = stoneById(puzzle, stoneId);
  if (!stone) {
    return { ok: false, reason: 'unknown-stone' };
  }
  if (placedStoneIds(state).has(stoneId)) {
    return { ok: false, reason: 'already-placed' };
  }

  const local = rotateCells(stone.cells, rotation);
  const snapped = snapDown(puzzle, state.occupied, local, origin);
  if (!snapped) {
    return { ok: false, reason: 'invalid' };
  }

  const world = translateCells(local, snapped);
  const sil = silhouetteSet(puzzle);
  for (const cell of world) {
    if (cell.x < 0 || cell.y < 0 || cell.x >= puzzle.width || cell.y >= puzzle.height) {
      return { ok: false, reason: 'invalid' };
    }
    if (!sil.has(cellKey(cell.x, cell.y))) {
      return { ok: false, reason: 'invalid' };
    }
    if (state.occupied.has(cellKey(cell.x, cell.y))) {
      return { ok: false, reason: 'invalid' };
    }
  }

  if (!isStable(state.occupied, world)) {
    return { ok: false, reason: 'topple' };
  }

  return {
    ok: true,
    placement: { stoneId, rotation, origin: snapped },
  };
}

export function applyPlacement(state: BoardState, puzzle: Puzzle, placement: Placement): BoardState {
  const stone = stoneById(puzzle, placement.stoneId);
  if (!stone) {
    return state;
  }
  const occupied = new Set(state.occupied);
  for (const cell of worldCellsFor(stone, placement.rotation, placement.origin)) {
    occupied.add(cellKey(cell.x, cell.y));
  }
  return {
    placements: [...state.placements, placement],
    occupied,
  };
}

export function undoLast(puzzle: Puzzle, state: BoardState): BoardState {
  if (state.placements.length === 0) {
    return state;
  }
  return boardFromPlacements(puzzle, state.placements.slice(0, -1));
}

export function isComplete(puzzle: Puzzle, state: BoardState): boolean {
  if (state.placements.length !== puzzle.stones.length) {
    return false;
  }
  if (state.occupied.size !== puzzle.silhouette.length) {
    return false;
  }
  const sil = silhouetteSet(puzzle);
  for (const key of state.occupied) {
    if (!sil.has(key)) {
      return false;
    }
  }
  return true;
}

export function validateSolution(
  puzzle: Puzzle,
  placements: readonly Placement[]
): SolveVerdict {
  let state = emptyBoard();
  for (const placement of placements) {
    const result = tryPlace(
      puzzle,
      state,
      placement.stoneId,
      placement.rotation,
      placement.origin
    );
    if (!result.ok) {
      return { ok: false, reason: result.reason };
    }
    state = applyPlacement(state, puzzle, result.placement);
  }
  if (!isComplete(puzzle, state)) {
    return { ok: false, reason: 'incomplete' };
  }
  return { ok: true };
}

export function silhouetteFromPlacements(
  puzzleWidth: number,
  puzzleHeight: number,
  stones: readonly StoneDef[],
  placements: readonly Placement[]
): Cell[] {
  const fakePuzzle: Puzzle = {
    date: '0000-00-00',
    difficulty: 1,
    width: puzzleWidth,
    height: puzzleHeight,
    silhouette: [],
    stones: stones.slice(),
    source: { type: 'generated' },
  };
  const occupied = rebuildOccupied(fakePuzzle, placements);
  const cells: Cell[] = [];
  for (const key of occupied) {
    const [x, y] = key.split(',').map(Number);
    cells.push({ x: x ?? 0, y: y ?? 0 });
  }
  cells.sort((a, b) => a.y - b.y || a.x - b.x);
  return cells;
}

export function compactPuzzleBounds(
  width: number,
  height: number,
  silhouette: readonly Cell[],
  placements: readonly Placement[]
): {
  width: number;
  height: number;
  silhouette: Cell[];
  placements: Placement[];
} {
  const box = boundsOf(silhouette);
  if (box.width === 0) {
    return { width, height, silhouette: silhouette.slice(), placements: placements.slice() };
  }
  return {
    width: box.width,
    height: box.height,
    silhouette: silhouette.map((cell) => ({ x: cell.x - box.minX, y: cell.y - box.minY })),
    placements: placements.map((placement) => ({
      ...placement,
      origin: {
        x: placement.origin.x - box.minX,
        y: placement.origin.y - box.minY,
      },
    })),
  };
}
