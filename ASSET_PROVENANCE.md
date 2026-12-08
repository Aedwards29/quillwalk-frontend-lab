# Asset provenance

| File | Source | Author / owner | Licence | Added | Modifications | AI involved |
|---|---|---|---|---|---|---|
| public/brand/quillwalk-wordmark-*-on-{dark,light}.{png,webp} | Aedwards29/quillwalk @ 5cbe472, `Asset-Manager/client/public/assets/` | Quillwalk (owner) | Owner's brand. Internal use only. | 2026-12-07 | None | Unknown, ask the owner |
| public/brand/quillwalk-icon-{on-dark,on-light}.{png,webp}, quillwalk-icon-{192,512}.png, quillwalk-mark.jpg | as above | Quillwalk (owner) | Owner's brand | 2026-12-07 | None | Unknown |
| Room backdrop (CSS only, `src/design-system/room.css`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-07 | — | No |
| Entrance doors (CSS only, `src/features/entrance/entrance.css`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-07 | — | No |
| Journal book textures (cover, endpapers, pages; drawn at runtime in `src/features/journal/pages.ts`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-08 | — | No |
| public/art/nook-back.webp, front-layer channel of public/art/nook-maps.png | Derived from the owner's refined master (handoff) by `scripts/make-nook-maps.py` (GrabCut cut-out, OpenCV inpaint) | Quillwalk (owner) | Owner's art | 2026-12-08 | Desk and armchairs painted out | No |
| public/art/nook-objects.png | Derived from the photoreal nook master (earlier: the refined master) by `scripts/make-nook-maps.py` (GrabCut outlines of the ladder, book spines, hourglass and quill) | Quillwalk (owner) | Owner's art | 2026-12-08 | Per-object masks so only real object pixels move | No |
| Fonts (Playfair Display, Inter, Literata) | @fontsource npm packages | Respective type designers | OFL-1.1 | 2026-12-07 | Subset by @fontsource | No |

The owner's five environment concept images have not been received yet. Nothing has been substituted for them.

## Concept art from the owner's handoff (added Milestone 3)

Supplied by the owner in `Quillwalk-Claude-Handoff.zip` (`assets/`). AI-generated concept art; the owner supplied it for this prototype. It is reference art, not verified geometry, and its commercial licence still needs confirming before any production use. Re-encoded to WebP (1672 px and 960 px wide) with no other edits.

| Served file | Handoff source | Source SHA-256 |
|---|---|---|
| public/art/entrance-closed(-960).webp | 02-entrance/01-closed.png | 9f424c1ac954c6a82827d0626b62eb1393696ced7612d8759b85b49fdc207314 |
| public/art/entrance-open(-960).webp | 02-entrance/02-open.png | b467a2b554e3be196b6921ef50b2f24b1c5b2c7157521c05e3776e6a53ae4723 |
| public/art/nook-master(-960).webp | 01-default-nook/02-refined-master.png | 6582ca0ebdd29cf33c08ce2cc60217e4c00569f66dce85373f2d8883e2981025 |

The entrance is a concept-art crossfade for the prototype. The art direction asks for separately animated 3D door leaves in production.

## Meshy generations

Owner approval on 2026-12-07 to use Meshy as needed. Each generation is logged below with its task id and the credits it cost.

| Asset | Task id | Credits | Notes |
|---|---|---|---|
| public/models/writing-desk.glb | preview 01a25588-8ca3-7772-bcfa-72dac73b3731; refine 01a2559f-82f5-705c-a002-28c305d504be | 20 + 10 | 661 KB |
| public/models/gramophone.glb | preview 01a25588-98a8-7365-a661-82e86fe8eec7; refine 01a2559f-8f9d-76f2-b8dc-08cd3d446a9b; 4K re-texture 01a255d8-b204-73a1-b569-33455e738ca8 | 20 + 10 + 10 | 1231 KB, 4K re-texture |
| public/models/armillary-sphere.glb | preview 01a25588-a3f6-729a-b5f9-120d2ee2aac4; refine 01a2559f-a08e-70c0-9562-f8313cea595d; 4K re-texture 01a255d8-a576-73b8-9e3a-46de478bb075 | 20 + 10 + 10 | 1087 KB, 4K re-texture |
| public/models/desk-lamp.glb | preview 01a25588-afd5-7311-9d61-bea64a722a5b; refine 01a2559f-acc6-7537-be77-0439c177652e; 4K re-texture 01a255d8-99e0-74e9-aa3d-15549bb1995d | 20 + 10 + 10 | 1006 KB, 4K re-texture |
| public/models/wingback-armchair.glb | preview 01a25588-be25-706e-9702-26cf39036f53; refine 01a2559f-b7f2-70a6-b35a-5ae0883e2648; 4K re-texture 01a255d8-8e9f-76f6-8d79-76d226513b70 | 20 + 10 + 10 | 1158 KB, 4K re-texture |
| public/models/fireplace-surround.glb | preview 01a25588-ca03-7090-b27b-99ad99937eed; refine 01a2559f-c47c-7423-bd5b-995a6f18462a; 4K re-texture 01a255d8-ceea-77dc-8473-d6b58a84c176 | 20 + 10 + 10 | 1083 KB, 4K re-texture |
| public/models/mantel-clock.glb | preview 01a25588-d3b9-7729-892e-212eb1e7cab4; refine 01a2559f-d029-77d6-a719-e3d1673a90ea; 4K re-texture 01a255d8-db3b-70b7-848b-e6782352f674 | 20 + 10 + 10 | 941 KB, 4K re-texture |
| public/models/model-ship.glb | preview 01a25588-e017-754a-b2a9-747c26c53101; refine 01a2559f-ddf9-7682-842a-2e212ef99a54; 4K re-texture 01a255d8-e779-754f-b1b2-b69cb5ed527f | 20 + 10 + 10 | 1445 KB, 4K re-texture |
| public/models/brass-globe.glb | preview 01a25588-ef3d-72c8-bb9b-c4810b6c1f9b; refine 01a2559f-eeff-72a2-9ced-bf59dd07db8a | 20 + 10 | 678 KB |
| public/models/fern-pot.glb | preview 01a25588-fa8c-771b-bf38-0b2eba8c0fd1; refine 01a2559f-fd62-704b-ad38-7970f0f643f9 | 20 + 10 | 1374 KB |
| public/models/hourglass.glb | preview 01a25589-f63d-71d3-859a-bcf91e550c57; refine 01a255a2-b467-721e-8d3a-ed62eb98ee3d | 20 + 10 | 574 KB |
| public/models/inkwell-quill.glb | preview 01a25589-132c-7365-b0a8-84e47a2c0979; refine 01a255a2-c258-7699-825e-0f29a14d18e3; 4K re-texture 01a255d8-beda-763a-80d0-03d2080e5e7d | 20 + 10 + 10 | 988 KB, 4K re-texture |
| public/models/candlestick.glb | preview 01a25589-1edc-71f4-be9e-bbf45849456a; refine 01a255a2-d069-7687-abf3-7349dc908b23; 4K re-texture 01a255d8-f754-7171-aad8-334e765ff829 | 20 + 10 + 10 | 1196 KB, 4K re-texture |
| public/models/library-ladder.glb | preview 01a25589-2b9a-71fb-bffc-f863fa8eb17b; refine 01a255a2-dc78-726d-8cd1-8bf188ebc858 | 20 + 10 | 232 KB |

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
| public/art/nook-master-photoreal*.webp, tile 00 (row 0, column 0) | 01a2572d-6514-7624-9cc1-b3da3f503aa6 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 01 (row 0, column 1) | 01a2572d-6fba-75fa-9353-3b809c59fc6d | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 02 (row 0, column 2) | 01a2572d-7a05-7145-92d3-253117971194 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 10 (row 1, column 0) | 01a2572d-83fc-76df-aa68-40dea493cc84 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 11 (row 1, column 1) | 01a2572d-8feb-7634-9efc-0139960fd74b | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 12 (row 1, column 2) | 01a2572d-9aca-724d-94f2-26685fc58278 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 20 (row 2, column 0) | 01a2572d-a6e7-73f7-9e62-ddd55c33c200 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 21 (row 2, column 1) | 01a2572d-b0db-778f-89bc-a22bb40fd0d2 | 12 | gpt-image-2-5-sunburst |
| public/art/nook-master-photoreal*.webp, tile 22 (row 2, column 2) | 01a2572d-bb94-714e-ba29-bdbdd5afa9be | 12 | gpt-image-2-5-sunburst |
| public/art/room/{shell,front,ladder}.webp | Placeholder plates for the layered room, cut from the photoreal nook master by `scripts/make-room-layers.py` | Quillwalk (owner) | Owner's art | 2026-12-08 | To be replaced by the generated empty-room plate and cut-outs | No |
