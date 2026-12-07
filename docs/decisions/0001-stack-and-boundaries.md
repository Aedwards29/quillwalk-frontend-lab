# ADR 0001: Stack and boundaries

- **Status:** Accepted. Owner approved "as recommended" on 2026-12-07.
- **Context:** Gate 0 research (`docs/research/QUILLWALK_FRONTEND_RESEARCH.md`).

## Decision
- **Stack:** Vite, React 19, TypeScript, React Router 7, Zustand and Tailwind 4. No Next.js, because nothing is server-rendered and the data is mock.
- **Reader:** reading is HTML. 3D, with React Three Fiber in a single shared canvas, is limited to the sanctuary and book presentation, and pauses while reading.
- **Room:** a hybrid environment of meshes, baked lighting, a 2.5D window exterior and HTML overlays. No Gaussian splats in the MVP.
- **Adapters:** all data goes through `src/adapters/contracts`. Only mock implementations exist.
- **Foundations:**
  - LeafThrough or OpenPageFlip, as npm dependencies. The choice is made in Milestone 3 (ADR to follow).
  - Casebound geometry and painter files (Apache-2.0), excluding the formulas it reproduces from Stripe Press.
  - Questopia's camera rig (MIT).

## Consequences
- The 3D bundle loads lazily after the welcome screen, so the initial-JS budget is 180 KB gzip.
- Any backend integration needs the Milestone 6 approval and a comparison against Grok's contract.
