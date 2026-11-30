import { useEffect, useState, type RefObject } from 'react';

/** Tracks an element's content-box size with a ResizeObserver. */
export function useElementSize(ref: RefObject<HTMLElement | null>): {
  width: number;
  height: number;
} {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box)
        setSize({
          width: Math.round(box.width),
          height: Math.round(box.height),
        });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
