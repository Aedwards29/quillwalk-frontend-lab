# Progress log

## 2026-12-07: Milestone 1 (foundation)
- **Done:** scaffold, brand tokens and fonts, mock auth and catalogue adapters (8 works, 6 genres), welcome screen, skippable entrance with a reduced-motion fade and a 4.5 s watchdog, Nook placeholder with the accessible Room menu, Mantel "Coming soon", comfort settings (motion and sound), SPA hosting config with `noindex`.
- **Evidence (local, Chromium emulation only):**
  - `vitest`: 8 of 8 pass.
  - `playwright`: 25 of 25 pass across 1440, 1280, 768, 390 and 360 widths. These include axe (WCAG 2.2 AA tags, no serious or critical issues), the no-backend-network guard, the reduced-motion entrance, zoom not locked, and the absence of credential fields.
  - Bundle: about 86 KB of JS and about 6.4 KB of CSS, gzipped. The budget is 180 and 30 KB.
- **Not tested:** physical iPhone or Android, Safari, Firefox.
- **Blocked:** the five environment concept images from the owner.

## 2026-12-07: Milestone 2 (sanctuary vertical slice)
- **Done:**
  - One lazy-loaded React Three Fiber canvas showing a procedural Timeless Reading Nook. It is built only from primitives, with no external models or textures, so there is nothing to license.
  - The objects are a bookshelf with instanced books, a fireplace with flicker light, a mantel with heirlooms (clock, medals, candles, a brass orrery), a ceremonial spear, a window with a sky shader, a desk with the current book, a gramophone, a reading lamp, and the armchair arms in the foreground.
  - The seated camera rig has clamped look-around by drag or arrow keys, eased moves to each hotspot pose that can be interrupted, and instant cuts in reduced motion.
  - The HTML Room menu mirrors every hotspot. Escape or "Back to the armchair" always returns, and focus moves into each panel and back out to the chip that opened it.
  - Time of day can be automatic (device clock) or chosen. Weather is clear, cloudy, rain, snow or thunderstorm, and is confined to the volume behind the window. Lightning is off by default and is a slow glow, never a strobe.
  - The audio controller has 7 channels, is muted by default, and synthesises its ambience (room tone, rain, fire crackle).
  - If 3D fails, the room falls back to the illustrated version: on no WebGL, on a scene error, after 8 seconds of slow loading, or by the reader's choice.
- **Evidence (local Chromium emulation only):**
  - `playwright`: 50 of 50 pass across 5 viewports. The tests cover every hotspot opening and closing, focus return, rapid clicks, window controls, sound off by default, the illustrated room, and a forced no-WebGL fallback.
  - `vitest`: 8 of 8 pass.
  - Bundle: 90 KB of initial JS and a 241 KB lazy 3D chunk, gzipped, against budgets of 180 KB and 350 KB.
  - Frame rate was only measured under SwiftShader, which is CPU rendering: about 10 FPS at 1440×900 and about 36 FPS at 390×844. **This is not a GPU benchmark.** Gate 2a still needs a real-GPU check on the preview or on the owner's devices.
- **Not done:** final art (waiting on concept images, plus optional Meshy props with an approved budget), licensed music, and physical-device tests.

## Milestone 3: choosing and opening a book (2026-12-07)
- The owner's handoff concept art is now used for the welcome screen (closed doors), the entrance (closed to open crossfade with a push-in) and the illustrated room (refined master). Provenance is recorded in ASSET_PROVENANCE.md.
- Bookshelf panel: shelf filters, and token-painted cloth covers with live text titles.
- `/book/:id`: cover inspection, a cover-opening hinge, then five paper pages (title, world, who you are, how you read, prologue). Express setup goes straight to the prologue. The draft is saved per book.
- Book focus: the room behind the book is blurred and dimmed.
- `/read/:storyId` is a holding page until the Milestone 4 reader.
- ADR 0002: custom CSS page turns.
- Tests: book.spec.ts, with 3 journeys × 5 viewports, including axe checks.

## Nook polish from owner feedback (2026-12-07)
- The room is re-laid out after the refined master: bookcase and ladder on the left, a decorated door and gramophone cabinet on the far wall, a tall arched window (1.8 × 2.4 m) with a hill, river and castle view, and the fireplace and mantel on the right wall. The coffered ceiling is now 3.4 m high.
- The real Quillwalk quill mark (`public/brand/quillwalk-icon-on-dark.png`) is gilded into the room as a crest on the door, the chimney breast and the cover of the book on the desk.
- Living fire made of layered noise-shader flames, with flickering embers and light.
- Lamps (desk, floor, pendant and sconces) dim with a Lamplight slider in the Desk panel. Clicking the desk lamp switches them on or off.
- Green curtains open and close from the Window panel or by clicking a curtain. Drawn curtains cut the daylight.
- The writing desk sits close to the armchair and holds a teal armillary, a quill, an hourglass and tea. The Desk panel shows "Continue reading" for the latest story.
- Reduced motion snaps the curtains and lamps instead of animating them.

## Milestone 4: the reader (2026-12-07)
- Mock story engine (`src/adapters/mock/story.ts`), behind the `StoryAdapter` contract. Passages stream in paragraph by paragraph. Branching follows the choice or your own action, which is capped at 200 characters. Idempotency keys mean a repeat returns the same page. A failure can be simulated, and retry recovers from it. History is kept per story on this device.
- `/read/:storyId`: a paper reader over the blurred room. It shows the running head, the chapter title and a drop cap, the choices and a box for your own action. "The ink is still drying" shows while text streams. Previous and next page work by button or arrow keys. Text size has 5 steps and is remembered. The chapter ends with "Close the book".
- Resume: the Desk panel's "Continue reading" reopens the latest story at its last page.
- Tests: unit tests for the story engine (12 unit tests in total), plus `reader.spec.ts` on all 5 viewports. The Nook hotspot test is marked slow, because CI renders WebGL on the CPU.

## Reader as a page-turning book (2026-12-08)
- The reader now follows REA_READING_ENGINE and the owner's REA_CASEBOUND §10 choices. It uses `@openpageflip/core` 0.7.0 (MIT, pinned) over our own DOM pagination in `src/features/reader/paginate.ts`.
- Desktop and laptop show a two-page spread. Tablet portrait and phones show a single, taller page. Pages turn by dragging a corner, by the Previous and Next buttons, or by the arrow and Page Up/Down keys. Reduced motion turns pages instantly.
- Each page has a spine strip with the character fields (name, background, location). The strip is hidden on a single page, where a "You" drawer shows the same fields instead. The story text sits on the page, and the choices and your own action sit at the foot of the last page.
- Position is remembered by block, not by page number, so it survives a resize or a text-size change.
- Escape returns to the nook. Each page is a labelled group ("Page i of N") and turns are announced.
- Tests: `reader.spec.ts` covers the whole journey (pages, choices, own action, simulated failure and retry, resume) on all 5 viewports.

