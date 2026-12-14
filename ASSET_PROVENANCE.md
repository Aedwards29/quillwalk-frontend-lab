# Asset provenance

| File | Source | Author / owner | Licence | Added | Modifications | AI involved |
|---|---|---|---|---|---|---|
| public/brand/quillwalk-wordmark-*-on-{dark,light}.{png,webp} | Aedwards29/quillwalk @ 5cbe472, `Asset-Manager/client/public/assets/` | Quillwalk (owner) | Owner's brand. Internal use only. | 2026-12-07 | None | Unknown, ask the owner |
| public/brand/quillwalk-icon-{on-dark,on-light}.{png,webp}, quillwalk-icon-{192,512}.png, quillwalk-mark.jpg | as above | Quillwalk (owner) | Owner's brand | 2026-12-07 | None | Unknown |
| Room backdrop (CSS only, `src/design-system/room.css`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-07 | — | No |
| Entrance doors (CSS only, `src/features/entrance/entrance.css`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-07 | — | No |
| Journal book textures (cover, endpapers, pages; drawn at runtime in `src/features/journal/pages.ts`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-08 | — | No |
| public/art/nook-back.webp, front-layer channel of public/art/nook-maps.png | Derived from the owner's refined master (handoff) by `scripts/make-nook-maps.py` (GrabCut cut-out, OpenCV inpaint) | Quillwalk (owner) | Owner's art | 2026-12-08 | Desk and armchairs painted out | No |
| public/art/room/sideboard.webp (walnut sideboard with its mantel clock), public/art/room/mantel-things.webp (compass clock, brass globe, framed map) | Cut from public/art/nook-master-photoreal.webp (master crops x 1640–2130 × y 930–1400 and x 2900–3840 × y 740–1010), the same image the room plate was made from | Quillwalk (owner) | Owner's art | 2026-12-09 | Polygon masks; on the sideboard, the wireless set, lamp and plant left out and the trailing leaves painted out of the right pilaster (mirrored from the left); globe moved along the shelf; stretched 1.5873% in x to match the room plate | Derived from AI-assisted art (see the photoreal master below) |
| public/art/nook-objects.png | Derived from the photoreal nook master (earlier: the refined master) by `scripts/make-nook-maps.py` (GrabCut outlines of the ladder, book spines, hourglass and quill) | Quillwalk (owner) | Owner's art | 2026-12-08 | Per-object masks so only real object pixels move | No |
| Fonts: Literata | @fontsource npm package | Respective type designers | OFL-1.1 | 2026-12-07 | Subset by @fontsource | No |
| Fonts: Young Serif, Schibsted Grotesk (src/design-system/fonts/) | Google Fonts, downloaded 2026-12-09 with `impeccable font-fetch` (WOFF2 subsets as Google Fonts serves them: latin, latin-ext) | Bastien Sozeau; Bakken & Bæck for Schibsted | OFL-1.1 | 2026-12-09 | None (served pre-subset) | No |
| Quillwalk colophon and lockup (src/design-system/brand.ts, Wordmark.tsx; public/brand/quillwalk-mark.svg, quillwalk-mark-{180,192,512}.png) | Drawn for this project (redraw of the owner's quill mark), wordmark outlined from Young Serif | Quillwalk (owner) | Owner's brand | 2026-12-09 | — | No |
| Series cover emblems (src/features/book/series.ts) | Drawn for this project, one per volume | Quillwalk Frontend Lab | Proprietary | 2026-12-09 | — | No |
| Fonts removed 2026-12-09: Playfair Display, Inter | — | — | — | — | Replaced by Young Serif and Schibsted Grotesk | — |
| public/art/shelf/shelf-plate.webp | Front-on bookshelf illustration (open-book worlds, bronze figures, dragon, doors, ladder), supplied by the owner on 2026-12-12 and resized to 2400 px wide | Quillwalk (owner) | Owner's own | 2026-12-12 | Resized and converted to webp; its worlds, figures and lamps are animated in code (`src/features/sanctuary/shelf`) | Yes (owner's Gemini-generated concept art) |

The owner's five environment concept images have not been received yet. Nothing has been substituted for them.

## Concept art from the owner's handoff (added Milestone 3)

Supplied by the owner in `Quillwalk-Claude-Handoff.zip` (`assets/`). AI-generated concept art; the owner supplied it for this prototype. It is reference art, not verified geometry, and its commercial licence still needs confirming before any production use. Re-encoded to WebP (1672 px and 960 px wide) with no other edits.

| Served file | Handoff source | Source SHA-256 |
|---|---|---|
| public/art/entrance-closed(-960).webp | 02-entrance/01-closed.png | 9f424c1ac954c6a82827d0626b62eb1393696ced7612d8759b85b49fdc207314 |
| public/art/entrance-open(-960).webp (removed 2026-12-09, unused) | 02-entrance/02-open.png | b467a2b554e3be196b6921ef50b2f24b1c5b2c7157521c05e3776e6a53ae4723 |
| public/art/nook-master(-960).webp (removed 2026-12-09: the earlier painting; the layered room replaces it) | 01-default-nook/02-refined-master.png | 6582ca0ebdd29cf33c08ce2cc60217e4c00569f66dce85373f2d8883e2981025 |

The entrance is a concept-art crossfade for the prototype. The art direction asks for separately animated 3D door leaves in production.

## Meshy generations

Owner approval on 2026-12-07 to use Meshy as needed. Each generation is logged below with its task id and the credits it cost.

| Asset | Task id | Credits | Notes |
|---|---|---|---|
| public/models/writing-desk.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-8ca3-7772-bcfa-72dac73b3731; refine 01a2559f-82f5-705c-a002-28c305d504be | 20 + 10 | 661 KB |
| public/models/gramophone.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-98a8-7365-a661-82e86fe8eec7; refine 01a2559f-8f9d-76f2-b8dc-08cd3d446a9b; 4K re-texture 01a255d8-b204-73a1-b569-33455e738ca8 | 20 + 10 + 10 | 1231 KB, 4K re-texture |
| public/models/armillary-sphere.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-a3f6-729a-b5f9-120d2ee2aac4; refine 01a2559f-a08e-70c0-9562-f8313cea595d; 4K re-texture 01a255d8-a576-73b8-9e3a-46de478bb075 | 20 + 10 + 10 | 1087 KB, 4K re-texture |
| public/models/desk-lamp.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-afd5-7311-9d61-bea64a722a5b; refine 01a2559f-acc6-7537-be77-0439c177652e; 4K re-texture 01a255d8-99e0-74e9-aa3d-15549bb1995d | 20 + 10 + 10 | 1006 KB, 4K re-texture |
| public/models/wingback-armchair.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-be25-706e-9702-26cf39036f53; refine 01a2559f-b7f2-70a6-b35a-5ae0883e2648; 4K re-texture 01a255d8-8e9f-76f6-8d79-76d226513b70 | 20 + 10 + 10 | 1158 KB, 4K re-texture |
| public/models/fireplace-surround.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-ca03-7090-b27b-99ad99937eed; refine 01a2559f-c47c-7423-bd5b-995a6f18462a; 4K re-texture 01a255d8-ceea-77dc-8473-d6b58a84c176 | 20 + 10 + 10 | 1083 KB, 4K re-texture |
| public/models/mantel-clock.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-d3b9-7729-892e-212eb1e7cab4; refine 01a2559f-d029-77d6-a719-e3d1673a90ea; 4K re-texture 01a255d8-db3b-70b7-848b-e6782352f674 | 20 + 10 + 10 | 941 KB, 4K re-texture |
| public/models/model-ship.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-e017-754a-b2a9-747c26c53101; refine 01a2559f-ddf9-7682-842a-2e212ef99a54; 4K re-texture 01a255d8-e779-754f-b1b2-b69cb5ed527f | 20 + 10 + 10 | 1445 KB, 4K re-texture |
| public/models/brass-globe.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-ef3d-72c8-bb9b-c4810b6c1f9b; refine 01a2559f-eeff-72a2-9ced-bf59dd07db8a | 20 + 10 | 678 KB |
| public/models/fern-pot.glb (removed 2026-12-09 with the 3D room) | preview 01a25588-fa8c-771b-bf38-0b2eba8c0fd1; refine 01a2559f-fd62-704b-ad38-7970f0f643f9 | 20 + 10 | 1374 KB |
| public/models/hourglass.glb (removed 2026-12-09 with the 3D room) | preview 01a25589-f63d-71d3-859a-bcf91e550c57; refine 01a255a2-b467-721e-8d3a-ed62eb98ee3d | 20 + 10 | 574 KB |
| public/models/inkwell-quill.glb (removed 2026-12-09 with the 3D room) | preview 01a25589-132c-7365-b0a8-84e47a2c0979; refine 01a255a2-c258-7699-825e-0f29a14d18e3; 4K re-texture 01a255d8-beda-763a-80d0-03d2080e5e7d | 20 + 10 + 10 | 988 KB, 4K re-texture |
| public/models/candlestick.glb (removed 2026-12-09 with the 3D room) | preview 01a25589-1edc-71f4-be9e-bbf45849456a; refine 01a255a2-d069-7687-abf3-7349dc908b23; 4K re-texture 01a255d8-f754-7171-aad8-334e765ff829 | 20 + 10 + 10 | 1196 KB, 4K re-texture |
| public/models/library-ladder.glb (removed 2026-12-09 with the 3D room) | preview 01a25589-2b9a-71fb-bffc-f863fa8eb17b; refine 01a255a2-dc78-726d-8cd1-8bf188ebc858 | 20 + 10 | 232 KB |

All 14 props were generated on 2026-12-08 from original text prompts (no reference images, and nothing from Kage, Complete Shelf, myroom, Sketchbook, Bruno Simon or Stripe) with Meshy text-to-3D: a preview (20 credits) then a refine with 2K PBR textures (10 credits). The failed first hourglass submission (queue full) cost nothing. Total: 420 credits.

Post-processing with `@gltf-transform/cli` 4.5.1 `optimize`: weld, simplify (ratio 0.03; 0.006 for the fern and the ship), textures resized to 1024 px and re-encoded as WebP, meshopt compression. The raw Meshy GLBs (17 to 250 MB) are not committed. Licence: Meshy's terms for the owner's account and plan; confirm commercial terms before production. Prompts and texture prompts are in `docs/research/MESHY_PROMPTS.md`.

On 2026-12-08 the nine hero props (armchair, desk lamp, armillary, gramophone, inkwell, fireplace, mantel clock, ship, candlesticks) were refined again from the same previews with 4K PBR textures (base colour, metallic-roughness, normal) and more detailed texture prompts, for the photoreal lighting pass: 90 credits, 510 in total. They are compressed as above but with textures at 2048 px (1536 px for the armillary, inkwell and ship), 0.94 to 1.45 MB each. Geometry and pivots are unchanged.

### Photoreal nook master (2026-12-08)

`public/art/nook-master-photoreal.webp` (3840 x 2160), `-1920.webp` and `-960.webp` are a photorealistic re-render of the owner's refined master (`01-default-nook/02-refined-master.png`, SHA-256 6582ca0e...1025), made with Meshy image-to-image and keeping the same composition. Meshy's image models have no resolution setting and return at most 1536 x 864. So the master was cut into a 3 x 3 grid of overlapping 16:9 tiles, each 40% of the width and height, overlapping by 10%. Each tile was re-rendered with GPT Image 2.5 (precision-edit tier), then registered back to its source crop (affine ECC, under 1 px of drift). Its low frequencies were colour-matched to the source, and the tiles were feather-blended into a 3840 x 2160 canvas with OpenCV. Four full-frame trials chose the model: GPT Image 2.5 kept the layout most faithfully (edge correlation 0.94 against the master). Total: 153 credits. The lossless 3840 PNG is in the project files (`meshy-photoreal/`).

| Asset | Task id | Credits | Notes |
|---|---|---|---|
| Full-frame trial (nano-banana-pro; not committed) | 01a2572a-efbd-77b9-9af3-1bd0caca3d03 | 9 | |
| Full-frame trial (gpt-image-2; not committed) | 01a2572a-fbfd-7428-afcd-4c25f9fa0d9e | 12 | |
| Full-frame trial (gpt-image-2-6-sunburst; not committed) | 01a2572b-ee95-7642-a38c-0e2d7042fe85 | 12 | |
| Full-frame trial (gpt-image-2-5-sunburst; not committed) | 01a2572b-f753-7429-9571-c1da7c039528 | 12 | |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 00 (row 0, column 0) | 01a2572d-6514-7624-9cc1-b3da3f503aa6 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 01 (row 0, column 1) | 01a2572d-6fba-75fa-9353-3b809c59fc6d | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 02 (row 0, column 2) | 01a2572d-7a05-7145-92d3-253117971194 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 10 (row 1, column 0) | 01a2572d-83fc-76df-aa68-40dea493cc84 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 11 (row 1, column 1) | 01a2572d-8feb-7634-9efc-0139960fd74b | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 12 (row 1, column 2) | 01a2572d-9aca-724d-94f2-26685fc58278 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 20 (row 2, column 0) | 01a2572d-a6e7-73f7-9e62-ddd55c33c200 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 21 (row 2, column 1) | 01a2572d-b0db-778f-89bc-a22bb40fd0d2 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal.webp (the 960 and 1920 sizes removed 2026-12-09; the full size stays as the source for scripts/make-room-*.py), tile 22 (row 2, column 2) | 01a2572d-bb94-714e-ba29-bdbdd5afa9be | 12 | gpt-image-2-5-sunburst |
| public/art/room/{shell,front,ladder}.webp | Placeholder plates for the layered room, cut from the photoreal nook master by `scripts/make-room-layers.py` | Quillwalk (owner) | Owner's art | 2026-12-08 | To be replaced by the generated empty-room plate and cut-outs | No |

### Layered room assets (2026-12-08)

For the layered rebuild (spec: project files `room-rebuild/ASSET_SPEC.md`). Everything is under `public/art/room/` and `public/models/room/`; `public/art/room/layers.json` gives sizes, offsets and the master-to-plate mapping. Meshy total for this batch: 312 credits.

- `room-shell.png` (5120 x 2160, lossless) plus `.webp` and `-2560.webp`: the photoreal master emptied by a Meshy image edit (GPT Image 2.5), extended left and right by two Meshy outpaints, then re-detailed in 6 overlapping Meshy tiles that were registered (under 1.2 px of drift) and blended. The plate maps to the master as x_shell = 1.015873 x_master + 609.5 and y_shell = y_master (a 1.6% horizontal stretch from the 21:9 composite).
- `room-shell-depth.png` (16-bit): Depth Anything V2 Small (Apache-2.0, ONNX export from github.com/fabio-sim/Depth-Anything-ONNX) run locally in overlapping windows and fitted to a global pass. Relative inverse depth, white = near.
- `desk.png/.webp`: cut from the room shell (GrabCut seeded by depth), pixel-exact. `armchair-left/right.png/.webp`: cut from the photoreal master by depth; offsets for both frames are in `layers.json`.
- Models (`public/models/room/`, meshopt + WebP 2K, all under 15k triangles): `armillary.glb` (nodes `stand`, `orb`, `rings`; spin axis is local Y through x = z = 0) and `hourglass.glb` (nodes `frame`, `glass`) are split locally from the PR 10 Meshy props; `inkwell-quill.glb` and `desk-lamp.glb` are the 4K re-textures, simplified; `teacup`, `book-stack` and `rolling-ladder` are new Meshy text-to-3D generations.
- `spines/spine-01..08.webp` (512 x 2048): four Meshy text-to-image sheets of two spines each, split and resized. Lettering is decorative and illegible.
- `frames/<name>-full|top|left|right|bottom.png` and `frames.json` (border-image slice insets): Meshy text-to-image on a magenta key, keyed to alpha and sliced locally.

| Asset | Task id | Credits |
|---|---|---|
| Empty-room edit, full frame (gpt-image-2-5-sunburst; used) | 01a25742-ded2-7181-afe1-c97e96cdad62 | 12 |
| Empty-room edit trial (nano-banana-pro; not used) | 01a25742-eb00-72cb-8f86-58635a2d0e38 | 9 |
| 21:9 outpaint, left strip | 01a25743-efa3-753c-b21a-093d903f48c7 | 12 |
| 21:9 outpaint, right strip | 01a25743-fbff-714e-bfa0-2b85517e27f3 | 12 |
| room-shell detail tile 00 | 01a25744-efc1-7101-8793-822fe0f794f8 | 12 |
| room-shell detail tile 01 | 01a25744-f9ee-73a9-b0e3-af3cb5a6d5f6 | 12 |
| room-shell detail tile 02 | 01a25745-0374-7751-9b90-f169f6e64629 | 12 |
| room-shell detail tile 10 | 01a25745-0e04-719b-a320-76e2a82d3c70 | 12 |
| room-shell detail tile 11 | 01a25745-1a3b-75c9-92eb-46e8caa7f12d | 12 |
| room-shell detail tile 12 | 01a25745-2864-7597-bfba-4f9cfeafb9a8 | 12 |
| Depth trial via image edit, L (not used) | 01a25746-3314-72a4-8507-88fa8b414ef8 | 12 |
| Depth trial via image edit, R (not used) | 01a25746-3f41-7224-81a9-7d8f05e82364 | 12 |
| public/models/room/teacup.glb preview | 01a2574a-599f-72ea-ae58-668058b8854e | 20 |
| public/models/room/teacup.glb refine 4K PBR | 01a2574e-e3fa-74bb-9e6b-1cf001e2a928 | 10 |
| public/models/room/book-stack.glb preview | 01a2574a-6bcc-7075-86f0-fd27bd05fc98 | 20 |
| public/models/room/book-stack.glb refine 4K PBR | 01a2574e-f07b-7347-ae39-d1e269968805 | 10 |
| public/models/room/rolling-ladder.glb preview | 01a2574a-92e0-7526-9116-7a1a502f79a6 | 20 |
| public/models/room/rolling-ladder.glb refine 4K PBR | 01a2574e-fd7a-7641-822f-7a5ba6ebf952 | 10 |
| Spine sheet 1 → spines/spine-01, 02 | 01a2574a-b9ae-76e6-8bc2-aa4448a60b6d | 9 |
| Spine sheet 2 → spines/spine-03, 04 | 01a2574a-be8e-7416-9eef-755e11e2c2d7 | 9 |
| Spine sheet 3 → spines/spine-05, 06 | 01a2574a-c3d3-73fd-9ced-9af0fb9f4a16 | 9 |
| Spine sheet 4 → spines/spine-07, 08 | 01a2574a-c844-75d8-ad63-f2a51f9d0484 | 9 |
| frames/bookcase-*.png | 01a25751-bdd9-7309-b9e1-2a356204b24d | 9 |
| frames/gramophone-*.png | 01a25751-c2b9-777e-b43f-7f5ee9cb59a7 | 9 |
| frames/window-*.png | 01a25751-c7d3-70b7-be89-25e9c2ac8186 | 9 |
| frames/mantel-*.png | 01a25751-cc88-70cb-a146-41fd22f3734b | 9 |
| frames/blotter-*.png | 01a25751-d138-73e2-9a53-f31784cdbf81 | 9 |

#### The rolling ladder, remade (2026-12-09)
Owner's approval in chat on 2026-12-09 to recreate the room's 3D assets with Meshy. The first ladder (text-to-3D, above) did not match the painting, so it was remade from the master itself: the ladder was cropped from `public/art/nook-master-photoreal.webp`, re-drawn on a plain background with Meshy image-to-image (GPT Image 2.5, precision-edit tier), then stood upright for a clean front view, and that image was turned into a textured 3D model with Meshy image-to-3D (standard, 4K PBR). It was compressed locally with `@gltf-transform/cli` 4.5.1 `optimize` (simplify 0.06, textures to 2048 px WebP, meshopt), from 36.9 MB to 622 KB, about 19k triangles. It replaces `public/models/room/rolling-ladder.glb`. The raw GLB is not committed. Total: 54 credits.

| Step | Task id | Credits |
|---|---|---|
| Ladder cut from the master onto a plain background (image-to-image) | 01a25ba5-ec68-75ea-845e-14c9e713c124 | 12 |
| Same ladder, upright front view (image-to-image) | 01a25ba6-ca7c-708d-bb97-1b726b5a2ca9 | 12 |
| public/models/room/rolling-ladder.glb (image-to-3D, 4K PBR) | 01a25ba7-a6df-77cd-b012-a72ee8f82f71 | 30 |

#### Additions for the layered room (2026-12-08)
- `public/models/room/gramophone.glb`: the PR 10 gramophone (4K re-texture), simplified to 13.9k triangles. No new credits.
- `public/models/room/fire-grate.glb`: a new cast-iron grate with oak logs, 14.3k triangles.
- `public/art/room/velvet-green.webp` (1024, tileable): made tileable locally with a wrap crossfade and lighting flattening.

| Asset | Task id | Credits |
|---|---|---|
| fire-grate preview | 01a25761-ac45-746e-89ed-d583f291c08d | 20 |
| fire-grate refine 4K PBR | 01a25762-7e55-75e9-adab-7bee2dc868b8 | 10 |
| velvet-green texture (text-to-image, gpt-image-2) | 01a25761-b86c-7789-b868-ec27c2ee1137 | 9 |

#### Window scenes (2026-12-09)
Owner's approval in chat on 2026-12-09 ("Connected meshy") to use Meshy for animated scenes outside the window. Nine paintings (six Earth scenes, each at four hours of the day, and three space scenes) and six sprites, all made with Meshy's GPT Image 2.5 model. `countryside` was repainted from `public/art/room/window-view.webp` (the master's own view). Each morning, sunset and night version was made from its scene's afternoon painting, so the landmarks stay in place. Prompts are in `docs/research/MESHY_PROMPTS.md`. `scripts/make-window-scenes.py` does four things: it scales the paintings to 768 x 1152 WebP; it paints the animation masks (water, small lights, fire, falling water) from each painting's own pixels; it makes the picker thumbnails; and it cuts the sprites from their grey or black grounds. The raw PNGs are not committed. Total: 354 credits.

| Source image | Used as | Task id | Credits |
|---|---|---|---|
| countryside | public/art/window/countryside-afternoon.webp, -mask.png, -thumb.webp | 01a25bb3-e2f6-7630-b33c-97f78ef6a213 | 12 |
| siege | public/art/window/siege-afternoon.webp, -mask.png, -thumb.webp | 01a25bb5-4cda-7443-b9ae-b065439847f3 | 9 |
| dragon | public/art/window/dragon-afternoon.webp, -mask.png, -thumb.webp | 01a25bb6-1d32-74e8-9908-5aa2ff02926a | 9 |
| dragon-sprite | public/art/window/dragon.webp | 01a25bb6-ee6c-744e-86e1-c277c41a8acd | 9 |
| ship-sprite | public/art/window/ship.webp | 01a25bb7-bccd-7218-9651-dc5d58576bce | 9 |
| harbour | public/art/window/harbour-afternoon.webp, -mask.png, -thumb.webp | 01a25bb3-e1fe-712d-9c69-ec614d5ba6d6 | 9 |
| valley | public/art/window/valley-afternoon.webp, -mask.png, -thumb.webp | 01a25bb5-4c3d-7369-996a-b611f35507ce | 9 |
| snowpeak | public/art/window/snowpeak-afternoon.webp, -mask.png, -thumb.webp | 01a25bb6-1e0c-740b-8827-9d7c7cdede8d | 9 |
| earth-sprite | public/art/window/earth.webp | 01a25bb6-ee19-71a8-a5ea-ecd9e2395a5d | 9 |
| gasgiant-sprite | public/art/window/gasgiant.webp | 01a25bb8-0cc0-75a3-a482-5893d1843ef9 | 9 |
| moonbase | public/art/window/moonbase.webp, -mask.png, -thumb.webp | 01a25bb3-e189-7650-ab43-72a08402a5ba | 9 |
| departure | public/art/window/departure.webp, -mask.png, -thumb.webp | 01a25bb5-4c9b-7641-a85a-93d98d315988 | 9 |
| spacebattle | public/art/window/spacebattle.webp, -mask.png, -thumb.webp | 01a25bb6-6a5e-757b-86fe-63c891befda3 | 9 |
| fighter-sprite | public/art/window/fighter.webp | 01a25bb7-384a-73a5-8e89-028b3ddd215f | 9 |
| shuttle-sprite | public/art/window/shuttle.webp | 01a25bb7-c8da-7629-9401-36b245262876 | 9 |
| countryside-morning | public/art/window/countryside-morning.webp | 01a25bb8-14ce-77ff-9ff8-1d120056d9bd | 12 |
| countryside-sunset | public/art/window/countryside-sunset.webp | 01a25bb8-ee7c-7055-897f-7cc749e7833c | 12 |
| countryside-night | public/art/window/countryside-night.webp | 01a25bb9-c86b-713c-a9c9-1307c4e7a821 | 12 |
| siege-morning | public/art/window/siege-morning.webp | 01a25bba-a2e9-7749-8b45-297ef3051248 | 12 |
| siege-sunset | public/art/window/siege-sunset.webp | 01a25bbb-7dfd-754f-8f1b-ca734ad864de | 12 |
| siege-night | public/art/window/siege-night.webp | 01a25bbc-54ad-736e-8a29-dc5e4f59cf36 | 12 |
| dragon-morning | public/art/window/dragon-morning.webp | 01a25bb8-1288-7057-8205-76c2f9981249 | 12 |
| dragon-sunset | public/art/window/dragon-sunset.webp | 01a25bb8-ef9f-70cf-8371-f99165fb7b5a | 12 |
| dragon-night | public/art/window/dragon-night.webp | 01a25bb9-ca49-777f-93ea-97463fa35001 | 12 |
| harbour-morning | public/art/window/harbour-morning.webp | 01a25bba-a4b2-774a-8b95-4b1458fea539 | 12 |
| harbour-sunset | public/art/window/harbour-sunset.webp | 01a25bbb-7ffc-70ae-8716-3fcce1d781fc | 12 |
| harbour-night | public/art/window/harbour-night.webp | 01a25bbc-57d3-7644-87e2-43fd35bb38eb | 12 |
| valley-morning | public/art/window/valley-morning.webp | 01a25bb8-139f-72f8-b411-6e9c8def7190 | 12 |
| valley-sunset | public/art/window/valley-sunset.webp | 01a25bb8-ec2f-701b-93e1-dbb2c4381969 | 12 |
| valley-night | public/art/window/valley-night.webp | 01a25bb9-c6c9-737d-bb24-01bab6db4bf7 | 12 |
| snowpeak-morning | public/art/window/snowpeak-morning.webp | 01a25bba-a314-76e4-8251-f5df00338539 | 12 |
| snowpeak-sunset | public/art/window/snowpeak-sunset.webp | 01a25bbb-7f15-724c-a055-1520f2b82794 | 12 |
| snowpeak-night | public/art/window/snowpeak-night.webp | 01a25bbc-58e0-7457-a504-ccf7d3383a28 | 12 |

#### Finishing pass: clean edges, a new gramophone (2026-12-09)
Owner's approval in chat on 2026-12-09 to rebuild any asset that needs it, and to fine-tune for clean edges (the white rims round the window frame and viewports).

| Asset | Source | Task ids | Credits |
|---|---|---|---|
| public/models/room/gramophone.glb | Meshy text-to-image (GPT Image 2.5, precision-edit tier) for a clean reference of an Edwardian horn gramophone on plain grey, then Meshy image-to-3D (standard, 4K PBR, texture prompt for walnut, aged brass, felt and shellac). Compressed locally with `@gltf-transform/cli` 4.5.1 `optimize` (simplify 0.025, textures to 1024 px WebP, meshopt): 89.8 MB to 684 KB, about 16k triangles. Replaces the PR 10 gramophone. The raw GLB and the reference are in `meshy-jobs/gramophone/` (not committed). | reference 01a25c94-bc95-718c-b982-23878fa94fa2; model 01a25c95-772a-74c8-99e4-233e7ae18ca2 | 9 + 30 |
| public/art/room/window-frame.webp | Cut from the room painting at full resolution (`public/art/room/room-shell.png`) by `scripts/make-window-frame.py`: the glass keyed out by colour, the edge pixels given the colour of the nearest solid wood. Drawn over the plate in place of its half-resolution window. | none (owner's art, derived) | 0 |
| public/art/room/frames/{window,bookcase,gramophone,mantel,blotter}.webp | The menu frames, despilled in place by `scripts/defringe-frames.py`: the magenta key left in their edges and in the window's tracery is gone. | none (derived from the earlier frame art) | 0 |
| public/art/window/{ship,gasgiant}.webp | Re-cut from the same Meshy sprites by `scripts/make-window-scenes.py`: the ship's patch of painted sea is feathered away, and the ringed planet's night side is solid (a circle fitted to its lit limb), so stars no longer show through it. | as above | 0 |

Total for this pass: 39 credits.

#### Book nooks (2026-12-09)
Owner's request in chat on 2026-12-09: the little doorways into other worlds on the bookcase in their illustration (`quillwalk_timeless_reading_nook_v4`), placed as there, ajar and animated. Seven worlds and two carved frames. The raw PNGs are in `meshy-jobs/nooks/` (not committed).

| Asset | Source | Task ids | Credits |
|---|---|---|---|
| public/art/room/nooks/grotto.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6e20-7537-afb9-f72b00b9b1c0 | 9 |
| public/art/room/nooks/library.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6f0f-7640-9770-913fd0913d72 | 9 |
| public/art/room/nooks/falls.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6ea4-7735-8674-26d9df85a66b | 9 |
| public/art/room/nooks/alley.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6ebe-7051-a9ee-ce9f078a0d77 | 9 |
| public/art/room/nooks/canal.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6f16-73a2-8a5a-1b429e7e09d9 | 9 |
| public/art/room/nooks/garden.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6f09-72c0-9148-198fa8395692 | 9 |
| public/art/room/nooks/cloister.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3), resized to 384 x 576 by `scripts/make-book-nooks.py`. | 01a25cdd-6ef4-749f-8dcd-57814643e0e6 | 9 |
| public/art/room/nooks/frame-arch.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3) on a magenta key, keyed to alpha, cropped and its edges coloured from solid wood by `scripts/make-book-nooks.py`, which also measures its arched opening (`nooks.json`). | 01a25cdd-6f31-71b1-97f0-ad5c14ac82ab | 9 |
| public/art/room/nooks/frame-lattice.webp | Meshy text-to-image (GPT Image 2.5, precision-edit tier, 2:3) on a magenta key, keyed to alpha, cropped and its edges coloured from solid wood by `scripts/make-book-nooks.py`, which also measures its arched opening (`nooks.json`). | 01a25cdd-6f75-747a-b6bd-f9f5d7208002 | 9 |

Total for the nooks: 81 credits.

## fal generations
Made with `scripts/fal-generate.mjs` (ADR 0003). The raw outputs and request ids are in `fal-jobs/` (not committed). None yet.

| Asset | Source | Request ids | Cost |
|---|---|---|---|

## Timeless Reading Nook · P0 review assets

These assets are inbox candidates. Each sidecar records its sources, full prompt, tool, dates and acceptance checks.

| Inbox candidate | Local method or endpoint | Request ID | Sidecar |
| --- | --- | --- | --- |
| N-PRT-01 02 | High-frequency residual transfer from the Phase 1 Clarity result | — (local) | [Record](asset-inbox/nook/N-PRT-01/N-PRT-01_v02.json) |
| N-TRV-01 02 | 4K geometry render and registered opening composite | — (local) | [Record](asset-inbox/nook/N-TRV-01/N-TRV-01_v02.json) |
| N-RM-01 02 | Camera-projected proxy geometry and 4096-square baked WebP atlas | — (local) | [Record](asset-inbox/nook/N-RM-01/N-RM-01_v02.json) |
| N-RM-02 02 | Registered alpha masks and Seedream desk-fill edit | 01a26d2a-3946-73c3-9e58-79e2acb083c7 | [Record](asset-inbox/nook/N-RM-02/N-RM-02_v02.json) |
| N-SHF-00 02 | Seedream edit with local registration-preserving composites | 01a26d1e-6f10-7d10-8ae6-203deb3f28ea | [Record](asset-inbox/nook/N-SHF-00/N-SHF-00_v02.json) |
| N-SHF-01 01 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-01/N-SHF-01_v01.json) |
| N-SHF-02 01 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-02/N-SHF-02_v01.json) |
| N-SHF-03 01 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-03/N-SHF-03_v01.json) |
| N-SHF-04 02 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-04/N-SHF-04_v02.json) |
| N-SHF-05 01 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-05/N-SHF-05_v01.json) |
| N-SHF-06 01 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-06/N-SHF-06_v01.json) |
| N-SHF-07 01 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-07/N-SHF-07_v01.json) |
| N-SHF-08 02 | Shared-canvas straight-alpha layers and parented joint transforms | — (local) | [Record](asset-inbox/nook/N-SHF-08/N-SHF-08_v02.json) |
| N-SHF-10 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d22-dcdf-70a1-82c0-a8fe61f27f43 | [Record](asset-inbox/nook/N-SHF-10/N-SHF-10_v02.json) |
| N-SHF-11 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d23-b93d-7413-8a8f-1326b6cf848f | [Record](asset-inbox/nook/N-SHF-11/N-SHF-11_v02.json) |
| N-SHF-12 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d24-6aa1-7cd3-894f-d7209e57c566 | [Record](asset-inbox/nook/N-SHF-12/N-SHF-12_v02.json) |
| N-SHF-13 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d25-153e-7472-8c6d-0b3db698a3ab | [Record](asset-inbox/nook/N-SHF-13/N-SHF-13_v02.json) |
| N-SHF-14 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d25-cf86-7be2-85c9-60674497c610 | [Record](asset-inbox/nook/N-SHF-14/N-SHF-14_v02.json) |
| N-SHF-15 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d26-9067-7a23-8fde-22f2ddfe00ed | [Record](asset-inbox/nook/N-SHF-15/N-SHF-15_v02.json) |
| N-SHF-16 02 | Seedream clean-view edit with hand-traced depth planes | 01a26d27-39cb-7fb2-b8b6-661367506658 | [Record](asset-inbox/nook/N-SHF-16/N-SHF-16_v02.json) |

