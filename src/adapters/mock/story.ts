import type { Choice, NarrativeChunk, Passage, StoryAdapter, StoryPrefs } from '../contracts';
import { CHAPTER_ONE } from '../../fixtures/chapterOne';
import { WORKS } from '../../fixtures/catalogue';
import { worldFor } from '../../fixtures/worlds';
import { translate } from '../../i18n';

/**
 * Mock story engine (simulated: no AI model is called). It stands in for the backend's Gemini or OpenAI
 * narrator, which writes in the language sent with each call. Here, pre-written passages are re-told from
 * the bundled translations: each passage keeps which beat it came from and what the reader chose, so
 * switching language mid-story re-tells the whole book in the new language at once.
 * Streams pre-written passages paragraph by paragraph, keeps history per story
 * in localStorage, honours idempotency keys, and can simulate a failure for testing the retry path.
 */
interface StoredStory {
  workId: string;
  character: Record<string, string>;
  prefs: StoryPrefs;
  /** Language the story was started in (the real backend would use it as the default narration language). */
  language?: string;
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
    const work = WORKS.find((w) => w.id === s.workId);
    const world = worldFor(s.workId, work?.genre ?? 'gothic');
    return {
      name: s.character.name || translate('The Traveller'),
      background: world.backgrounds.find((b) => b.id === s.character.background)?.label ?? translate('Traveller'),
      place: world.locations.find((l) => l.id === s.character.location)?.label ?? translate('A quiet inn'),
      title: work ? translate(work.title) : translate('this story'),
      tone: s.prefs.tone,
    };
  };

  /** Re-tells a stored passage in the current language, from its beat and the reader's decision. */
  const render = (s: StoredStory, p: Passage): Passage => {
    const beat = CHAPTER_ONE[Math.min(p.beat - 1, CHAPTER_ONE.length - 1)]!;
    const offered = CHAPTER_ONE[p.beat - 2]?.choices;
    const d = p.decision;
    // A choice from the list is re-told in the new language; words the reader wrote stay exactly as written.
    const chosen = d ? (d.choiceId ? translate(offered?.find((c) => c.id === d.choiceId)?.text ?? d.chosen) : d.chosen) : undefined;
    return {
      ...p,
      paragraphs: beat.paragraphs(context(s), chosen),
      ...(d && chosen ? { decision: { ...d, chosen } } : {}),
      ...(p.choices ? { choices: beat.choices.map((c) => ({ ...c, text: translate(c.text) })) } : {}),
    };
  };

  return {
    async create({ workId, character, prefs, language }) {
      await sleep(latencyMs);
      const storyId = `s-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      save(storyId, { workId, character, prefs, language, passages: [], keys: {} });
      return { storyId };
    },

    async history(storyId, _opts) {
      await sleep(latencyMs);
      const s = load(storyId);
      if (!s) throw new Error(translate('This story could not be found on this device.'));
      return s.passages.map((p) => render(s, p));
    },

    async *decide(storyId, d): AsyncGenerator<NarrativeChunk> {
      await sleep(latencyMs);
      const s = load(storyId);
      if (!s) { yield { type: 'error', retryable: false, message: translate('This story could not be found on this device.') }; return; }

      // Idempotent replay: the same key returns the passage already written.
      const existingId = s.keys[d.idempotencyKey];
      const existing = existingId ? s.passages.find((p) => p.id === existingId) : undefined;
      if (existing) {
        const shown = render(s, existing);
        for (const text of shown.paragraphs) yield { type: 'paragraph', text };
        if (shown.choices?.length) yield { type: 'choices', beatId: shown.id, choices: shown.choices };
        yield { type: 'done' };
        return;
      }

      if (storage.getItem(FAIL_FLAG) === '1') {
        storage.removeItem(FAIL_FLAG);
        yield { type: 'error', retryable: true, message: translate('The ink ran dry before the page was written.') };
        return;
      }

      const beatIndex = s.passages.length;
      const beat = CHAPTER_ONE[Math.min(beatIndex, CHAPTER_ONE.length - 1)]!;
      const last = s.passages.at(-1);
      let chosen: string | undefined;
      let choiceId: string | undefined;
      if (d.customText?.trim()) chosen = d.customText.trim().slice(0, 200);
      else if (d.choiceId) {
        const c = CHAPTER_ONE[beatIndex - 1]?.choices.find((x: Choice) => x.id === d.choiceId) ?? last?.choices?.find((x: Choice) => x.id === d.choiceId);
        if (c) { chosen = c.text; choiceId = c.id; }
      }
      if (beatIndex > 0 && !chosen) { yield { type: 'error', retryable: false, message: translate('Choose what happens next, or write your own action.') }; return; }

      // Stored in the source language with the choice id, and re-told in the reader's language when shown.
      const stored: Passage = {
        id: `p${beatIndex + 1}`, chapter: 1, beat: beatIndex + 1, paragraphs: [],
        ...(chosen ? { decision: { chosen, ...(choiceId ? { choiceId } : {}) } } : {}),
        ...(beat.choices.length ? { choices: beat.choices } : { end: true }),
      };
      const passage = render(s, stored);
      stored.paragraphs = passage.paragraphs;
      // Choices on earlier passages are spent once a new one is written.
      if (last) delete last.choices;
      s.passages.push(stored);
      s.keys[d.idempotencyKey] = passage.id;
      save(storyId, s);

      for (const text of passage.paragraphs) { await sleep(streamMs); yield { type: 'paragraph', text }; }
      if (passage.choices) yield { type: 'choices', beatId: passage.id, choices: passage.choices };
      yield { type: 'done' };
    },
  };
}
