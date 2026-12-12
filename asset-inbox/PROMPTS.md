# Quillwalk asset prompt pack

> **In this repository:** the reference images named below as `scene-packs/...` are in `asset-inbox/references/` (concepts as `concept-observatory.webp` and `concept-wisteria.webp`). The scheduled image runs follow `asset-inbox/GPT_STANDING_PROMPT.md` and `asset-inbox/QUEUE.md`; this file is the prompt source they quote. Spine IDs: B7 variant n = `O-SPN-0n`, C7 variant n = `W-SPN-0n`. 3D product renders for Meshy image-to-3D: `<3D ID>-REF` (for example `W-3D-04-REF`).


Version 1, 10 December 2026. Covers every asset still needed for:

- **Part A: the Timeless Reading Nook** (the current room in quillwalk-frontend-lab), and
- **Part B: The Celestial Observatory** and **Part C: Wisteria Hollow**, the two new scenes, each built to the same layout and parity as the nook, with their own menus.

Upload this file to ChatGPT together with the reference images listed in section 0.3. ChatGPT can then run each prompt, or hand it to Meshy, fal.ai or Blender. Every item has an ID (for example `O-3D-04`). Keep that ID in the file name you save and in the provenance log, so I can match each file to its slot.

---

## 0. Read this first

### 0.1 What you make, and what I do after

You make the **raw source files** at the sizes below. I take them from there:

| You deliver | I do after |
| --- | --- |
| PNG plates and layers at full size | WebP encoding, the 2560 and 960 versions, depth maps (Depth Anything V2), zone measurement (`make-room-scene.py`) |
| Frame art on a green key colour | Keying to alpha, 9-slice measurement, `frames.json` |
| GLB from Meshy, cleaned in Blender | meshopt and WebP compression, triangle checks, pivots checked in the room |
| MP4 or MOV video | Loop check, WebM (VP9) plus MP4 (H.264) encodes, poster frames |
| WAV audio | Loudness levelling, OGG and M4A encodes, loop points |
| The provenance log (0.6) | Rows in `ASSET_PROVENANCE.md` |

So you do not need to resize, compress or slice anything. Bigger and cleaner is better.

### 0.2 Tools and what each is for

| Job | First choice | Fallback |
| --- | --- | --- |
| Room plates, edits, removals, frames, textures, covers | ChatGPT image generation (edit mode with reference images) | Meshy image-to-image (GPT Image 2.5 model kept layouts best last time) |
| Widening to 21:9 (outpainting) | fal.ai outpaint / expand model (for example a Flux Fill or Bria Expand endpoint) | ChatGPT edit on a widened canvas |
| Upscaling to 5120 px | fal.ai upscaler (for example Clarity Upscaler or SUPIR), creativity low | Meshy tiles (as in 0.5) |
| 3D props | Meshy image-to-3D from a ChatGPT product render (most consistent), or Meshy text-to-3D | |
| 3D cleanup | Blender (recipe in 0.4) | |
| Video loops | fal.ai image-to-video (Kling, Veo, Luma Ray or Hailuo), start frame = end frame for a seamless loop | Stock clips from Pexels or Pixabay; Blender for particle overlays |
| Sound effects and ambience | fal.ai sound-effects model (for example ElevenLabs Sound Effects or Stable Audio) | Freesound CC0, Pixabay |
| Music | A music model whose licence allows commercial use on your plan | Licensed library tracks |

Check each tool's licence on your plan allows commercial use, and note it in the log. Meshy's licence for your plan is still unconfirmed for production.

### 0.3 Reference images (attach these when a prompt says so)

All in project files, folder `scene-packs/`:

- `layout-guide-empty-nook-2560.webp`: the nook with nothing loose in it. **This is the layout every scene must match**: camera, horizon, where the shelves, door, window, hearth and desk sit.
- `zones-current-nook.jpg`: the same with the interaction zones outlined.
- `style-ref-nook-1920.webp`: the finished nook, for the nook's own style.
- `zones-observatory-reference.jpg` and `zones-forest-reference.jpg`: your two concepts, marked with keep, move and remove.
- `concept-observatory.png` and `concept-wisteria.png`: your original two concepts.
- `nook-current/`: the nook's current entrance, window, fire, curtain, spine and frame files, and its empty room shell at 5120 px.
- `QUILLWALK_REFERENCES.zip`: all of the above in one file, to upload to ChatGPT with this pack.

### 0.4 Global rules

**Every room image**

- Camera: seated eye height (about 1.15 m), looking straight at the back wall, horizon at 45% of the height from the top, no tilt, no fisheye, about a 35 mm lens.
- Same layout as the guide: bookshelves on the left wall (four bays receding in perspective, five shelves each), a door on the back wall left of centre, the window on the back wall centre-right (tall, arched, about 1 : 1.8), the hearth on the right wall, the desk centred in the foreground seen from just behind, and the edges of the chair arms in both bottom corners.
- No text, no people, no logos.

**Global negative prompt** (use with every image and video prompt; the part-specific negatives add to it):

```
text, letters, words, numbers, captions, logo, watermark, signature, UI, frame border, people, person, hands, characters, faces, animals in the foreground, duplicated objects, extra doors, extra windows, warped perspective, tilted camera, fisheye, lens distortion, blurry, low resolution, jpeg artifacts, noise, oversaturated, plastic look, cartoon, anime, cel shading, chromatic aberration
```

**Green key**: wherever a prompt says "green key", fill that area with flat pure green `#00FF00` and nothing else. I key it out to transparency. (If ChatGPT offers a transparent PNG, that is fine too.)

**Blender recipe for every GLB** (after Meshy):

1. Import the GLB. Apply all transforms (Ctrl+A, All Transforms).
2. Scale to real size in metres (the sizes are in each item). Y is up; the front of the object faces −Y in Blender (which becomes the camera side in glTF).
3. Origin at the bottom centre of the object (Object > Set Origin > Origin to 3D Cursor, cursor at the base).
4. Keep it under the triangle budget given (Decimate, Collapse, check the silhouette). Default budget 15,000.
5. Name the parts exactly as the item says (for example `rings`), because the code looks them up by name.
6. One material per distinct surface; base colour, metallic-roughness and normal maps at 2048 px. Emissive parts get an emissive map.
7. Export glTF Binary (.glb), +Y up, no Draco, no cameras or lights.

**Video rules**

- Locked-off camera: no pans, no zooms, no shake.
- Seamless loop: set the end frame to the same image as the start frame where the tool allows. Otherwise make 12 s and I crossfade the loop.
- 24 or 30 fps, at least 1080 px on the short side, 8 to 12 s, no audio track needed.
- Overlays (rain, snow, mist, meteors, fireflies) are made on **pure black**; I blend them with "screen" in the browser.

**Audio rules**: WAV, 48 kHz, 24-bit. Loops 30 to 60 s and seamless. One-shots trimmed tight with a short tail. No music in effects, no voices.

### 0.5 Sizes the code expects

| Asset | Deliver | Notes |
| --- | --- | --- |
| Room plate (full room) | 5120 × 2160 PNG (21:9) | Start at 1536 × 1024, outpaint to 21:9, upscale. If upscaling drifts, re-render in a 3 × 3 tile grid with 10% overlap and I blend it |
| Empty room shell | 5120 × 2160 PNG | Same image as the plate with only the loose objects removed |
| Layers (desk, chair edges, foreground decor, ladder) | 5120 × 2160 PNG, transparent except the object | Full canvas, so alignment is automatic |
| Window view stills | 1080 × 1920 PNG (9:16) | The glass area in the room is about 1 : 1.8 |
| Window loops | 1080 × 1920 video, 10 s | 4 times of day + 3 overlays per scene |
| Hearth loop | 1080 × 1080 video, flames on black | Fire colour is changed in code, so deliver natural colour only |
| Curtain or shutter texture | 1024 × 1024 PNG, seamless tile | |
| Book spine | 512 × 2048 PNG, 8 per scene | No text; titles are drawn by the code |
| Menu frame | About 1024 × 1024 PNG (window frame 1024 × 1280), centre in green key | Border 12% to 25% of the width |
| Hover tag | 768 × 192 PNG, centre in green key | |
| Entrance stills | 3840 × 2160 PNG × 3 | Door in the middle third, so phone crops work |
| Scene picker card | 1600 × 1000 PNG | |
| Desk props | GLB, under 15k triangles | Height set in code, but model at real size |

