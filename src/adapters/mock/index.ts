import type { Adapters, AuthAdapter, CatalogueAdapter, Reader } from '../contracts';
import { GENRES, WORKS } from '../../fixtures/catalogue';
import { createMockStory } from './story';

const READER_KEY = 'qwlab.reader';

export interface MockOptions {
  /** Delay between streamed paragraphs in ms. */
  streamMs?: number;
  /** Simulated network latency in ms. Tests pass 0. */
  latencyMs?: number;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

const wait = (ms: number) => (ms > 0 ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());

function randomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createMockAuth({ latencyMs = 250, storage = globalThis.localStorage }: MockOptions = {}): AuthAdapter {
  const save = (r: Reader) => { storage?.setItem(READER_KEY, JSON.stringify(r)); return r; };
  return {
    async current() {
      const raw = storage?.getItem(READER_KEY);
      if (!raw) return null;
      try { return JSON.parse(raw) as Reader; } catch { storage?.removeItem(READER_KEY); return null; }
    },
    async enterAsGuest() {
      await wait(latencyMs);
      return save({ id: randomId(), kind: 'guest', displayName: 'Guest reader' });
    },
    async enterDemoAccount(displayName = 'Demo reader') {
      // Demonstration only. No credentials are accepted, transmitted or stored.
      await wait(latencyMs);
      return save({ id: randomId(), kind: 'demo-account', displayName: displayName.trim().slice(0, 40) || 'Demo reader' });
    },
    async signOut() { storage?.removeItem(READER_KEY); },
  };
}

export function createMockCatalogue({ latencyMs = 250 }: MockOptions = {}): CatalogueAdapter {
  return {
    async genres() { await wait(latencyMs); return GENRES; },
    async works(query = {}) {
      await wait(latencyMs);
      const q = query.search?.trim().toLowerCase();
      return WORKS.filter((w) => (!query.genre || w.genre === query.genre)
        && (!q || w.title.toLowerCase().includes(q) || w.author.toLowerCase().includes(q)));
    },
    async work(id) { await wait(latencyMs); return WORKS.find((w) => w.id === id) ?? null; },
  };
}

export function createMockAdapters(opts?: MockOptions): Adapters {
  return { auth: createMockAuth(opts), catalogue: createMockCatalogue(opts), story: createMockStory(opts) };
}
