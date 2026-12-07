import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StoryPrefs } from '../adapters/contracts';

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
}

export const DEFAULT_PREFS: StoryPrefs = { pace: 'reading', tone: 'dramatic', creativity: 2, departure: 'balanced', narration: false };

interface LibraryState {
  drafts: Record<string, { character: CharacterDraft; prefs: StoryPrefs }>;
  stories: StoryRecord[];
  saveDraft(workId: string, d: { character: CharacterDraft; prefs: StoryPrefs }): void;
  createStory(workId: string): StoryRecord;
}

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      drafts: {},
      stories: [],
      saveDraft: (workId, d) => set((s) => ({ drafts: { ...s.drafts, [workId]: d } })),
      createStory: (workId) => {
        const draft = get().drafts[workId];
        if (!draft) throw new Error('No setup found for this book.');
        const now = Date.now();
        const story: StoryRecord = { id: `s-${now.toString(36)}`, workId, ...draft, createdAt: now, updatedAt: now };
        set((s) => ({ stories: [story, ...s.stories] }));
        return story;
      },
    }),
    { name: 'qwlab.library', version: 1 },
  ),
);