## The bookshelf in 3D (2026-12-08)
- This follows REA_COMPLETE_SHELF §5, REA_HYBRID_INTERFACE §4.2 and the owner's REA_CASEBOUND §10 choices. The code is written fresh, with nothing taken from Complete Shelf, Kage or myroom.
- The eight genre books stand on the eye-level shelf. Their covers and spines are painted from the catalogue cloth and foil, with the titles as text. Clicking a book on the shelf, or its link in the Bookshelf panel, runs one deterministic timeline. The book slides straight out of its slot, then arcs to an inspection pose computed from the bookshelf camera pose, and ends exactly there. A cover card with "Open the book" and "Put it back" replaces the panel.
- Open: the front board swings on its hinge. The book's on-screen rectangle then morphs into the reader's rectangle while the 3D canvas is paused, and the book view starts at its first page. Back to the shelf: the page shrinks back into the book's slot, and focus returns to that book's link.
- Decorative books: every one can be clicked. It tilts out of the row and shows an invented title, with "Put it back". Only genre books start a story.
- Escape puts a pulled book back. Reduced motion snaps every timeline. "Go straight to my books" is a skip link to the first book. "Back to the armchair" is now "Return to my chair".
- Screens: `docs/screens/shelf-inspect.png`, `docs/screens/shelf-inspect-phone.png`. Tests: `shelf.spec.ts` on all 5 viewports. `book.spec.ts` now runs the book flow from the illustrated room.

