# Quillwalk Reuse and Licence Register

**How this was checked:** each repository was shallow-cloned from public GitHub and read on 7 December 2026. No code was executed. "Last commit" is the date of the HEAD commit.

**Classes:**
- **A:** direct dependency
- **B:** adapt selected licensed files
- **C:** study and implement independently
- **D:** reject

| Repository | Commit | Last commit | Code licence | Stack | Relevant files | Proposed use | Class | Attribution / restrictions | Maintenance / risk |
|---|---|---|---|---|---|---|---|---|---|
| dmtrbrl/leafthrough | dadd401f05 | 2026-11-01 | MIT. npm `leafthrough` 0.1.8 | three r186, TypeScript. React, Vue and Svelte bindings plus a Web Component | `src/LeafThrough.ts`, `single/SingleEngine.ts`, `spread/SpreadEngine.ts`, `plain/PlainEngine.ts`, `paper/paperMaterial.ts` | Intro pages and optional chapter-turn view | A (after a spike) | MIT notice | Pre-1.0, single maintainer. Wrap behind our interface. |
| OthmanAdi/casebound | 1dea807802 | 2026-11-25 | Apache-2.0, plus NOTICE and PROVENANCE | three r187, vanilla TypeScript, Vite 8 | `src/engine/book/volume.ts`, `profile.ts`, `painter.ts`, `surface.ts`. `reader/leaf.ts`, `curl.ts`. `core/registry.ts` | Hardcover geometry, procedural covers, opening | B | Keep LICENSE and NOTICE, and state the changes. **Do not adopt the reference-formula parts listed in `research/PARITY.md`, which were derived from Stripe Press's shipped code.** | Active. Uses TypeScript 7 and Vite 8, so check toolchain compatibility. |
| GlintonLiao/questopia | 407d52ff31 | 2026-05-12 | MIT (code) | React 19, R3F 9, Drei 10, three r171 | `src/components/CameraRig.tsx`, `InteractionRaycaster.tsx` | Seated camera and hotspots | B | MIT notice. **The GLB assets have no stated licence, so exclude them.** | Moderate activity |
| benhonda/openpageflip | cc33eff724 | 2026-09-23 | MIT. `@openpageflip/core` and `@openpageflip/react` 0.7.0 | TypeScript, React 19 | packages/core, packages/react | HTML page turns | A | MIT, plus StPageFlip's MIT notice | Pre-1.0 |
| adhyaay-karnwal/bookshelf-animation | d3ec2abcbe | 2026-08-11 | MIT | React 19, three r185 (no R3F) | `src/shelf/book-motion.ts`, `BriefingShelfEngine.ts` (2,286 lines) | Study the shelf-to-reader hand-off | C | — | Monolithic engine |
| sparkjsdev/spark | 32a5be7d78 | 2026-12-03 | MIT. npm 2.4.0 | three r180 | — | Future splat experiment | C (future A) | MIT | Active |
| elishacoad/3d-bookshelf | 52b471da20 | 2026-10-05 | MIT | React 19, three | `src/shelves/css`, `src/shelves/gl` | Pattern for a CSS-3D shelf fallback | C | — | Small |
| navairgap/3d-portfolio | 151005ab68 | 2026-11-11 | MIT | Next 16, three 0.149 (pinned) | lighting and quality guard | Study | C | — | Old three version |
| kiuckhuang/cozy-room | 92816c185f | 2026-10-19 | MIT | three r166, no framework | procedural room, time presets | Study | C | — | FPS controls |
| Amirka314/spaceforge | 96aaa85af6 | 2026-09-20 | MIT | React 19, three r186 | data model, undo | Future room editor | C | — | — |
| playcanvas/supersplat-viewer | 1f3e986b32 | 2026-11-26 | MIT | PlayCanvas | — | Not a three.js fit | C | — | — |
| Nodlik/StPageFlip, react-pageflip | ab30ecc1d9 / 0bb13dd9a5 | 2021-04-18 | MIT | React 17 | — | Superseded by OpenPageFlip | D | — | Unmaintained |
| internetarchive/bookreader | a878430a98 | 2026-12-04 | **AGPL-3.0** | jQuery and Lit | — | Reading UX reference only | C | Copyleft if code is copied | Active |
| Tencent-Hunyuan/HY-World-2.0 | df9988efb8 | 2026-08-13 | **Tencent HY-World licence** | Python | — | — | D | **Not licensed in the EU, UK or South Korea. A separate licence is needed above 1M MAU.** | — |
| neilsonnn/image-blaster | 4acb43ba12 | 2026-05-14 | MIT | Claude skills, World Labs and FAL APIs | — | Pipeline idea | C | Paid third-party APIs. **The World Labs World API is discontinued from 8 January 2027.** | — |
| TingdeLiu/Image2world | 7660eddc0c | 2026-10-25 | MIT (source). Check the model weights separately. | Next 15, R3F, Python backend | — | Pipeline idea | C | Model licences not verified **[Q]** | — |
| morluto/rea | 30a9545f7a | 2026-12-08 (UTC) | MIT. npm `rea-agents` 7.0.0 (publisher: morluto) | Node CLI and MCP | — | Not for the MVP | — | — | — |
| goldfire/howler.js | 1d3053576a | 2025-11-23 | MIT. npm 2.2.4 (Sep 2023) | — | — | Audio fallback | A (optional) | — | Slow releases |
| btahir/open-lofi | 49a4aa7266 | 2026-03-14 | CC0 | Audio | — | Avoid for now | — | AI-generated, so the provenance of the underlying rights is unclear **[Q]** | — |
| trevsm/3D-Portfolio | 690c184f6b | 2026-04-01 | MIT | R3F 8 | — | Study | C | — | Old R3F |
| Qbject/the-book-of-qbject | 6a753c6b0a | 2026-03-18 | MIT | three, GSAP | — | Study | C | — | — |
| petargyurov/virtual-bookshelf | 3c1073227d | 2026-05-17 | Unlicense | — | — | Study | C | — | — |
| henryjeff/portfolio-website | c53c5a5018 | 2024-06-24 | LICENSE.md is MIT, but package.json says UNLICENSED (conflict) | React 17, three 0.137 | CSS3D monitor | Study only | C | Conflicting signals | Stale |
| nicodolas/myroom | 9abea8d1e8 | 2026-01-10 | README says MIT, but there is **no LICENSE file** | R3F 8 | — | Study only | C | Bundles third-party GLBs | — |
| brunosimon/my-room-in-3d | 5d00b3f870 | 2021-09-13 | **None** (UNLICENSED) | three 0.130 | — | Study only | C | All rights reserved | Stale |
| enderh3art/Ramen-Shop | e838f02dc0 | 2025-03-01 | **None** | three 0.139 | — | Study only | C | — | — |
| Chebbi-Ghaith/CozyRoom-3D- | 38f9c45e29 | 2025-09-02 | **None** | R3F 9 | — | Study only | C | — | — |
| seofernando25/roomlab | ba340de34d | 2026-10-24 | **None** | three r185 | — | Study only | C | — | — |
| sushilthapa98/3d-portfolio | 3e81ad3b93 | 2026-09-30 | **None** | three 0.149 | — | Study only | C | — | — |
| YunusKok/interactive-bookshelf | 9cfd86efe7 | 2026-01-20 | **None** | — | — | Study only | C | — | — |

## Packages proposed (npm registry, checked 7 December 2026)

| Package | Version | Date | Licence |
|---|---|---|---|
| three | 0.187.0 | 2026-10-30 | MIT |
| @react-three/fiber | 9.8.2 | 2026-10-14 | MIT |
| @react-three/drei | 10.7.9 | 2026-09-25 | MIT |
| @openpageflip/react | 0.7.0 | 2026-09-23 | MIT |
| leafthrough | 0.1.8 | 2026-11-01 | MIT |
| @sparkjsdev/spark (future) | 2.4.0 | 2026-10-20 | MIT |

## Audio sources

| Source | Licence | Status |
|---|---|---|
| Scott Buckley library | CC BY 4.0 [V, scottbuckley.com.au/library/using-this-music, 7 Dec 2026] | Attribution needed. No standalone redistribution. App-soundtrack use to be confirmed **[Q]**. |
| Kenney audio packs | CC0 [A, verify per pack] | Not yet checked |
| Musopen | Varies per recording | Check each recording |
| Incompetech, FMA, OpenGameArt | Varies per track | Not checked in this pass |
