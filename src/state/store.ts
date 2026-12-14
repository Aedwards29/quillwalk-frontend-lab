import { create } from 'zustand';
import { STARTER_OWNED_IDS, getStoreEdition } from '../fixtures/storeCatalogue';

const STORAGE_KEY = 'qwlab.store.v1';

interface PersistedStore {
  ownedIds: string[];
  cartIds: string[];
}

function loadInitial(): PersistedStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedStore>;
      const owned = Array.isArray(parsed.ownedIds) && parsed.ownedIds.length > 0
        ? Array.from(new Set([...STARTER_OWNED_IDS, ...parsed.ownedIds]))
        : [...STARTER_OWNED_IDS];
      const cart = Array.isArray(parsed.cartIds)
        ? parsed.cartIds.filter((id) => !owned.includes(id) && Boolean(getStoreEdition(id)))
        : [];
      return { ownedIds: owned, cartIds: cart };
    }
  } catch {
    // ignore storage failures
  }
  return { ownedIds: [...STARTER_OWNED_IDS], cartIds: [] };
}

function save(ownedIds: string[], cartIds: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ownedIds, cartIds }));
  } catch {
    // ignore quota errors
  }
}

interface StoreState {
  ownedIds: string[];
  cartIds: string[];
  cartOpen: boolean;
  /** Newly purchased edition ID so the 3D shelf can turn & spotlight it immediately. */
  recentlyShelvedId: string | null;
  toast: string | null;
  setCartOpen: (open: boolean) => void;
  addToCart: (id: string) => void;
  removeFromCart: (id: string) => void;
  buyNow: (id: string) => void;
  checkoutCart: () => string[];
  clearToast: () => void;
  clearRecentlyShelved: () => void;
}

const initial = loadInitial();

export const useBookStore = create<StoreState>((set, get) => ({
  ownedIds: initial.ownedIds,
  cartIds: initial.cartIds,
  cartOpen: false,
  recentlyShelvedId: null,
  toast: null,

  setCartOpen: (open) => set({ cartOpen: open }),

  addToCart: (id) => {
    const { ownedIds, cartIds } = get();
    if (ownedIds.includes(id)) return;
    if (cartIds.includes(id)) {
      set({ cartOpen: true });
      return;
    }
    const ed = getStoreEdition(id);
    const nextCart = [...cartIds, id];
    save(ownedIds, nextCart);
    set({
      cartIds: nextCart,
      toast: ed ? `Added “${ed.title}” to your bookshop bag.` : 'Added to bag.',
    });
  },

  removeFromCart: (id) => {
    const { ownedIds, cartIds } = get();
    const nextCart = cartIds.filter((c) => c !== id);
    save(ownedIds, nextCart);
    set({ cartIds: nextCart });
  },

  buyNow: (id) => {
    const { ownedIds, cartIds } = get();
    const ed = getStoreEdition(id);
    if (!ed) return;
    const nextOwned = ownedIds.includes(id) ? ownedIds : [id, ...ownedIds];
    const nextCart = cartIds.filter((c) => c !== id);
    save(nextOwned, nextCart);
    set({
      ownedIds: nextOwned,
      cartIds: nextCart,
      recentlyShelvedId: id,
      toast: `Shelved “${ed.title}” on your personal 3D reading shelf.`,
    });
  },

  checkoutCart: () => {
    const { ownedIds, cartIds } = get();
    if (cartIds.length === 0) return [];
    const newlyBought = [...cartIds];
    const nextOwned = Array.from(new Set([...newlyBought, ...ownedIds]));
    save(nextOwned, []);
    const first = getStoreEdition(newlyBought[0]!);
    set({
      ownedIds: nextOwned,
      cartIds: [],
      cartOpen: false,
      recentlyShelvedId: newlyBought[0] ?? null,
      toast:
        newlyBought.length === 1 && first
          ? `Demo order complete — “${first.title}” is now on your shelf!`
          : `Demo order complete — ${newlyBought.length} new editions added to your shelf!`,
    });
    return newlyBought;
  },

  clearToast: () => set({ toast: null }),
  clearRecentlyShelved: () => set({ recentlyShelvedId: null }),
}));