## Timeless Reading Nook · P0 refinement

The refined inbox candidates reuse the same project art and earlier paid reference images. The previous version links in each sidecar preserve provider provenance. No new provider calls were made.

| Candidate | Method | Sidecar |
| --- | --- | --- |
| N-TRV-01 03 | Native 4K corridor with photographed spine inlays, curved molding and fluted brass fixtures | [Record](asset-inbox/nook/N-TRV-01/N-TRV-01_v03.json) |
| N-RM-01 03 | Room geometry with baked ceiling infill, real desk volume and a projected fireplace insert | [Record](asset-inbox/nook/N-RM-01/N-RM-01_v03.json) |
| N-RM-02 03 | Individual ladder stile and rung masks, sideboard foot mask and registered foreground composition | [Record](asset-inbox/nook/N-RM-02/N-RM-02_v03.json) |
| N-SHF-00 03 | Original shelf board reconstruction and local boundary-conditioned rope removal | [Record](asset-inbox/nook/N-SHF-00/N-SHF-00_v03.json) |
| N-SHF-01 02 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-01/N-SHF-01_v02.json) |
| N-SHF-02 02 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-02/N-SHF-02_v02.json) |
| N-SHF-03 02 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-03/N-SHF-03_v02.json) |
| N-SHF-04 03 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-04/N-SHF-04_v03.json) |
| N-SHF-05 02 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-05/N-SHF-05_v02.json) |
| N-SHF-06 02 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-06/N-SHF-06_v02.json) |
| N-SHF-07 02 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-07/N-SHF-07_v02.json) |
| N-SHF-08 03 | Refined shared-canvas rig with hidden joint support | [Record](asset-inbox/nook/N-SHF-08/N-SHF-08_v03.json) |
| N-SHF-10 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-10/N-SHF-10_v03.json) |
| N-SHF-11 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-11/N-SHF-11_v03.json) |
| N-SHF-12 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-12/N-SHF-12_v03.json) |
| N-SHF-13 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-13/N-SHF-13_v03.json) |
| N-SHF-14 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-14/N-SHF-14_v03.json) |
| N-SHF-15 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-15/N-SHF-15_v03.json) |
| N-SHF-16 03 | Rigid subpixel parallax and locally conditioned hidden-area fill | [Record](asset-inbox/nook/N-SHF-16/N-SHF-16_v03.json) |

