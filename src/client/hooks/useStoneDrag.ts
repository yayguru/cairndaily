import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { boundsOf, rotateCells } from '../../shared/geometry';
import type { Cell, Rotation, StoneDef } from '../../shared/types';

type DragOptions = {
  gridRef: RefObject<HTMLDivElement | null>;
  cols: number;
  rows: number;
  rotation: Rotation;
  enabled: boolean;
  onSelect: (id: string) => void;
  onHover: (origin: Cell | null) => void;
  onLift?: () => void;
  onRelease: (origin: Cell, stone: StoneDef) => void;
};

export type DragView = {
  stone: StoneDef;
  /** Top-left of the floating stone, in viewport pixels. */
  left: number;
  top: number;
  pitch: number;
  tilt: number;
  over: boolean;
};

type Pending = {
  stone: StoneDef;
  pointerId: number;
  startX: number;
  startY: number;
  touch: boolean;
  active: boolean;
  lastX: number;
  hover: Cell | null;
};

const THRESHOLD = 5;
// Fingers hide what they hold, so a touch drag carries the stone above the finger.
const TOUCH_LIFT = 34;

/**
 * Pointer-driven drag from the scree to the board. Listens on the window so the
 * drag survives the tray re-rendering, maps the stone's footprint onto board
 * cells, and reports the cell it would be dropped from (gravity does the rest).
 */
export function useStoneDrag(options: DragOptions) {
  const opts = useRef(options);
  useEffect(() => {
    opts.current = options;
  });

  const [drag, setDrag] = useState<DragView | null>(null);
  const pending = useRef<Pending | null>(null);
  const swallowClick = useRef(false);
  const detach = useRef<(() => void) | null>(null);

  useEffect(() => () => detach.current?.(), []);

  const place = useCallback((p: Pending, x: number, y: number) => {
    const o = opts.current;
    const grid = o.gridRef.current;
    if (!grid) return;
    const rect = grid.getBoundingClientRect();
    const pitch = rect.width / o.cols;
    const box = boundsOf(rotateCells(p.stone.cells, o.rotation));
    const w = box.width * pitch;
    const h = box.height * pitch;
    const left = x - w / 2;
    const bottom = p.touch ? y - TOUCH_LIFT : y + h / 2;
    const top = bottom - h;

    const near =
      left + w > rect.left - pitch * 0.6 &&
      left < rect.right + pitch * 0.6 &&
      bottom > rect.top - pitch * 3 &&
      bottom < rect.bottom + pitch * 1.4;
    let hover: Cell | null = null;
    if (near) {
      const gx = Math.round((left - rect.left) / pitch);
      const gy = Math.round((rect.bottom - bottom) / pitch);
      hover = {
        x: Math.max(0, Math.min(o.cols - box.width, gx)),
        y: Math.max(0, Math.min(o.rows + 2, gy)),
      };
    }
    const changed =
      (hover === null) !== (p.hover === null) ||
      (hover !== null &&
        p.hover !== null &&
        (hover.x !== p.hover.x || hover.y !== p.hover.y));
    if (changed) {
      p.hover = hover;
      o.onHover(hover);
    }
    const vx = x - p.lastX;
    p.lastX = x;
    const tilt = Math.max(-9, Math.min(9, vx * 0.6));
    setDrag({ stone: p.stone, left, top, pitch, tilt, over: hover !== null });
  }, []);

  const end = useCallback((commit: boolean) => {
    const p = pending.current;
    pending.current = null;
    detach.current?.();
    detach.current = null;
    if (!p || !p.active) return;
    swallowClick.current = true;
    setDrag(null);
    const o = opts.current;
    if (commit && p.hover) o.onRelease(p.hover, p.stone);
    else o.onHover(null);
  }, []);

  const startDrag = useCallback(
    (stone: StoneDef, event: ReactPointerEvent<HTMLElement>) => {
      if (!opts.current.enabled || event.button !== 0) return;
      swallowClick.current = false;
      detach.current?.();
      const p: Pending = {
        stone,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        touch: event.pointerType !== 'mouse',
        active: false,
        lastX: event.clientX,
        hover: null,
      };
      pending.current = p;

      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== p.pointerId) return;
        if (!p.active) {
          if (
            Math.hypot(e.clientX - p.startX, e.clientY - p.startY) < THRESHOLD
          )
            return;
          p.active = true;
          opts.current.onSelect(stone.id);
          opts.current.onLift?.();
        }
        e.preventDefault();
        place(p, e.clientX, e.clientY);
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerId === p.pointerId) end(true);
      };
      const onCancel = (e: PointerEvent) => {
        if (e.pointerId === p.pointerId) end(false);
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') end(false);
      };
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('keydown', onKey);
      detach.current = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('keydown', onKey);
      };
    },
    [end, place]
  );

  const consumeClick = useCallback(() => {
    const swallow = swallowClick.current;
    swallowClick.current = false;
    return swallow;
  }, []);

  return { drag, startDrag, consumeClick };
}