## Atmosphere, detail levels and chapter intros (2026-12-08)
- Room detail levels (REA_CINEMATIC_STORYTELLING §4): high, balanced and low (`src/features/sanctuary/tiers.ts`). Automatic mode starts from a device probe (CPU rendering, save-data, memory, cores, narrow screen). It steps down a level when the p95 frame time is over 22 ms across 2 s of continuous rendering. Each level caps the pixel ratio (1.75, 1.25, 1), sets antialiasing and sets the rain and snow density. Low keeps the clouds still and the fire steady. Comfort has a "Room detail" choice.
- The view through the window is now 2.5D layers at different depths (`WindowView.tsx`): drifting clouds whose cover follows the weather, a far ridge, the castle hill, the river and a near tree line. All of it is painted from seeded noise, with no external art. Screen: `docs/screens/window-layers.png`.
- Time-of-day and weather changes blend over 2.5 s (300 ms with reduced motion) instead of snapping.
- Chapter introduction: a new story opens with a title card ("Chapter One", the work's title and one line about your character) over the room. The title is read as a word, while the per-letter animation is hidden from screen readers. It can be skipped with the button, Esc or S. It ends by itself after a few seconds, and it doesn't show again on resume or reload. The reader behind it is inert until it ends.
- Tests: 15 unit tests (tiers added), and 95 browser tests pass on 5 viewports.

## Generated props from Meshy (2026-12-08)
- 14 original props generated with Meshy text-to-3D (preview, then refine with 2K PBR): writing desk, gramophone, teal armillary sphere, brass desk lamp, wingback armchair with throw, stone fireplace surround, mantel clock, model ship, brass globe, fern in a brass pot, hourglass, inkwell and quill, candlestick and library ladder. Task ids and credits are in `ASSET_PROVENANCE.md` (420 credits).
- Compressed with gltf-transform (meshopt, WebP textures at 1024 px): 0.24 to 1.4 MB each, 9.2 MB in all, in `public/models/`. They load at runtime, so the NookScene chunk stays at about 173 KB gzip.
- `Prop` (`scene/Prop.tsx`) fits each model to its slot and keeps the old primitives as the Suspense fallback, as the fallback if a model fails, and on the low detail level, which fetches no models. Model materials get a procedural studio reflection (three's RoomEnvironment) so the brass reads as metal; the rest of the room is unchanged.
- New placements: the fern stands left of the window and the globe sits on the sill. The armchair sits around the seated camera and is out of frame in the seated view, as the old arms were.
- Screens reviewed at desktop 1440 and phone 390 (browser emulation, CPU WebGL): `docs/screens/props-desk.png`, `docs/screens/props-mantel.png`, `docs/screens/props-gramophone.png`, `docs/screens/props-phone.png`.

## Entrance shot sequence and the sound mixer (2026-12-08)
- Entrance (REA_CINEMATIC_STORYTELLING §2): the sequence is data (`src/features/entrance/shots.ts`), with three shots read by one clock.
  - Doors: light glows at the seam.
  - Opening: the two door leaves, cut from the closed-door art and hinged at the jambs, swing open and hand over to the painted open doors.
  - Push-in: the camera moves towards the armchair with "film" easing.
  - The clock pauses while the tab is hidden and is clamped so it never jumps. `frameAt(t)` is pure (unit-tested), and `/enter?t=2.3` freezes a frame for screenshots.
  - Skip with the button, Esc or S. Reduced motion shows the open room and fades. Screens: `docs/screens/entrance-shots.png`.
- Sound (REA_ATMOSPHERE_AUDIO §3): sound is still off until chosen, and it is no longer switched back on by itself on a later visit.
  - Mixer: a master volume, sliders that show their percentage (with `aria-valuetext`), scenes ("Quiet study", "Rain on the glass", "By the fire") and "Mute all" (M anywhere).
  - Weather beds follow the weather: rain, plus wind for storms and snow. Thunder follows a lightning flash after 0.8 to 3 s.
  - Each page turn in the reader makes a short paper swish that varies a little each time.
  - Weather, fire and room ambience step back 6 dB while a book is open, and a hidden tab goes quiet.
  - All sounds are still synthesised in the browser, so there is no third-party audio.
- Tests: 19 unit tests, plus `sound.spec.ts`. The shelf test now waits for the 3D shelf before pulling a book.

## Photoreal pass, 360° swivel and spinning armillary (branch `claude/photoreal`, on top of the props PR)
- Owner feedback (2026-12-08): "more photo realistic", turn round to see the fireplace and mantel on a phone, the desk sphere should spin, and swivel 360°.
- Swivel: the seated view now turns all the way round on every device (drag, arrows, touch), easing the short way round. The armchair hides while facing back so it doesn't block the view.
- Behind the chair: the room is deeper and finished with a panelled wall, a procedural framed landscape under a picture light, two sconces and a console with a candle and a vase. Nothing is downloaded for it.
- Armillary: turns slowly on its own; a tap or click spins it fast (a quarter-turn with reduced motion).
- Look: wood grain, floor planks and plaster are procedural textures mapped in world space (no seams, no downloads). Soft shadows, reflections from a generated studio environment, and by detail level: A = ambient occlusion + bloom + filmic tone + vignette + SMAA; B = bloom only; C = none, no shadows.
  - The lowest level (C, also used without a graphics card) keeps plain colours, no image reflections and no extra rear-wall lights, so slow devices draw as fast as before.
- New dependencies: `@react-three/postprocessing` 3.2.2 (MIT) and `postprocessing` 6.39.6 (Zlib), loaded in their own chunk only on levels A and B. Budget: initial 118.6 KB; NookScene 176.1 KB; Effects 179.8 KB gzip.
- Tests: 19 unit, 100 browser checks across 5 viewports, all passing in the software renderer. Not yet seen on a real GPU or phone.
- Hero props re-textured at 4K PBR for the photoreal pass (90 credits) and served with 2K (or 1.5K) textures, 0.94 to 1.45 MB each. Models total 14 MB; the NookScene chunk is unchanged at 173.3 KB gzip.

## Illustrated nook that looks and moves like 3D (branch `claude/illustrated-nook`, on top of the photoreal PR)
- Owner feedback (2026-12-08): the 3D room doesn't reach the quality of the illustrated art. They asked for the illustrated room to create the illusion of 3D instead: look around, with the fire, globe and window view animated, lamps that dim and curtains that close. The owner chose front view only (no 360°) for it.
- `src/features/sanctuary/painted/`: the master painting drawn through one small WebGL shader (no three.js, 5.9 KB gzip, lazy). The depth map `public/art/nook-depth.png` (4 KB) is generated by `scripts/make-nook-depth.py` from the room's perspective and hand-placed furniture.
  - Look around: drag, swipe or the arrow keys. Near things (desk, armchairs) slide further than the back wall. On a phone in portrait the painting pans from the bookshelf across to the fireplace.
  - Fire: heat shimmer and flicker, with firelight on the room. Window: drifting cloud, morning, afternoon, sunset or night with stars, plus rain, snow, storm and lightning (only when allowed). River glints. Globe: continents turn, and a tap spins it fast. Curtains: the painted velvet draws across, behind the desk things. Lamps: dimming leaves the room in fire and window light.
  - Clicking the painting opens the place under it. The desk lamp switches the lamps and a curtain draws the curtains. Hovering a menu button lights its place. A chosen place is zoomed towards.
  - Reduced motion: no drift, flicker or eased moves; changes apply at once. Without WebGL the plain painting stays.
- The 3D room is unchanged and still chosen in Comfort > Room.
- Tests: 21 unit, 101 browser checks pass on the software renderer. Not yet seen on a real phone or GPU.
- Follow-up from the owner (2026-12-08): video window and fire, spines, desk things, journal.
  - Window and fire take video clips (`painted/media.ts`): a muted loop behind the painted mullions (glass mask), picked by time and weather, and a fire clip added over the hearth. Until clips land the drawn view and fire stay. Clips will be free stock (Pexels/Pixabay licence, the owner's choice), logged in ASSET_PROVENANCE.md.
  - Fire colour (Natural, Blue, Green, Violet) is chosen at the Mantelpiece and tints the flames and their light.
  - Book spines slide out under a finger or the mouse. 106 spines were found on the painted shelves by `scripts/find-nook-spines.py`.
  - Desk: the hourglass turns over, the quill nods, steam rises from the tea, the globe spins and the lamp switches. The book stack opens **Your journal**, which is also reachable from Desk > Open my journal. It holds saved stories (real, from the library store), finished playthroughs and moments that mattered (marked as examples until the backend records them).
  - Maps: `public/art/nook-maps.png` (depth, glass, hearth) from `scripts/make-nook-maps.py`.
  - Phones and tablets (coarse pointer) now start in the illustrated room; the 3D room stays in Comfort.
  - From the owner's phone references (baptistebouault.com: pre-rendered stills; orangepanda.nl: layered flat plates): tilt to look on phones (one-tap permission on iPhone), a "Lighting the lamps… %" loading line while the painting arrives, and touch wording for the hint.
  - From the owner's Monet reference (100yearsmonet.com, studied by eye only): the nook now opens with a walk in (a dolly where near things approach faster than the far wall) and a brushstroke reveal. The painting drifts very gently, more in the view outside, and smears slightly while the view glides to a place. Reduced motion and software rendering skip it.

### Illustrated nook: desk and armchairs as a front layer
- The desk, everything on it and the two armchair backs are cut out (GrabCut in `scripts/make-nook-maps.py`) and packed into the maps' blue channel outside the hearth box. The shader parallaxes the room and the front layer separately, so their edges stay crisp instead of smearing.
- `public/art/nook-back.webp` (half size, about 60 KB) is the room with the front layer painted out. It fills the thin slivers the desk uncovers as you look around.
- Depth is blurred separately inside and outside the front layer. The bare room's depth behind the desk is computed in the shader from the same box geometry as the script.
- Script now needs `opencv-python-headless`.

### Illustrated nook: menus and movement (believin.ai takeaways, studied without copying)
- Hovering or focusing a place in the room menu turns the view towards it and leans in slightly, while the place glows.
- Scroll (desktop) or pinch (touch) leans in up to 1.35×. The look-around hint names this and fades after your first look.
- If the room hasn't loaded after 15 s, or fails, a card offers "Try again" or "Use the still painting".

### One continuous entrance (Auson: "just enter the room and head towards desk and stop and sit")
- The entrance is shorter (3.4 s) and never cuts to black. The push runs straight through the doorway, and the nook painting dissolves in at the same framing.
- While the doors open, the illustrated room's code and art are fetched, so the nook appears with no loading pause.
- The nook then carries on the same move: you walk towards the desk, stop, and the eye dips as you sit and settle into the chair's view (2.6 s). The brushstroke reveal from black is gone.

### The desk journal as a real book (Book of Qbject, MIT)
- Choosing the journal opens a 3D book built on the flipbook code from Qbject/the-book-of-qbject (MIT). The licence is kept in `src/features/journal/flipbook/NOTICE.md` and listed in LICENSES.md. None of its images or videos are used: our pages are drawn on canvases.
- The opening is our own, taking the Magical Book page (sindakhenine.com) only as visual reference. The journal rests asleep on the desk, stirs and lifts towards you as you come near (on touch it wakes by itself), and when opened the cover lifts with light spilling from the pages and gold motes rising.
- Turn the pages by dragging, with the arrow keys, or with the Back and Next buttons. Phones show one page at a time. "Read as a list" shows the accessible list view, and Esc or "Return to my chair" closes the book.
- Story books get the same opening on their cover page. The book rests and breathes, and lifts and warms as you come near (on touch it wakes by itself). Gold dust drifts off it. When you open it, the cover swings back to show the marbled inside board, and light spills from the pages. CSS only, with no extra download.

### Big screens (Auson: "I clearly see boxes cutouts of the picture")
- Reproduced at 2560×1440 and at 3840×2160 (1920×1080 at 2×). Found ragged cut-out edges round the desk, a flat brown smear where the desk uncovers the rug, the sky tint landing on the window frame as a box, a box-shaped hover glow, and the painting going soft when enlarged.
- Fixes: the desk layer's outline is smoothed and blended across a soft seam. The room behind the desk is filled by mirroring the real rug and floor (full size, 40 KB). The window tint now falls on the glass only. The hover glow, heat shimmer and river glints have soft round edges. A light sharpen is applied when the painting is shown larger than its pixels.

## 2026-12-08 — Photoreal master wired in, object layers rerun
- Moving objects (book spines, hourglass, quill) animate only their own outlined pixels (`nook-objects.png`), with the painted-in wall or shelf behind them. The ladder and ivy no longer move when a nearby spine slides out.
- The photoreal master (3840 × 2160, same framing) replaces the painting in the illustrated room, the entrance dissolve and the still backdrop. Screens that need it get the 3840 version; others get 1920 (phones 960 in the still backdrop).
- `scripts/make-nook-maps.py` was rerun on the photoreal master, so the depth, window, fire, front-layer, plate and object maps match the new art.
- Fire: the heat shimmer and flicker now move only the flame pixels (fire mask minus the grate), so the stone arch, grate and hearth stay still.
- Curtains: the drawn velvet fades in under the valance and out at the sill, the leading hem gathers in soft folds, the two halves meet with no seam, and the desk and globe stay in front using the front-layer outline instead of a depth threshold.

## 2026-12-08 — Layered room on the generated empty-room plate (preview: /nook?room=layered)
- The 21:9 empty-room plate becomes a real-depth relief: `scripts/make-room-scene.py` finds the left wall's vanishing point, calibrates the depth map against the bookcase front (X = -1) and measures the shelves and desk top.
- 3D books fill every shelf compartment, using the generated spine textures; the one under the pointer slides out.
- The desk objects are Meshy models standing on the desk: the hourglass turns over when touched, the armillary's rings turn, and the lamp switches the room's lamps.
- The window view is far behind the glass, so it slides against the frame as you look; the fire is its own layer in the firebox, with only the flames moving.
- An off-axis camera crops the plate to the screen's shape (never stretched) and leans towards the hovered place. The armchairs are pinned to the screen's lower corners.
- Menus are framed as their objects through a theme pack (src/themes), the first step towards selling genre sets.

## 2026-12-08: layered room, props and menu frames (PR 13)
- Menu frames now use the generated frame art (nine-slice border images; bookcase, gramophone, window, mantel, desk blotter). Contents scroll inside the frame. Reviewed at 3954×1281 and 390×844 (browser emulation only).
- Layered room (`?room=layered`, now also overrides the 3D room setting): rolling ladder on a brass rail that slides along the bookcase to the section under the pointer; gramophone in the corner (click opens its menu); cast-iron grate with ember glow; velvet cloth curtains with folds, tie-back gather and a slow sway that draw across from the Window menu.
- typecheck, 22 unit tests, build, budget (121.3 KB initial JS) and 120 e2e tests pass.

## 2026-12-08 (late): one room, one entrance (PR 13)
- The layered room is now the room everyone lands in (`room: 'layered'`, stored settings migrate at v3). The 3D room and the flat painting stay in Comfort as "Earlier 3D room" and "Earlier painting".
- New entrance: it plays over the live room on the same page (`/enter` renders `NookPage entering`, so the room is not remounted when you reach `/nook`). The hall (`entrance-hall.webp`, the closed-door art with the arched doorway cut to alpha) opens onto the real room; the camera pushes through, walks on (dolly with matched zoom so the plate's edges never show) and sits; the armchairs and the room controls arrive with the seat. Skip with the button, Esc or S; reduced motion goes straight to the seat with a fade.
- Window menu: the menu's parts are panes of old glass in wooden muntins, with the view outside behind them.
- Full e2e (130) and unit tests pass; checked in browser emulation at 3954×1281, 1600×900 and 390×844.

## 2026-12-09: round 3 (Auson's screenshots: drapes, clicking, props)
- Clicking: the room was hit-tested with the old painting's coordinates, so targets were off. Now one per-frame target (desk object, gramophone, book, curtains, then place) drives the cursor, a small label by the pointer, and the click. A click or tap waits two frames so it acts on what is under it, not the last hover.
- Curtains: clicking them draws or opens them. They are hit-tested at their own depth so the target follows them as the view moves.
- Desk props stand back from the front edge, each with a soft contact shadow. Book blocks are shallower with leather and page textures. The ladder foot is on the floor, and the gramophone is off the hearth slab with duller, aged brass.
- Window menu: the top of the menu is now a window (view tinted by the chosen hour and weather, rain or snow on the glass, glazing bars, velvet curtains that close when Drawn is chosen), with the controls on the panelling below.
- Checks: tsc, 23 unit tests, build, budget, e2e (desktop-1440 and phone-390: 50 passed, 2 skipped). Screenshots at 1600×900, 3954×1281 and 390×844 in browser emulation only.

## 2026-12-09: design polish (branch `claude/design-polish`, on top of PR 13)
- Design critique of the welcome screen, the nook and every room menu at 1440×900 and 390×844. Fixes:
  - Top bar: Sound, Comfort and Leave sit in one brass-edged bar with a backing, so they read as controls over the ceiling art; the sound button shows a lit dot when on, and Comfort shows as pressed while its panel is open. Larger wordmark on phones.
  - Room menus: one consistent way back, a bordered pill ("← Return to my chair", shortened to "← My chair" in narrow frames; the accessible name is unchanged). The title scales with its frame instead of wrapping.
  - Bookshelf: unchosen shelf labels are dark with brass edges instead of bright parchment tiles, so the chosen shelf and the books lead. On phones the labels are one swipeable row, so books are visible without scrolling.
  - Gramophone: on phones "Mute all" wraps under the volume slider instead of being cut off by the frame.
  - Desk: "Open my journal" is a brass button instead of plain text.
  - Welcome: a soft shadow behind the words and brighter body text, so they don't sit on the door's carving.
- Screens: `docs/screens/design-polish-before-after.png`, `docs/screens/polish-*.png`.
- Checks: tsc, 23 unit tests, build, budget, e2e on desktop-1440 and phone-390 (50 passed, 2 skipped), run in installed Microsoft Edge with software WebGL. Browser emulation only.

## 2026-12-09: round 4 (Auson's iPhone portrait screenshots)
- Look around on touch: drag the room under your finger to reach every side (bookshelf to gramophone) in portrait. A drag never opens anything; a tap still does. Pinch zoom is left to the browser.
- Entrance: the doors stay shut with a magic effect (light tracing the arch as the room loads, glowing sigils, gold motes through the seam) until the room has fully loaded and drawn a few frames; then one move in, now 3.9 s. It never waits more than 9 s at the door. The walk is shorter on portrait phones, where the narrow view magnified the painting until the lamp tore.
- Armchairs step out of view on portrait screens, where they crowded the Room menu.
- Window menu: the frame art is drawn over a glazed arched head, so the tracery is filled with glass and sky (tinted by hour and weather), not open to the room. The pane sits straight under it; the title and controls are on the panelling below.
- Checks: tsc, 23 unit tests, build, full e2e (123 passed, 7 skipped). Browser emulation only (390×844 touch, 1600×900); not tested on a physical iPhone.

## 2026-12-09: the Quillwalk Library series (branch `claude/awe-pass`)
Owner's brief: "make this an awesome and awe inspiring website… colors and fonts can also change… design an even more appropriate and appealing logo and opening page." Reader: broad, all ages. Logo: refine the quill. Opening: an atmospheric threshold plus a way to learn more.

- **One room.** The layered photographic room is the only room. The 3D room, the illustrated (painted) room, the room choice in Comfort and their 14 old GLBs are gone; an old saved choice is forgotten (environment store v4). The book and reader backdrops are the layered room's own plate, blurred. Unused painting files were removed. The photoreal master and its maps stay, because the room scripts are built from them.
- **New world: a publisher's series.** Flat offset colour, one colour per kind of story (gothic oxblood, science-fiction teal, fantasy green, mystery indigo, romance rose, adventure rust), series ink and jacket white, and one live-state marigold used only for "selected / on". Young Serif for display, Schibsted Grotesk for UI and series furniture, Literata for reading (Playfair Display and Inter removed). Buttons are flat, square-cut slabs. There is no glass and no glow, and selection, caret, scrollbars and focus are themed.
- **Logo.** The quill redrawn as a colophon: a slim feather with notched barbs whose nib writes a path. It sits beside the "Quillwalk" wordmark in Young Serif, outlined to paths, as inline SVG that takes the text colour. New favicon (SVG) and touch icons (PNG 180/192/512).
- **Opening page.** The page is one jacket. The ink head carries the lockup and "How it works". The white title band carries the headline with its last line in oxblood, one line of copy, and "Enter as a guest" plus Sign in / Create account. Along the foot stand the eight real volumes on a ledge: they settle into place, lift when pointed at, and choosing one steps you in and opens that book. Below it: three steps and the prototype note. Phones get a swipeable shelf.
- **Covers.** Every work is a numbered volume (No. 01–08) in three bands, genre / white title band / genre, with its own drawn emblem: bat, bolt, clock, heart, star, magnifier, linked rings, compass star. They are used on the opening page, the shelf and the book page.
- **Nook chrome.** A flat ink bar with the colophon, Sound / Comfort / Leave with drawn icons, and the room menu as ink slips that turn marigold when chosen. Leave keeps you signed in; signing out asks first.
- **Book and reader.** Jacket-white pages with a genre-colour band, spine and drop cap. A bookplate made out to your character faces Chapter One. A blank facing page keeps chapters opening on the right. Large text drops justification. The decision line is a tinted band, not a side stripe. Fixed a pagination bug: the page body stretches to fill the leaf, so its scrollHeight never reads under its height, and every paragraph was getting a page of its own. The fit check now adds up the blocks themselves.
- **After the finish review** (impeccable-finish-reviewer, 8 material fixes):
  - The book page is now the volume's own colour, flat, edge to edge, under an ink bar reading "No. 01 · Gothic". The blurred room photo is gone from the book page and the reader, which now sits on series ink.
  - Inside the carved room frames, the panel content takes the series: a jacket-white title band, flat ink chips in Schibsted, and marigold for the chosen one. There are no brass gradients or glowing headings.
  - Phones see the eight volumes spine-out, so the whole series fits across one screen.
  - The cover emblems are redrawn as filled printed devices, each from its own book: bat, galvanic spark, clock, keyhole, twister, magnifying glass, sealed letter, X marks the spot.
  - Reader: the page before the choices keeps its prose, and only the last two lines or so travel with the choices. There is a new e2e check for this on a phone. The leaf is jacket white, set ragged-right instead of justified, and the text-size control uses drawn minus/plus icons.
  - Kept against the review: the warm glow at the entrance doors, which the owner asked for.
- Checks: tsc, 17 unit tests, build, budget (initial JS 126 KB gzip), full e2e in Edge across five sizes (117 passed, 3 skipped), axe clean, `impeccable detect` clean, `impeccable first-viewport` ok at 1440×900, 1280×720 and 390×844. Browser emulation only.

### 2026-12-09: the room, looked at closely
Owner's note: assets clash and sink into each other; the gramophone sits on (and merges into) the floor; the lamp clashes with the desk and floats at its edge.
- **Jagged desk edge fixed.** The room plate is lifted into a relief by its depth map, and its coarse grid put the desk's end on a staircase whenever the view moved. Now the near depth is dilated by a few pixels and the grid is twice as fine, so near edges ride on their own depth and the stretch falls on the floor behind.
- **A sideboard (new asset).** A walnut sideboard with its mantel clock stands against the back wall between the door and the window, cut from the master the room was made from, so it carries the room's own light. The gramophone now stands on it, where the master had a wireless set, instead of on the floor in front of the fire. The hearth is clear again, and on phones the gramophone is now in view.
- **The desk composed.** The lamp stands on the desk (no longer half over its back-left corner) with a reading stack under it. The inkwell and cup sit towards the sitter, the hourglass and armillary back-right: no longer one row along the back edge.
- **The mantel dressed.** A compass clock, a brass globe and a framed map (from the same master) stand on the bare shelf, each at its own depth along the receding wall, so they keep their places as the view moves.
- **The ladder, remade.** Owner's note: the ladder sank into the floor, its hooks sat badly on the rail, and it did not look like the painting. It is now a new Meshy model made from the painting's own ladder (walnut stiles, flat treads, brass hooks and wheels; 54 credits, see `ASSET_PROVENANCE.md`). It is turned so its hooks face the shelves, and its lean is solved at every position so the rail sits inside both hook slots while its wheels stand on the floor the plate shows (the floor rises about 3 cm from front to back). The rail is held off the bookcase on three brass brackets and ends where the bookcase meets the back wall, and the ladder no longer rolls past that point.
- Checks: tsc, build, e2e 117 passed / 3 skipped.

### 2026-12-09: the window opens on other worlds; fire, lamp and sound
Owner's note: the curtains clashed with the new sideboard; they wanted animated scenes outside the window that can change (a siege, a dragon attack, a harbour with ships sailing off, rolling hills and a waterfall, a snowy mountain, a moon base, a view of a planet falling away, a space battle), with times of day and weather; more music and ambience on the gramophone to match the scenes; a fire that can be put out and lit, with a flame colour; and a lamp with colours that can be turned up and down.
- **Curtains.** They now hang 12 px outside the glass, clear of the sideboard, on a rod that spans just the window. Drawn and open click targets follow them.
- **Nine views outside** (`WindowScene.tsx`, `windowScenes.ts`). Six Earth scenes, each painted at morning, afternoon, sunset and night (the paintings cross-fade as the hour changes), and three space scenes. All are Meshy paintings (354 credits, see `ASSET_PROVENANCE.md`) brought to life in one shader:
  - Masks painted from each picture make the water ripple and glint, the falling water run, the fires flicker and smoke, and the moon base's pad lights blink.
  - Each scene has its own life. In the siege, trebuchets loose burning shot that bursts on the castle. A dragon (a sprite with beating wings) flies a figure of eight and breathes fire on the town. Tall ships put out past the lighthouse and dwindle to the horizon, and at night the lighthouse beam sweeps the sea. Wind tears a plume of snow off the peak. A lander lifts off the moon. Earth, then a ringed giant, falls away behind the station. Fighters streak across while the fleets trade fire. Birds cross the sky by day.
  - Weather is drawn over the Earth scenes: a cloud deck, rain, snow, and (only if allowed) a slow soft glow of lightning. Space has no hour or weather, and the menu says so instead of offering them.
  - Reduced motion, or "Animated fire and weather" turned off, holds all of it still.
- **Window menu.** A picker with a painted thumbnail of each view. The pane at the top of the menu shows the chosen view at the chosen hour.
- **Fire.** "Put the fire out" lets the flames die over a second or so, leaving dark coals and a glow of embers in the chosen colour; "Light the fire" brings it back. There are eight flame colours (natural, gold, crimson, rose, violet, blue, teal, green). They tint the flames, their glow on the back of the firebox and the room's firelight, but not the stone jambs, and they turn the short way round the colour wheel at a steady pace.
- **Lamp.** A switch, a brightness slider and six bulb colours (warm, candle, daylight, rose, emerald, moonlight). The cream shade takes the bulb's colour and glows with it, a soft pool of that light falls on the desk, and the lamp's light in the room follows.
- **Sound** (all synthesised, nothing to license):
  - Music: eight styles composed live (`music.ts`): By the hearth, Nocturne, Minstrel, Highlands, Sea air, War drums, Starlight, Battle stations. Each is a key, a chord progression, a pulse and instruments made from oscillators and noise (harp, piano, pads, whistle, recorder, drones, accordion, brass, bells, bass, drums), with a seeded melody that leans on the chord tones, played in a generated hall reverb. "To suit the window" (the default) follows the view, a style can be chosen instead, or none.
  - Outside the window (`sceneAmbience.ts`, a new "Outside the window" level): birdsong by day and crickets and owls by night, the din, drums, horns and crashes of the siege, a dragon's roars and the town bell, waves, gulls and creaking timbers, the waterfall's rush, mountain wind, the moon base's hum and beeps, a ship's engines, lasers and explosions.
  - The fire's sound dies away when it is put out. A soft limiter on the master stops anything clipping.
  - Levels were measured in a browser and balanced: each scene about 0.03 RMS, music about 0.09 RMS at the default mix.
- Checks: tsc, 17 unit tests, build, e2e in Edge across five sizes (137 passed, 3 skipped as before; new tests for the scene picker, fire on and off, lamp colour and music choice), bundle budget ok (lazy room chunk 93 KB gzip). Visual checks by capture at 1440×900 and 390×844 under SwiftShader. Browser emulation only; sound levels were measured, not listened to.

### 2026-12-09: clean edges and a finer room
Owner's note: rebuild any asset worth rebuilding so the site stands out, and fine-tune whatever needs it, for example the white on the edges of the window frames and viewports.
- **The window frame, clean.** The plate is half the painting's resolution and its glass mask came from the depth pass, so a rim of the painted white glass ran along every glazing bar and sat in the points of the tracery. The window is now drawn from the full painting (`window-frame.webp`, `scripts/make-window-frame.py`): glass keyed out by colour, every edge pixel given the colour of the nearest wood, and laid over the plate on its own relief and grid so the two meet exactly. Twice as sharp, and the view runs right up to the wood. The sill no longer shows the view through it.
- **Menu frames.** All five frames had magenta left from their chroma-key cut along their edges, and in the window frame's tracery it showed as pink spandrels. They are despilled (`scripts/defringe-frames.py`), and the tracery now opens onto the view. The pane's glass sheen is fainter, and gone in space, where it read as white streaks over the stars; the rain on the pane is lighter.
- **Sprites.** The ship no longer sits on a pale cut-out patch of sea. The ringed planet's night side is solid, so it hides the stars behind it.
- **Gramophone (new Meshy model, 39 credits).** An Edwardian horn gramophone with a fluted brass tulip horn, carved walnut cabinet, crank and record, made from a generated reference with image-to-3D and compressed to 684 KB. It is turned three-quarters to the room, and held to a satin finish so its varnish no longer mirrors the window as white streaks.
- **Hourglass.** Its bulbs were painted milky white. Now they are clear glass, faint face-on and bright at the rims, with real sand inside: the rest settled in the upper bulb, a heap in the lower and a thread falling between. It runs down over two and a half minutes; turn the glass over and it runs back (`hourglass.ts`).
- **Bookshelves.** Set out as a library's are: runs of a set in one binding and one height, the last volume of some runs leaning into the gap, now and then a few laid flat. Spines darken towards their heads in the shelf's shadow, and the page edges sit in shadow instead of showing as pale strips under and above the books.
- Checks: tsc, 17 unit tests, build, bundle budget ok (lazy room chunk 95 KB gzip), e2e in Edge across five sizes. Captured at 1440×900 (2x) under SwiftShader; browser emulation only.

### 2026-12-09: book nooks, doorways into other worlds
Owner's note: the illustration had little doorways into other worlds on the bookshelf; place them as there, ajar, open and animated. Also asked for a preview they can open remotely: `claude/awe-pass` is pushed and Vercel builds a preview of each push (the branch link follows the latest).
- **Seven book nooks** stand between the books where the illustration has them: down the first bay a lantern-lit waterfall grotto, a long vaulted library and a jungle waterfall through a fretwork frame; in the next bay a lamplit alley and a canal street side by side, then a twilight garden and a moonlit cloister by the ladder. Each is a carved arched frame (Meshy art, keyed) set on the shelf and turned a little to the room, with the world standing behind its doorway so moving your head looks further in.
- **Ajar and alive.** Two small walnut doors hang in each doorway: the near one stands open, the far one ajar, and both breathe a little on their hinges as if a draught came through. Inside, water falls in strands and ripples, lamps flicker and light their surroundings, mist drifts, fireflies blink and dust turns in the light (one shader, `BookNooks.tsx`; what moves where is set per world in `nooks.ts`). The world's light falls on the books either side.
- **Point at one** and its doors swing wide and the world comes up brighter; the label reads "Step into …", and clicking opens that volume (grotto: Wonderland, library: The Time Machine, falls: Treasure Island, alley: Dracula, canal: Sherlock Holmes, garden: Pride and Prejudice, cloister: Frankenstein). Reduced motion keeps the worlds and doors still.
- The books leave each nook its stretch of shelf (`makeBooks` takes the gaps). None stands in the last bay: the room plate's own shelf edges hide what is on its shelves from the chair.
- The reduced-motion journey test opened a hard-coded port; it now uses the configured address.
- Checks: tsc, 17 unit tests, build, e2e in Edge across five sizes (132 passed, the 5 failures were that hard-coded port, now fixed and passing). Captured at 1440×900 (2x) under SwiftShader.

### 2026-12-09: the doors again, and nothing sinks
Owner's notes: prefer the door landing page; the ladder sinks into the floor; the hourglass sinks into the table when turned over; the ink bottle sinks into the desk; the window's animation and weather are poor (could they be videos?); the fire no longer moves and looks poor.
- **The opening page is the closed doors again**, as the owner preferred: the entrance art full screen, the wordmark, promise and way in centred over a soft pool of shadow, "How it works" below. The front list of covers is gone from it (the series stays on the bookshelf).
- **Nothing sinks.** The room's relief comes from an estimated depth map, and on the desk top and the floor it read a few centimetres high in places, so the painted surface hid the feet of what stands on it (the inkwell's foot, the ladder's wheels as it rolls, the hourglass). There the relief is now set back a little along each ray from the camera: the picture is exactly the same, but it can no longer cover the objects. The shelves and the fireplace keep their depth, so books and the grate are still hidden where they should be.
- **The hourglass** turned about its middle but was set down by its foot, so it finished half into the desk. It now lifts, turns and lands on the desk.
- **The fire** moves again: the painted firebox in the relief had come to sit in front of the fire layer and hid it; the layer now draws over the firebox. A filmed loop is to replace it (docs/VIDEO_BRIEF.md).
- Checks: tsc, 17 unit tests, build, e2e in Edge across five sizes (137 passed, 3 skipped). Captured under SwiftShader.

### 2026-12-09: book nooks rebuilt after the illustration
Owner: "the books portals and mini world entrances are not right". Compared with the illustration: there the nooks are broad carved arches built into the shelves in place of a run of books, lit from within; ours were small door-slabs set at an angle among the books, half hidden by the books in front of them (the bookcase runs away from the chair), with little doors that made them read as more books.
- **Built into the shelf face**, flush, in place of a run of books. Since the bookcase is seen at a steep slant, each is made longer along the shelf by just the amount the slant narrows it, so from the chair it reads as an arch of the illustration's proportions. Five, as in the illustration (grotto, vaulted library, jungle falls, lamplit alley, garden), down the first bay and in the next.
- **No doors.** The world is drawn on a backdrop 55 cm behind the arch, facing the chair: it is never seen at a slant, and moving your head looks into it like a window into somewhere bigger than the shelf. The jambs shade its edges like a deep niche. Worlds at twice the resolution (768 × 1152).
- **Light** spills onto the books either side and fades out well before the edge of its plane (it showed as a box before).
- Canal (Sherlock) and cloister (Frankenstein) nooks retired for now; their art stays.
- **Video:** the owner can make clips with Gemini (Veo) or ChatGPT (Sora). docs/VIDEO_BRIEF.md lists each clip: file name, the painting to upload, the prompt. The room will loop them seamlessly by crossfading two copies half a cycle apart.
- Checks: tsc, 17 unit tests, build, e2e in Edge at five sizes (137 passed, 3 skipped).

### 2026-12-09: the entrance, one set of doors and a portal
Owner: "Entrance is flawed: why do two sets of doors open and then glitch?" Cause: the welcome page shows one painting of the doors, the entrance cut to a second painting (the hall) and swung leaves cut from a third. The live room was shrunk into the doorway with a CSS transform and grown to fill the screen, which jumped when the hall faded.
- **One set of doors.** The entrance opens on the welcome page's own doors: the same art, framed exactly as the welcome page frames it, with the same scrim. Pressing Enter changes nothing on screen but the words.
- **A portal, not a corridor**, as the owner suggested:
  - while the room loads, light traces the arch and gathers at the seam
  - the doors part onto a well of turning gold light that spills onto their edges
  - you are drawn through into a flood of light
  - it clears with you settling into your chair in the nook, already whole
- The room is never shown squeezed or half-made, and the hall art (entrance-hall.webp) is no longer used. 3.6 s after loading; Skip, Esc and S as before; reduced motion goes straight to the seat.
- Unit tests for the new shots, including that the hall never goes before the light covers the screen.
- Checks: tsc, 18 unit tests, build, e2e in Edge at five sizes (137 passed, 3 skipped), stills at each moment on desktop and phone, and a real-time run.

### 2026-12-09: the window menu, whole
Owner (phone screenshot): "why does window menus look like this? Why is there curtain in the window and why is the menu not encompassing the entire window matching the shape?" Causes:
- The frame art was nine-sliced around the panel and stretched, with a separately glazed rounded head drawn under it. On a phone the rounded head stuck out above the pointed arch.
- The view was drawn twice, at two scales.
- A sticky pane with painted curtains covered the controls as they scrolled.

Now the menu is a section of the panelled wall with the window set into it:
- The carved Gothic window is drawn whole, at its own proportions, never stretched.
- The chosen view shows behind its glass (head, quatrefoil and side lights), tinted by the weather, with rain or snow on the glass.
- The controls sit on the panelling below and scroll freely. Nothing hangs outside the menu.
- No curtains in the menu: "Drawn" closes the room's own curtains.

Checks: tsc, 18 unit tests, build, e2e at five sizes (137 passed), stills on phone and desktop.


### 2026-12-10: fal set up for asset generation
Owner: "you can allow it for quillwalk-frontend-lab" (fal's API, ADR 0003).
- `npm run fal -- --prompt "..." [--name x] [--endpoint ...] [--input '{...}'] [--yes]` generates source art into `fal-jobs/` (git-ignored). Without `--yes` it is a dry run.
- `@fal-ai/client` 1.11 as a dev dependency. `FAL_KEY` in `.env.local` only, never `VITE_`. Nothing in `src/` uses fal.
- Verified on 2026-12-10 with one owner-approved test image (`fal-ai/flux/dev`, square_hd, request 01a25e95-ed16-73a3-9750-dbc3c100b7a1, about $0.03): an Edwardian brass lamp, in `fal-jobs/` only. It does not ship.

Checks: tsc, unit tests, build and budget, plus a dry run of the script.

### 2026-12-10: fal script takes paintings and makes video
- `--file <field>=<path>` uploads local frames (for example a painting as Veo 3.1's first and last frame), every output file is downloaded (video as well as images), and `--resume <request id>` fetches a finished job without resubmitting.
- Checks: dry run of a Veo 3.1 Lite loop from `fire.webp`, a resume of the test lamp job, and one upload to fal storage (free). No video has been generated yet.

### 2026-12-12: ultrawide framing, armchair arms, and a faster test run on software rendering
Owner: "cannot see the top and span to top and the armchair arms have floor and other still on them and they are cutoff."
- Ultrawide: on a window wider than the painting the pointer's height now steers the view over the room's whole height (cornice to rug), with a 30 px reserve so the painting's edges never show. 16:9 and narrower are unchanged.
- Armchair arms re-cut from the master by `scripts/clean-armchairs.py` (hand-traced outline, GrabCut on a narrow band), trimmed to the arm. No floor, rug or skirting. Sized and placed whole in each corner. Evidence in `docs/evidence/ultrawide-fix/`.
- e2e had stopped finishing inside CI's 25 minutes: on a software renderer (SwiftShader) the room drew continuously at about 1 frame a second and starved the page. Now, when `isSoftwareRenderer()` is true (`webgl.ts`), the room draws on demand (`layered/lowPower.ts`: on input at most twice a second, on a changed setting, a frame or two a second during the entrance walk, nothing while a panel is open), at half resolution, with a quarter of the relief's vertices and no environment blur. GPUs are unchanged.
- CI runs one job per viewport (`check (desktop-1440)` and so on) so the 28 specs x 5 viewports run side by side. Static checks run in the first job.
- `reader.spec`: on a 360 px phone the shelf (opened when returning from a book) covers the Room menu, so the test closes it first.
- Local e2e on 4 cores: 137 passed, 3 skipped, 0 failed (17 min before the split). Pinning the run to one core (`taskset -c 0`) reproduces CI's timeouts, and is the way to check changes to this.

## 2026-12-13 · Nook asset baseline

Created the local asset branch from PR 19 and merged the PR 15 inbox. Captured the landing, five travel frames, three chair viewports and the bookshelf transition on port 4181 with Edge Chromium. Inventoried 164 files and estimated the initial costs per asset. Typecheck, 12 unit tests, production build and bundle budget passed. Physical 4K, physical phone and Safari checks were outside this baseline. Phase 1 is pending owner approval and balance checks.

## 2026-12-13 · Nook asset Phase 1 trials

Produced local previews for the left armchair, detective, fire and three seconds of Blender travel. Recorded visual failures and measured file sizes in the inbox. All five video encodes played in Edge Chromium. The connected Meshy account showed 1,558 credits. Fal Clarity was dry-run only because the billing endpoint returned HTTP 403. The wall preview and Phase 1 approval remain pending.

## 2026-12-13 · Landing wall trial

Completed the approved 2× fal Clarity test and encoded the 5760 × 2469 PNG and WebP sizes. The door and seven sampled openings registered, with visibly sharper surfaces. Fine carvings and spine marks differ in the close-up. The comparison and overlay are in the inbox. Reviewed the 100% and 200% crops and recorded an estimated $0.48 charge. Phase 1 is at the owner review gate.

## 2026-12-13 · P0 work and review

Revised the landing wall, rendered a 10-second native 4K entrance, and built a meshopt room with chair and shelf cameras. Prepared eight room cut-outs, the empty shelf, eight figure rigs and seven layered worlds. The inbox manifest lists remaining appearance failures and test evidence. Typecheck, 12 unit tests, production build and bundle budget passed. Playback and model loading were checked in Edge Chromium. Physical devices, Safari and integration into the live room remain unverified. Waiting for the P0 review decision.

## 2026-12-13 · P0 refinement

Reused the existing Nook artwork to refine 19 candidates in the owner-approved pass. Rebuilt the travel lighting and surfaces, added real desk geometry and coffer detail, and removed ladder and sideboard background remnants. Repaired the shelf boards, added joint underpainting and cleaned the parallax transitions. Typecheck, 12 unit tests, production build and bundle budget passed. Review and media evidence are in the inbox. No provider jobs were submitted during this pass.
## 2026-12-13 · P1 assets and P2 polish

The P1 pass produced eight portal door images, an unchanged-composition room shell upscale, the revised fireplace loop, 27 window views, five smaller GLB props, four shelf lamp layers, 16 book bindings and a book mesh, and a trace of the original Quillwalk logo. P2 added separate ladder and rail layers and rendered the five existing 9-slice menu frames for inspection. Optional window loops were deferred.

The review evidence includes registered still comparisons, alpha proofs, Blender prop checks and a two-copy fireplace loop. Chromium loaded and rendered six GLBs and decoded all three fireplace videos. Both delivery encodes measured RGB 0 in the top 100 rows. TypeScript, 12 unit tests, the production build and bundle budgets passed.

The room shell still needs fresh depth inference and registered cut-outs. The supplied door images are opaque, and the Nook crop shows only the foreground arm of the chair. Live visual checks are still open for the door alignment, fire brightness, prop lighting and contact, and the 4K shelf book row. The visual inspection covered review sheets and selected detail crops. A complete 100% and 200% pass, Safari, a physical 4K display and a real phone remain untested.

The batch is in review. All revised files are in the asset inbox. Submitted-job cost is estimated at $1.365, all from P1. No Meshy credits were used.

## 2026-12-13 · Optional window loops

Added twelve masked afternoon and night window loops across the six places with time-of-day variants. Each has a six-second, 720 × 1080 MP4 and WebM and a WebP poster. FFprobe, decoded seam measurements and Edge playback checks passed for all 24 encodes. The contact sheet compares five phases across each loop. No paid jobs or app integration were needed. Safari, physical display and phone checks and live window compositing are pending.

## 2026-12-14 · Nook Round 2

Merged the updated source brief, then submitted the original 10-second travel clip once to fal and generated the seven landing worlds locally. All 18 delivery encodes passed FFprobe and Edge playback checks. The travel retains the source timing and has sharper contours in selected areas, but the current landing crop does not align at frame zero. The little-door packages include posters, three depth layers apiece, hinged leaf layers, parallax and two-copy proofs. Live integration, Safari, and physical 4K and phone checks remain open.

## 2026-12-14 · Nook Round 3

Produced a 6048 × 2400 candidate for the actual 2.52:1 bookshelf opening. Added walnut pilasters while preserving the original picture proportions, then encoded a master and two WebP siblings. The new layout, empty candidate, existing layer mappings and scaled book are in N-SHF-30. The rail-only cleanup, new layer cuts, seam-free reassembly and live review remain open.
