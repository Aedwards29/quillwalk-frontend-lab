# Quillwalk Frontend Lab: rules for coding agents

## What this is
A frontend prototype for Quillwalk, an AI-assisted interactive **reading** platform. Reading is the primary activity. The 3D "Timeless Reading Nook" is a presentation layer that serves reading. It is never the foundation of the reading engine or the data model.

## Hard boundaries
- **Mock data only.** Only `src/adapters/mock` exists. Never call the real Quillwalk backend, Replit, quillwalk.com or quillwalk.app. The e2e suite fails on any such request.
- **Aedwards29/quillwalk is read-only reference.** Never commit to it, and never copy its code, config, secrets or private content. The approved brand files are already in `public/brand/`.
- **No real auth, payments, AI providers, achievements, weather APIs, radio streams or exports.** Simulate them, and label simulations clearly.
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
| Token | Colour |
|---|---|
| Night | #0F0A14 |
| Ink | #1B1426 |
| Parchment | #F4E8D0 |
| Ember Gold | #D4A84B |
| Teal | #3D8B8B |

Fonts: Playfair Display for display, Inter for UI, Literata for reading. All are OFL and self-hosted through @fontsource.

## Licences and assets
- Every third-party asset gets a row in `ASSET_PROVENANCE.md`, and every adapted source file gets an entry in `LICENSES.md`.
- Prefer CC0. Track CC BY attribution. Never use proprietary game art, models, audio or branding.

## Workflow
- `npm run dev` starts the dev server. `npm test` runs unit tests. `npm run build && npm run budget` builds and checks bundle size. `npx playwright test --trace off` runs the e2e tests.
- Before a PR: typecheck, unit tests, build, budget and e2e must pass. Screenshots must be reviewed at the desktop and phone viewports.
- Record important decisions as ADRs in `docs/decisions/`. Log progress and test evidence in `docs/PROGRESS.md`.
- Testing in browser emulation is not a physical-device test. Never claim iPhone or Android testing that didn't happen.
