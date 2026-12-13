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

## P0 · first batch

Each Seedream edit was dry-run before submission. Actual invoices were not consulted. The roomy projection, travel render, cut-out cleanup, wall detail transfer, rig and parallax work used local tools.

| Date | Tool | Model or endpoint | ID | Estimated USD | Request ID | Outcome |
| --- | --- | --- | --- | ---: | --- | --- |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-00 | 0.035 | 01a26d1e-6f10-7d10-8ae6-203deb3f28ea | Used selectively. Local board and ladder fixes. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-RM-02 | 0.035 | 01a26d2a-3946-73c3-9e58-79e2acb083c7 | Used for the floor and rug behind the desk. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-10 | 0.035 | 01a26d22-dcdf-70a1-82c0-a8fe61f27f43 | Kept as clean view and fill reference. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-11 | 0.035 | 01a26d23-b93d-7413-8a8f-1326b6cf848f | Kept as clean view and fill reference. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-12 | 0.035 | 01a26d24-6aa1-7cd3-894f-d7209e57c566 | Kept as clean view and fill reference. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-13 | 0.035 | 01a26d25-153e-7472-8c6d-0b3db698a3ab | Kept as clean view and fill reference. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-14 | 0.035 | 01a26d25-cf86-7be2-85c9-60674497c610 | Kept as clean view and fill reference. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-15 | 0.035 | 01a26d26-9067-7a23-8fde-22f2ddfe00ed | Kept as clean view and fill reference. |
| 2026-12-13 | fal.ai | Seedream 5.0 Lite Edit | N-SHF-16 | 0.035 | 01a26d27-39cb-7fb2-b8b6-661367506658 | Kept as clean view and fill reference. |
| 2026-12-13 | Blender, NumPy and FFmpeg | Local render, bake and composites | N-PRT-01, N-TRV-01, N-RM-01–02, N-SHF-00–08, N-SHF-10–16 | 0 | — | Candidates in review. |

P0 provider estimate is **$0.315 and 0 Meshy credits**. Phase 1 plus P0 total is approximately **$0.80 and 0 credits**. Estimated remaining fal.ai credit is **$22.70**, assuming no other activity after the owner-reported balance. Production detail fixes and P1 remain pending review.

## 2026-12-13 · P0 refinement

| Date | Tool | Work | Asset IDs | Actual cost | Outcome |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13 | Blender, NumPy and FFmpeg | Photographic leather, modeled lamp details, native 4K render | N-TRV-01 | $0 | Revised candidate and registered opening. |
| 2026-12-13 | Blender, NumPy and FFmpeg | Revised room geometry and clean alpha masks | N-RM-01, N-RM-02 | $0 | Revised geometry and cut-outs in review. |
| 2026-12-13 | NumPy and FFmpeg | Board repairs, joint insets and rigid parallax | N-SHF-00–08, N-SHF-10–16 | $0 | Revised candidates in review. |

Refinement spend is **$0 and 0 Meshy credits**. Across Phase 1 and P0, the submitted-job estimate remains **about $0.80 and 0 Meshy credits**.