### 0.6 Folder layout and pack manifest slots

Each scene is a theme pack: data plus CSS, no new feature code (see `src/themes/types.ts`). New packs live in their own folders; the nook moves into the same shape later.

```
public/packs/<pack-id>/
  art/room-plate.png        -> manifest assets.plates (full room, reference only)
  art/room-shell.png        -> assets.plates.shell
  art/layer-front.png       -> assets.plates.front   (foreground decor)
  art/layer-climb.png       -> assets.plates.ladder  (ladder or its equivalent)
  art/layer-desk.png        -> desk cut-out
  art/layer-chair-left.png, layer-chair-right.png -> chair edges
  art/window/<time>.png     -> window stills (fallback when video is off)
  art/curtain.png           -> curtain or shutter texture
  art/spines/spine-01..08.png
  art/frames/<kind>.png     -> frames: bookcase, desk, mantel, window, gramophone, hover-tag
  art/entrance/closed.png, open.png, hall.png
  art/card.png              -> scene picker card
  video/window-<time>.mp4   -> morning, afternoon, sunset, night
  video/overlay-<name>.mp4  -> weather overlays
  video/hearth.mp4
  models/lamp.glb, inkwell.glb, teacup.glb, hourglass.glb, books.glb, armillary.glb  (the 6 desk slots)
  models/sound.glb, climb.glb, hearth-insert.glb
  audio/<name>.wav
```

Pack ids: `timeless-nook`, `celestial-observatory`, `wisteria-hollow`. The desk slots keep the nook's keys (lamp, inkwell, teacup, hourglass, books, armillary) even when the object is themed, so the click behaviours carry over: the lamp switches the lights, the hourglass turns over, the armillary's `rings` spin, the books open the journal.

The window menu keeps the same four times and five weathers in code (`morning`, `afternoon`, `sunset`, `night`; `clear`, `cloudy`, `rain`, `snow`, `storm`). Each pack relabels them and maps them to its own clips. Cloudy and storm are made in code from grading plus the overlays.

### 0.7 Provenance log (fill one row per file)

```
file name | item ID | tool and model | prompt used (or "as pack") | seed if shown | date | plan / licence | credits or cost
```

Paste the log back with the files. Without it an asset can't ship.

### 0.8 How to hand files back

Put everything in one zip per part (`partA-nook.zip`, `partB-observatory.zip`, `partC-wisteria.zip`), named by item ID (for example `O-IMG-01_room-plate.png`), and upload it in the thread. I check each against this spec, wire it into the pack, and send screenshots at 3954 × 1281 and on phone portrait.

### 0.9 Suggested order

1. Part A section A1 and A2 (window and fire loops): the nook's biggest visible gap.
2. Part C (Wisteria Hollow) image items, then its 3D, then video and audio.
3. Part B (Observatory) the same way.
4. The rest of Part A (entrance upgrade, journal, covers, music) at any time.

---

# Part A: The Timeless Reading Nook (current room)

The nook's plates, layers, frames, spines and 3D desk props are done. What the current build still lacks: the window and the fire are still photos (the code wants video), the entrance stills are low resolution (1672 px), all sound is synthesised, and the journal, reader and story books have no art of their own. Reference copies of the current files are in project files `scene-packs/nook-current/`.

**Nook style line** (append to every Part A image prompt):

```
photoreal painterly interior style matching the reference, warm 2700K lamplight, walnut panelling, deep green velvet, aged brass, soft golden haze, rich but natural colour, cinematic, quiet and cosy
```

**Nook negative** (add to the global negative): `modern furniture, cold blue light, neon, sci-fi, clutter`

## A1. Window views and loops

Seen through the arched window behind the desk. Code slot: `video/window-<time>.mp4`, plus a still of each for when motion is off. The view is the same place at four times: a misty river valley with a distant castle on a hill, forested slopes, the river curving towards the viewer.

**Step 1, stills (ChatGPT image, 1024 × 1536, then upscale to 1080 × 1920 or more).** Attach `nook-current/window-view.webp` as the reference for the place.

| ID | Time (code key) | Prompt |
| --- | --- | --- |
| N-WIN-01 | morning | `Portrait landscape painting-photo, the same river valley as the reference: a wide calm river curving towards the viewer between forested hills, a small stone castle on a far hilltop, seen from a first-floor window. Early morning: pale gold sun low on the left, soft mist lying on the water, dew-fresh greens, pale blue sky with thin clouds. No window frame visible, edge to edge landscape. Photoreal, gentle, painterly light.` |
| N-WIN-02 | afternoon | Same prompt, but: `Mid-afternoon: clear bright light from above, deep green hills, blue sky with high white cumulus, sparkles on the river, no mist.` |
| N-WIN-03 | sunset | Same prompt, but: `Golden hour sunset (the default view): low warm sun behind the castle, amber and rose sky, long shadows, river glowing orange, light haze in the valley.` |
| N-WIN-04 | night | Same prompt, but: `Night: full moon high on the right, moonlight path on the river, deep blue sky full of stars, a few warm windows lit in the castle, hills in silhouette, faint mist.` |

Same scene composition in all four: the castle, river and horizon must sit in the same places, so the code can crossfade between them. Tip: make N-WIN-03 first, then make the other three as edits of it ("same image, change the time of day to ...").

**Step 2, loops (fal.ai image-to-video, start and end frame = the still, 10 s, 1080 × 1920, locked camera).**

| ID | Input | Motion prompt |
| --- | --- | --- |
| N-VID-01 | N-WIN-01 | `Locked-off static camera. Mist drifts slowly across the river, gentle ripples on the water, leaves stir very slightly, a couple of birds glide far away. Calm, slow, seamless loop.` |
| N-VID-02 | N-WIN-02 | `Locked-off static camera. Clouds drift slowly left to right, light shimmer on the river, treetops sway gently. Slow, seamless loop.` |
| N-VID-03 | N-WIN-03 | `Locked-off static camera. Warm haze drifts in the valley, sunlight glitters on the river, a few birds cross the sky in the distance, clouds glow and move slowly. Seamless loop.` |
| N-VID-04 | N-WIN-04 | `Locked-off static camera. Stars twinkle faintly, moonlight ripples on the river, mist creeps along the water, one or two castle windows flicker softly. Very slow, seamless loop.` |

Video negative: `camera movement, zoom, pan, cuts, fast motion, people, boats, text, morphing landscape, flicker of whole frame`

## A2. Weather overlays (shared by all three scenes)

Made once on pure black and reused by every scene (the code blends them over the window). Code slot: `video/overlay-<name>.mp4`, 1080 × 1920, 10 s loop.

