import type { Rotation, StoneDef } from '../../shared/types';
import { StonePiece } from './StonePiece';

type TrayProps = {
  stones: StoneDef[];
  selectedId: string | null;
  rotation: Rotation;
  onSelect: (id: string) => void;
};

export const Tray = ({ stones, selectedId, rotation, onSelect }: TrayProps) => {
  if (stones.length === 0) {
    return (
      <p className="text-sm text-center" style={{ color: 'var(--ink-soft)' }}>
        All stones are on the stack.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-end justify-center gap-3" role="list">
      {stones.map((stone) => (
        <button
          key={stone.id}
          type="button"
          role="listitem"
          className="bg-transparent border-0 p-1 cursor-pointer"
          onClick={() => onSelect(stone.id)}
          aria-pressed={selectedId === stone.id}
          aria-label={`Select stone ${stone.id}`}
        >
          <StonePiece
            stone={stone}
            rotation={selectedId === stone.id ? rotation : 0}
            selected={selectedId === stone.id}
            cell={16}
          />
        </button>
      ))}
    </div>
  );
};
