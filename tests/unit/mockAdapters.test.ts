import { describe, expect, it, beforeEach } from 'vitest';
import { createMockAuth, createMockCatalogue } from '../../src/adapters/mock';
import { WORKS } from '../../src/fixtures/catalogue';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
}

describe('mock auth', () => {
  let storage: ReturnType<typeof memoryStorage>;
  beforeEach(() => { storage = memoryStorage(); });

  it('starts signed out, then enters as a guest and restores the reader', async () => {
    const auth = createMockAuth({ latencyMs: 0, storage });
    expect(await auth.current()).toBeNull();
    const r = await auth.enterAsGuest();
    expect(r.kind).toBe('guest');
    expect(await auth.current()).toEqual(r);
  });

  it('stores only a display name for demo accounts, trimmed and capped', async () => {
    const auth = createMockAuth({ latencyMs: 0, storage });
    const r = await auth.enterDemoAccount(`  ${'M'.repeat(60)}  `);
    expect(r.displayName).toHaveLength(40);
    const saved = JSON.parse(storage.m.get('qwlab.reader')!);
    expect(Object.keys(saved).sort()).toEqual(['displayName', 'id', 'kind']);
  });

  it('recovers from corrupted stored data', async () => {
    storage.setItem('qwlab.reader', '{not json');
    const auth = createMockAuth({ latencyMs: 0, storage });
    expect(await auth.current()).toBeNull();
    expect(storage.m.has('qwlab.reader')).toBe(false);
  });
});

describe('mock catalogue', () => {
  const cat = createMockCatalogue({ latencyMs: 0 });

  it('has at least eight works across genres', async () => {
    expect(WORKS.length).toBeGreaterThanOrEqual(8);
    expect((await cat.genres()).length).toBeGreaterThanOrEqual(5);
  });

  it('filters by genre and search', async () => {
    expect((await cat.works({ genre: 'gothic' })).map((w) => w.id)).toEqual(['dracula', 'frankenstein']);
    expect((await cat.works({ search: 'stoker' })).map((w) => w.id)).toEqual(['dracula']);
    expect(await cat.work('nope')).toBeNull();
  });

  it('notes rights for every work', () => {
    for (const w of WORKS) expect(w.rightsNote.length).toBeGreaterThan(20);
  });
});
