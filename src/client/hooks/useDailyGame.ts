import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyPlacement,
  emptyBoard,
  isComplete,
  tryPlace,
  undoLast,
} from '../../shared/board';
import { shareText } from '../../shared/score';
import type {
  InitResponse,
  ShareResponse,
  SolveResponse,
  SubmitCairnResponse,
} from '../../shared/api';
import type {
  Cell,
  LeaderboardEntry,
  Placement,
  PlayerDaily,
  Puzzle,
  Rotation,
  StoneDef,
  WorkshopSubmission,
} from '../../shared/types';

type GameView = 'play' | 'workshop';

type DailyState = {
  loading: boolean;
  error: string | null;
  puzzle: Puzzle | null;
  date: string | null;
  username: string;
  loggedIn: boolean;
  postId: string | null;
  placements: Placement[];
  selectedId: string | null;
  rotation: Rotation;
  topples: number;
  startedAt: number | null;
  now: number;
  solved: PlayerDaily | null;
  streak: number;
  leaderboard: LeaderboardEntry[];
  share: string;
  shareStatus: string | null;
  workshopStatus: string | null;
  workshopStones: StoneDef[];
  view: GameView;
  hint: string | null;
  shakingId: string | null;
  hover: Cell | null;
};

const initial: DailyState = {
  loading: true,
  error: null,
  puzzle: null,
  date: null,
  username: 'anonymous',
  loggedIn: false,
  postId: null,
  placements: [],
  selectedId: null,
  rotation: 0,
  topples: 0,
  startedAt: null,
  now: Date.now(),
  solved: null,
  streak: 0,
  leaderboard: [],
  share: '',
  shareStatus: null,
  workshopStatus: null,
  workshopStones: [],
  view: 'play',
  hint: 'Stack every stone into the outline. A stone falls if its centre hangs past what it sits on.',
  shakingId: null,
  hover: null,
};

