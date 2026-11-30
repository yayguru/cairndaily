import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyPlacement,
  emptyBoard,
  snapDown,
  tryPlace,
} from '../../shared/board';
import { rotateCells, translateCells } from '../../shared/geometry';
import type { Cell, StoneDef } from '../../shared/types';
import { tipDirection } from '../art/geometry';
import { haptic, prefersReducedMotion } from '../art/haptics';
import { CairnDefs } from '../art/StoneArt';
import {
  Board,
  type Ghost,
  type Landing,
  type Toppling,
} from '../components/Board';
import { Hud, Toolbar } from '../components/Hud';
import { Leaderboard } from '../components/Leaderboard';
import { ResultCard } from '../components/ResultCard';
import { StonePiece } from '../components/StonePiece';
import { Tray } from '../components/Tray';
import { Workshop } from '../components/Workshop';
import { useDailyGame } from '../hooks/useDailyGame';
import { useLogbook } from '../hooks/useLogbook';
import { useStoneDrag } from '../hooks/useStoneDrag';

// Matches the fall in index.css: the stone lands at ~62% of the drop animation.
const LAND_AT_MS = 260;

export const GameApp = () => {
  const game = useDailyGame();
  const gridRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDialogElement>(null);
  const [heldFrom, setHeldFrom] = useState<number | null>(null);
  const [landing, setLanding] = useState<Landing | null>(null);
  const [toppling, setToppling] = useState<Toppling | null>(null);
  const [viewport, setViewport] = useState(() =>
    typeof window === 'undefined' ? 800 : window.innerHeight
  );
  const [width, setWidth] = useState(() =>
    typeof window === 'undefined' ? 390 : window.innerWidth
  );
  const logbook = useLogbook(game.leaderboard);
  const { refresh: refreshLog } = logbook;
  const wasSolved = useRef<boolean | null>(null);
  const stamp = useRef(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'r' || event.key === 'R') {
        game.rotate();
      } else if (event.key === 'z' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        game.undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game]);

  useEffect(() => {
    const onResize = () => {
      setViewport(window.innerHeight);
      setWidth(window.innerWidth);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Celebrate only a solve that happens here, not one loaded from earlier today.
  const solvedNow = Boolean(game.solved);
  useEffect(() => {
    if (game.loading) return;
    if (wasSolved.current === false && solvedNow) {
      haptic('solve');
      void refreshLog();
      const timer = window.setTimeout(() => {
        resultRef.current?.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'start',
        });
      }, 900);
      wasSolved.current = solvedNow;
      return () => window.clearTimeout(timer);
    }
    if (wasSolved.current === null && solvedNow) void refreshLog();
    wasSolved.current = solvedNow;
    return undefined;
  }, [game.loading, solvedNow, refreshLog]);

  const boardState = useMemo(() => {
    if (!game.puzzle) return null;
    let current = emptyBoard();
    for (const placement of game.placements) {
      current = applyPlacement(current, game.puzzle, placement);
    }
    return current;
  }, [game.placements, game.puzzle]);

  const selected: StoneDef | null = useMemo(
    () =>
      game.remaining.find((stone) => stone.id === game.selectedId) ??
      game.remaining[0] ??
      null,
    [game.remaining, game.selectedId]
  );

  const ghost: Ghost | null = useMemo(() => {
    if (!game.puzzle || !boardState || !game.hover || game.solved || !selected)
      return null;
    const result = tryPlace(
      game.puzzle,
      boardState,
      selected.id,
      game.rotation,
      game.hover
    );
    const fromY = heldFrom ?? undefined;
    const withFrom = (g: Omit<Ghost, 'fromY'>): Ghost =>
      fromY === undefined ? g : { ...g, fromY };
    if (result.ok) {
      return withFrom({
        stone: selected,
        rotation: game.rotation,
        origin: result.placement.origin,
        valid: true,
        topple: false,
      });
    }
    if (result.reason === 'topple') {
      const landed = snapDown(
        game.puzzle,
        boardState.occupied,
        rotateCells(selected.cells, game.rotation),
        game.hover
      );
      return withFrom({
        stone: selected,
        rotation: game.rotation,
        origin: landed ?? game.hover,
        valid: false,
        topple: true,
      });
    }
    return {
      stone: selected,
      rotation: game.rotation,
      origin: game.hover,
      valid: false,
      topple: false,
    };
  }, [
    boardState,
    game.hover,
    game.puzzle,
    game.rotation,
    game.solved,
    heldFrom,
    selected,
  ]);

  /** Plays the outcome (fall and settle, wobble and topple, or a refusal), then commits. */
  const dropFrom = useCallback(
    (origin: Cell, stoneOverride?: StoneDef) => {
      const stone = stoneOverride ?? selected;
      if (!game.puzzle || !boardState || !stone || game.solved) return;
      const result = tryPlace(
        game.puzzle,
        boardState,
        stone.id,
        game.rotation,
        origin
      );
      stamp.current += 1;
      const key = stamp.current;
      if (result.ok) {
        setLanding({
          stoneId: stone.id,
          fall: Math.max(0, origin.y - result.placement.origin.y),
          key,
        });
        window.setTimeout(
          () => haptic('settle'),
          prefersReducedMotion() ? 0 : LAND_AT_MS
        );
      } else if (result.reason === 'topple') {
        const local = rotateCells(stone.cells, game.rotation);
        const landed =
          snapDown(game.puzzle, boardState.occupied, local, origin) ?? origin;
        const world = translateCells(local, landed);
        setToppling({
          stone,
          rotation: game.rotation,
          origin: landed,
          dir: tipDirection(boardState.occupied, world),
          key,
        });
        haptic('wobble');
        window.setTimeout(() => haptic('topple'), 380);
        window.setTimeout(
          () => setToppling((t) => (t?.key === key ? null : t)),
          900
        );
      } else {
        haptic('tap');
      }
      setHeldFrom(null);
      game.setHover(null);
      void game.dropAt(origin);
    },
    [boardState, game, selected]
  );

  const { drag, startDrag, consumeClick } = useStoneDrag({
    gridRef,
    cols: game.puzzle?.width ?? 1,
    rows: game.puzzle?.height ?? 1,
    rotation: game.rotation,
    enabled: Boolean(game.puzzle) && !game.solved,
    onSelect: game.setSelectedId,
    onHover: (cell) => {
      setHeldFrom(cell ? cell.y : null);
      game.setHover(cell);
    },
    onLift: () => haptic('lift'),
    onRelease: (origin, stone) => dropFrom(origin, stone),
  });

  const openLog = () => {
    void refreshLog();
    logRef.current?.showModal();
  };

  if (game.loading) {
    return (
      <div className="cairn-shell game-wait">
        <p className="wait-line">Carrying today’s stones up…</p>
      </div>
    );
  }

  if (game.error || !game.puzzle || !game.date) {
    return (
      <div className="cairn-shell game-wait">
        <p className="wait-line">
          {game.error ?? 'No cairn on the hill today.'}
        </p>
      </div>
    );
  }

  if (game.view === 'workshop') {
    return (
      <div className="cairn-shell game">
        <CairnDefs />
        <Workshop
          stones={game.workshopStones}
          onSubmit={(submission) => void game.submitCairn(submission)}
          onCancel={() => game.setView('play')}
          status={game.workshopStatus}
        />
      </div>
    );
  }

  const wide = width >= 760;
  const trayCell = wide ? 22 : game.puzzle.stones.length > 6 ? 15 : 17;
  // On phones the scree and tools stay pinned under the board, so leave them room.
  const boardMax = wide
    ? Math.max(320, Math.min(640, viewport - 170))
    : Math.max(240, viewport - 445);

  return (
    <div className={`cairn-shell game ${drag ? 'is-dragging' : ''}`}>
      <CairnDefs />
      <Hud
        date={game.date}
        timeMs={game.timeMs}
        topples={game.topples}
        streak={game.streak}
        difficulty={game.puzzle.difficulty}
        onLog={openLog}
      />
      <main className={`game-body ${game.solved ? 'is-solved' : ''}`}>
        <section className="stage" aria-label="Today’s outline">
          <Board
            puzzle={game.puzzle}
            placements={game.placements}
            ghost={ghost}
            shakingId={game.shakingId}
            onHover={(cell) => {
              setHeldFrom(null);
              game.setHover(cell);
            }}
            onDrop={(origin) => dropFrom(origin)}
            gridRef={gridRef}
            landing={landing}
            toppling={toppling}
            solved={Boolean(game.solved)}
            maxHeight={boardMax}
          />
          <p
            className={`field-note ${game.hint && !game.solved ? '' : 'is-quiet'}`}
            aria-live="polite"
          >
            {game.solved
              ? 'It stands. Scroll down for the register.'
              : (game.hint ??
                'Drag a stone onto the outline, or tap one and then tap a column.')}
          </p>
        </section>
        {!game.solved ? (
          <section className="kit" aria-label="Your stones">
            <h2 className="kit-title">
              The scree <span>{game.remaining.length} left</span>
            </h2>
            <Tray
              stones={game.remaining}
              selectedId={selected?.id ?? null}
              rotation={game.rotation}
              onSelect={game.setSelectedId}
              onRotate={game.rotate}
              onPointerDownStone={startDrag}
              liftedId={drag?.stone.id ?? null}
              shakingId={game.shakingId}
              consumeClick={consumeClick}
              cell={trayCell}
            />
            <Toolbar
              onRotate={game.rotate}
              onUndo={game.undo}
              onReset={game.reset}
              canUndo={game.placements.length > 0}
              canReset={game.placements.length > 0}
            />
          </section>
        ) : null}
      </main>

      {game.solved ? (
        <ResultCard
          ref={resultRef}
          puzzle={game.puzzle}
          placements={game.placements}
          timeMs={game.solved.timeMs ?? game.timeMs}
          topples={game.solved.topples}
          streak={game.streak}
          share={game.share}
          loggedIn={game.loggedIn}
          username={game.username}
          leaderboard={
            logbook.status === 'ready' ? logbook.entries : game.leaderboard
          }
          streaks={logbook.streaks}
          logStatus={logbook.status}
          onShare={() => void game.postResultComment()}
          onCopy={() => void game.copyShare()}
          onWorkshop={() => void game.openWorkshop()}
          shareStatus={game.shareStatus}
        />
      ) : null}

      <dialog
        ref={logRef}
        className="log-dialog"
        aria-label="Logbook"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="log-dialog-inner">
          <header>
            <h2>Logbook</h2>
            <button
              type="button"
              className="text-btn"
              onClick={() => logRef.current?.close()}
            >
              Close
            </button>
          </header>
          <Leaderboard
            entries={
              logbook.status === 'ready' ? logbook.entries : game.leaderboard
            }
            streaks={logbook.streaks}
            you={game.username}
            status={logbook.status}
          />
        </div>
      </dialog>

      {drag ? (
        <div
          className={`drag-float ${drag.over ? 'is-over' : ''}`}
          style={{
            transform: `translate(${drag.left - drag.pitch * 0.15}px, ${drag.top - drag.pitch * 0.15}px)`,
          }}
          aria-hidden="true"
        >
          <div className="drag-tilt" style={{ rotate: `${drag.tilt}deg` }}>
            <StonePiece
              stone={drag.stone}
              rotation={game.rotation}
              cell={drag.pitch}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};