| ID | Name | Tool | Prompt |
| --- | --- | --- | --- |
| S-OVL-01 | rain-glass | fal.ai text-to-video, or a Pexels "rain on window black background" clip | `Macro view of rain on a vertical glass pane against a pure black background. Water droplets bead, merge and run down the glass in thin trails, a few fresh drops land. Only the water is visible, lit softly from the front, everything else pure black. Static camera, seamless loop.` |
| S-OVL-02 | snow | Blender (recipe below) or fal.ai | `Soft snowflakes falling slowly at three depths against a pure black background, large blurred flakes near, small sharp flakes far, gentle sideways drift. Static camera, seamless loop.` |
| S-OVL-03 | mist | fal.ai | `Thin white mist and low cloud drifting slowly from left to right against a pure black background, wispy, soft edges, varying density. Static camera, seamless loop.` |
| S-OVL-04 | heavy-rain | fal.ai or stock | `Heavy rain streaks falling diagonally at two depths against a pure black background, thin white lines, occasional splash mist at the bottom. Static camera, seamless loop.` |

Blender snow recipe: plane emitter above the camera, 3 particle systems (near, mid, far) with icosphere flakes, white emission material, gravity 0.05, a little turbulence force; render 300 frames at 30 fps on black with motion blur; make the loop by rendering 360 frames and using frames 31 to 330 with a 30-frame crossfade.

## A3. Fire loop

Code slot: `video/hearth.mp4`. Replaces the still `fire.webp` in the stone firebox. The code changes the flame colour (natural, blue, green, violet), so make natural only.

| ID | Tool | Prompt |
| --- | --- | --- |
| N-FIRE-01 | fal.ai text-to-video (or a stock fireplace clip shot on black) | `A cosy log fire, front view, logs on an iron grate, natural orange and yellow flames rising and licking upwards, glowing embers underneath, a few sparks. Pure black background all around and behind the flames, nothing else in frame, no fireplace stonework. Static camera, 1:1, 10 seconds, seamless loop, realistic.` |

Video negative: `fireplace surround, bricks, room, smoke cloud, camera movement, text`. Square 1080 × 1080; flames centred with the logs in the bottom quarter.

## A4. Entrance stills at 4K

The entrance plays as one continuous move: the hall, the doors open, you walk to the desk and sit. The current stills are 1672 px; remake them at 3840 × 2160 (start at 1536 × 1024 and upscale). Attach the matching file from `nook-current/` and the style reference to each.

| ID | File | Prompt |
| --- | --- | --- |
| N-ENT-01 | entrance/closed.png | `Recreate the reference exactly at higher detail: a walnut-panelled hall wall, front view, centred carved arch with pilasters and an acanthus crest, a pair of tall closed walnut doors in the arch with brass handles, two brass double sconces lit warm either side, polished wooden floor, a green and gold patterned runner leading to the doors. Symmetrical, eye-level, straight on.` |
| N-ENT-02 | entrance/open.png | `Same image, the two doors now swung open inward, warm golden lamplight and firelight spilling out across the floor from the room beyond, the room beyond softly out of focus.` |
| N-ENT-03 | entrance/hall.png | `Same image, doors gone, and the inside of the arch opening filled with flat pure green #00FF00 (green key), clean edge along the arch.` |

## A5. Sounds

Code: the audio channels are ambience, weather, fire, pages, interface and music (`src/features/audio/audioController.ts`). Today they are synthesised; these replace them. Tool: a fal.ai sound-effects model, or Freesound CC0. Loops 30 to 60 s, seamless.

| ID | Channel | Name | Prompt |
| --- | --- | --- | --- |
| N-SFX-01 | ambience | room-tone | `Quiet old library room tone, very soft ticking of a mantel clock in the distance, faint creak of old wood, no voices, seamless 60 second loop` |
| N-SFX-02 | fire | fire-crackle | `Close cosy log fire crackling and popping gently, soft hiss, no music, seamless 45 second loop` |
| N-SFX-03 | weather | rain-glass | `Steady rain on a large old window pane heard from inside a quiet room, soft patter and trickles, no thunder, seamless 60 second loop` |
| N-SFX-04 | weather | storm | `Heavy rain and gusting wind against old windows from inside, distant low rumbles of thunder, seamless 60 second loop` |
| N-SFX-05 | weather | wind-snow | `Soft winter wind outside an old house, muffled, occasional gentle gust, seamless 60 second loop` |
| N-SFX-06 | pages | page-turn ×3 | `Single page of an old heavy book turned slowly, paper rustle, close, dry room` (3 variations) |
| N-SFX-07 | pages | book-pull ×2 | `Leather-bound book slid out from a tight wooden bookshelf, soft scrape and thump` (2 variations) |
| N-SFX-08 | pages | book-open | `Heavy old book cover opened on a wooden desk, leather creak, soft thump` |
| N-SFX-09 | interface | curtain | `Heavy velvet curtains drawn along a brass rod, rings sliding, 2 seconds` |
| N-SFX-10 | interface | lamp-switch | `Old brass lamp switch, small mechanical click` |
| N-SFX-11 | interface | hourglass | `Glass hourglass lifted and set down on a wooden desk, soft knock and trickle of sand` |
| N-SFX-12 | interface | ui-click | `Very soft wooden tap, short, warm, for a button` |
| N-SFX-13 | music | gramophone-start | `Gramophone needle dropped on a vinyl record, crackle, 3 seconds` |
| N-SFX-14 | music | vinyl-crackle | `Gentle vinyl record surface crackle, no music, seamless 30 second loop` |

## A6. Gramophone music

Three instrumental tracks, 2 to 3 minutes each, loopable ending. Only from a music tool or library whose licence allows commercial use on your plan.

| ID | Name | Prompt |
| --- | --- | --- |
| N-MUS-01 | hearthside | `Slow solo piano, warm and reflective, 1920s parlour feel, sparse, soft dynamics, 65 bpm, instrumental, for quiet reading` |
| N-MUS-02 | rainy-study | `Chamber trio of cello, violin and piano, gentle and melancholy, slow waltz, instrumental, for reading on a rainy afternoon` |
| N-MUS-03 | old-record | `Lo-fi 1930s jazz ballad as if from an old gramophone, muted trumpet and brushed drums, slow, instrumental, warm and nostalgic` |

## A7. Desk journal

The journal on the desk holds saved games, playthroughs and, later, achievements. Code uses the-book-of-qbject's page code; none of its art may be used, so these replace it.

| ID | File | Size | Prompt |
| --- | --- | --- | --- |
| N-JRN-01 | journal/cover.png | 2048 × 2048 | `Flat front-on texture of a worn dark green leather journal cover, blind-tooled border, small gilt quill emblem in the centre, scuffed corners, soft even lighting, no perspective, fills the frame. No text.` |
| N-JRN-02 | journal/paper.png | 2048 × 2048, seamless | `Seamless tileable texture of cream laid writing paper, faint chain lines, very subtle foxing, even flat lighting, no text, no shadows.` |
| N-JRN-03 | journal/endpaper.png | 1024 × 1024, seamless | `Seamless tileable marbled endpaper pattern in deep green, ochre and cream, Victorian bookbinding style, flat, no text.` |
| N-JRN-04 | journal/ribbon.png | 256 × 2048 | `Flat front-on texture of a dark red silk ribbon bookmark with a forked end, on green key background.` |

## A8. Reader and story books

Story text is HTML; these are only the surfaces around it.

| ID | File | Size | Prompt |
| --- | --- | --- | --- |
| N-RD-01 | reader/page.png | 2048 × 2048, seamless | `Seamless tileable texture of warm ivory book paper, very fine fibres, faint uneven tone, flat lighting, no text, no stains near the centre.` |
| N-RD-02 | reader/gutter.png | 512 × 2048 | `Soft shadow of the gutter where two pages of an open book meet, vertical, transparent-ready on white, subtle.` |
| N-CV-01 to 06 | covers/<genre>.png | 1024 × 1536 | One cover per genre: gothic, science-fiction, fantasy, mystery, romance, adventure. Prompt pattern: `Front cover of a cloth-bound antique book, flat and front-on, filling the frame, [GENRE DETAIL], gilt-stamped border, subtle wear, no title, no letters.` |

