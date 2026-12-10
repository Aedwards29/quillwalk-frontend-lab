# Quillwalk Frontend Lab: rules for coding agents

## What this is
A frontend prototype for Quillwalk, an AI-assisted interactive **reading** platform. Reading is the primary activity. The 3D "Timeless Reading Nook" is a presentation layer that serves reading. It is never the foundation of the reading engine or the data model.

## Hard boundaries
- **Mock data only.** Only `src/adapters/mock` exists. Never call the real Quillwalk backend, Replit, quillwalk.com or quillwalk.app. The e2e suite fails on any such request.
- **Aedwards29/quillwalk is read-only reference.** Never commit to it, and never copy its code, config, secrets or private content. The approved brand files are already in `public/brand/`.
- **No real auth, payments, AI providers, achievements, weather APIs, radio streams or exports.** Simulate them, and label simulations clearly.
  - Exception (owner approval, 2026-12-10, ADR 0003): `scripts/fal-generate.mjs` may call fal to generate source art on a developer's machine. Nothing in `src/` may import fal or read `FAL_KEY`, and each generation is billable, so run one only when the owner asks.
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
Changed with the owner's approval on 2026-12-09 ("Colors and fonts can also change… design an even more appropriate and appealing logo"): the Quillwalk Library series. The tokens keep their old names so utilities still work.

| Token | Colour | Use |
|---|---|---|
| Night (series ink) | #151312 | Grounds, ink type on paper |
| Parchment (jacket white) | #F6F5F0 | Type on ink, the white title band |
| Ember (live state) | #E9A21A | Selected, pressed, sound on. Nothing else |
| Gothic / Science fiction / Fantasy | #8C1D2B / #0E6E6B / #3E6B26 | One flat colour per kind of story |
| Mystery / Romance / Adventure | #1E3A6E / #B83E62 / #B0431A | White type passes 4.5:1 on each |

Fonts: Young Serif for display, Schibsted Grotesk for UI and series furniture, Literata for reading. All OFL; Young Serif and Schibsted Grotesk are self-hosted woff2 in `src/design-system/fonts/`, Literata through @fontsource.

Logo: the quill colophon (a quill whose nib writes a path) with the Young Serif wordmark outlined to paths: `src/design-system/Wordmark.tsx`, `brand.ts`, `public/brand/quillwalk-mark*.{svg,png}`. The owner's earlier wordmark files stay in `public/brand/` for reference and are no longer shown.

Covers: every work is a numbered volume of the series (`src/features/book/series.ts`): genre band, white title band, genre band, with its own drawn emblem.

## Licences and assets
- Every third-party asset gets a row in `ASSET_PROVENANCE.md`, and every adapted source file gets an entry in `LICENSES.md`.
- Prefer CC0. Track CC BY attribution. Never use proprietary game art, models, audio or branding.

## Workflow
- `npm run dev` starts the dev server. `npm test` runs unit tests. `npm run build && npm run budget` builds and checks bundle size. `npx playwright test --trace off` runs the e2e tests.
- Before a PR: typecheck, unit tests, build, budget and e2e must pass. Screenshots must be reviewed at the desktop and phone viewports.
- Record important decisions as ADRs in `docs/decisions/`. Log progress and test evidence in `docs/PROGRESS.md`.
- Testing in browser emulation is not a physical-device test. Never claim iPhone or Android testing that didn't happen.
