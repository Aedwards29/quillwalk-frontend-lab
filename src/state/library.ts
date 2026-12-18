import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StoryPrefs } from '../adapters/contracts';
import { adapters } from '../adapters';
import { translate, useLanguage } from '../i18n';

export interface CharacterDraft {
  name: string;
  background: string;
  location: string;
  relationship: string;
  portrait: number;
}

export interface StoryRecord {
  id: string;
  workId: string;
  character: CharacterDraft;
  prefs: StoryPrefs;
  createdAt: number;
  updatedAt: number;
  /** First block on the page the reader was on (survives repagination), for resume. */
  anchor?: string;
}

export const DEFAULT_PREFS: StoryPrefs = { pace: 'reading', tone: 'dramatic', creativity: 2, departure: 'balanced', narration: false };

interface LibraryState {
  drafts: Record<string, { character: CharacterDraft; prefs: StoryPrefs }>;
  stories: StoryRecord[];
  saveDraft(workId: string, d: { character: CharacterDraft; prefs: StoryPrefs }): void;
  createStory(workId: string): Promise<StoryRecord>;
  touch(storyId: string, anchor?: string): void;
}

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      drafts: {},
      stories: [],
      saveDraft: (workId, d) => set((s) => ({ drafts: { ...s.drafts, [workId]: d } })),
      createStory: async (workId) => {
        const draft = get().drafts[workId];
        if (!draft) throw new Error(translate('No setup found for this book.'));
        const { name, background, location, relationship } = draft.character;
        const { storyId } = await adapters.story.create({ workId, character: { name, background, location, relationship }, prefs: draft.prefs, language: useLanguage.getState().locale });
        const now = Date.now();
        const story: StoryRecord = { id: storyId, workId, ...draft, createdAt: now, updatedAt: now };
        set((s) => ({ stories: [story, ...s.stories] }));
        return story;
      },
      touch: (storyId, anchor) => set((s) => {
        const found = s.stories.find((x) => x.id === storyId);
        if (!found) return s;
        const updated = { ...found, updatedAt: Date.now(), ...(anchor !== undefined ? { anchor } : {}) };
        return { stories: [updated, ...s.stories.filter((x) => x.id !== storyId)] };
      }),
    }),
    { name: 'qwlab.library', version: 1 },
  ),
);