Genre details for the covers:

- gothic: `deep oxblood cloth, gilt bat-wing and candle ornament, cathedral arch border`
- science-fiction: `midnight blue cloth, silver orbit rings and stars, art deco rocket ornament`
- fantasy: `forest green cloth, gilt dragon coiled around a sword, Celtic knot border`
- mystery: `charcoal grey cloth, gilt magnifying glass over a key, fog swirl border`
- romance: `dusty rose cloth, gilt roses and ribbon, delicate floral border`
- adventure: `tan cloth, gilt compass rose over a sailing ship, rope border`

## A9. Scene picker card

| ID | File | Size | Prompt |
| --- | --- | --- | --- |
| N-CARD-01 | card.png | 1600 × 1000 | Crop or redraw from the finished nook: `The Timeless Reading Nook seen from the doorway: lamplit walnut study, bookshelves, green velvet curtains at an arched window at golden hour, fire glowing. Cinematic, inviting.` |

## A10. Optional nook extras

| ID | File | Notes |
| --- | --- | --- |
| N-IMG-01 | room-shell-lamps-off.png, 5120 × 2160 | Edit of the current room shell (`scene-packs/nook-current/room-shell-5120.png`): `Same image, all lamps and sconces switched off, the room lit only by cool moonlight from the window and a dim fire glow, nothing else changed.` Lets the lamp dimmer crossfade to a real dark room. |
| N-SPN-09 to 16 | spines/spine-09..16.png, 512 × 2048 | Eight more spines for variety, same prompt as the observatory and forest spines below with: `aged calf leather in oxblood, bottle green, navy and tan, raised bands, gilt tooling`. |

---

# Part B: The Celestial Observatory (pack id `celestial-observatory`)

A library aboard an orbital observatory: curved chrome shelves, a domed viewport onto a nebula and a planet below, a plasma "star hearth" in place of a fireplace, holographic touches, warm reading light so it stays cosy. Built to the nook's layout so every click zone, menu and phone or ultrawide behaviour carries over.

**Observatory style line** (append to every Part B image prompt):

```
photoreal cosy sci-fi observatory library, polished chrome and dark graphite, violet and cyan accent light, warm amber reading lamps, crystals and glass, deep-space purples and blues, soft bloom, clean reflections, cinematic, calm and inviting rather than cold
```

**Observatory negative** (add to the global negative): `wood panelling, medieval, fire, candles, weapons, spaceship cockpit controls, screens with text, harsh red alarm light, clutter`

**Window menu labels** (code key → label → clip): morning → Sunrise over the limb → O-VID-01 · afternoon → Dayside → O-VID-02 · sunset → Terminator → O-VID-03 · night → Nightside → O-VID-04. Weather: clear → Clear · cloudy → Nebula drift (S-OVL-03 mist, tinted violet in code) · rain → Meteor shower (O-OVL-01) · snow → Stardust (O-OVL-02) · storm → Solar storm (O-OVL-03 plus flicker).

**Hover labels**: The archive shelves · Your console · The star hearth · The viewport · The orrery · Close the shutters / Open the shutters.

## B1. Layout master

| ID | Tool | Attach | Size |
| --- | --- | --- | --- |
| O-IMG-01 | ChatGPT image (edit with references) | 1: `layout-guide-empty-nook-2560.webp`, 2: `zones-current-nook.jpg`, 3: your space library concept, 4: `zones-observatory-reference.jpg` | 1536 × 1024 |

Prompt:

```
Paint a new room using image 1 and 2 ONLY for the camera, perspective and the position and size of every element, and image 3 for the style, materials, colours and mood. The room is a cosy library inside an orbital space observatory, seen from a reading chair at seated eye height.
- Left wall, exactly where the bookshelves are in image 1: floor-to-ceiling curved chrome and graphite bookshelves in four bays receding in perspective, five shelves per bay, full of leather books, with amethyst crystal clusters, small brass orreries and trailing pothos plants on a few shelves, cyan light strips under each shelf.
- Back wall, where the door is in image 1: a tall rounded airlock door, closed, chrome with a soft cyan seam light.
- Back wall, where the window is in image 1, same position and size: one tall arched viewport with slim chrome mullions, looking out on a violet nebula, a spiral galaxy and the curve of a blue planet below. Solid graphite wall either side of it.
- Right wall, where the fireplace is in image 1: the star hearth, a waist-high chrome console with a tall glass column in the middle holding a softly glowing violet and white plasma core, and a wide chrome shelf above it like a mantelpiece with a few crystals and a small brass orrery.
- Next to the hearth, where the gramophone stands in image 1: a small chrome pedestal console with a holographic orrery of rings above it.
- Centre foreground, where the desk is in image 1: a sweeping chrome and graphite console desk seen from just behind, its top clear and empty, a soft cyan edge light.
- Ceiling: two halo ring lights glowing warm white.
- Floor: dark polished stone with a circular violet star-chart rug.
- Bottom left and bottom right corners: just the edges of the reader's chair arms, chrome with violet upholstery.
- Left foreground edge: a glass cylinder holding a glowing violet bonsai tree on moss and rocks.
Keep everything in the same place and scale as image 1. No people, no chair in front of the desk, no text.
```

Append the observatory style line. Generate 3 or 4, pick the one closest to the layout, then fix single areas with follow-up edits ("move the viewport so its edges match image 1").

## B2. Widen and upscale

| ID | Step | Tool | Prompt or setting |
| --- | --- | --- | --- |
| O-IMG-02a | Widen to 21:9 | fal.ai outpaint, or ChatGPT edit on a widened canvas | Extend left and right equally to 2.37 : 1. `Continue the room naturally: more curved bookshelf on the left, more graphite wall and a second small crystal shelf on the right. Keep the centre untouched.` |
| O-IMG-02b | Upscale to 5120 × 2160 | fal.ai upscaler, creativity or denoise low (about 0.2 to 0.3) | Prompt: the observatory style line. Save as `art/room-plate.png` |

## B3. Empty shell and layers

All edits of O-IMG-02b at full size, so they line up. If the tool can't edit 5120 px, edit a 1536 crop of each area and I'll paste it back.

| ID | File | Prompt |
| --- | --- | --- |
| O-IMG-03 | art/room-shell.png | `Same image, change nothing else: remove every book from the shelves (leave the empty shelves and their light strips), remove the crystals and orreries on the shelves, remove the bonsai cylinder, remove the holographic orrery and its pedestal, empty the hearth shelf, leave the desk top clear, make the viewport glass flat pure green #00FF00, and make the inside of the hearth's glass column dark and empty.` |
| O-LYR-01 | art/layer-desk.png | `Same image, keep only the desk, everything else flat pure green #00FF00.` |
| O-LYR-02 | art/layer-chair-left.png | `Same image, keep only the chair arm in the bottom left corner, everything else flat pure green.` |
| O-LYR-03 | art/layer-chair-right.png | `Same image, keep only the chair arm in the bottom right corner, everything else flat pure green.` |
| O-LYR-04 | art/layer-front.png | `Same image, keep only the bonsai glass cylinder on the left edge, everything else flat pure green.` |
| O-MSK-01 | art/glow-mask.png | `Same image as a black and white mask: every light source and glowing thing (ring lights, shelf light strips, crystals, desk edge light, hearth plasma) pure white with soft falloff, everything else pure black.` Used for lamp dimming and the crystal pulse. |

## B4. Viewport views and loops

Stills first (ChatGPT image 1024 × 1536, upscale to 1080 × 1920+), same framing in all four: the planet's curved horizon across the lower third, a nebula in the upper half, one small ring-shaped space station on the right.

