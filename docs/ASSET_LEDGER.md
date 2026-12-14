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

## 2026-12-13 · P1 and P2

| Date | ID | Tool or endpoint | Request | Estimated charge | Outcome |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd4-965e-7121-a49b-b85badd6abbb | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd5-7906-7e90-b9ff-fee604aeb716 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd6-4018-7e23-8084-a2449415380b | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd7-2e0b-7ac1-a6c2-3b7fe1c949b8 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd7-f71a-7421-b55e-3f5603f45a25 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd8-dac5-7543-b578-26b4def46fda | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fd9-94c2-7200-bb19-2df44e5dcfa7 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-PRT-02 | bytedance/seedream/v5/lite/edit | 01a26fda-6382-7693-9bf1-e9e9daef3179 | $0.035 | Rejected as final image. Room master crop substituted. |
| 2026-12-13 | N-RM-03 | NumPy and FFmpeg | Local | $0 | Review candidate |
| 2026-12-13 | N-RM-04 | NumPy procedural animation and FFmpeg | Local | $0 | Review candidate |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fdb-301d-7f20-b952-9d7d58174e25 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fdc-08c9-7963-8ee3-00e6e9d14355 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fdc-ebd0-78f1-83dd-3ab1f2386574 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fdd-b3c2-7521-aed0-cc4a44728f9c | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fde-798b-79a2-a403-0a08f9924663 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fdf-8060-7420-a311-fbe3b495c243 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe0-57e9-7191-b641-ccc6576a5940 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe1-3a8d-7a90-9661-a20d7f15b03c | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe2-1059-7dd2-9d38-c094c9119b53 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe3-01a2-7df0-87c8-a8da94d24e1e | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe3-e940-7353-9ac8-3855c328aaa5 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe4-b734-74c3-9f17-8ec58e6ca584 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe5-cfae-7391-90e4-cade3aec2ed2 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe6-8ee4-78c3-a539-cd893544cd55 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe7-604b-71e2-ae61-de9907e5d4ed | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe8-2cd6-7720-8f52-121bbed3314a | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe9-016b-7f51-92fb-ee32e1362042 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fe9-f4cf-7772-9f9c-85d77387d462 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fea-b737-77e0-b5f6-bd8cf561583c | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26feb-83e7-76a3-9ea7-ae0e343664b7 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fec-4d30-76b2-8858-594abe746f2a | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fed-17cb-7792-bc2e-6f0601b9274d | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fed-d9f0-7493-b3c2-5203dd196264 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26fee-f959-76e2-ae69-72231ef612a0 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26ff0-0f88-7350-831d-7a2b114b2bb4 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26ff0-e701-71a1-934a-7073e764e72a | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-05 | bytedance/seedream/v5/lite/edit | 01a26ff1-a00d-7921-be34-fbd56766338d | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-RM-06 | Blender, glTF Transform and Three.js | Local | $0 | Review candidate |
| 2026-12-13 | N-SHF-20 | NumPy and FFmpeg | Local | $0 | Review candidate |
| 2026-12-13 | N-SHF-21 | bytedance/seedream/v5/lite/edit | 01a26ffb-559a-7932-95da-2557401f1e64 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-SHF-21 | bytedance/seedream/v5/lite/edit | 01a26ffc-163b-7f03-a6dd-649076cb9796 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-SHF-21 | bytedance/seedream/v5/lite/edit | 01a26ffc-c394-7851-a874-f94680952a08 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-SHF-21 | bytedance/seedream/v5/lite/edit | 01a26ffd-9915-7872-a730-0d73393f1d85 | $0.035 | Used for source-registered detail or leather texture. |
| 2026-12-13 | N-LOGO-01 | NumPy contour trace and Chromium | Local | $0 | Review candidate |
| 2026-12-13 | N-SHF-22 | Blender | Local | $0 | Review candidate |
| 2026-12-13 | N-MNU-01 | Playwright and Microsoft Edge | Local | $0 | Review candidate |

P1 submitted-job estimate is **$1.365** across 39 Seedream Lite edits. P2 cost **$0**. The cumulative estimate is **about $2.17** and **0 Meshy credits**, leaving approximately **$21.33** of the owner-reported $23.50 balance if there was no other activity. These are estimates, since a billed transaction export was unavailable.

Room depth inference and re-cut registration, live placement and lighting, the 4K book row, and remaining visual and device checks are open. Optional window loops were deferred.

## 2026-12-13 · Optional window loops

| Date | ID | Tool | Request | Cost | Outcome |
| --- | --- | --- | --- | --- | --- |
| 2026-12-13 | N-RM-05 v02 | Node.js procedural raster animation and FFmpeg | Local | $0 | Twelve afternoon and night loops for review. |

Cumulative estimated provider spend remains about $2.17, with zero Meshy credits.

## 2026-12-14 · Nook Round 2

| ID | Tool or endpoint | Request ID | Estimated charge | Result |
| --- | --- | --- | --- | --- |
| N-TRV-02 | fal-ai/bytedance-upscaler/upscale/video | 01a2711f-9b55-7260-9dd8-e4fd441d8422 | $0.288 | Single completed standard-tier 4K pass. Kept for review. |
| N-PRT-03 | NumPy raster layers and procedural motion, FFmpeg encoding | Local | $0 | Seven world packages in review. |

The review batch adds an estimated **$0.29** and **0 Meshy credits**. Cumulative provider spending is estimated at **$2.46** based on submitted jobs. Billing transactions were unavailable. The landing alignment and live door checks remain open.

## 2026-12-14 · Nook Round 3

Seedream Lite request `01a2766b-3257-7ad1-b776-9e996cc02a3d` was rejected because the image URL field was sent as a string. Expected charge $0. The corrected array request `01a27674-3560-7cd0-a273-42b39d0b77c9` completed at an estimated **$0.035**. The local rendering and registration required no Meshy credits.
