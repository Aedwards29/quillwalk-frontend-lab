# Asset inbox

Generated images land here for review before they become part of a room. Nothing in this folder is loaded by the app. Approved images are moved into `public/` by Claude, keyed, sliced, upscaled and encoded, and logged in `ASSET_PROVENANCE.md`.

This repository is public, so everything in this folder can be seen by anyone.

## Files in this folder

| File | What it is |
| --- | --- |
| `GPT_STANDING_PROMPT.md` | The instructions the scheduled image runs follow |
| `QUEUE.md` | Which images to make next, their status and the review notes |
| `PROMPTS.md` | The full prompt pack: every prompt, by section (A nook, B observatory, C Wisteria Hollow, D shared) |
| `references/` | Layout guide, zone maps, the two concepts, the finished nook and its current files |
| `nook/`, `observatory/`, `wisteria/`, `shared/` | Where generated images go |

## Where each image goes and how it is named

```
asset-inbox/<folder>/<ID>/<ID>_v<NN>.png      the image (NN = 01, 02, ...)
asset-inbox/<folder>/<ID>/<ID>_v<NN>.json     what made it
```

`<folder>` and `<ID>` come from `QUEUE.md`. Example: `asset-inbox/wisteria/W-IMG-01/W-IMG-01_v03.png`. Never overwrite or delete an earlier version; always add the next number.

The JSON file:

```json
{
  "id": "W-IMG-01",
  "version": 3,
  "created": "2026-12-11T14:00:00Z",
  "tool": "ChatGPT image generation",
  "model": "the image model's name if shown",
  "size": "1536x1024",
  "prompt": "the full prompt actually sent, with the style line appended",
  "negative": "the negative prompt used",
  "references": ["references/layout-guide-empty-nook-2560.webp", "references/concept-wisteria.webp"],
  "fixes": "what this version changed in answer to the last review note, or empty",
  "self_check": "pass or fail for each acceptance check below, one line each"
}
```

## Acceptance checks

An image is approved only if all the checks for its kind pass.

**All images**
1. Exact size from the queue (1536x1024, 1024x1536 or 1024x1024), PNG.
2. No text, letters, numbers, logos, watermarks, signatures or UI.
3. No people, hands, faces or creatures.
4. Matches its scene's style line in `PROMPTS.md` and its colour palette.
5. Once a scene's layout master (`W-IMG-01`, `O-IMG-01`) is approved, every later image of that scene matches it (materials, light, colours).

**Room layout masters and their edits** (`*-IMG-*`, `*-LYR-*`, `*-MSK-*`)
6. Camera and layout match `references/layout-guide-empty-nook-2560.webp`: seated eye height, straight on, horizon at about 45% from the top, no tilt or fisheye.
7. Each zone sits where `references/zones-current-nook.jpg` puts it: shelves on the left wall in four bays of five shelves, the door left of centre on the back wall, the window centre-right on the back wall at about 1 : 1.8, the hearth on the right wall, the desk centred in front, chair-arm edges in both bottom corners. Edges within about 3% of the width of the guide.
8. Edits change only what the prompt asks; everything else is pixel-for-pixel the same picture.

**Window views** (`*-WIN-*`)
9. Edge-to-edge landscape with no window frame; the four times of one scene share the same composition (horizon, landmarks in the same places).

**Frames and tags** (`*-FRM-*`)
10. Front-on and symmetrical, no perspective, the centre filled with flat pure green `#00FF00` with clean edges, the border 12% to 25% of the width.

**Spines, curtains and other textures** (`*-SPN-*`, `*-CUR-*`, `N-JRN-*`, `N-RD-*`)
11. Flat, front-on, even lighting, fills the frame. Tiling textures repeat with no visible seam when offset by half the width and height.

**Book covers** (`N-CV-*`)
12. Flat front cover filling the frame, no title or lettering, the genre detail from `PROMPTS.md` A8.

**3D reference renders** (`*-3D-*-REF`)
13. One object, isolated on plain light grey, three-quarter view, soft studio light, the whole object in frame with margin, matching the description and real size in `PROMPTS.md` B8 or C8. These feed Meshy image-to-3D.

**Entrances** (`*-ENT-*`)
14. Symmetrical, eye level, the door in the middle third. `-02` and `-03` are edits of the approved `-01`.

## How review works

Claude reviews what is `IN REVIEW`, then for each item either sets `APPROVED`, or sets `REDO` with a note saying exactly what to fix (for example "move the arch 8% left so it matches the guide; the fireplace is too small"). When a scene's layout master is approved, Claude un-pauses that scene's edits and cards.