| ID | Key | Still prompt |
| --- | --- | --- |
| O-WIN-01 | morning | `Portrait view from orbit: the curve of a blue ocean planet across the lower third, the sun just rising over its limb as a brilliant white-gold starburst on the left, thin bright atmosphere line, violet nebula above, a small ring space station on the right. Photoreal, NASA-style clarity.` |
| O-WIN-02 | afternoon | Same, but: `planet's day side fully lit with white clouds swirling over blue ocean and tan continents, the sun out of frame, nebula softer, deep blue-black space.` |
| O-WIN-03 | sunset | Same, but: `the terminator line crossing the planet, half day and half night, orange and pink band of twilight along the boundary, nebula glowing magenta.` |
| O-WIN-04 | night | Same, but: `planet's night side with golden city lights and faint green aurora at the pole, the Milky Way and violet nebula bright above, many stars.` |

Loops (fal.ai image-to-video, start = end frame, 10 s, 1080 × 1920, locked camera):

| ID | Input | Motion prompt |
| --- | --- | --- |
| O-VID-01 | O-WIN-01 | `Locked-off static camera. The sunburst glows and flares gently, clouds on the planet drift very slowly, the space station rotates slowly, stars twinkle faintly. Seamless loop.` |
| O-VID-02 | O-WIN-02 | `Locked-off static camera. Cloud systems on the planet drift slowly, the station rotates slowly, nebula shimmers subtly. Seamless loop.` |
| O-VID-03 | O-WIN-03 | `Locked-off static camera. Twilight band glows and shifts gently, nebula colours breathe slowly, station rotates. Seamless loop.` |
| O-VID-04 | O-WIN-04 | `Locked-off static camera. City lights twinkle, aurora ripples softly at the pole, stars twinkle, station rotates slowly. Seamless loop.` |

Video negative: `camera movement, zoom, explosions, spaceships flying close, lens flare sweeps, text, morphing planet`. Space backgrounds from public-domain NASA imagery are also fine as a base; note the image ID in the log (ESA images are CC BY 4.0 and need credit).

Observatory-only overlays (on pure black, 1080 × 1920, 10 s loop):

| ID | Name | Prompt |
| --- | --- | --- |
| O-OVL-01 | meteors | `A gentle meteor shower against pure black: thin bright streaks with short glowing tails crossing diagonally top-right to bottom-left at random intervals, a few at a time, white and pale gold. Static camera, seamless loop.` |
| O-OVL-02 | stardust | `Tiny glowing motes of stardust drifting slowly downward and sideways at three depths against pure black, soft violet and white sparkles. Static camera, seamless loop.` (Blender snow recipe with smaller, glowing particles works too.) |
| O-OVL-03 | solar-storm | `Curtains of green and violet aurora rippling and folding slowly against pure black, bright edges, soft glow. Static camera, seamless loop.` |

## B5. Star hearth loop

Code slot: `video/hearth.mp4`, played inside the glass column. The colour option tints it in code. If the video doesn't satisfy, I can make it as a shader instead, so this one is optional.

| ID | Prompt |
| --- | --- |
| O-FIRE-01 | `A contained ball of plasma inside a tall vertical column, swirling violet and white energy, slow tendrils of light curling upward, a bright white core that pulses gently, tiny sparks rising. Pure black background, nothing else in frame. Static camera, 9:16, 10 seconds, seamless loop.` |

## B6. Shutters (in place of curtains)

The shutters slide closed across the viewport in segments, like an iris. Code builds the panels; it needs their surface.

| ID | File | Size | Prompt |
| --- | --- | --- | --- |
| O-CUR-01 | art/curtain.png | 1024 × 2048 | `Flat front-on texture of one tall sci-fi shutter panel, brushed graphite metal with fine horizontal grooves, a thin chrome rim, a slim cyan light strip along one long edge, subtle wear, even lighting, no perspective, fills the frame.` |
| O-CUR-02 | art/curtain-normal.png | 1024 × 2048 | Ask ChatGPT for a normal map of O-CUR-01, or I'll derive one. |

## B7. Book spines

Eight, 512 × 2048 each, `art/spines/spine-01..08.png`.

```
Flat front-on texture of a single book spine filling the whole frame, vertical, no perspective, even lighting, no text: [VARIANT]
```

Variants: 1 `deep violet leather, silver bands, small star emblem` · 2 `midnight blue leather, gilt constellation lines` · 3 `graphite cloth, thin cyan foil stripe` · 4 `black leather, silver orbit-ring tooling` · 5 `plum leather, gilt raised bands` · 6 `teal cloth, silver planet emblem` · 7 `smoky grey leather, violet foil bands` · 8 `deep navy leather, gilt comet emblem`.

## B8. 3D props (Meshy)

For each: either use the prompt directly in Meshy text-to-3D (art style realistic, PBR on, refine with 2K textures), or first render it in ChatGPT with the suffix `isolated product photo on a plain light grey background, three-quarter view, soft studio light` and run Meshy image-to-3D on that. Then the Blender recipe (0.4).

| ID | File (slot) | Real size | Parts to name | Prompt |
| --- | --- | --- | --- | --- |
| O-3D-01 | models/lamp.glb (lamp) | 30 cm tall | `shade` (emissive) | `Elegant sci-fi desk lamp: a frosted glass orb glowing warm amber on a slim curved chrome arm and round graphite base, cyan ring light at the base` |
| O-3D-02 | models/inkwell.glb (inkwell) | 15 cm | `tip` (emissive) | `Light stylus standing in a small round chrome charging dock, the stylus slim and silver with a glowing cyan tip, dock with a soft cyan ring` |
| O-3D-03 | models/teacup.glb (teacup) | 5 cm | `tea` (emissive) | `Double-walled glass tea cup on a small chrome saucer, the tea inside glowing soft violet` |
| O-3D-04 | models/hourglass.glb (hourglass) | 12 cm | `frame`, `glass`, `core` | `Sci-fi hourglass: chrome frame with three slim pillars, clear glass bulbs holding glowing cyan particles instead of sand` |
| O-3D-05 | models/books.glb (books) | 6.5 cm stack | `glow` (emissive) | `A closed slim journal book with a dark violet cover and silver corners, glowing cyan page edges, resting on a thin glass data tablet` |
| O-3D-06 | models/armillary.glb (armillary) | 23 cm | `rings` (all rings as one object, spins), `planet`, `stand` | `Holographic planet globe: a small glowing blue planet floating above a chrome stand, three thin translucent cyan orbit rings around it` |
| O-3D-07 | models/sound.glb (gramophone slot) | 90 cm | `rings` (spins), `dial` | `Holographic orrery console: a waist-high chrome pedestal with a glowing control dial on top and nested brass and cyan light rings rotating above it` |
| O-3D-08 | models/climb.glb (ladder slot) | 2.4 m | | `Library lift: a slim vertical chrome rail with a small round floating platform with a guard ring, cyan underglow` |
| O-3D-09 | models/hearth-insert.glb | 1.4 m | `shell` (glass), `cap`, `base` | `Tall glass containment column with chrome cap and base and four slim chrome ribs, empty inside` (the plasma video plays inside) |

Emissive parts: in Blender give them an Emission shader (strength 1 to 3), so they glow when the lights dim.

## B9. Menu frames

Front-on, symmetrical, the centre panel flat pure green #00FF00 (that's where the menu content sits). Code slot: `art/frames/<kind>.png`.

