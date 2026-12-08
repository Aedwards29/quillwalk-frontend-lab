import type { ScreenRect } from '../../../state/shelf';

/** The reader's rectangle: where the morph lands before the book view takes over. */
export function readerRect(viewport: { width: number; height: number }): ScreenRect {
  const width = Math.min(viewport.width * 0.92, 1100);
  const height = viewport.height * 0.82;
  return { left: (viewport.width - width) / 2, top: viewport.height * 0.1, width, height };
}

