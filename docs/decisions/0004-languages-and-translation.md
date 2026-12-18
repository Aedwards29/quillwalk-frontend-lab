# 0004: Languages and live translation

Date: 2026-12-18. Status: accepted.

## Context
The owner asked for the whole site and the books to be readable in more languages, live, for the biggest markets: French, Spanish, Portuguese, Italian, Russian, Ukrainian, Polish, Japanese, Urdu, "Sri Lankan" (read as Sinhala and Tamil), "Philippino" (Filipino) and Vietnamese. Book text must keep its jokes, metaphors and cultural meaning, not be translated word for word.

A first plan used a free local model (Ollama) as a separate "narrator" per language. On 2026-12-18 the owner replaced it: "use the built in translation in the API used and in the app the narrator just changes depending on what the readers language chosen is … they will be using the AI model to translate or our Gemeni or open ai one." No new tool or service is added.

## Decision
- **Stories:** the backend's own AI model (Gemini or OpenAI, the one that already writes the story) narrates natively in the reader's language. The frontend sends `language` with every story call (`StoryAdapter.create`, `history` and `decide` in `src/adapters/contracts/index.ts`). Switching language mid-story asks `history()` again in the new language, and the reader keeps its place. Words the reader typed are never translated.
- **Narrator guidance:** `docs/research/NARRATOR_LANGUAGE_BRIEFS.md` holds the shared rules and one brief per language (form of address, register, established book titles, punctuation) for the backend to add to the narrator's prompt.
- **Interface text:** buttons, labels and fixture copy ship as translation files (`src/i18n/locales/*.json`, about 20 KB gzip each, loaded only for the chosen language), keyed by the English text (`t()`, `msg()`), extracted by `npm run i18n:extract` and checked by unit tests. They were written once for this prototype. This keeps the interface instant and free: no AI call for every button on every page load. If the owner prefers, the backend model can generate or refresh these files instead.
- **Language choice:** a picker on the welcome doors and in the comfort settings, defaulting from the browser, remembered on the device (`qwlab.language`). `<html lang dir>` follows it; Urdu is right to left.
- **Scripts:** Japanese, Urdu, Sinhala and Tamil use fonts already on the reader's device via `:lang()` (`src/i18n/languages.css`), so no font is downloaded. Text is split for pagination with `Intl.Segmenter`, which handles Japanese (no spaces) and keeps Sinhala and Tamil letters whole.
- **The prototype stays mock-only:** the mock story engine re-tells passages from the bundled translations to simulate the narrator. No AI provider is called.

## Consequences
- The real backend needs to accept `language`, pass it and the brief to its model, and cache one rendering per passage per language so a switch is fast and cheap.
- New interface strings need a translation in every locale file; the unit test fails until they have one.
- The Sinhala, Tamil, Filipino, Vietnamese and Urdu interface files should be read by a native speaker before launch.