| ID | Kind | Size | Prompt |
| --- | --- | --- | --- |
| O-FRM-01 | bookcase | 1024 × 1024 | `Front-on ornamental frame shaped like a section of a curved chrome bookshelf: brushed chrome and graphite uprights, a top shelf with a row of violet and navy book spines, a cyan light strip under the top shelf, a deep base shelf. Centre panel flat pure green #00FF00. Symmetrical, flat lighting, no perspective, no text.` |
| O-FRM-02 | desk | 1024 × 832 | `Front-on frame like a holographic slate on a desk: thin chrome bezel with rounded corners, a faint cyan grid glow along the inner edge, small status dots in the corners. Centre flat pure green #00FF00. Symmetrical, no text.` |
| O-FRM-03 | mantel | 1024 × 1024 | `Front-on frame shaped like the star hearth: a chrome console base with a glowing violet plasma slit, slim columns either side, a wide chrome shelf on top holding two small crystals and a tiny brass orrery. Centre flat pure green #00FF00. Symmetrical, no text.` |
| O-FRM-04 | window | 1024 × 1280 | `Front-on frame shaped like an arched space viewport: chrome ring arch with slim mullions, segmented graphite shutter panels half-open at the sides, the top third showing a violet nebula and stars through the glass, the lower panel flat pure green #00FF00. Symmetrical, no text.` |
| O-FRM-05 | gramophone | 1024 × 1024 | `Front-on frame shaped like a holographic orrery console: a chrome pedestal across the bottom with three round glowing dials, nested light rings arching over the top. Centre flat pure green #00FF00. Symmetrical, no text.` |
| O-FRM-06 | hover-tag | 768 × 192 | `Small horizontal glass tag with a thin chrome edge and a cyan glow line along the bottom, rounded ends. Centre flat pure green #00FF00.` |

Tokens (I set these in the pack CSS): night #0B0B24, violet #7B4FE0, cyan #3FE0F0, chrome #C9CED8; headings Exo 2, body Inter.

## B10. Entrance

3840 × 2160 (start at 1536 × 1024, upscale). Door in the middle third.

| ID | File | Prompt |
| --- | --- | --- |
| O-ENT-01 | entrance/closed.png | `Front view of a curved observatory corridor wall in graphite and chrome, a tall rounded airlock iris door in the centre, closed, its blades meeting in a spiral, a soft cyan seam light, two slim wall lights glowing warm amber either side, dark polished floor with a violet light strip leading to the door. Symmetrical, eye level.` |
| O-ENT-02 | entrance/open.png | `Same image, the iris door spiralled fully open, warm amber and violet light from the library beyond spilling across the floor, the room beyond softly out of focus.` |
| O-ENT-03 | entrance/hall.png | `Same image, the open door's round opening filled with flat pure green #00FF00, clean edge.` |

## B11. Sounds

| ID | Channel | Name | Prompt |
| --- | --- | --- | --- |
| O-SFX-01 | ambience | station-hum | `Calm interior of a spacious space station library, very low soft hum, faint distant air circulation, occasional gentle electronic chime far away, seamless 60 second loop` |
| O-SFX-02 | fire | plasma-hum | `Soft warm humming of a contained plasma core, slow gentle pulsing, faint crackle of static, seamless 45 second loop` |
| O-SFX-03 | weather | solar-wind | `Ethereal soft whooshing of solar wind, airy and musical, no harsh noise, seamless 60 second loop` |
| O-SFX-04 | weather | meteors | `Very soft distant whooshes and sparkles of a meteor shower heard through glass, sparse, seamless 60 second loop` |
| O-SFX-05 | interface | shutters | `Smooth sci-fi shutter panels sliding closed, quiet servo whirr and soft magnetic clunk, 2 seconds` |
| O-SFX-06 | interface | lamp | `Soft electronic light switch tone, gentle rising chime, short` |
| O-SFX-07 | interface | hourglass | `Glass hourglass turned over, light tinkling particles, soft chime` |
| O-SFX-08 | interface | ui-click | `Very soft glassy click, short, pleasant, for a button` |
| O-SFX-09 | pages | holo-open | `Holographic book opening, soft shimmering swell of light, short` |
| O-SFX-10 | music | orrery-start | `Orrery console powering up, soft rising tones and a gentle click, 3 seconds` |

Page turns and book pulls reuse the nook's.

## B12. Music

| ID | Prompt |
| --- | --- |
| O-MUS-01 | `Slow ambient synth pads with soft piano, spacious and calm, like drifting in orbit, 60 bpm, instrumental, for reading` |
| O-MUS-02 | `Gentle celesta and harp arpeggios over warm analog pads, wonder and stillness, instrumental` |
| O-MUS-03 | `Minimal ambient electronica, soft pulse, distant choir pad, calm, instrumental, for long reading sessions` |

## B13. Scene picker card

| ID | Size | Prompt |
| --- | --- | --- |
| O-CARD-01 | 1600 × 1000 | Crop from O-IMG-02b, or: `The Celestial Observatory library seen from its doorway: curved chrome shelves of books, a domed viewport onto a violet nebula and a blue planet, the star hearth glowing. Cinematic, inviting.` |

---

# Part C: Wisteria Hollow (pack id `wisteria-hollow`)

A reading nook built into a great old tree: shelves carved into the trunk, a mossy stone fireplace, lanterns, wisteria, and an open arch onto a river with a waterfall and a stone bridge. Built to the nook's layout, so the fireplace moves to the right wall and the view sits in the centre.

**Wisteria style line** (append to every Part C image prompt):

```
photoreal enchanted forest treehouse reading nook, living oak bark and carved wood, mossy stone, plum and burgundy velvet, aged brass lanterns, hanging wisteria, warm golden-hour light with soft god rays, gentle haze, magical but grounded and believable
```

**Wisteria negative** (add to the global negative): `cartoon, toy-like, plastic mushrooms, fairies, creatures, neon colours, modern objects, sci-fi`

**Window menu labels**: morning → Dawn mist → W-VID-01 · afternoon → Bright day → W-VID-02 · sunset → Golden hour → W-VID-03 · night → Moonlit → W-VID-04. Weather: clear → Clear · cloudy → Mist (S-OVL-03) · rain → Rain (S-OVL-04, no glass) · snow → Snow (S-OVL-02) · storm → Storm (S-OVL-04 plus darkening). Petals (W-OVL-01) drift in every weather except storm.

**Hover labels**: The tree shelves · Your reading table · The hearth · The river arch · The flower gramophone · Draw the drapes / Open the drapes.

## C1. Layout master

| ID | Tool | Attach | Size |
| --- | --- | --- | --- |
| W-IMG-01 | ChatGPT image (edit with references) | 1: `layout-guide-empty-nook-2560.webp`, 2: `zones-current-nook.jpg`, 3: your wisteria treehouse concept, 4: `zones-forest-reference.jpg` | 1536 × 1024 |

Prompt:

```
Paint a new room using image 1 and 2 ONLY for the camera, perspective and the position and size of every element, and image 3 for the style, materials, colours and mood. The room is a cosy reading nook built into a giant ancient tree, seen from a reading seat at seated eye height.
- Left wall, exactly where the bookshelves are in image 1: bookshelves carved into the living trunk from floor to ceiling, four bays receding in perspective, five shelves per bay, full of old leather books, with a brass globe, a crystal ball, small brass pots and ivy trailing over some shelves.
- Back wall, where the door is in image 1: a rounded doorway formed by roots, with a hanging curtain of wisteria, closed.
- Back wall, where the window is in image 1, same position and size: one tall open arch through the tree, framed by bark and a carved wooden pergola beam, a low carved wooden railing across its sill, looking out on a river with a small waterfall, a mossy stone bridge and huge wisteria trees in golden light. Bark wall either side of it.
- Right wall, where the fireplace is in image 1: a mossy round stone fireplace with a low fire, and a thick stone ledge above it like a mantelpiece holding two lanterns and a small brass armillary.
- Next to the fireplace, where the gramophone stands in image 1: a carved wooden gramophone with a horn shaped like a purple morning-glory flower.
- Centre foreground, where the desk is in image 1: a round rustic table made from a tree stump with roots for legs, seen from just behind, its top clear and empty.
- Hanging from above: brass lanterns glowing warm and long clusters of purple wisteria.
- Floor: flat stone path with moss between, a round plum rug with gold leaf patterns.
- Bottom left corner: just the carved arm of a plum velvet sofa with a knitted throw. Bottom right corner: just the edge of a velvet cushion.
- A few softly glowing blue mushrooms and violet crystals at the base of the walls.
Keep everything in the same place and scale as image 1. No people, no creatures, no text.
```

