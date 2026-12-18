# Quillwalk Frontend Integration Contract (draft)

**Scope:** the frontend's adapter interfaces and mock shapes. **Existing endpoints** are listed exactly as the current client calls them (read-only inspection of `Asset-Manager/client/src/api/*.ts` at `5cbe472`).

None of the following has been verified against the server:
- request and response bodies
- authentication
- streaming

Nothing here is a new backend endpoint. These are frontend interfaces for Grok to map onto.

## 1. Existing client calls (verified in client source, not against the server)

- **Game API** (axios, `baseURL /api`):
  - `GET /health`, `GET /catalog/classics`, `GET /game/config`
  - `POST /game/character`, `POST /game/action`, `POST /game/combat/action`, `/game/combat/toggle?session_id=`
  - `/game/pacing`, `/game/story-style`, `/game/bookmark`, `/game/bookmarks/{id}`, `/game/report`
  - `/game/session/upload`, `/game/session/url`, `/game/sessions`, `/game/sessions/claim`
  - `/game/session/{id}`, `/game/session/{id}/facts`, `/game/session/{id}/history`, `/game/session/{id}/world-upgrade`
  - `/game/ingestion/{id}`, `/game/ingestion/{id}/cancel`, `/game/narration/{id}/{turn}`
  - `/export/story/{id}?format=`, `/export/share/{id}`, `/export/share/{id}/preview`, `/export/preview/{id}/{token}`
  - `/achievements`, `/achievements/check`
  - `/api/account/delete`, `/api/account/export`, `/api/billing/terms`, `/api/complaints`, `/api/legal/config`
- **Auth** (`/api/auth`): `/login`, `/me`, `/forgot-password`, `/reset-password`, `/verify-email`, `/resend-verification`
- **Billing** (`/api/billing`): `/products`, `/tiers`, `/credits`, `/checkout/credits`, `/checkout/subscription`, `/portal`, `/status`, `/transactions`
- **Engagement** (`/api/engagement`): `/streak`, `/streak/claim`, `/quests/daily`, `/quests/claim`, `/referral`, `/referral/apply`
- **Types:** see `client/src/types/game.ts`, which defines `GameSession`, `StoryEntry`, `Choice`, `GameActionResponse`, `Character` and `GuestAllowance`.
- **Streaming:** no SSE or fetch stream was found in the client. `StreamingNarrative` animates text that has already arrived.

## 2. Frontend adapter interfaces (proposed)

```ts
interface AuthAdapter { current(): Promise<Reader|null>; enterAsGuest(): Promise<Reader>; signIn(demo: true): Promise<Reader>; signOut(): Promise<void>; }
interface CatalogueAdapter { genres(): Promise<Genre[]>; works(q?: {genre?: string; search?: string}): Promise<WorkSummary[]>; work(id: string): Promise<Work>; }
interface LibraryAdapter { list(): Promise<StoryCard[]>; }
interface StoryAdapter {
  create(input: { workId: string; character: CharacterDraft; prefs: StoryPrefs; language: string }): Promise<Story>;
  get(storyId: string): Promise<Story>;
  history(storyId: string, opts: { language: string; range?: {from: number; to: number} }): Promise<Passage[]>;
  decide(storyId: string, d: { beatId: string; choiceId?: string; customText?: string; idempotencyKey: string; language: string }): AsyncIterable<NarrativeChunk>;
  cancel(storyId: string, requestId: string): Promise<void>;
  bookmark(storyId: string, passageId: string): Promise<void>;
}
interface PreferencesAdapter { get(): Promise<Prefs>; set(p: Partial<Prefs>): Promise<void>; }
interface ExportAdapter { status(storyId: string): Promise<ExportStatus>; }        // placeholder UI only
interface EntitlementAdapter { status(): Promise<{ tier: string; guestTurnsLeft?: number }>; } // display only
interface AchievementAdapter { list(): Promise<{ comingSoon: true }>; }            // MVP
```

```ts
type Passage = { id: string; chapter: number; beat: number; paragraphs: string[]; decision?: { chosen: string } };
type Choice = { id: string; text: string; tone?: string };            // no DC or stats in the UI by default
type NarrativeChunk =
  | { type: 'paragraph'; text: string }        // a completed paragraph only
  | { type: 'choices'; beatId: string; choices: Choice[] }
  | { type: 'done' } | { type: 'error'; retryable: boolean; message: string };
type StoryPrefs = { pace: 'reading'|'adventure'; tone: 'dramatic'|'casual'; creativity: 0|1|2|3|4; departure: 'faithful'|'balanced'|'free'; narration: boolean };
```

**Mapping assumption [A]:**
- `decide()` maps to `POST /game/action`.
- `pace` maps to the existing `Pacing` values (`story` and `adventure`).
- `tone` maps to `StoryStyle`.
- `creativity` maps to `creativity_slider`.
- `departure` has no known existing field **[Q]**.

## 3. Mock implementation

Deterministic fixtures will live in `src/fixtures/`. They cover 8 works and one fully branched sample of Dracula: 3 chapters, 2 to 3 choices per beat, and converging branches.

Mock latency is simulated at 600 to 1,500 ms. A seeded 10% failure toggle exists only in dev settings.

## 4. Questions for Grok

1. Will narrative stream? If so, by which method (SSE, chunked fetch, or WebSocket), and at what granularity (token or paragraph)?
2. Is there an idempotency key, or a guard against duplicate `POST /game/action` submissions?
3. Which RPG fields (hp, mp, stats, DC, skill checks, combat) remain user-facing? Can the frontend hide them?
4. Is there a canonical chapter and beat structure, or only `turn`?
5. What is the auth mechanism (cookie or bearer), and is CORS needed for a separate frontend origin?
6. Can the catalogue return genre, cover metadata, and public-domain edition provenance?
7. Is there an "abandon or cancel generation" endpoint?
8. Where do achievements' story links (chapter, passage, NPC) live, for later?
9. Should guest-turn allowance, credits and BYOK be shown in the reader?
10. Are there export format and status endpoints beyond `/export/story`?

## 5. Boundaries

- The prototype makes no network calls to Quillwalk.
- Adapters are chosen by an environment flag (`VITE_ADAPTERS=mock`). Only `mock` is implemented until Milestone 6 is approved.

## Language (ADR 0004, 2026-12-18)

- Every story call carries `language`, a code from `src/i18n/locales.ts` (`en fr es pt it ru uk pl ja ur si ta fil vi`; `pt` is Brazilian Portuguese).
- The backend's own model (Gemini or OpenAI) writes passages, choices and errors natively in that language, using the shared rules and the brief for that language in `docs/research/NARRATOR_LANGUAGE_BRIEFS.md`.
- `history()` in a new language returns the earlier passages re-told in it. Text the reader typed is returned exactly as typed.
- Open questions for the backend: does `/game/session/{id}/history` take a language today; should a re-told passage be cached per language; and does narration audio (`/game/narration/{id}/{turn}`) follow the same language?
