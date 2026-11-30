import { uniqueRotations } from './geometry';
import {
  applyPlacement,
  emptyBoard,
  isComplete,
  placedStoneIds,
  tryPlace,
  type BoardState,
} from './board';
import type { Placement, Puzzle } from './types';

export type LegalMove = Placement;

export function legalMoves(puzzle: Puzzle, state: BoardState): LegalMove[] {
  const placed = placedStoneIds(state);
  const moves: LegalMove[] = [];
  const seen = new Set<string>();

  for (const stone of puzzle.stones) {
    if (placed.has(stone.id)) continue;
    for (const rotation of uniqueRotations(stone.cells)) {
      for (let x = 0; x < puzzle.width; x += 1) {
        for (let y = 0; y < puzzle.height; y += 1) {
          const result = tryPlace(puzzle, state, stone.id, rotation, { x, y });
          if (!result.ok) continue;
          const key = `${result.placement.stoneId}:${result.placement.rotation}:${result.placement.origin.x},${result.placement.origin.y}`;
          if (seen.has(key)) continue;
          seen.add(key);
          moves.push(result.placement);
        }
      }
    }
  }
  return moves;
}

export function findSolution(
  puzzle: Puzzle,
  limit = 25_000
): Placement[] | null {
  let visited = 0;
  const dfs = (state: BoardState): Placement[] | null => {
    if (isComplete(puzzle, state)) {
      return state.placements;
    }
    if (visited > limit) {
      return null;
    }
    const moves = legalMoves(puzzle, state);
    moves.sort((a, b) => a.origin.y - b.origin.y || a.origin.x - b.origin.x);
    for (const move of moves) {
      visited += 1;
      if (visited > limit) {
        return null;
      }
      const next = applyPlacement(state, puzzle, move);
      const found = dfs(next);
      if (found) {
        return found;
      }
    }
    return null;
  };
  return dfs(emptyBoard());
}

export function firstMoveCount(puzzle: Puzzle): number {
  return legalMoves(puzzle, emptyBoard()).length;
}

export type DifficultyBreakdown = {
  band: 1 | 2 | 3 | 4 | 5;
  stones: number;
  firstMoves: number;
  cells: number;
};

export function measureDifficulty(puzzle: Puzzle): DifficultyBreakdown {
  const stones = puzzle.stones.length;
  const firstMoves = firstMoveCount(puzzle);
  const cells = puzzle.silhouette.length;
  let score = 1;
  if (stones >= 4) score += 1;
  if (stones >= 5) score += 1;
  if (stones >= 6) score += 1;
  if (stones >= 7) score += 1;
  if (firstMoves <= 10) score += 1;
  if (firstMoves <= 6) score += 1;
  if (firstMoves >= 18) score -= 1;
  if (cells >= 22) score += 1;
  const band = Math.min(5, Math.max(1, score)) as 1 | 2 | 3 | 4 | 5;
  return { band, stones, firstMoves, cells };
}