Append the wisteria style line. Generate 3 or 4, pick the closest, fix single areas with follow-up edits.

## C2. Widen and upscale

| ID | Step | Tool | Prompt or setting |
| --- | --- | --- | --- |
| W-IMG-02a | Widen to 21:9 | fal.ai outpaint, or ChatGPT edit on a widened canvas | `Continue the room naturally: more trunk bookshelf and ivy on the left, more bark wall, a lantern and wisteria on the right. Keep the centre untouched.` |
| W-IMG-02b | Upscale to 5120 × 2160 | fal.ai upscaler, low creativity (about 0.2 to 0.3) | Prompt: the wisteria style line. Save as `art/room-plate.png` |

## C3. Empty shell and layers

| ID | File | Prompt |
| --- | --- | --- |
| W-IMG-03 | art/room-shell.png | `Same image, change nothing else: remove every book and object from the shelves (leave the empty carved shelves), remove the gramophone, empty the stone ledge, leave the table top clear, make the open arch's view area flat pure green #00FF00 above the railing, and make the inside of the fireplace a dark empty firebox with no fire.` |
| W-LYR-01 | art/layer-desk.png | `Same image, keep only the stump table, everything else flat pure green #00FF00.` |
| W-LYR-02 | art/layer-chair-left.png | `Same image, keep only the sofa arm and throw in the bottom left corner, everything else flat pure green.` |
| W-LYR-03 | art/layer-chair-right.png | `Same image, keep only the cushion edge in the bottom right corner, everything else flat pure green.` |
| W-LYR-04 | art/layer-front.png | `Same image, keep only the hanging wisteria clusters and the hanging lanterns, everything else flat pure green.` (These sway in code.) |
| W-LYR-05 | art/layer-railing.png | `Same image, keep only the carved wooden railing across the arch, everything else flat pure green.` (Sits in front of the view video.) |
| W-MSK-01 | art/glow-mask.png | `Same image as a black and white mask: every light source and glowing thing (lanterns, fire, glowing mushrooms, crystals, sun rays) pure white with soft falloff, everything else pure black.` |

## C4. River views and loops

Stills (ChatGPT image 1024 × 1536, upscale to 1080 × 1920+), same framing in all four: river from the bottom centre to a waterfall in the middle distance, stone bridge right of centre, giant wisteria trees behind, open sky at the top.

| ID | Key | Still prompt |
| --- | --- | --- |
| W-WIN-01 | morning | `Portrait view of an enchanted river valley: a calm river flowing towards the viewer, a small waterfall in the middle distance, a mossy arched stone bridge right of centre, giant ancient trees covered in purple wisteria behind, wildflowers on the banks. Dawn: pale pink and gold light, thick soft mist on the water, dew.` |
| W-WIN-02 | afternoon | Same, but: `bright day, clear blue sky, vivid green moss, sparkling water, crisp light through the leaves.` |
| W-WIN-03 | sunset | Same, but: `golden hour (default): low warm sun behind the great trees, god rays through the wisteria, glowing haze, water shining gold and violet.` |
| W-WIN-04 | night | Same, but: `moonlit night: silver-blue moonlight, fireflies over the water, a few lanterns glowing on the bridge, glowing blue mushrooms on the banks, stars above.` |

Loops (fal.ai image-to-video, start = end frame, 10 s, 1080 × 1920, locked camera):

| ID | Input | Motion prompt |
| --- | --- | --- |
| W-VID-01 | W-WIN-01 | `Locked-off static camera. The waterfall flows, mist drifts slowly over the river, wisteria sways gently, light slowly brightens. Seamless loop.` |
| W-VID-02 | W-WIN-02 | `Locked-off static camera. The waterfall flows, the river ripples and sparkles, leaves and wisteria sway in a light breeze, a butterfly or two in the distance. Seamless loop.` |
| W-VID-03 | W-WIN-03 | `Locked-off static camera. The waterfall flows, god rays shimmer through drifting haze, wisteria sways gently, petals drift down, water glints. Seamless loop.` |
| W-VID-04 | W-WIN-04 | `Locked-off static camera. The waterfall flows, fireflies drift and blink, moonlight ripples on the river, lanterns flicker softly on the bridge. Seamless loop.` |

Video negative: `camera movement, zoom, people, animals close up, boats, text, morphing trees`. Stock alternative: a Pexels or Pixabay waterfall clip graded to match.

Forest-only overlays (pure black, 1080 × 1920, 10 s loop):

| ID | Name | Prompt |
| --- | --- | --- |
| W-OVL-01 | petals | `Soft purple wisteria petals drifting and tumbling slowly downward at three depths against pure black, gentle sideways breeze. Static camera, seamless loop.` |
| W-OVL-02 | fireflies | `Small warm yellow-green fireflies drifting and blinking slowly at different depths against pure black. Static camera, seamless loop.` (Used at night, also inside the room.) |
| W-OVL-03 | god-rays | `Soft golden light rays slanting down from the top right through faint haze against pure black, slowly shifting in intensity. Static camera, seamless loop.` (Played over the room at golden hour.) |

## C5. Fire

Reuses the nook's fire loop (N-FIRE-01) in the stone firebox. Nothing new needed.

## C6. Drapes

The nook's cloth curtains, re-skinned and hung from the pergola beam.

| ID | File | Size | Prompt |
| --- | --- | --- | --- |
| W-CUR-01 | art/curtain.png | 1024 × 1024, seamless | `Seamless tileable texture of rich plum velvet with a subtle woven gold tree-of-life damask pattern, soft sheen, flat even lighting, no folds, no shadows.` |
| W-CUR-02 | art/tie-back.png | 512 × 512 | `A twist of green ivy and a small wisteria cluster used as a curtain tie-back, isolated on flat pure green #00FF00.` |

## C7. Book spines

Eight, 512 × 2048, `art/spines/spine-01..08.png`, same base prompt as B7 with these variants:

1 `moss green leather, gilt leaf tooling` · 2 `oxblood leather, gilt vine bands` · 3 `tan calf, blind-tooled oak leaves` · 4 `plum cloth, gilt wisteria sprig` · 5 `dark brown leather, raised bands, small gilt acorn` · 6 `forest green cloth, gold fern pattern` · 7 `burgundy leather, gilt Celtic knot` · 8 `faded ochre cloth, brown leather corners, gilt moth emblem`.

## C8. 3D props (Meshy)

Same method as B8. Real sizes and part names matter.

