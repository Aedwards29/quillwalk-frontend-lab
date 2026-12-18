import { describe, expect, it } from 'vitest';
import { createMockStory, FAIL_FLAG } from '../../src/adapters/mock/story';
import type { NarrativeChunk } from '../../src/adapters/contracts';

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
async function collect(it: AsyncIterable<NarrativeChunk>) { const out: NarrativeChunk[] = []; for await (const c of it) out.push(c); return out; }
const prefs = { pace: 'reading', tone: 'dramatic', creativity: 2, departure: 'balanced', narration: false } as const;

describe('mock story engine', () => {
  it('streams the opening, then branches on a choice, and keeps history', async () => {
    const story = createMockStory({ latencyMs: 0, streamMs: 0, storage: memory() });
    const { storyId } = await story.create({ workId: 'dracula', character: { name: 'Ada', background: 'journalist', location: 'whitby' }, prefs, language: 'en' });
    const first = await collect(story.decide(storyId, { beatId: 'start', idempotencyKey: 'k1', language: 'en' }));
    expect(first.filter((c) => c.type === 'paragraph').length).toBeGreaterThan(1);
    expect(first.some((c) => c.type === 'choices')).toBe(true);
    expect(JSON.stringify(first)).toContain('Whitby');

    const second = await collect(story.decide(storyId, { beatId: 'p1', choiceId: 'ask', idempotencyKey: 'k2', language: 'en' }));
    expect(JSON.stringify(second)).toContain('Ask the room who left it');
    const h = await story.history(storyId, { language: 'en' });
    expect(h).toHaveLength(2);
    expect(h[0]!.choices).toBeUndefined();
    expect(h[1]!.decision?.chosen).toContain('Ask the room');
  });

  it('replays the same passage for a repeated idempotency key', async () => {
    const story = createMockStory({ latencyMs: 0, streamMs: 0, storage: memory() });
    const { storyId } = await story.create({ workId: 'dracula', character: { name: 'Ada' }, prefs, language: 'en' });
    await collect(story.decide(storyId, { beatId: 'start', idempotencyKey: 'same', language: 'en' }));
    await collect(story.decide(storyId, { beatId: 'start', idempotencyKey: 'same', language: 'en' }));
    expect(await story.history(storyId, { language: 'en' })).toHaveLength(1);
  });

  it('fails once when asked to simulate a lost connection, then succeeds on retry', async () => {
    const storage = memory();
    const story = createMockStory({ latencyMs: 0, streamMs: 0, storage });
    const { storyId } = await story.create({ workId: 'dracula', character: { name: 'Ada' }, prefs, language: 'en' });
    storage.setItem(FAIL_FLAG, '1');
    const failed = await collect(story.decide(storyId, { beatId: 'start', idempotencyKey: 'r', language: 'en' }));
    expect(failed).toEqual([{ type: 'error', retryable: true, message: expect.any(String) }]);
    const retried = await collect(story.decide(storyId, { beatId: 'start', idempotencyKey: 'r', language: 'en' }));
    expect(retried.at(-1)).toEqual({ type: 'done' });
  });

  it('accepts a custom action and caps its length', async () => {
    const story = createMockStory({ latencyMs: 0, streamMs: 0, storage: memory() });
    const { storyId } = await story.create({ workId: 'frankenstein', character: { name: 'Ada' }, prefs, language: 'en' });
    await collect(story.decide(storyId, { beatId: 'start', idempotencyKey: 'a', language: 'en' }));
    await collect(story.decide(storyId, { beatId: 'p1', customText: 'x'.repeat(500), idempotencyKey: 'b', language: 'en' }));
    const h = await story.history(storyId, { language: 'en' });
    expect(h[1]!.decision!.chosen.length).toBe(200);
  });
});
