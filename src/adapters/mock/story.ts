import type { Choice, NarrativeChunk, Passage, StoryAdapter, StoryPrefs } from '../contracts';
import { CHAPTER_ONE } from '../../fixtures/chapterOne';
import { WORKS } from '../../fixtures/catalogue';
import { getStoreEdition } from '../../fixtures/storeCatalogue';
import { worldFor } from '../../fixtures/worlds';

/**
 * Mock story engine. Streams pre-written passages paragraph by paragraph, keeps history per story
 * in localStorage, honours idempotency keys, and can simulate a failure for testing the retry path.
 */
interface StoredStory {
  workId: string;
  character: Record<string, string>;
  prefs: StoryPrefs;
  passages: Passage[];
  keys: Record<string, string>; // idempotencyKey -> passage id
}

export const FAIL_FLAG = 'qwlab.simulateFailure';
const key = (id: string) => `qwlab.story.${id}`;
const sleep = (ms: number) => (ms > 0 ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());

export function createMockStory({ latencyMs = 250, streamMs = 380, storage = globalThis.localStorage }: {
  latencyMs?: number; streamMs?: number; storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
} = {}): StoryAdapter {
  const load = (id: string): StoredStory | null => {
    try { return JSON.parse(storage.getItem(key(id)) ?? 'null') as StoredStory | null; } catch { return null; }
  };
  const save = (id: string, s: StoredStory) => storage.setItem(key(id), JSON.stringify(s));

  const context = (s: StoredStory) => {
    const work = WORKS.find((w) => w.id === s.workId) ?? getStoreEdition(s.workId);
    const world = worldFor(s.workId, work?.genre ?? 'gothic');
    return {
      name: s.character.name || 'The Traveller',
      background: world.backgrounds.find((b) => b.id === s.character.background)?.label ?? 'Traveller',
      place: world.locations.find((l) => l.id === s.character.location)?.label ?? 'A quiet inn',
      title: work?.title ?? 'this story',
      tone: s.prefs.tone,
    };
  };

  return {
    async create({ workId, character, prefs }) {
      await sleep(latencyMs);
      const storyId = `s-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      save(storyId, { workId, character, prefs, passages: [], keys: {} });
      return { storyId };
    },

    async history(storyId) {
      await sleep(latencyMs);
      const s = load(storyId);
      if (!s) throw new Error('This story could not be found on this device.');
      return s.passages;
    },

    async *decide(storyId, d): AsyncGenerator<NarrativeChunk> {
      await sleep(latencyMs);
      const s = load(storyId);
      if (!s) { yield { type: 'error', retryable: false, message: 'This story could not be found on this device.' }; return; }

      // Idempotent replay: the same key returns the passage already written.
      const existingId = s.keys[d.idempotencyKey];
      const existing = existingId ? s.passages.find((p) => p.id === existingId) : undefined;
      if (existing) {
        for (const text of existing.paragraphs) yield { type: 'paragraph', text };
        if (existing.choices?.length) yield { type: 'choices', beatId: existing.id, choices: existing.choices };
        yield { type: 'done' };
        return;
      }

      if (storage.getItem(FAIL_FLAG) === '1') {
        storage.removeItem(FAIL_FLAG);
        yield { type: 'error', retryable: true, message: 'The ink ran dry before the page was written.' };
        return;
      }

      const beatIndex = s.passages.length;
      const beat = CHAPTER_ONE[Math.min(beatIndex, CHAPTER_ONE.length - 1)]!;
      const last = s.passages.at(-1);
      let chosen: string | undefined;
      if (d.customText?.trim()) chosen = d.customText.trim().slice(0, 200);
      else if (d.choiceId) chosen = last?.choices?.find((c: Choice) => c.id === d.choiceId)?.text;
      if (beatIndex > 0 && !chosen) { yield { type: 'error', retryable: false, message: 'Choose what happens next, or write your own action.' }; return; }

      const paragraphs = beat.paragraphs(context(s), chosen);
      const passage: Passage = {
        id: `p${beatIndex + 1}`, chapter: 1, beat: beatIndex + 1, paragraphs,
        ...(chosen ? { decision: { chosen } } : {}),
        ...(beat.choices.length ? { choices: beat.choices } : { end: true }),
      };
      // Choices on earlier passages are spent once a new one is written.
      if (last) delete last.choices;
      s.passages.push(passage);
      s.keys[d.idempotencyKey] = passage.id;
      save(storyId, s);

      for (const text of paragraphs) { await sleep(streamMs); yield { type: 'paragraph', text }; }
      if (passage.choices) yield { type: 'choices', beatId: passage.id, choices: passage.choices };
      yield { type: 'done' };
    },
  };
}
