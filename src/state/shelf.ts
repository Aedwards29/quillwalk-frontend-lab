import { create } from 'zustand';
import type { WorkSummary } from '../adapters/contracts';

/**
 * The bookshelf interaction (REA_COMPLETE_SHELF §5, REA_HYBRID_INTERFACE §4.2).
 * idle → out (deterministic extraction) → inspect (cover) → open (cover swings) → morph (into the
 * reader's rectangle, then the book view). "Put it back" runs the timeline in reverse: in → idle.
 * Decorative books only tilt out and show their title.
 */
export type Pulled =
  | { kind: 'work'; work: WorkSummary; slot: number }
  | { kind: 'decor'; index: number; title: string };

export type ShelfPhase = 'idle' | 'out' | 'inspect' | 'in' | 'open' | 'morph';
export interface ScreenRect { left: number; top: number; width: number; height: number }

interface ShelfState {
  /** Genre books on the shelf, in slot order. Set by the 3D shelf once it has loaded the catalogue. */
  works: WorkSummary[];
  /** True while the 3D shelf is mounted; otherwise book links simply navigate. */
  live: boolean;
  pulled: Pulled | null;
  phase: ShelfPhase;
  /** Where the open book sits on screen when the morph into the reader starts. */
  fromRect: ScreenRect | null;
  setWorks(works: WorkSummary[]): void;
  setLive(live: boolean): void;
  pull(p: Pulled): void;
  /** Called by the scene when a timeline reaches its exact end. */
  settle(phase: 'inspect' | 'idle'): void;
  putBack(): void;
  open(): void;
  morph(rect: ScreenRect): void;
  reset(): void;
}

export const useShelf = create<ShelfState>()((set, get) => ({
  works: [],
  live: false,
  pulled: null,
  phase: 'idle',
  fromRect: null,
  setWorks: (works) => set({ works }),
  setLive: (live) => set({ live }),
  pull: (pulled) => {
    const { phase } = get();
    // One book at a time; a new pick only starts from rest.
    if (phase !== 'idle') return;
    set({ pulled, phase: 'out', fromRect: null });
  },
  settle: (phase) => set(phase === 'idle' ? { phase: 'idle', pulled: null } : { phase }),
  putBack: () => { const { phase } = get(); if (phase === 'inspect' || phase === 'out') set({ phase: 'in' }); },
  open: () => { const { phase, pulled } = get(); if (phase === 'inspect' && pulled?.kind === 'work') set({ phase: 'open' }); },
  morph: (fromRect) => set({ phase: 'morph', fromRect }),
  reset: () => set({ phase: 'idle', pulled: null, fromRect: null }),
}));

/** Invented titles for the decorative volumes. Original text written for this prototype. */
export const DECOR_TITLES = [
  'A Treatise on Lamplight', 'Notes from the Salt Road', 'The Cartographer’s Daughter', 'Of Moths and Lanterns',
  'Letters Never Posted', 'A Small Book of Weather', 'The Glassblower’s Year', 'Tide Tables, Annotated',
  'An Almanac of Quiet Hours', 'The Lighthouse Ledger', 'Songs for a Long Winter', 'A Field Guide to Fog',
  'The Clockmaker’s Apprentice', 'Rooks Above the Abbey', 'Recipes from a Ship’s Galley', 'The Orchard in Snow',
];
