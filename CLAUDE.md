# Quillwalk Frontend Lab: rules for coding agents

## What this is
A frontend prototype for Quillwalk, an AI-assisted interactive **reading** platform. Reading is the primary activity. The 3D "Timeless Reading Nook" is a presentation layer that serves reading. It is never the foundation of the reading engine or the data model.

## Hard boundaries
- **Mock data only.** Only `src/adapters/mock` exists. Never call the real Quillwalk backend, Replit, quillwalk.com or quillwalk.app. The e2e suite fails on any such request.
- **Aedwards29/quillwalk is read-only reference.** Never commit to it, and never copy its code, config, secrets or private content. The approved brand files are already in `public/brand/`.
- **No real auth, payments, AI providers, achievements, weather APIs, radio streams or exports.** Simulate them, and label simulations clearly.
  - Exception (owner approval, 2026-12-10, ADR 0003): `scripts/fal-generate.mjs` may call fal to generate source art on a developer's machine. Nothing in `src/` may import fal or read `FAL_KEY`, and each generation is billable, so run one only when the owner asks.
  - Languages (owner, 2026-12-18, ADR 0004): stories are narrated in the reader's language by the backend's own AI model (Gemini or OpenAI); the frontend only sends `language`. Interface text lives in `src/i18n/locales`; every new string needs `t()`/`msg()` and an entry in each locale (`npm run i18n:extract`).
- **Don't invent backend endpoints** or present assumed ones as existing. Interfaces live in `src/adapters/contracts`, and backend questions go in `docs/research/QUILLWALK_FRONTEND_INTEGRATION_CONTRACT.md`.
- **Owner approval is needed** for new paid services, new third-party tools or MCP servers, domain or DNS changes, and moving to the next milestone.
- Fableforge is out of scope.

## Approved stack (ADR 0001)
- Vite 8, React 19, TypeScript (strict), React Router 7, Zustand 5, Tailwind 4 with tokens in `src/design-system/tokens.css`.
- Planned for later milestones: three.js with React Three Fiber and Drei, one shared canvas, paused while reading. LeafThrough or OpenPageFlip will be chosen in Milestone 3. Casebound geometry and painter (Apache-2.0) and Questopia's camera rig (MIT) will be adapted with attribution.
- Do not adopt Casebound code listed in its `research/PARITY.md` as reproducing Stripe Press formulas.

## Product rules
- Long-form text is always accessible HTML. It must be selectable, resizable and sharp, and never a texture on a mesh.
- Every 3D interaction has an HTML equivalent. See the Room menu in `NookPage`.
- Audio is muted by default, and nothing plays on arrival.
- Every animation can be skipped or interrupted. Reduced motion, from the OS or the in-app setting, must replace movement with short fades.
- Never lock viewport zoom.
- The full journey must work without WebGL.
- Decorative mantel objects are never presented as earned achievements. Achievements show "Coming soon".
- Room content is data-driven (`src/features/sanctuary/rooms.ts`). Don't hardcode hotspots into one large scene component.

## Brand (do not change without approval)
Changed with the owner's approval on 2026-12-12 ("I want the original quill design for the logo and … consider the following color schemes"): the original quill logo is back, and the colours are the Dark Academia theme drawn from the owner's moody palette references. The tokens keep their old names so utilities still work.

| Token | Colour | Use |
|---|---|---|
| Night (ink black) | #120E0C | Grounds, ink type on paper |
| Ink / ink-panel (walnut black) | #1E1713 / #191310 | Panels and bars |
| Parchment | #F4E8D0 | Type on ink, the paper title band, reading pages |
| Ember (antique gold) | #D4A84B | Selected, pressed, sound on. Nothing else |
| Gothic / Science fiction / Fantasy | #6E1A2B oxblood / #1F3A52 midnight blue / #1F4A2E library green | One flat colour per kind of story |
| Mystery / Romance / Adventure | #46284A aubergine / #8E1B3A crimson / #94401A rust | Parchment type passes 4.5:1 on each (5.7:1 or better) |

Fonts: Young Serif for display, Schibsted Grotesk for UI and series furniture, Literata for reading. All OFL; Young Serif and Schibsted Grotesk are self-hosted woff2 in `src/design-system/fonts/`, Literata through @fontsource.

Logo: the original Quillwalk quill (a quill whose nib writes a winding path, gold nib), from the owner's brand set in Aedwards29/quillwalk `Asset-Manager/BRAND.md`. `src/design-system/Wordmark.tsx` shows `public/brand/quillwalk-wordmark-on-dark.*` (full lockup) and `quillwalk-icon-on-dark.*` (compact); `QuillMark` uses the icon as a one-colour mask. Favicons are `public/brand/quillwalk-quill-{32,180,512}.png`, made from the same icon. The 2026-12-09 redrawn colophon (`quillwalk-mark.svg`) is retired.

Covers: every work is a numbered volume of the series (`src/features/book/series.ts`): genre band, parchment title band, genre band, with its own drawn emblem.

## Licences and assets
- Every third-party asset gets a row in `ASSET_PROVENANCE.md`, and every adapted source file gets an entry in `LICENSES.md`.
- Prefer CC0. Track CC BY attribution. Never use proprietary game art, models, audio or branding.

## Workflow
- `npm run dev` starts the dev server. `npm test` runs unit tests. `npm run build && npm run budget` builds and checks bundle size. `npx playwright test --trace off` runs the e2e tests.
- Before a PR: typecheck, unit tests, build, budget and e2e must pass. Screenshots must be reviewed at the desktop and phone viewports.
- Record important decisions as ADRs in `docs/decisions/`. Log progress and test evidence in `docs/PROGRESS.md`.
- Testing in browser emulation is not a physical-device test. Never claim iPhone or Android testing that didn't happen.
