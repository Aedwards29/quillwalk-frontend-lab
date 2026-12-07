# Progress log

## 2026-12-07: Milestone 1 (foundation)
- **Done:** scaffold, brand tokens and fonts, mock auth and catalogue adapters (8 works, 6 genres), welcome screen, skippable entrance with a reduced-motion fade and a 4.5 s watchdog, Nook placeholder with the accessible Room menu, Mantel "Coming soon", comfort settings (motion and sound), SPA hosting config with `noindex`.
- **Evidence (local, Chromium emulation only):**
  - `vitest`: 8 of 8 pass.
  - `playwright`: 25 of 25 pass across 1440, 1280, 768, 390 and 360 widths. These include axe (WCAG 2.2 AA tags, no serious or critical issues), the no-backend-network guard, the reduced-motion entrance, zoom not locked, and the absence of credential fields.
  - Bundle: about 86 KB of JS and about 6.4 KB of CSS, gzipped. The budget is 180 and 30 KB.
- **Not tested:** physical iPhone or Android, Safari, Firefox.
- **Blocked:** the five environment concept images from the owner.
