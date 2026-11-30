import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Rotation, StoneDef } from '../../shared/types';
import { StonePiece } from './StonePiece';

type TrayProps = {
  stones: StoneDef[];
  selectedId: string | null;
  rotation: Rotation;
  onSelect: (id: string) => void;
  /** Tapping the stone that is already in hand turns it. */
  onRotate?: () => void;
  /** Starts a drag from the scree; the game decides when it becomes one. */
  onPointerDownStone?: (
    stone: StoneDef,
    event: ReactPointerEvent<HTMLButtonElement>
  ) => void;
  /** Stone currently lifted out by a drag, drawn as an empty hollow. */
  liftedId?: string | null;
  shakingId?: string | null;
  cell?: number;
  /** Returns true when the click that follows a drag should be swallowed. */
  consumeClick?: () => boolean;
};

export const Tray = ({
  stones,
  selectedId,
  rotation,
  onSelect,
  onRotate,
  onPointerDownStone,
  liftedId = null,
  shakingId = null,
  cell = 18,
  consumeClick,
}: TrayProps) => {
  if (stones.length === 0) {
    return <p className="tray-empty">Every stone is on the cairn.</p>;
  }
  return (
    <div className="tray" role="list" aria-label="Stones still to place">
      {stones.map((stone) => {
        const selected = selectedId === stone.id;
        const lifted = liftedId === stone.id;
        return (
          <div role="listitem" key={stone.id} className="tray-slot">
            <button
              type="button"
              className={`tray-stone ${selected ? 'is-selected' : ''} ${lifted ? 'is-lifted' : ''}`}
              data-stone={stone.id}
              onPointerDown={(event) => onPointerDownStone?.(stone, event)}
              onClick={() => {
                if (consumeClick?.()) return;
                if (selected && onRotate) onRotate();
                else onSelect(stone.id);
              }}
              aria-pressed={selected}
              aria-label={`${selected ? 'In hand: ' : ''}${stone.color} stone, ${stone.cells.length} cells${selected ? '. Tap again to turn it' : ''}`}
            >
              <StonePiece
                stone={stone}
                rotation={selected ? rotation : 0}
                selected={selected}
                shaking={shakingId === stone.id}
                cell={cell}
              />
            </button>
          </div>
        );
      })}
    </div>
  );
};
