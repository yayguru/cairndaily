export type Cell = {
  x: number;
  y: number;
};

export type Rotation = 0 | 1 | 2 | 3;

export type StoneColor =
  | 'slate'
  | 'sandstone'
  | 'granite'
  | 'iron'
  | 'moss'
  | 'flint'
  | 'clay'
  | 'quartz';

export type StoneDef = {
  id: string;
  color: StoneColor;
  cells: Cell[];
};

export type Placement = {
  stoneId: string;
  rotation: Rotation;
  origin: Cell;
};

export type PuzzleSource =
  | { type: 'generated' }
  | { type: 'community'; username: string; id: string };

export type Puzzle = {
  date: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  width: number;
  height: number;
  silhouette: Cell[];
  stones: StoneDef[];
  source: PuzzleSource;
};

export type PlaceFailure = {
  ok: false;
  reason: 'invalid' | 'topple' | 'unknown-stone' | 'already-placed';
};

export type PlaceSuccess = {
  ok: true;
  placement: Placement;
};

export type PlaceResult = PlaceSuccess | PlaceFailure;

export type SolveVerdict =
  | { ok: true }
  | { ok: false; reason: string };

export type StreakRecord = {
  count: number;
  lastDate: string;
};

export type PlayerDaily = {
  startedAt: number | null;
  solvedAt: number | null;
  placements: Placement[];
  topples: number;
  timeMs: number | null;
};

export type LeaderboardEntry = {
  username: string;
  timeMs: number;
  topples: number;
};

export type WorkshopSubmission = {
  width: number;
  height: number;
  stones: StoneDef[];
  placements: Placement[];
};
