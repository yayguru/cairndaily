import { useEffect, useMemo } from 'react';
import { applyPlacement, emptyBoard, tryPlace } from '../../shared/board';
import { Board } from '../components/Board';
import { Hud } from '../components/Hud';
import { ResultCard } from '../components/ResultCard';
import { Tray } from '../components/Tray';
import { Workshop } from '../components/Workshop';
import { useDailyGame } from '../hooks/useDailyGame';

export const GameApp = () => {
  const game = useDailyGame();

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

  const ghost = useMemo(() => {
    if (!game.puzzle || !game.hover || game.solved) return null;
    const selected =
      game.remaining.find((stone) => stone.id === game.selectedId) ?? game.remaining[0];
    if (!selected) return null;
    let current = emptyBoard();
    for (const placement of game.placements) {
      current = applyPlacement(current, game.puzzle, placement);
    }
    const result = tryPlace(game.puzzle, current, selected.id, game.rotation, game.hover);
    if (result.ok) {
      return {
        stone: selected,
        rotation: game.rotation,
        origin: result.placement.origin,
        valid: true,
        topple: false,
      };
    }
    return {
      stone: selected,
      rotation: game.rotation,
      origin: game.hover,
      valid: false,
      topple: result.reason === 'topple',
    };
  }, [
    game.hover,
    game.placements,
    game.puzzle,
    game.remaining,
    game.rotation,
    game.selectedId,
    game.solved,
  ]);

  if (game.loading) {
    return (
      <div className="cairn-shell flex items-center justify-center min-h-full">
        <p>Lifting today’s stones…</p>
      </div>
    );
  }

  if (game.error || !game.puzzle || !game.date) {
    return (
      <div className="cairn-shell flex items-center justify-center min-h-full px-4 text-center">
        <p>{game.error ?? 'No cairn today.'}</p>
      </div>
    );
  }

  if (game.view === 'workshop') {
    return (
      <div className="cairn-shell min-h-full px-4 py-5 flex justify-center">
        <Workshop
          stones={game.workshopStones}
          onSubmit={(submission) => void game.submitCairn(submission)}
          onCancel={() => game.setView('play')}
          status={game.workshopStatus}
        />
      </div>
    );
  }

  return (
    <div className="cairn-shell min-h-full px-4 py-5 flex flex-col items-center gap-4">
      <div className="w-full max-w-xl">
        <Hud
          date={game.date}
          timeMs={game.timeMs}
          topples={game.topples}
          streak={game.streak}
          difficulty={game.puzzle.difficulty}
          onRotate={game.rotate}
          onUndo={game.undo}
          onReset={game.reset}
          canUndo={game.placements.length > 0 && !game.solved}
        />
      </div>
      {game.hint && !game.solved ? (
        <p className="text-sm text-center max-w-md m-0" style={{ color: 'var(--ink-soft)' }}>
          {game.hint}
        </p>
      ) : null}
      <Board
        puzzle={game.puzzle}
        placements={game.placements}
        ghost={ghost}
        shakingId={game.shakingId}
        onHover={game.setHover}
        onDrop={(origin) => void game.dropAt(origin)}
      />
      <Tray
        stones={game.remaining}
        selectedId={game.selectedId}
        rotation={game.rotation}
        onSelect={game.setSelectedId}
      />
      {game.solved ? (
        <ResultCard
          puzzle={game.puzzle}
          timeMs={game.solved.timeMs ?? game.timeMs}
          topples={game.solved.topples}
          streak={game.streak}
          share={game.share}
          loggedIn={game.loggedIn}
          leaderboard={game.leaderboard}
          onShare={() => void game.postResultComment()}
          onCopy={() => void game.copyShare()}
          onWorkshop={() => void game.openWorkshop()}
          shareStatus={game.shareStatus}
        />
      ) : null}
    </div>
  );
};