| ID | File (slot) | Real size | Parts to name | Prompt |
| --- | --- | --- | --- | --- |
| W-3D-01 | models/lamp.glb (lamp) | 30 cm | `flame` (emissive) | `Antique brass hexagonal lantern with glass panes and a lit candle inside, ornate leafy top with a ring handle` |
| W-3D-02 | models/inkwell.glb (inkwell) | 15 cm | | `Inkpot made from a large acorn cap of carved wood and brass, a long pheasant feather quill standing in it` |
| W-3D-03 | models/teacup.glb (teacup) | 5 cm | | `Handmade rustic clay mug with a glaze dripping in green and cream, a small sprig of mint on its rim` |
| W-3D-04 | models/hourglass.glb (hourglass) | 12 cm | `frame`, `glass`, `sand` | `Hourglass with a frame of twisted oak branches, clear glass bulbs holding tiny softly glowing golden seeds instead of sand` |
| W-3D-05 | models/books.glb (books) | 6.5 cm stack | | `A stack of two old leather books with a thicker journal on top, worn moss green cover, a dark red ribbon bookmark hanging out` |
| W-3D-06 | models/armillary.glb (armillary) | 23 cm | `rings` (spins), `stand` | `Brass armillary sphere on a carved wooden stand shaped like tree roots, fine engraved rings, small crystal at the centre` |
| W-3D-07 | models/sound.glb (gramophone slot) | 60 cm | `horn`, `record` (spins) | `Antique carved wooden gramophone, its horn shaped like a large purple morning-glory flower with a brass throat, ivy around the base` |
| W-3D-08 | models/climb.glb (ladder slot) | 2.4 m | | `Rustic ladder made of two curved branches with rope-lashed wooden rungs, moss on the feet` |

The fire reuses the nook's `fire-grate.glb`.

## C9. Menu frames

Front-on, symmetrical, centre panel flat pure green #00FF00.

| ID | Kind | Size | Prompt |
| --- | --- | --- | --- |
| W-FRM-01 | bookcase | 1024 × 1024 | `Front-on ornamental frame carved from living oak bark: gnarled uprights with ivy climbing them, a top shelf holding a row of old leather book spines and a tiny brass globe, a thick root base. Centre panel flat pure green #00FF00. Symmetrical, flat lighting, no perspective, no text.` |
| W-FRM-02 | desk | 1024 × 832 | `Front-on frame like the top of a tree-stump table seen from above as a border: rough bark rim with growth rings visible at the edge, a dark red ribbon across one corner. Centre flat pure green #00FF00. No text.` |
| W-FRM-03 | mantel | 1024 × 1024 | `Front-on frame shaped like a mossy round stone fireplace surround with a thick stone ledge on top holding two small brass lanterns, glowing mushrooms at the base. Centre flat pure green #00FF00. Symmetrical, no text.` |
| W-FRM-04 | window | 1024 × 1280 | `Front-on frame shaped like an arched opening in a great tree: bark arch with a carved wooden beam, purple wisteria trailing over the top, plum velvet drapes tied back at the sides, the top third showing a glimpse of a golden river valley, the lower panel flat pure green #00FF00. Symmetrical, no text.` |
| W-FRM-05 | gramophone | 1024 × 1024 | `Front-on frame shaped like a carved wooden music cabinet: a purple morning-glory horn curving over the top, three carved wooden dials along the base, ivy along the sides. Centre flat pure green #00FF00. Symmetrical, no text.` |
| W-FRM-06 | hover-tag | 768 × 192 | `A small horizontal wooden tag with a burnt edge hanging from a twist of vine, centre flat pure green #00FF00.` |

Tokens (pack CSS): bark #3A2416, plum #6B2E52, wisteria #B58AE0, lantern gold #F2B65A; headings Cinzel, body Cormorant Garamond.

## C10. Entrance

3840 × 2160, door in the middle third.

| ID | File | Prompt |
| --- | --- | --- |
| W-ENT-01 | entrance/closed.png | `Front view of the base of a giant ancient tree in an enchanted forest at golden hour: a rounded doorway formed by roots in the centre, closed by a hanging curtain of purple wisteria, two brass lanterns glowing either side on iron hooks, mossy stone steps leading up to it, glowing mushrooms in the moss. Symmetrical, eye level.` |
| W-ENT-02 | entrance/open.png | `Same image, the wisteria curtain parted and swept aside, warm firelight and lantern light spilling out from the nook inside, the inside softly out of focus.` |
| W-ENT-03 | entrance/hall.png | `Same image, the parted doorway's opening filled with flat pure green #00FF00, clean edge.` |

## C11. Sounds

| ID | Channel | Name | Prompt |
| --- | --- | --- | --- |
| W-SFX-01 | ambience | forest-day | `Peaceful enchanted forest by a river: gentle flowing water and a small waterfall at a distance, soft birdsong, leaves rustling in a light breeze, no voices, seamless 60 second loop` |
| W-SFX-02 | ambience | forest-night | `Calm forest at night by a river: crickets, soft distant owl, gentle water, light breeze, seamless 60 second loop` |
| W-SFX-03 | weather | rain-leaves | `Steady gentle rain on leaves and a wooden roof, drips, no thunder, seamless 60 second loop` |
| W-SFX-04 | weather | wind-leaves | `Soft wind through tall trees and hanging flowers, gentle rustling, seamless 60 second loop` |
| W-SFX-05 | interface | drapes | `Heavy velvet drapes drawn along a wooden pole, wooden rings sliding, 2 seconds` |
| W-SFX-06 | interface | lantern | `Small brass lantern door opened and closed, gentle metal click` |
| W-SFX-07 | interface | hourglass | `Wooden hourglass turned over on a wooden table, soft knock and trickle` |
| W-SFX-08 | interface | ui-click | `Very soft hollow wooden knock, short, warm, for a button` |
| W-SFX-09 | interface | chimes | `Gentle wooden and glass wind chimes, sparse, a few notes, 4 seconds` |

The fire crackle, page turns and book pulls reuse the nook's.

## C12. Music

| ID | Prompt |
| --- | --- |
| W-MUS-01 | `Gentle Celtic harp and wooden flute, slow and peaceful, forest morning, instrumental, for reading` |
| W-MUS-02 | `Soft acoustic guitar and cello lullaby, warm and magical, instrumental` |
| W-MUS-03 | `Music-box melody over quiet strings and harp, dreamy, slow, instrumental` |

## C13. Scene picker card

| ID | Size | Prompt |
| --- | --- | --- |
| W-CARD-01 | 1600 × 1000 | Crop from W-IMG-02b, or: `Wisteria Hollow seen from its doorway: shelves carved into a giant tree, a mossy stone fireplace glowing, lanterns, and an arch opening onto a golden river with a waterfall and a stone bridge. Cinematic, inviting.` |

---

# Part D: Shared UI for choosing a scene

| ID | File | Size | Prompt |
| --- | --- | --- | --- |
| S-UI-01 | art/picker-backdrop.png | 3840 × 2160 | `A dim, softly lit antechamber with three tall arched doorways side by side, each glowing faintly: the left warm amber, the middle violet and cyan, the right golden green. Polished stone floor, symmetrical, eye level, no doors in the openings, openings filled with flat pure green #00FF00.` (The three scene cards show through the openings.) |
| S-SFX-01 | audio/scene-choose.wav | | `Soft magical whoosh and warm chime as a door opens onto a new room, 2 seconds` |

---

# Checklist: everything in this pack

| Part | Images | 3D models | Video loops | Sounds | Music |
| --- | --- | --- | --- | --- | --- |
| A Nook | 4 window stills, 3 entrance, 4 journal, 2 reader, 6 covers, 1 card, optional lamps-off plate and 8 spines | none (done) | 4 window, 4 shared overlays, 1 fire | 14 | 3 |
| B Observatory | 1 master (+ widen, upscale), 1 shell, 4 layers, 1 mask, 4 window stills, 2 shutter textures, 8 spines, 6 frames, 3 entrance, 1 card | 9 | 4 window, 3 overlays, 1 hearth | 10 | 3 |
| C Wisteria Hollow | 1 master (+ widen, upscale), 1 shell, 5 layers, 1 mask, 4 window stills, 2 drape textures, 8 spines, 6 frames, 3 entrance, 1 card | 8 | 4 window, 3 overlays (fire reused) | 9 | 3 |
| D Shared | 1 picker backdrop | | | 1 | |

When a part's zip comes back, I build its pack on a branch in quillwalk-frontend-lab and send screenshots at 3954 × 1281 and on phone portrait.
