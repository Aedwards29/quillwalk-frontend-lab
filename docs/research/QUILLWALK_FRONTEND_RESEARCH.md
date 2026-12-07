# Quillwalk Frontend Lab: Research and Recommendations

**Status:** Approval Gate Zero, research only. No repository, deployment, installation or code has been created.
**Prepared:** 7 December 2026, by Claude, for Auson
**Evidence labels used throughout:**
- **[V]** verified fact (read in source or an official page)
- **[T]** tested behaviour (exercised live)
- **[D]** from source documentation
- **[A]** assumption
- **[R]** recommendation
- **[Q]** unresolved question

---

## 1. Executive summary

- **[R] Build a reading-first app with a 3D sanctuary layered on top, not a 3D app with reading inside it.** The stack is React 19, TypeScript, Vite, React Router and Zustand, with three.js through React Three Fiber (R3F) and Drei for the sanctuary. There is one shared WebGL canvas. That canvas is paused while the reader is open.
- **[R] Reading always happens in accessible HTML.** 3D books are for discovery, cover reveal and opening only. After a short cross-fade, the reader moves into an HTML reading view. That view uses OpenPageFlip only for optional page turns.
- **[R] The three most important open-source foundations are:**
  1. **LeafThrough** (MIT): a paper book with React bindings, accessibility support and a plain no-3D view.
  2. **Casebound** (Apache-2.0): procedural hardcover geometry, covers painted from JSON, and the shelf-to-open sequence.
  3. **Questopia** (MIT): an R3F camera rig with an intro, damped spherical limits and object raycasting.

  Each is used in a different way:
  - Casebound and Questopia are classed **B**: adapt selected files with attribution.
  - LeafThrough is classed **A**: a direct npm dependency, evaluated behind a spike.

  None should be cloned and reskinned.
- **[R] Build the Timeless Reading Nook with the hybrid approach (C).** It uses modular meshes with baked lighting, a 2.5D painted exterior seen through the window, separate interactive objects, and HTML overlays. Gaussian splats are not recommended for the MVP. Two reasons:
  - The World Labs World API shuts down on 8 January 2027 **[V]**.
  - HY-World 2.0's licence excludes the UK, EU and South Korea **[V]**.
- **Approval is needed** for the new repository, the Vercel project, the tool installs, the music sources, the Casebound provenance risk and the asset budget. See §20.

## 2. Existing repository audit (read-only)

- **Repository:** `Aedwards29/quillwalk` at commit `5cbe4729224a2b5b1ce7a991af5ea200d0377a49` (main), cloned read-only on 7 December 2026 **[V]**. No writes were made.
- **Frontend location:** `Asset-Manager/client/` **[V]**. The backend is in `Asset-Manager/server/` (Python). It was not inspected beyond the API paths the client calls.
- **Stack [V]:**
  - React 19.2, react-dom, react-router-dom 7.12, axios 1.13
  - i18next 25 with locales en, ja, ko, zh, hi and th
  - Vite 7, Tailwind 4 via `@tailwindcss/vite`, TypeScript 5.9
  - Playwright 1.65 for e2e and browser tests, plus an initial-download size budget test
  - No 3D library, no global state library. State lives in Context through `AuthContext` and `SettingsContext`.
- **Routes [V]:** All the routes in the brief are current. The full list is `/`, `/library`, `/character/:sessionId`, `/play/:sessionId`, `/preview/:sessionId(/:shareToken)`, `/share-preview/:sessionId`, `/shop`, `/settings`, `/achievements`, `/rewards`, `/privacy`, `/complaints`, `/terms`, `/reset-password` and `/verify-email`. Unknown paths redirect to `/`. Every page is lazy-loaded through `RetryableLazyPage`.
- **App shell [V]:** `JourneyBackdrop`, then `AgeGate`, then `Tutorial`, then the routes, then `LegalFooter`. The footer is hidden on the play, character and preview routes.
- **Components [V]:** All the components named in the brief are present. Newer ones not in the brief are:
  - `ClassicsCatalogue`, `CombatUI`, `DailyQuestsWidget`, `StreakWidget`
  - `StreamingNarrative`, `PacingToggle`, `StyleToggle`, `BackgroundPicker`
  - `GuestSignupCta`, `LoginModal`, `ReportContent`, `RetryableLazyPage`
  - `LanguageSelector`, `AccountDataSection`, `SubscriptionTerms`, `VerifyEmailNotice`, `QuillwalkBookLogo`
