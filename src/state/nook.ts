import { create } from 'zustand';
import type { HotspotId } from '../features/sanctuary/rooms';

/**
 * Interaction state machine for the sanctuary.
 * seated ⇄ focus(hotspot). BACK/HOME always return to seated; a new event interrupts any transition.
 */
export type NookView = { kind: 'seated' } | { kind: 'focus'; hotspot: HotspotId };

interface NookState {
  view: NookView;
  /** Panel open over the room (mirrors focus for panel hotspots, or standalone for settings). */
  panel: HotspotId | null;
  hovered: HotspotId | null;
  focus(h: HotspotId): void;
  back(): void;
  setHovered(h: HotspotId | null): void;
}

export const useNook = create<NookState>()((set, get) => ({
  view: { kind: 'seated' },
  panel: null,
  hovered: null,
  focus: (hotspot) => set(hotspot === 'settings'
    ? { panel: 'settings' }
    : { view: { kind: 'focus', hotspot }, panel: hotspot }),
  back: () => {
    const { panel, view } = get();
    if (panel === 'settings' && view.kind === 'seated') return set({ panel: null });
    set({ view: { kind: 'seated' }, panel: null });
  },
  setHovered: (hovered) => set({ hovered }),
}));
