/** Short, distinct vibration patterns. Silently does nothing where unsupported. */
const patterns = {
  lift: 8,
  settle: [14, 30, 8],
  wobble: [6, 40, 6, 40, 6],
  topple: [24, 50, 60],
  solve: [18, 60, 18, 60, 90],
  tap: 6,
} as const;

export type HapticKind = keyof typeof patterns;

export function haptic(kind: HapticKind): void {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.vibrate !== 'function'
  )
    return;
  if (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
    kind !== 'solve'
  )
    return;
  try {
    const pattern = patterns[kind];
    navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern]);
  } catch {
    // Some webviews throw instead of ignoring vibrate; feedback is optional.
  }
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}
