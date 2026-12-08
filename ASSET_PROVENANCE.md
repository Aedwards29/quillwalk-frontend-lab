# Asset provenance

| File | Source | Author / owner | Licence | Added | Modifications | AI involved |
|---|---|---|---|---|---|---|
| public/brand/quillwalk-wordmark-*-on-{dark,light}.{png,webp} | Aedwards29/quillwalk @ 5cbe472, `Asset-Manager/client/public/assets/` | Quillwalk (owner) | Owner's brand. Internal use only. | 2026-12-07 | None | Unknown, ask the owner |
| public/brand/quillwalk-icon-{on-dark,on-light}.{png,webp}, quillwalk-icon-{192,512}.png, quillwalk-mark.jpg | as above | Quillwalk (owner) | Owner's brand | 2026-12-07 | None | Unknown |
| Room backdrop (CSS only, `src/design-system/room.css`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-07 | — | No |
| Entrance doors (CSS only, `src/features/entrance/entrance.css`) | Written for this project | Quillwalk Frontend Lab | Proprietary | 2026-12-07 | — | No |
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
| public/models/gramophone.glb | preview 01a25588-98a8-7365-a661-82e86fe8eec7; refine 01a2559f-8f9d-76f2-b8dc-08cd3d446a9b | 20 + 10 | 779 KB |
| public/models/armillary-sphere.glb | preview 01a25588-a3f6-729a-b5f9-120d2ee2aac4; refine 01a2559f-a08e-70c0-9562-f8313cea595d | 20 + 10 | 706 KB |
| public/models/desk-lamp.glb | preview 01a25588-afd5-7311-9d61-bea64a722a5b; refine 01a2559f-acc6-7537-be77-0439c177652e | 20 + 10 | 467 KB |
| public/models/wingback-armchair.glb | preview 01a25588-be25-706e-9702-26cf39036f53; refine 01a2559f-b7f2-70a6-b35a-5ae0883e2648 | 20 + 10 | 874 KB |
| public/models/fireplace-surround.glb | preview 01a25588-ca03-7090-b27b-99ad99937eed; refine 01a2559f-c47c-7423-bd5b-995a6f18462a | 20 + 10 | 525 KB |
| public/models/mantel-clock.glb | preview 01a25588-d3b9-7729-892e-212eb1e7cab4; refine 01a2559f-d029-77d6-a719-e3d1673a90ea | 20 + 10 | 657 KB |
| public/models/model-ship.glb | preview 01a25588-e017-754a-b2a9-747c26c53101; refine 01a2559f-ddf9-7682-842a-2e212ef99a54 | 20 + 10 | 953 KB |
| public/models/brass-globe.glb | preview 01a25588-ef3d-72c8-bb9b-c4810b6c1f9b; refine 01a2559f-eeff-72a2-9ced-bf59dd07db8a | 20 + 10 | 678 KB |
| public/models/fern-pot.glb | preview 01a25588-fa8c-771b-bf38-0b2eba8c0fd1; refine 01a2559f-fd62-704b-ad38-7970f0f643f9 | 20 + 10 | 1374 KB |
| public/models/hourglass.glb | preview 01a25589-f63d-71d3-859a-bcf91e550c57; refine 01a255a2-b467-721e-8d3a-ed62eb98ee3d | 20 + 10 | 574 KB |
| public/models/inkwell-quill.glb | preview 01a25589-132c-7365-b0a8-84e47a2c0979; refine 01a255a2-c258-7699-825e-0f29a14d18e3 | 20 + 10 | 424 KB |
| public/models/candlestick.glb | preview 01a25589-1edc-71f4-be9e-bbf45849456a; refine 01a255a2-d069-7687-abf3-7349dc908b23 | 20 + 10 | 476 KB |
| public/models/library-ladder.glb | preview 01a25589-2b9a-71fb-bffc-f863fa8eb17b; refine 01a255a2-dc78-726d-8cd1-8bf188ebc858 | 20 + 10 | 232 KB |

All 14 props were generated on 2026-12-08 from original text prompts (no reference images, and nothing from Kage, Complete Shelf, myroom, Sketchbook, Bruno Simon or Stripe) with Meshy text-to-3D: a preview (20 credits) then a refine with 2K PBR textures (10 credits). The failed first hourglass submission (queue full) cost nothing. Total: 420 credits.

Post-processing with `@gltf-transform/cli` 4.5.1 `optimize`: weld, simplify (ratio 0.03; 0.006 for the fern and the ship), textures resized to 1024 px and re-encoded as WebP, meshopt compression. The raw Meshy GLBs (17 to 250 MB) are not committed. Licence: Meshy's terms for the owner's account and plan; confirm commercial terms before production. Prompts and texture prompts are in `docs/research/MESHY_PROMPTS.md`.
