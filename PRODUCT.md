# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Readers of all ages: families, casual readers and lifelong book lovers alike, with a UK and EU audience (docs/research/QUILLWALK_FRONTEND_RESEARCH.md). The real app has an age gate. Nobody should feel intimidated: the experience welcomes a first-time reader as warmly as a devoted one. Reading happens on phones as much as on desktops.

## Product Purpose
Quillwalk makes "living novels": a reader steps into a great book, becomes someone of their own making, and chooses where the story goes. Reading is the primary activity. This lab is a frontend prototype of the new reading experience (welcome, entrance, the Timeless Reading Nook, choosing and opening a book, the reader), running on mock data only.

## Positioning
"Audiobooks you hear. Comics you see. Living novels you live." The reader is inside the story, not watching it: classic works become places you enter and stories you shape, with a personal room of your own (the Nook) as the home between stories.

## Operating Context
- The journey: welcome, a skippable entrance through doors into the Nook, the room menu (bookshelf, desk, mantelpiece, window, gramophone), a book opened from the shelf with setup pages, then the reader with choices or your own action.
- The opening page serves both newcomers and returning readers: an atmospheric threshold first, with a way for a newcomer to understand "living novels" before entering.
- Planned genre rooms beyond the Nook (fantasy library, sci-fi observatory, gothic Victorian library, noir study, enchanted forest) through theme packs (src/themes).

## Capabilities and Constraints
- Mock data only; no real backend, auth, payments, AI providers or analytics (CLAUDE.md).
- Long-form text is accessible HTML, never a texture. Every 3D interaction has an HTML equivalent. The full journey works without WebGL.
- Audio is muted by default. Every animation can be skipped; reduced motion replaces movement with short fades. Viewport zoom is never locked.
- One room only: the layered room is the Nook; earlier versions are retired.
- Stack: Vite, React 19, TypeScript, React Router 7, Zustand 5, Tailwind 4, three.js via React Three Fiber.

## Brand Commitments
- Name: Quillwalk. Category: "living novels". Tagline as above.
- The quill is the mark: it may be redrawn cleaner and more ownable, but stays recognisably a quill (owner decision, 2026-12-09).
- Colours, fonts and the opening page may change (owner decision, 2026-12-09). The previous palette and fonts are recorded in CLAUDE.md as history.
- The old quill crest is baked into the room art (door, chimney breast, desk book) until that art is regenerated.

## Evidence on Hand
- Classic works in the mock catalogue (src/fixtures/catalogue.ts): Dracula, Frankenstein, The Time Machine, Alice's Adventures in Wonderland, The Wonderful Wizard of Oz, The Adventures of Sherlock Holmes, Pride and Prejudice, Treasure Island.
- Room art, frame art and props in public/art and public/models (provenance in ASSET_PROVENANCE.md).
- No users, testimonials, press, pricing or metrics exist. Do not invent them.

## Product Principles
1. Reading first: the room serves the book, never the reverse.
2. Welcome everyone: wonder without intimidation, at any age and on any device.
3. Every enchantment has a plain path: skippable, accessible, and working without WebGL.
4. Simulations are labelled honestly.

## Accessibility & Inclusion
WCAG 2.2 AA (axe in the e2e suite). Reduced motion honoured from the OS and in-app. Touch targets at least 44 px. No locked zoom. Lightning off by default (photosensitivity).
