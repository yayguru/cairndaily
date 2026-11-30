import { applyPlacement, compactPuzzleBounds, emptyBoard, silhouetteFromPlacements, tryPlace } from './board';
import { findSolution, measureDifficulty } from './solver';
import type { Puzzle, SolveVerdict, StoneDef, WorkshopSubmission } from './types';

const MIN_STONES = 3;
const MAX_STONES = 8;
const MAX_WIDTH = 10;
const MAX_HEIGHT = 12;

export function workshopToPuzzle(
  submission: WorkshopSubmission,
  date: string,
  username: string,
  id: string
): { ok: true; puzzle: Puzzle } | { ok: false; reason: string } {
  if (submission.stones.length < MIN_STONES || submission.stones.length > MAX_STONES) {
    return { ok: false, reason: 'use between 3 and 8 stones' };
  }
  if (submission.width < 3 || submission.width > MAX_WIDTH) {
    return { ok: false, reason: 'board is too wide or narrow' };
  }
  if (submission.height < 2 || submission.height > MAX_HEIGHT) {
    return { ok: false, reason: 'board is too tall or short' };
  }

  const usedIds = new Set(submission.placements.map((p) => p.stoneId));
  const usedStones = submission.stones.filter((stone) => usedIds.has(stone.id));
  if (usedStones.length < MIN_STONES) {
    return { ok: false, reason: 'place at least 3 stones' };
  }
  if (usedStones.length !== submission.placements.length) {
    return { ok: false, reason: 'each stone can only be used once' };
  }

  const rawPuzzle: Puzzle = {
    date,
    difficulty: 1,
    width: submission.width,
    height: submission.height,
    silhouette: allCells(submission.width, submission.height),
    stones: usedStones,
    source: { type: 'community', username, id },
  };

  let state = emptyBoard();
  for (const placement of submission.placements) {
    const result = tryPlace(
      rawPuzzle,
      state,
      placement.stoneId,
      placement.rotation,
      placement.origin
    );
    if (!result.ok) {
      return { ok: false, reason: `unstable or invalid stack (${result.reason})` };
    }
    state = applyPlacement(state, rawPuzzle, result.placement);
  }

  if (state.placements.length !== usedStones.length) {
    return { ok: false, reason: 'place every chosen stone' };
  }

  const silhouette = silhouetteFromPlacements(
    submission.width,
    submission.height,
    usedStones,
    state.placements
  );
  const compact = compactPuzzleBounds(
    submission.width,
    submission.height,
    silhouette,
    state.placements
  );

  const puzzle: Puzzle = {
    date,
    difficulty: 1,
    width: compact.width,
    height: compact.height,
    silhouette: compact.silhouette,
    stones: usedStones,
    source: { type: 'community', username, id },
  };

  const solution = findSolution(puzzle, 20_000);
  if (!solution) {
    return { ok: false, reason: 'that cairn has no solvable build order' };
  }
  const measured = measureDifficulty(puzzle);
  if (measured.band < 1 || measured.cells < 6) {
    return { ok: false, reason: 'too small to leave for tomorrow' };
  }
  puzzle.difficulty = measured.band;
  return { ok: true, puzzle };
}

export function validateWorkshop(submission: WorkshopSubmission): SolveVerdict {
  const result = workshopToPuzzle(submission, '0000-00-00', 'preview', 'local');
  return result.ok ? { ok: true } : { ok: false, reason: result.reason };
}

function allCells(width: number, height: number) {
  const cells = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      cells.push({ x, y });
    }
  }
  return cells;
}

export function unusedStones(all: readonly StoneDef[], usedIds: ReadonlySet<string>): StoneDef[] {
  return all.filter((stone) => !usedIds.has(stone.id));
}