## 2026-12-13 · P1 and P2

Dated version records contain the exact submitted prompts, settings, source files and measured export sizes.

| ID | Tool or endpoint | Reference | Request | Version record | Licence |
| --- | --- | --- | --- | --- | --- |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-castle.webp | 01a26fd4-965e-7121-a49b-b85badd6abbb | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-garden.webp | 01a26fd5-7906-7e90-b9ff-fee604aeb716 | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-moon.webp | 01a26fd6-4018-7e23-8084-a2449415380b | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-ocean.webp | 01a26fd7-2e0b-7ac1-a6c2-3b7fe1c949b8 | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-roses.webp | 01a26fd7-f71a-7421-b55e-3f5603f45a25 | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-space.webp | 01a26fd8-dac5-7543-b578-26b4def46fda | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/win-street.webp | 01a26fd9-94c2-7200-bb19-2df44e5dcfa7 | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-PRT-02 | bytedance/seedream/v5/lite/edit | public/art/portal/door-nook.webp | 01a26fda-6382-7693-9bf1-e9e9daef3179 | [Record](asset-inbox/nook/N-PRT-02/N-PRT-02_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-03 | NumPy and FFmpeg | public/art/room/room-shell.webp, room-shell-depth.png and N-RM-02 v03 | Local | [Record](asset-inbox/nook/N-RM-03/N-RM-03_v01.json) | Quillwalk source assets and project-generated derivatives. |
| N-RM-04 | NumPy procedural animation and FFmpeg | public/art/room/fire.webp and public/art/nook-master-photoreal.webp | Local | [Record](asset-inbox/nook/N-RM-04/N-RM-04_v02.json) | Quillwalk source assets and project-generated derivatives. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/countryside-morning.webp | 01a26fdb-301d-7f20-b952-9d7d58174e25 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/countryside-afternoon.webp | 01a26fdc-08c9-7963-8ee3-00e6e9d14355 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/countryside-sunset.webp | 01a26fdc-ebd0-78f1-83dd-3ab1f2386574 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/countryside-night.webp | 01a26fdd-b3c2-7521-aed0-cc4a44728f9c | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/harbour-morning.webp | 01a26fde-798b-79a2-a403-0a08f9924663 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/harbour-afternoon.webp | 01a26fdf-8060-7420-a311-fbe3b495c243 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/harbour-sunset.webp | 01a26fe0-57e9-7191-b641-ccc6576a5940 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/harbour-night.webp | 01a26fe1-3a8d-7a90-9661-a20d7f15b03c | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/snowpeak-morning.webp | 01a26fe2-1059-7dd2-9d38-c094c9119b53 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/snowpeak-afternoon.webp | 01a26fe3-01a2-7df0-87c8-a8da94d24e1e | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/snowpeak-sunset.webp | 01a26fe3-e940-7353-9ac8-3855c328aaa5 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/snowpeak-night.webp | 01a26fe4-b734-74c3-9f17-8ec58e6ca584 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/valley-morning.webp | 01a26fe5-cfae-7391-90e4-cade3aec2ed2 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/valley-afternoon.webp | 01a26fe6-8ee4-78c3-a539-cd893544cd55 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/valley-sunset.webp | 01a26fe7-604b-71e2-ae61-de9907e5d4ed | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/valley-night.webp | 01a26fe8-2cd6-7720-8f52-121bbed3314a | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/dragon-morning.webp | 01a26fe9-016b-7f51-92fb-ee32e1362042 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/dragon-afternoon.webp | 01a26fe9-f4cf-7772-9f9c-85d77387d462 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/dragon-sunset.webp | 01a26fea-b737-77e0-b5f6-bd8cf561583c | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/dragon-night.webp | 01a26feb-83e7-76a3-9ea7-ae0e343664b7 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/siege-morning.webp | 01a26fec-4d30-76b2-8858-594abe746f2a | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/siege-afternoon.webp | 01a26fed-17cb-7792-bc2e-6f0601b9274d | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/siege-sunset.webp | 01a26fed-d9f0-7493-b3c2-5203dd196264 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/siege-night.webp | 01a26fee-f959-76e2-ae69-72231ef612a0 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/moonbase.webp | 01a26ff0-0f88-7350-831d-7a2b114b2bb4 | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/spacebattle.webp | 01a26ff0-e701-71a1-934a-7073e764e72a | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-05 | bytedance/seedream/v5/lite/edit | public/art/window/departure.webp | 01a26ff1-a00d-7921-be34-fbd56766338d | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-RM-06 | Blender, glTF Transform and Three.js | public/models/room/*.glb and the room master | Local | [Record](asset-inbox/nook/N-RM-06/N-RM-06_v01.json) | Quillwalk source assets and project-generated derivatives. |
| N-SHF-20 | NumPy and FFmpeg | public/art/shelf/shelf-plate.webp and shelf layout coordinates | Local | [Record](asset-inbox/nook/N-SHF-20/N-SHF-20_v01.json) | Quillwalk source assets and project-generated derivatives. |
| N-SHF-21 | bytedance/seedream/v5/lite/edit | public/art/room/spines/spine-01.webp | 01a26ffb-559a-7932-95da-2557401f1e64 | [Record](asset-inbox/nook/N-SHF-21/N-SHF-21_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-SHF-21 | bytedance/seedream/v5/lite/edit | public/art/room/spines/spine-01.webp | 01a26ffc-163b-7f03-a6dd-649076cb9796 | [Record](asset-inbox/nook/N-SHF-21/N-SHF-21_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-SHF-21 | bytedance/seedream/v5/lite/edit | public/art/room/spines/spine-01.webp | 01a26ffc-c394-7851-a874-f94680952a08 | [Record](asset-inbox/nook/N-SHF-21/N-SHF-21_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-SHF-21 | bytedance/seedream/v5/lite/edit | public/art/room/spines/spine-01.webp | 01a26ffd-9915-7872-a730-0d73393f1d85 | [Record](asset-inbox/nook/N-SHF-21/N-SHF-21_v01.json) | Quillwalk source assets and project-generated derivatives. See the fal and Seedream terms in LICENSES.md. |
| N-LOGO-01 | NumPy contour trace and Chromium | public/brand originals from Quillwalk | Local | [Record](asset-inbox/nook/N-LOGO-01/N-LOGO-01_v01.json) | Quillwalk source assets and project-generated derivatives. |
| N-SHF-22 | Blender | public/models/room/rolling-ladder.glb and public/art/shelf/shelf-plate.webp | Local | [Record](asset-inbox/nook/N-SHF-22/N-SHF-22_v01.json) | Quillwalk source assets and project-generated derivatives. |
| N-MNU-01 | Playwright and Microsoft Edge | public/art/room/frames, including frames.json | Local | [Record](asset-inbox/nook/N-MNU-01/N-MNU-01_v01.json) | Quillwalk source assets and project-generated derivatives. |

## 2026-12-13 · Optional window loops

| View | Tool | References | Version record |
| --- | --- | --- | --- |
| countryside-afternoon | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| countryside-night | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| dragon-afternoon | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| dragon-night | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| harbour-afternoon | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| harbour-night | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| siege-afternoon | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| siege-night | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| snowpeak-afternoon | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| snowpeak-night | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| valley-afternoon | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |
| valley-night | Node.js procedural raster animation and FFmpeg | N-RM-05 v01 still and corresponding channel mask | [Record](asset-inbox/nook/N-RM-05/N-RM-05_v02.json) |

#### Nook asset batch, first wiring (2026-12-13)
Made by the owner's GPT/Codex agent from `docs/NOOK_MASTER_PROMPT.md` (tools and request ids are in its sidecars, `asset-inbox/nook/*/*.json` on the owner's PC; fal spend is in its `docs/ASSET_LEDGER.md`). Generated for this project; provider terms not yet copied into LICENSES.md; Meshy terms for production still unconfirmed.
- `public/art/portal/bookshelf-{full,1920,1280}.webp`: N-PRT-01 v02, landing wall at 5760x2469 (same framing and door positions).
- `public/art/portal/travel.{mp4,webm}`: reverted to the owner's original cinematic travel video (1920x1080). The Blender corridor (N-TRV-01 v03, 4K) was tried and rejected by the owner as "a poor 3D room"; it stays on the owner's PC.
- `public/art/window/<place>-<time>.webp` and space scenes: N-RM-05 v01, 1536x2304 (same composition as before; the old masks and thumbs still apply).

## 2026-12-14 · Nook Round 2

| Asset | Tool and reference | Request | Licence and full record |
| --- | --- | --- | --- |
| N-TRV-02 | fal ByteDance Video Upscaler and FFmpeg from the original `public/art/portal/travel.mp4` | 01a2711f-9b55-7260-9dd8-e4fd441d8422 | fal terms and [technical record](asset-inbox/nook/N-TRV-02/N-TRV-02_v01.json) |
| N-PRT-03 space | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-space.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |
| N-PRT-03 castle | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-castle.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |
| N-PRT-03 ocean | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-ocean.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |
| N-PRT-03 street | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-street.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |
| N-PRT-03 garden | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-garden.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |
| N-PRT-03 roses | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-roses.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |
| N-PRT-03 moon | NumPy raster layers and procedural motion, FFmpeg encoding from `public/art/portal/win-moon.webp` and the current wall | Local | Quillwalk. [Technical record](asset-inbox/nook/N-PRT-03/N-PRT-03_v01.json) |

## 2026-12-14 · Nook Round 3

| ID | Source | Tool and request | Record |
| --- | --- | --- | --- |
| N-SHF-30 | Current shelf plate and N-SHF-00 v03 | Seedream Lite, NumPy and FFmpeg, request 01a27674-3560-7cd0-a273-42b39d0b77c9 | [Source, full prompt and licence](asset-inbox/nook/N-SHF-30/N-SHF-30_v01.json) |
