# Licences

## Project code
Proprietary. © Quillwalk. All rights reserved unless stated otherwise.

## Runtime dependencies (npm)
| Package | Licence |
|---|---|
| react, react-dom | MIT |
| react-router | MIT |
| zustand | MIT |
| @fontsource-variable/playfair-display | OFL-1.1 (font), MIT (package) |
| @fontsource-variable/inter | OFL-1.1 (font), MIT (package) |
| @fontsource-variable/literata | OFL-1.1 (font), MIT (package) |

## Adapted source files
| Our file | Upstream | Licence | What we changed |
|---|---|---|---|
| src/features/journal/flipbook/page.ts, src/features/journal/flipbook/flipbook.ts | [Qbject/the-book-of-qbject](https://github.com/Qbject/the-book-of-qbject) @ 6a753c6: src/page.ts, src/flipbook.ts, src/sliding-number.ts, src/util.ts | MIT, Copyright (c) 2025 Qbject. Full text kept in src/features/journal/flipbook/NOTICE.md | Our canvas textures instead of URLs. gsap, dat.gui, stats.js, the video and intro overlays and OrbitControls removed. Simpler drag and turn logic, a caller-driven render loop, a shadow catcher in place of the desk image, and our own sleeping, waking and opening intro with light spill and motes. **The upstream images and videos are not covered by MIT, so none are used.** |

Earlier entries: Planned adaptations (Casebound, Apache-2.0, and Questopia, MIT) will be listed here with upstream commit, file, modifications, and the retained licence and NOTICE text.
None yet. Planned adaptations (Casebound, Apache-2.0, and Questopia, MIT) will be listed here with upstream commit, file, modifications, and the retained licence and NOTICE text.

## Depth Anything V2 Small (tooling only, not shipped)
Used offline to compute `public/art/room/room-shell-depth.png`. Model: Depth Anything V2 Small, Apache-2.0 (github.com/DepthAnything/Depth-Anything-V2), ONNX export from github.com/fabio-sim/Depth-Anything-ONNX. No model code or weights are in this repository.