export const useDailyGame = () => {
  const [state, setState] = useState<DailyState>(initial);

  useEffect(() => {
    const tick = window.setInterval(() => {
      setState((prev) => (prev.startedAt && !prev.solved ? { ...prev, now: Date.now() } : prev));
    }, 250);
    return () => window.clearInterval(tick);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/init');
      const data = (await res.json()) as InitResponse | { status: 'error'; message: string };
      if (!res.ok || !('type' in data)) {
        throw new Error('message' in data ? data.message : 'Failed to load today’s cairn');
      }
      const solved =
        data.player?.solvedAt && data.player.timeMs !== null ? data.player : null;
      const remaining = data.puzzle.stones.filter(
        (stone) => !(solved?.placements ?? data.player?.placements ?? []).some((p) => p.stoneId === stone.id)
      );
      setState((prev) => ({
        ...prev,
        loading: false,
        error: null,
        puzzle: data.puzzle,
        date: data.date,
        username: data.username,
        loggedIn: data.loggedIn,
        postId: data.postId,
        placements: solved?.placements ?? [],
        selectedId: remaining[0]?.id ?? null,
        streak: data.streak,
        leaderboard: data.leaderboard,
        solved,
        startedAt: data.player?.startedAt ?? null,
        topples: data.player?.topples ?? 0,
        share: solved
          ? shareText({
              puzzle: data.puzzle,
              timeMs: solved.timeMs ?? 0,
              topples: solved.topples,
              streak: data.streak,
            })
          : '',
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load today’s cairn',
      }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const startRun = useCallback(async () => {
    if (!state.loggedIn || state.startedAt) return;
    try {
      const res = await fetch('/api/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const data = (await res.json()) as { type: 'start'; startedAt: number };
      if (res.ok && data.type === 'start') {
        setState((prev) => ({ ...prev, startedAt: data.startedAt, now: Date.now() }));
      }
    } catch {
      setState((prev) => ({ ...prev, startedAt: Date.now(), now: Date.now() }));
    }
  }, [state.loggedIn, state.startedAt]);

  const submitSolve = useCallback(
    async (placements: Placement[], topples: number) => {
      if (!state.puzzle) return;
      try {
        const res = await fetch('/api/solve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ placements, topples }),
        });
        const data = (await res.json()) as SolveResponse | { status: 'error'; message: string };
        if (!res.ok || !('type' in data)) {
          setState((prev) => ({
            ...prev,
            solved: {
              startedAt: prev.startedAt,
              solvedAt: Date.now(),
              placements,
              topples,
              timeMs: prev.startedAt ? Date.now() - prev.startedAt : 0,
            },
            share: shareText({
              puzzle: prev.puzzle!,
              timeMs: prev.startedAt ? Date.now() - prev.startedAt : 0,
              topples,
              streak: prev.streak,
            }),
          }));
          return;
        }
        setState((prev) => ({
          ...prev,
          solved: {
            startedAt: prev.startedAt,
            solvedAt: Date.now(),
            placements,
            topples: data.topples,
            timeMs: data.timeMs,
          },
          streak: data.streak,
          leaderboard: data.leaderboard,
          share: data.share,
        }));
      } catch {
        // offline fallback already handled by local complete check
      }
    },
    [state.puzzle]
  );

  const dropAt = useCallback(
    async (origin: Cell) => {
      if (!state.puzzle || state.solved) return;
      const selected =
        state.puzzle.stones.find((stone) => stone.id === state.selectedId) ??
        state.puzzle.stones.find(
          (stone) => !state.placements.some((p) => p.stoneId === stone.id)
        );
      if (!selected) return;
      const board = { placements: state.placements, occupied: new Set<string>() };
      let current = emptyBoard();
      for (const placement of state.placements) {
        current = applyPlacement(current, state.puzzle, placement);
      }
      void board;
      const result = tryPlace(state.puzzle, current, selected.id, state.rotation, origin);
      if (!result.ok) {
        setState((prev) => ({
          ...prev,
          shakingId: selected.id,
          topples: result.reason === 'topple' ? prev.topples + 1 : prev.topples,
          hint:
            result.reason === 'topple'
              ? 'Needs more support underneath.'
              : 'Stay inside the outline and on open ground.',
        }));
        window.setTimeout(() => {
          setState((prev) => ({ ...prev, shakingId: null }));
        }, 300);
        return;
      }
      await startRun();
      const nextPlacements = [...state.placements, result.placement];
      const nextBoard = applyPlacement(current, state.puzzle, result.placement);
      const remaining = state.puzzle.stones.filter(
        (stone) => !nextPlacements.some((p) => p.stoneId === stone.id)
      );
      const complete = isComplete(state.puzzle, nextBoard);
      setState((prev) => ({
        ...prev,
        placements: nextPlacements,
        selectedId: remaining[0]?.id ?? null,
        hint: complete ? null : prev.hint,
      }));
      if (complete) {
        await submitSolve(nextPlacements, state.topples);
      }
    },
    [startRun, state.placements, state.puzzle, state.rotation, state.selectedId, state.solved, state.topples, submitSolve]
  );

  const rotate = useCallback(() => {
    setState((prev) => ({ ...prev, rotation: (((prev.rotation + 1) % 4) as Rotation) }));
  }, []);

  const undo = useCallback(() => {
    if (!state.puzzle || state.solved) return;
    const next = undoLast(state.puzzle, {
      placements: state.placements,
      occupied: new Set(),
    });
    const remaining = state.puzzle.stones.filter(
      (stone) => !next.placements.some((p) => p.stoneId === stone.id)
    );
    setState((prev) => ({
      ...prev,
      placements: next.placements,
      selectedId: remaining[0]?.id ?? prev.selectedId,
    }));
  }, [state.placements, state.puzzle, state.solved]);

  const reset = useCallback(() => {
    if (!state.puzzle || state.solved) return;
    setState((prev) => ({
      ...prev,
      placements: [],
      selectedId: prev.puzzle?.stones[0]?.id ?? null,
    }));
  }, [state.puzzle, state.solved]);

  const postResultComment = useCallback(async () => {
    try {
      const res = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const data = (await res.json()) as ShareResponse | { status: 'error'; message: string };
      if ('type' in data) {
        setState((prev) => ({ ...prev, shareStatus: data.message, share: data.text }));
      } else {
        setState((prev) => ({ ...prev, shareStatus: data.message }));
      }
    } catch {
      setState((prev) => ({ ...prev, shareStatus: 'Could not post a comment. Copy the result instead.' }));
    }
  }, []);

  const copyShare = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(state.share);
      setState((prev) => ({ ...prev, shareStatus: 'Copied to the clipboard.' }));
    } catch {
      setState((prev) => ({ ...prev, shareStatus: 'Copy failed. Select the text below.' }));
    }
  }, [state.share]);

  const openWorkshop = useCallback(async () => {
    try {
      const res = await fetch('/api/workshop');
      const data = (await res.json()) as { stones: StoneDef[] };
      setState((prev) => ({
        ...prev,
        view: 'workshop',
        workshopStones: data.stones ?? [],
        workshopStatus: null,
      }));
    } catch {
      setState((prev) => ({ ...prev, view: 'workshop', workshopStatus: 'Could not load stones.' }));
    }
  }, []);

  const submitCairn = useCallback(async (submission: WorkshopSubmission) => {
    try {
      const res = await fetch('/api/submit-cairn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submission }),
      });
      const data = (await res.json()) as SubmitCairnResponse | { status: 'error'; message: string };
      if ('type' in data) {
        setState((prev) => ({
          ...prev,
          workshopStatus: data.message,
          view: data.accepted ? 'play' : 'workshop',
        }));
      } else {
        setState((prev) => ({ ...prev, workshopStatus: data.message }));
      }
    } catch {
      setState((prev) => ({ ...prev, workshopStatus: 'Could not leave that cairn.' }));
    }
  }, []);

  const remaining = useMemo(() => {
    if (!state.puzzle) return [];
    return state.puzzle.stones.filter(
      (stone) => !state.placements.some((p) => p.stoneId === stone.id)
    );
  }, [state.placements, state.puzzle]);

  const timeMs = state.solved?.timeMs ?? (state.startedAt ? state.now - state.startedAt : 0);

  return {
    ...state,
    remaining,
    timeMs,
    load,
    dropAt,
    rotate,
    undo,
    reset,
    postResultComment,
    copyShare,
    openWorkshop,
    submitCairn,
    setView: (view: GameView) => setState((prev) => ({ ...prev, view })),
    setSelectedId: (selectedId: string) => setState((prev) => ({ ...prev, selectedId })),
    setHover: (hover: Cell | null) => setState((prev) => ({ ...prev, hover })),
  };
};
