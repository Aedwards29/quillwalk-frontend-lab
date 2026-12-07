# Quillwalk Frontend Lab

A private prototype of Quillwalk's new reading experience: a welcome, an entrance, and the **Timeless Reading Nook**. It runs entirely on mock data.

> This prototype is not connected to Quillwalk's backend, accounts, payments or AI. Everything is simulated.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (Vitest)
npm run build && npm run budget
npx playwright test --trace off   # e2e and accessibility (5 emulated viewports)
```

## Where things are

| Path | What |
|---|---|
| `src/features/welcome` | Welcome screen with simulated sign-in |
| `src/features/entrance` | Skippable door-opening entrance |
| `src/features/sanctuary` | Nook (Milestone 1 placeholder with the accessible Room menu) and room manifests |
| `src/adapters` | Contracts and mock implementations, the only data layer |
| `src/design-system` | Tokens, dialog, wordmark, placeholder room backdrop |
| `docs/research` | Gate 0 research documents |
| `docs/decisions` | Architecture decision records |

See `CLAUDE.md` for the project rules and `docs/research/QUILLWALK_IMPLEMENTATION_PLAN.md` for the milestones.
