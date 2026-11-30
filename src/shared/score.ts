import type { Puzzle, StreakRecord } from './types';
import { shiftDateKey } from './date';
import { boundsOf, cellKey } from './geometry';

export function nextStreak(record: StreakRecord | null, solvedDate: string): StreakRecord {
  if (!record || !record.lastDate) {
    return { count: 1, lastDate: solvedDate };
  }
  if (record.lastDate === solvedDate) {
    return { count: record.count, lastDate: solvedDate };
  }
  if (record.lastDate === shiftDateKey(solvedDate, -1)) {
    return { count: record.count + 1, lastDate: solvedDate };
  }
  return { count: 1, lastDate: solvedDate };
}

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function silhouetteArt(puzzle: Puzzle): string {
  const box = boundsOf(puzzle.silhouette);
  const set = new Set(puzzle.silhouette.map((cell) => cellKey(cell.x, cell.y)));
  const lines: string[] = [];
  for (let y = box.maxY; y >= box.minY; y -= 1) {
    let line = '';
    for (let x = box.minX; x <= box.maxX; x += 1) {
      line += set.has(cellKey(x, y)) ? '█' : '·';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export function shareText(opts: {
  puzzle: Puzzle;
  timeMs: number;
  topples: number;
  streak: number;
}): string {
  const { puzzle, timeMs, topples, streak } = opts;
  const toppleWord = topples === 1 ? '1 topple' : `${topples} topples`;
  const leftBy =
    puzzle.source.type === 'community'
      ? `\nLeft by u/${puzzle.source.username}`
      : '';
  return [
    `Cairn — ${puzzle.date}`,
    `Stacked in ${formatTime(timeMs)} · ${toppleWord} · streak ${streak}`,
    silhouetteArt(puzzle),
    leftBy.trim(),
  ]
    .filter((line) => line.length > 0)
    .join('\n');
}

export function flairText(streak: number): string {
  if (streak <= 1) {
    return 'Cairn × 1';
  }
  return `Cairn × ${streak}`;
}

export function compareScores(
  a: { timeMs: number; topples: number },
  b: { timeMs: number; topples: number }
): number {
  return a.timeMs - b.timeMs || a.topples - b.topples;
}
