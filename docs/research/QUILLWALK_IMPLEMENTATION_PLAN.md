# Quillwalk Frontend Lab: Implementation Plan

Nothing in this plan starts until the owner approves Gate 0.

**Complexity scale:**
- S: up to 2 working sessions
- M: 3 to 6 sessions
- L: 7 or more sessions

## Gate 0: Research (this delivery)

To approve:
- The decisions in `QUILLWALK_FRONTEND_RESEARCH.md` §20.
- Upload of the concept images.

## Milestone 1: Isolated foundation (M)

- **Work:**
  - Create the private repository `quillwalk-frontend-lab`.
  - Set up Vite, React 19, TypeScript, React Router, Zustand and Tailwind 4 with design tokens.
  - Add a `CLAUDE.md`, an ADR folder, `LICENSES.md`, `ASSET_PROVENANCE.md`, and a mock adapter skeleton.
  - Set up Vitest and Playwright with axe.
  - Add a bundle-size budget.
  - Build the welcome screen and the entrance as a 2D cross-fade placeholder.
  - Create the Vercel project with protection on previews.
- **Acceptance:**
  - The Quillwalk repository and Replit are untouched.
  - The preview deploys.
  - No network calls go to Quillwalk, which a Playwright test checks by asserting there are no requests to quillwalk domains or `/api`.
  - No secrets are present.
  - axe reports 0 serious issues on the welcome screen.
- **Rollback:** delete the Vercel project and archive the repository. Neither touches production.

## Milestone 2: Sanctuary vertical slice (L)

- **Work:**
  - One R3F canvas and a blockout room built from CC0 pieces.
  - The seated camera state machine, adapted from Questopia.
  - The room manifest and hotspots: shelf, desk, mantel (Coming Soon), window, gramophone.
  - Four lighting presets and three weather presets around the window.
  - An audio controller, muted by default.
  - The HTML Room menu, the static fallback room, and reduced motion.
- **Gate 2a (must happen before final art):** benchmark the blockout.
  - Desktop must reach at least 55 FPS in a Chrome trace.
  - A throttled mobile emulation must reach at least 30 FPS.
  - If the slice fails, switch to the 2.5D alternative.
- **Acceptance:** this follows the brief's §42 list. Screenshots are taken at the 6 viewports. The keyboard-only path reaches every hotspot.

## Milestone 3: Physical book experience (L)

- **Work:**
  - Genre rail and catalogue fixtures for 8 works.
  - Procedural covers from genre tokens, adapting Casebound's geometry and painter.
  - Extracting the book and inspecting it.
  - Opening, then a cross-fade into the HTML intro pages.
  - A spike of OpenPageFlip against LeafThrough. Pick one and record it in an ADR.
  - Character creation and preferences, with Express setup.
- **Acceptance:** as in the brief's §43, and animations are skippable.

## Milestone 4: Reading journey (L)

- **Work:**
  - The HTML reader (spread on desktop, single page or scroll on mobile) and reader settings.
  - Inline path choices and a custom action.
  - A mock `decide()` that streams in paragraph chunks.
  - Loading, failure and retry. Chapter progression.
  - Persistence in localStorage. Return to the Nook and resume. The library shelf.
- **Acceptance:** the brief's §44 journey, running end to end in a Playwright test on both desktop and mobile viewports.

## Milestone 5: Polish (M to L)

Asset compression, profiling, visual regression baselines, error recovery, and documentation. Deliver test evidence and a known-limitations list.

## Milestone 6: Integration readiness (separate approval)

Compare the adapters with Grok's contract, then write the integration plan. No connection to the real backend is made in this milestone.

## Tools (proposed minimal environment)

| Tool | Purpose | Source | Install | Permissions / data | Cost | Status |
|---|---|---|---|---|---|---|
| GitHub via `gh` | Repo, PRs | Existing session access | None | Scope to `quillwalk-frontend-lab` only. No write access to `quillwalk`. | £0 | Essential |
| Vercel MCP | Preview deployments, logs | Already connected in this project | None | Must touch only the new project. No domain or DNS tools are used. | £0 | Essential |
| Playwright | e2e tests and screenshots | Microsoft (preinstalled in Claude's cloud environment) | devDependency | Local browser | £0 | Essential |
| @axe-core/playwright | Accessibility audits | Deque | devDependency | None | £0 | Essential |
| Vitest and React Testing Library | Unit tests | OSS | devDependency | None | £0 | Essential |
| Lighthouse CI | Performance and accessibility scores | Google | devDependency | None | £0 | Optional |
| Chrome DevTools MCP | Performance traces | Google (official plugin: `ChromeDevTools/chrome-devtools-mcp`) | `/plugin install` | Exposes browser content to the agent, so use a clean profile only | £0 | Optional |
| Context7 | Current library docs | Upstash | MCP | Sends queries to Upstash | Free tier | Optional. Reduces wrong-API churn. |
| Casebound skill | Casebound-specific tuning | OthmanAdi | `npx skills add …` | Reads the checkout | £0 | Not now |
| REA | Reverse engineering | morluto | `npx rea-agents setup` (edits agent config) | Local analysis tools. Can install Hopper. | £0 | Not now |
| Blender MCP | Drive Blender from the agent | Third party | Local add-on | Runs Python inside Blender, which is high trust | £0 | Not now |
| Mobbin | UI references | Paid | — | — | Paid | No |

## External costs summary

The expected cost is **£0**. The optional extra is about £20 for one month of an AI prop generator, which needs your approval. No domains, paid hosting or paid add-ons are included.

## Approval gates

- **Gate 0:** research
- **Gate 1:** repository and Vercel creation
- **Gate 2a:** performance benchmark result
- **Gate 3:** book library choice (ADR)
- **Gate 5:** final preview review
- **Gate 6:** integration
