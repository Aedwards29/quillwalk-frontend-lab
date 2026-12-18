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
 * Language: the reader's language (a BCP 47 code from `src/i18n/locales.ts`, e.g. `fr`, `pt-BR` is sent as `pt`)
 * is sent with every call. The backend's own AI model (Gemini or OpenAI, the same one that writes the story)
 * narrates natively in that language, so there is no separate translation step or service: jokes, idioms,
 * metaphors and forms of address are written for that culture, not translated word for word. The suggested
 * prompt guidance per language is in `docs/research/NARRATOR_LANGUAGE_BRIEFS.md`.
 * When the reader switches language mid-story, `history()` with the new language returns the earlier passages
 * re-told in it (the backend can cache one rendering per language). Words the reader typed are never translated.
 * Error messages also come back in that language.
 */
export interface StoryAdapter {
  create(input: { workId: string; character: Record<string, string>; prefs: StoryPrefs; language: string }): Promise<{ storyId: string }>;
  history(storyId: string, opts: { language: string }): Promise<Passage[]>;
  decide(storyId: string, d: { beatId: string; choiceId?: string; customText?: string; idempotencyKey: string; language: string }): AsyncIterable<NarrativeChunk>;
}

export interface Adapters {
  auth: AuthAdapter;
  catalogue: CatalogueAdapter;
  story: StoryAdapter;
}
