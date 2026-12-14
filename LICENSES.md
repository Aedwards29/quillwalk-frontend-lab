# Licences

## Project code
Proprietary. © Quillwalk. All rights reserved unless stated otherwise.

## Runtime dependencies (npm)
| Package | Licence |
|---|---|
| react, react-dom | MIT |
| react-router | MIT |
| zustand | MIT |
| @fontsource-variable/literata | OFL-1.1 (font), MIT (package) |

## Self-hosted fonts
| File | Font | Licence |
|---|---|---|
| src/design-system/fonts/young-serif-400-latin(-ext).woff2 | Young Serif, by Bastien Sozeau | SIL Open Font License 1.1 |
| src/design-system/fonts/schibsted-grotesk-latin(-ext).woff2 | Schibsted Grotesk (variable 400–900), by Bakken & Bæck for Schibsted | SIL Open Font License 1.1 |

The Quillwalk wordmark is Young Serif outlined to vector paths; the OFL allows this in a logo.

## Adapted source files
| Our file | Upstream | Licence | What we changed |
|---|---|---|---|
| src/features/journal/flipbook/page.ts, src/features/journal/flipbook/flipbook.ts | [Qbject/the-book-of-qbject](https://github.com/Qbject/the-book-of-qbject) @ 6a753c6: src/page.ts, src/flipbook.ts, src/sliding-number.ts, src/util.ts | MIT, Copyright (c) 2025 Qbject. Full text kept in src/features/journal/flipbook/NOTICE.md | Our canvas textures instead of URLs. gsap, dat.gui, stats.js, the video and intro overlays and OrbitControls removed. Simpler drag and turn logic, a caller-driven render loop, a shadow catcher in place of the desk image, and our own sleeping, waking and opening intro with light spill and motes. **The upstream images and videos are not covered by MIT, so none are used.** |

Earlier entries: Planned adaptations (Casebound, Apache-2.0, and Questopia, MIT) will be listed here with upstream commit, file, modifications, and the retained licence and NOTICE text.
None yet. Planned adaptations (Casebound, Apache-2.0, and Questopia, MIT) will be listed here with upstream commit, file, modifications, and the retained licence and NOTICE text.

## Depth Anything V2 Small (tooling only, not shipped)
Used offline to compute `public/art/room/room-shell-depth.png`. Model: Depth Anything V2 Small, Apache-2.0 (github.com/DepthAnything/Depth-Anything-V2), ONNX export from github.com/fabio-sim/Depth-Anything-ONNX. No model code or weights are in this repository.

## Sound and music
Every sound in the app is synthesised in the browser with the Web Audio API by this project's own code (`src/features/audio/`): room tone, weather, fire, page turns, the sounds outside the window and the music, which is composed as it plays. No recordings, samples or third-party compositions are used, so there is nothing to license.

## Nook asset production tools

- Blender 5.3.1 — GPL-3.0-or-later. Used to render the Phase 1 travel prototype.
- FFmpeg 9.1 full build — GPL build with libx264 enabled. Used to encode and inspect Phase 1 previews.
- NumPy 2.3.4 — BSD-3-Clause. Used to generate the armchair, detective and fire trials.

## fal.ai landing wall trial

Generated for Quillwalk from its landing-wall artwork using Clarity Upscaler. The endpoint lists commercial use. fal terms govern customer input and output, and do not guarantee originality or clearance of third-party rights. See section 6 and the supplemental API terms for the applicable output provisions. Reviewed 2026-12-13.

- [fal Terms of Service](https://fal.ai/legal/terms-of-service)
- [fal Clarity Upscaler](https://fal.ai/models/fal-ai/clarity-upscaler)

## P0 inbox trials

The Seedream 5.0 Lite Edit outputs for the desk fill, cleared shelf and seven miniature views were made for Quillwalk using project artwork as references. The fal terms linked above and the model-specific conditions apply. No Meshy outputs were produced in this batch. Production use under the owner’s Meshy plan remains unconfirmed.

- [fal Seedream 5.0 Lite Edit model terms](https://fal.ai/models/bytedance/seedream/v5/lite/edit)

## 2026-12-14 · Nook Round 2

The original Quillwalk travel video was processed for the project with the commercial-use ByteDance video upscaler on fal. The customer retains its rights in the original upload, and fal’s terms govern processing and output. Fal does not warrant that an output is original or clear of third-party rights. See the [fal terms](https://fal.ai/legal/terms-of-service) and the [endpoint terms and pricing](https://fal.ai/models/fal-ai/bytedance-upscaler/upscale/video). The seven world layers and loops were generated locally from Quillwalk assets using the existing NumPy and FFmpeg tools.