- **Largest files [V]:** GamePage (747 lines), CharacterPage (711), SetupPage (697), ShopPage (424), LibraryPage (421), `index.css` (1,225).
- **API client [V]:**
  - It is an axios instance with `baseURL: '/api'`. Auth calls go to `/api/auth`, billing to `/api/billing`, and engagement to `/api/engagement`.
  - About 50 endpoint paths are listed in the integration contract document.
  - The narrative "stream" in `StreamingNarrative.tsx` is a typewriter effect over text that has already been received. No SSE or ReadableStream was found in the client.
- **Data model [V]:** `types/game.ts` is RPG-shaped. It includes `hp`, `mp`, four stats, level and XP, `SkillCheck` with dice rolls and DC, `combat_mode`, and cultivation stages.
  - **[Q]** This conflicts with "not primarily an RPG". The question is whether the new UI hides these fields or whether Grok's contract retires them.
- **Accessibility findings [V]:**
  - `index.html` sets `maximum-scale=1.0, user-scalable=no`. That blocks pinch zoom and fails WCAG 1.4.4. **Do not carry it forward.**
  - There is one `prefers-reduced-motion` rule in the CSS, and it is also honoured by the logo animation.
  - There are about 60 `aria-*` attributes across `src`.
- **Style debt** (from the coordinator's parallel scan, spot-checked):
  - About 450 one-off colour classes.
  - About 70 uses of an older off-brand gold, `rgba(201,162,39)`. This shows up in the `.paper-texture` and `.btn-gold` shadows **[V]**.
  - An undefined `--color-brass-dim` token.
  - Pages are mostly stacks of identical `glass-panel` cards.
- **Repository hygiene [V]:** The root holds stray `*.patch` files, `apply_push*.sh` scripts, `qbatch.tgz`, `zipFile.zip`, and an oddly named file `how 3f34bc5 -- *.ts *.tsx`. Two `FABLE_FORGE_*` docs live in `Asset-Manager/`. `screenshots/book-ingestion-setup.jpg` still shows the Fable Forge brand. None of these were opened beyond listing them, and none should be copied.
- **Concept images [V]:** The owner's five environment concepts (fantasy library, sci-fi observatory, gothic Victorian library, noir study, enchanted forest) are **not** in the repository or the project files. **This is a blocker. Please upload them.**

## 3. Existing feature inventory (must not be lost at integration)

| Area | Feature | Where | Keep in new UX |
|---|---|---|---|
| Onboarding | Age gate, tutorial, language picker (6 locales) | AgeGate, Tutorial, LanguageSelector | Yes. Restyle the age gate as a book frontispiece. i18n is mandatory. |
| Source | Classics catalogue, PDF/EPUB upload, web-novel URL, ingestion progress and cancel | ClassicsCatalogue, BookSourcePicker, BuildProgress | Catalogue becomes the bookshelf. Upload becomes "Bring your own book", a blank-cover volume. |
| Setup | Genres, supplements, boons and challenges, creativity slider, random-event frequency, pacing (story/adventure), style (dramatic/casual) | SetupPage, StorySettings, PacingToggle, StyleToggle | Yes, as introductory book pages with an express path. |
| Character | Roles, suggested stats, boons, custom entries, background picker | CharacterPage, BackgroundPicker | Yes, reframed narratively. Stats stay hidden unless the contract requires them. **[Q]** |
| Reading | Narrative display, typewriter reveal, choices, custom action, turn progress, history, bookmarks, story facts ("StoryTruth"), world upgrade | GamePage and others | Yes. This is the core. |
| Audio | Narration per turn, voice availability | NarrationPlayer | Yes, on the narration channel. |
| Game-like | Combat UI, skill checks, random events, XP, status bar | CombatUI, StatusBar | **[Q]** Owner decision. Recommend de-emphasising these as marginal notes. |
| Library | Saved sessions, claim guest sessions, share and export (PDF and others), preview links | LibraryPage, ShareExport, SharedAdventurePage | Yes. Saved sessions become personal books on the shelf. |
| Engagement | Streaks, daily quests, achievements, rewards, referral | widgets and pages | MVP: achievements show "Coming Soon" only. **[Q]** whether streaks and quests survive. |
| Commerce | Credits, subscription tiers, checkout, portal, DMCCA cooling-off waiver (flag-gated) | ShopPage, SubscriptionTerms | Not in the prototype. Placeholder only. |
| Account | Login, reset, verify email, data export and delete, complaints, privacy, terms | various | Simulated in the prototype. Legal routes must remain at integration. |
| Safety | Content report, guest turn allowance | ReportContent, GuestAllowance | Yes. Report must stay reachable from the reader. |
| PWA | manifest, `sw.js`, `offline.html` | public/ | Recommend keeping an offline page. |

## 4. Verified brand identity

- From `Asset-Manager/BRAND.md` **[V]**:
  - Product: Quillwalk. Category: "living novels".
  - Tagline: "Audiobooks you hear. Comics you see. Living novels you live." The tagline is also the `<meta name="description">`.
- **Palette [V]:** Ink `#1B1426`, Parchment `#F4E8D0`, Ember Gold `#D4A84B`, Teal `#3D8B8B`, Night `#0F0A14`. Supporting tokens in `index.css` are parchment-dim `#C9B896`, gold-bright `#E8C36A`, gold-dim `#A8843A`, teal-bright `#4FA8A8`, burgundy `#722F37` and forest `#2D5A27`.
- **Type [V]:** Playfair Display (display and serif) and Inter (sans), both loaded from Google Fonts by `@import`.
- **Assets [V]** (`client/public/assets/`):
  - Mark: `quillwalk-mark.jpg`
  - Wordmark: `quillwalk-wordmark.jpg`. This is a navy quill on parchment, with the quill tip in ember gold and "Living novels" set in gold.
  - Wordmark and compact wordmark, each on dark and on light, in png and webp
  - Icon on dark and on light, png and webp
  - App icons at 192 and 512
  - The `journey/` folder holds seven backgrounds, `quill-traveler` (png and svg), and two mp4 files: logo and how-it-works.
- **[R]** Copy only the wordmark, icon and app-icon files into the new repository. Do not copy the journey backgrounds unless you approve it, because their provenance is unknown. **[Q]**
- **[R]** The supporting lines "A room of your own. Worlds without end." and "Every story leaves something behind." are proposals only. They are not used anywhere without approval.

## 5. Reference research

**Testing status:** "Tested" means opened in Claude's built-in browser on the owner's computer on 7 December 2026, at roughly 1024×768. It was **not** tested on a phone. Everything else was reviewed from documentation or source.

| Reference | Live tested | Patterns worth borrowing | Avoid | Source available / reuse |
|---|---|---|---|---|
| **LeafThrough** demo (dmtrbrl.github.io/leafthrough) | **[T]** Arrow keys turned pages. An `aria-live` region announced "4–5 / 12". One canvas. | Paper bend, spread and single layouts, a plain no-3D view, page streaming | Magazine proportions. Pages are textures, so long text needs an HTML reader. | MIT, npm `leafthrough` 0.1.8 |
| **Casebound** demo (othmanadi.github.io/casebound) | **[T]** partial. Space opened a book, the URL changed to `#/book/opticks/page/180`, and the live region read "180 · 181". The open book did not visibly render in the pane during the test, so this is inconclusive. | Shelf-to-open choreography, hash deep-links to pages, Morning, Noon and Night light presets, a still fallback when WebGL 2 is missing | Text painted on canvas (not selectable). Effects derived from Stripe Press. | Apache-2.0 |
| **Bookshelf Animation** (bookshelf-animation.vercel.app) | **[T]** partial. The shelf rendered, and a click started the open transition. The screenshot caught the transition mid-way. | Shelf, peek-lift, cover-spread, then a full-screen reader. This is exactly the hand-off Quillwalk needs. | One 2,286-line engine file | MIT |
| Stripe Press | Documentation only | Book-as-object, lighting, restraint | Must not be cloned. The brief forbids it. | Proprietary |
| Internet Archive BookReader | Source read | Mature 1-up, 2-up and thumbnail modes, search, read-aloud | AGPL-3.0 copyleft | AGPL. Reference only. |
| Questopia (questopia.vercel.app) | Source read | Damped spherical camera with limits, intro fly-in, raycast hotspots in R3F | Portfolio content | MIT code. GLB model licence is unstated. **[Q]** |
| navairgap 3D portfolio | Source read | Day and night switch driving the whole lighting mood, adaptive quality guard, Draco and KTX2, synthesised WebAudio sound effects | three 0.149 pinned. Next.js. | MIT |
| Henry Heffernan portfolio | Source read | Real HTML UI inside a 3D monitor (CSS3D) | Old stack (three 0.137, React 17) | LICENSE.md is MIT, but package.json says UNLICENSED. Treat as study only. |
| Cozy Room (kiuckhuang) | Source read | Fully procedural room with time-of-day presets, no external assets | FPS movement | MIT |
| rooms.xyz, jesse-zhou.com, isaacperez.co, nookcraftapp.com, Amplified diorama, flowpaper, issuu, iBook Studio, Bluey's Library, 20 Things I Learned | **Not opened.** The cloud machine has no general web access, and the time went to the top candidates. | — | — | **[Q]** Recommend a second pass on the owner's computer if wanted. |
| Cozy games (Spirit City, Tiny Bookshop, Book of Hours, The Room, inkle's Sorcery!) | Not researched in depth this pass | Patterns from general knowledge **[A]**: diegetic menus (The Room), map-as-book navigation (Sorcery!), slow ambient loops (Spirit City) | Any proprietary art or audio | Study only |

**[Q] International research is incomplete.** The Japanese, Korean and Chinese web-novel, visual-novel and webtoon readers have not been reviewed in this pass. Popularity figures were **not** collected: the npm download API was unreachable and GitHub star counts were not fetched. No figures are given, rather than invent any.

## 6. Ranked open-source comparison (summary)

The full register is in `QUILLWALK_REUSE_AND_LICENCE_REGISTER.md`. Every repository was cloned at HEAD on 7 December 2026, with the commit recorded.

| Rank | Repository | Class | Why |
|---|---|---|---|
| 1 | dmtrbrl/leafthrough | **A** (spike first) | MIT, active, React binding, accessibility, plain fallback, lazy pages |
| 2 | OthmanAdi/casebound | **B** | Best hardcover geometry (`volume.ts`, `profile.ts`) and procedural cover painter (`painter.ts`). Vanilla three.js, so it needs wrapping for R3F. |
| 3 | GlintonLiao/questopia | **B** | `CameraRig.tsx` (260 lines) and `InteractionRaycaster.tsx` (141 lines) are already R3F and React 19 |
| 4 | benhonda/openpageflip | **A** | `@openpageflip/react` 0.7.0, MIT. HTML pages. Pre-1.0. |
| 5 | adhyaay-karnwal/bookshelf-animation | **C** | Shelf-to-reader transition to study. The monolithic engine is a poor dependency. |
| 6 | sparkjsdev/spark | **C** (future) | MIT, three.js splat renderer, kept for a later splat experiment |
| 7 | elishacoad/3d-bookshelf | **C** | Shows CSS-3D and WebGL shelves side by side, which is useful for the no-WebGL fallback |
| 8 | navairgap/3d-portfolio, kiuckhuang/cozy-room | **C** | Lighting and quality patterns |
| 9 | Amirka314/spaceforge | **C** (future) | MIT room editor with undo. A model for the later room customiser. |
| 10 | playcanvas/supersplat-viewer | **C** | PlayCanvas engine, which doesn't fit a three.js stack |
| — | Nodlik/StPageFlip, react-pageflip | **D** | Unmaintained since April 2021. Use OpenPageFlip instead. |
| — | internetarchive/bookreader | **C** only | AGPL-3.0 |
| — | Tencent-Hunyuan/HY-World-2.0 | **D** | Licence excludes the UK, EU and South Korea, and needs a separate licence above 1M MAU |
| — | brunosimon/my-room-in-3d, enderh3art/Ramen-Shop, Chebbi-Ghaith/CozyRoom-3D-, seofernando25/roomlab, sushilthapa98/3d-portfolio, YunusKok/interactive-bookshelf | **C** only | No licence file, so no reuse rights |
| — | nicodolas/myroom | **C** only | README claims MIT, but there is no LICENSE file. It bundles third-party GLBs, such as an anime character. WASD movement. |
| — | trevsm/3D-Portfolio, Qbject/the-book-of-qbject, petargyurov/virtual-bookshelf (Unlicense) | **C** | Licences are fine, but the content is weaker than the picks above |
| — | neilsonnn/image-blaster, TingdeLiu/Image2world | **C** | Pipelines, not runtime code. Image Blaster depends on the World Labs API, which is being discontinued. |

## 7. Exact reusable source files (proposed, not copied)

- **Casebound (Apache-2.0, commit `1dea807`):**
  - Files: `src/engine/book/volume.ts`, `profile.ts`, `painter.ts`, `surface.ts`, `src/engine/reader/leaf.ts`, `curl.ts`, and `src/engine/core/registry.ts` (the tunable parameter registry).
  - Obligations: keep the LICENSE and NOTICE, and mark the files as modified.
  - **Risk:** per its own `PROVENANCE.md`, some formulas and constants, including the page-light effects and the scroll-linger curve, were "read from [Stripe Press's] shipped code and written again". **[R]** Do not adopt the files listed in its `research/PARITY.md` as reproducing reference formulas. Adopt only the geometry, painter and registry.
- **Questopia (MIT, commit `407d52f`):** `src/components/CameraRig.tsx` and `InteractionRaycaster.tsx`, adapted into a seated-camera state machine. Do **not** take `public/assets/*.glb`, because their licence is unstated.
- **OpenPageFlip and LeafThrough:** used as packages, so no file copying.

## 8. Licence and commercial-use assessment

| Licence | Repositories | Notes |
|---|---|---|
| MIT and Apache-2.0 | All the picks | Commercial use is fine with attribution. Apache also needs the NOTICE file and a statement of changes. |
| AGPL-3.0 | BookReader | Avoid copying code |
| Tencent HY | HY-World 2.0 | Territory-excluded for the UK and EU |
| CC0 | open-lofi | Usable, but see §14 on AI-music provenance |

**[R]** Asset licences are tracked separately from code licences in `ASSET_PROVENANCE.md`.

## 9. REA evaluation

- **What it is [V]:** `morluto/rea`, MIT, commit `30a9545`. npm `rea-agents` 7.0.0, published 30 November 2026 by the npm user `morluto`. It is a CLI and a local MCP server.
- **What it does [D]:** it analyses native binaries (Hopper, Ghidra, IDA), JavaScript and Electron apps, .NET, and websites.
- **Install [D]:** `npx rea-agents setup`, run from a trusted folder. Setup edits your agent's configuration after making a backup, and can install Hopper after asking.
- **Fit for Quillwalk [R]:**
  - Low value for open-source references, because reading the source directly is better and is what this research did.
  - Possibly useful for timing and camera studies of public sites. But Casebound's Stripe Press study shows the IP grey zone this creates.
- **Recommendation: do not install for the MVP.** Revisit only for a specific, authorised question.
- **Casebound skill [V]:** it exists at `.agents/skills/casebound/SKILL.md`, and the repository ships a Claude plugin manifest. The `skills` npm CLI (v1.10.1) exists. **[R]** Don't install it yet. It is useful only if Casebound's files are adopted, and the skill assumes a Casebound checkout.

## 10. Recommended Claude Code tools (minimal set)

The full table is in `QUILLWALK_IMPLEMENTATION_PLAN.md` §Tools.

- **Essential:**
  - GitHub, through the existing `gh` access. It must be scoped to the new repository only.
  - The Vercel MCP, which is already connected to this project. It must be used for the new project only.
  - Playwright, which is already preinstalled in Claude's cloud environment, for e2e tests and screenshots.
  - axe-core through `@axe-core/playwright`.
- **Optional:**
  - Chrome DevTools MCP, the official Google plugin, for performance traces. Its documentation warns that it exposes browser content, so use a clean profile.
  - Context7, for current library docs.
  - Lighthouse CI.
- **Not now:** Blender MCP, REA, 3D-generation APIs, or any paid tier such as Mobbin.

## 11. Recommended architecture

- **Shell:** Vite, React 19, TypeScript and React Router 7. Next.js is not needed, because nothing is server-rendered and everything uses mock data.
- **State:** Zustand stores for the session, reader, environment and audio. XState or a hand-rolled reducer runs the interaction state machine.
- **3D:** R3F 9 and Drei 10 on three r187. Use a single `<Canvas>` mounted at the app root. Use `frameloop="demand"` outside animations, and pause it fully on the reader route.
- **Reader:** semantic HTML (`<article>`, headings, paragraphs). Paginate with CSS columns on desktop. Use scroll or a single page on mobile. OpenPageFlip is an optional visual layer.
- **Adapters:** `StoryAdapter`, `AuthAdapter`, `LibraryAdapter` and the others are interfaces with mock implementations. See the integration contract.
- **The room is a manifest:** rooms are described by JSON, not by code. See the UX blueprint and asset pipeline documents.

## 12. 3D environment approach

**[R] Hybrid (C).**
- Kitbash the room shell from Blender-modelled and CC0 pieces from Poly Haven and Kenney.
- Bake the lighting into lightmaps.
- Add 4 to 6 interactive hero objects as separate GLBs: bookshelf, desk, mantel, window, gramophone, clock.
- Show the exterior through the window as a painted 2.5D panorama, swapped per time of day.
- Splats and AI worlds wait for a later experiment. See `QUILLWALK_3D_ASSET_PIPELINE.md`.

## 13. Book animation approach

The sequence is:
1. The shelf is an instanced mesh, with HTML list parity.
2. The chosen book uses Casebound-derived geometry with a procedural cover from genre tokens.
3. The cover opens over about 900 ms.
4. A cross-fade moves to the HTML title page.
5. The introductory pages use OpenPageFlip, or LeafThrough if its spike wins.
6. Chapters are read in the HTML reader.

Page turns are never required: there is always a "Skip" option and an "Express setup" path.

## 14. Audio architecture

- Use the Web Audio API directly through a small `AudioController`, with a GainNode per channel: music, ambience, weather, fire, pages, UI and narration.
- Howler.js 2.2.4 (MIT) is an acceptable fallback, but its last release was September 2023.
- Audio is muted until the reader opts in.
- **Sources:**
  - Kenney UI and RPG audio (CC0) **[A, verify per pack]**.
  - Scott Buckley (CC BY 4.0, attribution required) **[V]**. His terms bar standalone redistribution and say music "must be synchronised with other media". **[Q]** Whether an app soundtrack qualifies should be confirmed by email before use.
  - Musopen public-domain recordings, after a per-recording check.
- Incompetech and Free Music Archive were not verified in this pass.
- open-lofi is CC0, but it is AI-generated. **[Q]** Whether the underlying rights are clear is unknown, so avoid it for now.

## 15. Performance strategy (targets to validate, not results)

| Metric | Target |
|---|---|
| Welcome screen LCP on simulated 4G | ≤ 2.5 s |
| Initial JavaScript, gzipped, excluding the 3D chunk | ≤ 180 KB |
| 3D chunk (three, R3F, Drei subset) | ≤ 350 KB gzipped, lazy-loaded after the welcome screen |
| Room assets, desktop | ≤ 8 MB with KTX2 and Meshopt |
| Room assets, mobile | ≤ 3 MB |
| Texture memory | ≤ 256 MB desktop, ≤ 96 MB mobile |
| Sanctuary frame rate | Mid-range phone ≥ 30 FPS, desktop ≈ 60 FPS |
| Transitions | ≤ 1.2 s and interruptible |
| Reader | 0 WebGL frames rendered while reading |

The existing app's `initial-download-size-baseline.json` approach should be reused as a CI budget.

## 16. Accessibility strategy

- WCAG 2.2 AA target.
- Every 3D hotspot is mirrored in an HTML "Room menu", which is a `<nav>` list reachable by keyboard.
- No viewport zoom lock.
- `prefers-reduced-motion` plus an in-app toggle that cuts camera moves.
- Lightning flashes are off by default, and there is never more than 3 flashes per second (WCAG 2.3.1).
- The full journey works with WebGL off, using static room art plus the HTML menus.
- axe runs in Playwright on every screen.

## 17. Mobile design

- Use a separate portrait camera composition, framed on the shelf and armchair.
- Look-around is one-finger drag with a clamped yaw of ±25°.
- Hotspots appear as visible labelled chips, because there is no hover on touch.
- Books are chosen from an HTML carousel or list, never from tiny spines.
- The reader is single-page or scroll.
- Device pixel ratio is capped at 1.5, and the window-weather shader is simplified.

## 18. Deployment approach

- New private repository `Aedwards29/quillwalk-frontend-lab`.
- New Vercel project linked only to it, with Vercel Authentication deployment protection on previews.
- Use the Hobby or existing plan only, with no paid add-ons.
- No custom domain. quillwalk.com and quillwalk.app are not touched.

## 19. Risks and alternatives

| Risk | Mitigation |
|---|---|
| Casebound's Stripe Press provenance | Adopt only the geometry and painter. Re-derive motion constants independently. |
| Pagination of streamed AI text | Paginate only completed paragraphs. Keep the live paragraph in a "being written" zone. See the UX blueprint. |
| Mobile GPU | A static fallback room and adaptive DPR, benchmarked in Milestone 2 before any more art is made |
| Asset cost and quality | Validate one room only. The concept art is still missing. |
| RPG-shaped backend | Agree on presentation in the Grok contract |
| Pre-1.0 libraries (LeafThrough, OpenPageFlip) | Wrap them behind our own `PageTurner` interface so they can be replaced |
| **Alternative:** a 2.5D-only sanctuary (parallax layers, no WebGL) | About 40% less effort and the best mobile performance, but less "premium". Worth considering if the Milestone 2 benchmark fails. |

## 20. Decisions requiring owner approval

1. Create the private repository `Aedwards29/quillwalk-frontend-lab`.
2. Create a new Vercel project with deployment protection, at no extra cost.
3. The stack in §11: Vite, React, R3F, Zustand. No Next.js.
4. Adopt LeafThrough and OpenPageFlip as npm dependencies, and adapt Casebound's geometry and painter (Apache-2.0) and Questopia's camera files (MIT). This includes accepting or rejecting the Casebound provenance risk.
5. The hybrid environment approach, with no splats in the MVP.
6. The tool set: Playwright, axe, and the Vercel MCP. Chrome DevTools MCP and Context7 are optional. Not REA, Blender MCP or the Casebound skill.
7. Audio sources: Kenney CC0 and Scott Buckley CC BY, after confirmation.
8. Presentation of the RPG fields (stats, combat, dice).
9. Fate of streaks and daily quests in the new UX.
10. Upload the five concept images, and approve copying the brand files listed in §4.
11. Asset budget. Up to about £0 to £60 if AI 3D generators are used. See the pipeline document.
