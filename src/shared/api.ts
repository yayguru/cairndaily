import type {
  LeaderboardEntry,
  Placement,
  PlayerDaily,
  Puzzle,
  WorkshopSubmission,
} from './types';

export type InitResponse = {
  type: 'init';
  postId: string;
  date: string;
  username: string;
  loggedIn: boolean;
  puzzle: Puzzle;
  player: PlayerDaily | null;
  streak: number;
  solvedCount: number;
  leaderboard: LeaderboardEntry[];
  todaySolves: number;
};

export type StartResponse = {
  type: 'start';
  startedAt: number;
};

export type SolveRequest = {
  placements: Placement[];
  clientMs?: number;
};

export type SolveResponse = {
  type: 'solve';
  timeMs: number;
  topples: number;
  streak: number;
  alreadySolved: boolean;
  leaderboard: LeaderboardEntry[];
  share: string;
  flair: string;
};

export type ShareResponse = {
  type: 'share';
  posted: boolean;
  text: string;
  message: string;
};

export type SubmitCairnRequest = {
  submission: WorkshopSubmission;
};

export type SubmitCairnResponse = {
  type: 'submit-cairn';
  accepted: boolean;
  message: string;
  queueLength: number;
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  date: string;
  entries: LeaderboardEntry[];
  streaks: { username: string; count: number }[];
};

export type ErrorResponse = {
  status: 'error';
  message: string;
};
