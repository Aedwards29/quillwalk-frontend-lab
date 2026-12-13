# Nook asset ledger

Phase 0 baseline on local branch `codex/nook-assets`. Estimates below cover one first pass per item. Phase 1 trials count toward the later batch if accepted. Prices use $0.035 per Seedream edit and a conservative $0.03 per output megapixel for upscaling. Allowance for fallback video, repeat submissions and credit-based work requires a fresh estimate at the approval gate.

| ID | Planned first pass | Estimated USD | Meshy credits |
| --- | --- | ---: | ---: |
| N-TRV-01 | Native 4K Blender corridor, with a three-second test first | 0 | 0 |
| N-PRT-01 | 2× upscale and one texture edit, with composition registration | 0.52 | 0 |
| N-PRT-02 | Eight door edits with existing alpha | 0.28 | 0 |
| N-RM-01 | Blender room geometry and up to three hidden-surface edits | 0.11 | 0 |
| N-RM-02 | Local masks and up to eight hidden-area edits | 0.28 | 0 |
| N-RM-03 | Shell upscale and edit, with depth and masks re-registered | 0.79 | 0 |
| N-RM-04 | Procedural Blender loop and firebox blend check | 0 | 0 |
| N-RM-05 | 27 window views and local masks. Optional loops start with local rendering | 0.95 | 0 |
| N-RM-06 | Audit nine existing GLBs, then clean or bake only failing props | 0 | 0 |
| N-SHF-00 | Up to 26 region edits with local seam cleanup | 0.91 | 0 |
| N-SHF-01 | Lady joint fills and rig check | 0.04 | 0 |
| N-SHF-02 | Hiker joint fills and rig check | 0.04 | 0 |
| N-SHF-03 | Hooded figure joint fills and rig check | 0.04 | 0 |
| N-SHF-04 | Detective joint fills and rig check | 0.04 | 0 |
| N-SHF-05 | Boy joint fills and rig check | 0.04 | 0 |
| N-SHF-06 | Walker joint fills and rig check | 0.04 | 0 |
| N-SHF-07 | Climbers and rope fills and rig check | 0.04 | 0 |
| N-SHF-08 | Dragon joint and wing fills and rig check | 0.04 | 0 |
| N-SHF-10 | Galaxy view and hidden-area fills | 0.07 | 0 |
| N-SHF-11 | Castle falls view and hidden-area fills | 0.07 | 0 |
| N-SHF-12 | Little door view and hidden-area fills | 0.07 | 0 |
| N-SHF-13 | Sea view and hidden-area fills | 0.07 | 0 |
| N-SHF-14 | Snow forest view and hidden-area fills | 0.07 | 0 |
| N-SHF-15 | Moonlit castle view and hidden-area fills | 0.07 | 0 |
| N-SHF-16 | Garden arch view and hidden-area fills | 0.07 | 0 |
| N-SHF-20 | Local lamp layers and procedural glow | 0 | 0 |
| N-SHF-21 | Up to 16 cover edits, local atlas and GLB | 0.56 | 0 |
| N-SHF-22 | Render existing ladder and rail from shelf camera | 0 | 0 |
| N-MNU-01 | Inspect five frames and repair seams locally if needed | 0 | 0 |
| N-LOGO-01 | Local tracing and overlay check against the original | 0 | 0 |
| | **First-pass estimate** | **5.21** | **0** |

## Approval sequence

1. Phase 1 tests land in the inbox with contact sheets. Test the landing still, one armchair cut-out and hidden fill, the detective rig, the procedural fire, and three seconds of free-route travel. Estimated first pass **$0.60 and 0 credits**. The full-width master exceeds the Seedream Lite edit size, so limit the texture test to crops and check registration before considering a full-wall process.
2. After Phase 1 approval, finish P0. Use a nine-frame swing sheet to check the room geometry and review joint and parallax motion before the P0 approval gate.
3. After P0 approval, complete P1 and then P2. Run the brief's QA on each batch and record results for Claude in the inbox.

[fal Clarity Upscaler pricing](https://fal.ai/models/fal-ai/clarity-upscaler) · [fal Seedream Lite Edit pricing and size limits](https://fal.ai/models/bytedance/seedream/v5/lite/edit)

## Job history and balances

| Date | Tool | Model or endpoint | ID | Cost | Request or task ID | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-13 | Playwright and ffprobe | Local baseline | Phase 0 | $0 / 0 credits | — | Screen captures and inventory |

This branch has spent **$0 and 0 credits**. Project caps are **$25 and 800 credits**. The prior branch's ledger reports **$0.73 and 0 credits** across earlier jobs. If those count against the current caps, **$24.27 and 800 credits** remain under the caps. These are project figures. Current provider balances are unverified. Check both before submitting any job, and obtain approval before reaching $18.75 or 600 credits, exceeding $5 on one job, or moving to a higher rung.

## 2026-12-13 · Phase 1 trials

| Date | Tool | Model or endpoint | ID | Cost | Request or task ID | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-13 | NumPy and FFmpeg | Straight-alpha mask | N-RM-02 | $0 | — | Trial. Refine leather contour. |
| 2026-12-13 | NumPy and FFmpeg | Parented masks | N-SHF-04 | $0 | — | Trial. Remove shelf slivers and fill joints. |
| 2026-12-13 | NumPy and FFmpeg | Procedural flame and embers | N-RM-04 | $0 | — | Trial. Refine flame detail and mask the grate. |
| 2026-12-13 | Blender and FFmpeg | Eevee camera move | N-TRV-01 | $0 | — | Trial. Detail and opening match fail. |
| 2026-12-13 | fal.ai | Clarity Upscaler | N-PRT-01 | $0 | — | Dry run. Estimated $0.48 at 2× before a separate texture edit. |

The connected Meshy account returned **1,558 credits**. The fal.ai billing endpoint returned **HTTP 403** with the project credential. The browser host was unavailable. Phase 1 spend is **$0 and 0 credits**. The upscale has no request ID because it was never submitted.

### Landing wall test

The owner reported **$23.50** in fal.ai credits before submission. Meshy showed **1,558 credits** on the connected account.

| Date | Tool | Model or endpoint | ID | Estimated cost | Request ID | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-13 | fal.ai | Clarity Upscaler | N-PRT-01 | $0.48 | 01a26d04-167a-7400-adc0-5a990b8cd2e8 | Kept for Phase 1 review. Registration passed, preservation of fine detail failed. |

Phase 1 submitted total is approximately **$0.48 and 0 Meshy credits**. The fal invoice was not consulted. The post-job balance is estimated at **$23.02**, assuming no other account activity. The asset batch remains at the owner review gate.
