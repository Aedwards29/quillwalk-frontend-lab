/**
 * Frontend adapter contracts.
 * These are FRONTEND interfaces, not descriptions of existing Quillwalk endpoints.
 * See docs/research/QUILLWALK_FRONTEND_INTEGRATION_CONTRACT.md for the mapping questions for the backend team.
 */

export type ReaderKind = 'guest' | 'demo-account';

export interface Reader {
  id: string;
  kind: ReaderKind;
  displayName: string;
}

export interface AuthAdapter {
  current(): Promise<Reader | null>;
  enterAsGuest(): Promise<Reader>;
  /** Demonstration only: no credentials are accepted or stored. */
  enterDemoAccount(displayName?: string): Promise<Reader>;
  signOut(): Promise<void>;
}

export type GenreId = 'gothic' | 'fantasy' | 'science-fiction' | 'mystery' | 'romance' | 'adventure';

export interface Genre {
  id: GenreId;
  label: string;
  blurb: string;
}

export interface CoverTokens {
  cloth: string;
  foil: string;
  ink: string;
  pattern: 'rules' | 'knotwork' | 'arches' | 'geometric' | 'floral' | 'cartouche' | 'stamp';
}

export interface WorkSummary {
  id: string;
  title: string;
  author: string;
  year: number;
  genre: GenreId;
  blurb: string;
  cover: CoverTokens;
  /** Public-domain status must be verified per edition and market before full text is used. */
  rightsNote: string;
}

export interface CatalogueAdapter {
  genres(): Promise<Genre[]>;
  works(query?: { genre?: GenreId; search?: string }): Promise<WorkSummary[]>;
  work(id: string): Promise<WorkSummary | null>;
}

/* Story contracts are defined now so later milestones code against them; mocks arrive in Milestone 4. */
export interface Choice { id: string; text: string; tone?: string }
export interface Passage {
  id: string; chapter: number; beat: number; paragraphs: string[];
  /** What the reader chose that led to this passage. `choiceId` is set when it was one of the offered choices, so it can be re-told in another language. */
  decision?: { chosen: string; choiceId?: string };
  /** Choices offered at the end of this passage (latest passage only). */
  choices?: Choice[];
  /** True when this passage closes the chapter. */
  end?: boolean;
}
export type NarrativeChunk =
  | { type: 'paragraph'; text: string }
  | { type: 'choices'; beatId: string; choices: Choice[] }
  | { type: 'done' }
  | { type: 'error'; retryable: boolean; message: string };

export interface StoryPrefs {
  pace: 'reading' | 'adventure';
  tone: 'dramatic' | 'casual';
  creativity: 0 | 1 | 2 | 3 | 4;
  departure: 'faithful' | 'balanced' | 'free';
  narration: boolean;
}

/**
 * Language: every passage, choice and error message comes back in the reader's current language
 * (`src/i18n`). The engine writes natively in that language, guided by the language's narrator brief
 * (`src/i18n/narrators.ts`): jokes, idioms, metaphors and forms of address are adapted, never word for word.
 * When the reader switches language mid-story, `history()` returns the earlier passages re-told in the
 * new language. Words the reader typed themselves are never translated.
 */
export interface StoryAdapter {
  create(input: { workId: string; character: Record<string, string>; prefs: StoryPrefs }): Promise<{ storyId: string }>;
  history(storyId: string): Promise<Passage[]>;
  decide(storyId: string, d: { beatId: string; choiceId?: string; customText?: string; idempotencyKey: string }): AsyncIterable<NarrativeChunk>;
}

export interface Adapters {
  auth: AuthAdapter;
  catalogue: CatalogueAdapter;
  story: StoryAdapter;
}
