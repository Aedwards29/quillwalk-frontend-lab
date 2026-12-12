import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Books the reader has added to the shelf. Simulated: a chosen file is never read or sent anywhere; only
 * its name is kept (on this device) so the book can stand on the shelf. The real upload flow belongs to
 * the backend contract.
 */
export interface UploadedBook { id: string; title: string; author: string; cloth: string; foil: string; addedAt: number }

/** Cloth colours for added books, in the Dark Academia palette. */
const CLOTHS: [string, string][] = [['#6E1A2B', '#D4A84B'], ['#1F4A2E', '#D9C48A'], ['#1F3A52', '#C9B27A'], ['#46284A', '#D4A84B'], ['#94401A', '#EBD9A8'], ['#3b2a1c', '#D4A84B']];
export const MAX_UPLOADS = 24;

interface ShelfState {
  uploads: UploadedBook[];
  /** The book the menu is pointing at: it glows and slides out a little on the shelf. */
  highlight: string | null;
  /** The book pulled out for a closer look (a shelf book's id). */
  pulled: string | null;
  /** A world or figure the view has drawn in to (front-on), and what the pointer is over there. */
  focus: { kind: 'world' | 'figure'; id: string } | null;
  hover: string | null;
  /** The shelf's books as laid out (set by the room's shelf), for the caption. */
  books: { id: string; title: string; kind: 'work' | 'upload' | 'filler' }[];
  addUpload(fileName: string): UploadedBook | null;
  setHighlight(id: string | null): void;
  pull(id: string | null): void;
}


export const titleFromFileName = (name: string) => name.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 42) || 'Untitled';

export const useShelf = create<ShelfState>()(
  persist(
    (set, get) => ({
      uploads: [],
      highlight: null,
      pulled: null,
      focus: null,
      hover: null,
      books: [],
      addUpload: (fileName) => {
        const { uploads } = get();
        if (uploads.length >= MAX_UPLOADS) return null;
        const [cloth, foil] = CLOTHS[uploads.length % CLOTHS.length]!;
        const book: UploadedBook = { id: `upload-${Date.now().toString(36)}-${uploads.length}`, title: titleFromFileName(fileName), author: 'Added by you', cloth, foil, addedAt: Date.now() };
        set({ uploads: [book, ...uploads], highlight: book.id });
        return book;
      },
      setHighlight: (highlight) => set({ highlight }),
      pull: (pulled) => set({ pulled }),
    }),
    { name: 'qwlab.shelf', version: 1, partialize: (s) => ({ uploads: s.uploads }) },
  ),
);
