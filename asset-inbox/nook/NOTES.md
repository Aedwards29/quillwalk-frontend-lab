# Timeless Reading Nook asset notes

The Phase 0 baseline is based on PR 19 with the PR 15 asset inbox merged. The travel overlay ignores the query time on this checkout. The five baseline screenshots show the live overlay after seeking the video to the specified times in Chromium.

The Bookshelf mid-swing capture shows the edge of the floor and the room dropping away. A future integration will need to align the replacement room geometry and shelf opening with both existing camera poses and render the new room through the full transition. The existing picker appears at 4.8 seconds, so the travel timing needs to show the doors by then or Claude will need to adjust that cue to match the final cut.

The REA research, scene-pack and room-rebuild files under /mnt/project-files were unavailable in this Windows workspace. Repository reference art was available. Physical 4K, physical phone and Safari checks are pending.

## Phase 1 trials

The inbox contains four local prototypes and contact sheets. The registered shell filled the floor and rug behind the leather arm, but the contour needs smoothing. The detective has separate pivots and layers, but shelf slivers and joint overlaps still affect the resting pose. The fire needs more natural detail and an occlusion mask for the grate. The travel model holds straight shelf edges through the dolly, but foreground geometry obscures parts of frame zero and the corridor falls short of the reference finish. The Blender file and 72 PNG master frames are under the parent worktree at blender-work/nook-phase1/.

Both travel formats, both fire formats, and the detective WebM played in Edge Chromium. Physical phone, physical 4K, Safari, visual two-copy fire playback, and live room integration are unverified. The landing wall upscale is now in review. The central door and seven opening landmarks registered at the comparison resolution, and the result improves wood and leather sharpness. Some brass and carving shapes changed at 200%, and existing pseudo-lettering became more prominent. Use the contact sheet and overlay to decide whether the trial is worth refining. The raw master is in the ignored fal-jobs directory named in the sidecar.

## P0 review

The manifest records 20 P0 candidates, their review sheets, versioned sidecars and remaining acceptance failures. The work is in the inbox for owner review.

- **Landing wall.** The second take adds restrained surface detail to the original framing. It retains the sharpness-versus-fidelity tradeoff for review.
- **Travel.** There are 10-second 4K and 1080p editions in both codecs. The opening frame matches the centered crop of the wall candidate. The corridor still looks visibly computer-rendered next to the original. The full native PNG sequence and Blender file are under the original worktree at `blender-work/nook-p0/`.
- **Room swing.** The seven enclosure surfaces and recesses stay in view during the nine swing samples and the square-on proof. The ceiling grain stretches at the shelf end and the fireplace edge needs a better projection. The painted desk reads flat as the camera turns. Keep the shelf recess at the existing scene coordinates. Claude would need to wire both camera poses and remove the relief-specific room hide before testing integration.
- **Cut-outs.** The armchairs and desk are isolated, with a registered desk-free rug plate and white and magenta checks. The legacy ladder retains wall fragments, and the sideboard retains a soft contact shadow. The curtain artwork was a material texture. Its cut-out is a proposed layer placement for review.
- **Bookshelf.** The cleared wooden plate removes most of the duplicate art. Local repair still shows a board seam near the rope and a colored remnant under the rolling ladder. The eight rigs have joint metadata, but some retain source edge fragments or open at moving joints. The seven worlds keep their original shelf placements. The second parallax pass anchors the frame edges, but interior depth seams remain visible at stronger displacements.
- **Checks.** The room GLB decoded and rendered in Edge Chromium with 64 visible triangles at the chair pose and both named cameras. The preview videos were checked in the same browser. There was no physical 4K, phone or Safari test. The REA research and external reference packs are still unavailable in this workspace.

The versions with two takes need an owner decision before another attempt. The brief calls for approval before a move to paid video or another cost rung. P1 remains at its review gate.

[Asset manifest](manifest.json) · [Figure strips](P0-figure-rigs.png) · [World strips](P0-book-worlds.png)

### Technical results

All 38 P0 video files tried in Edge Chromium decoded and could seek to their middle and end. Four travel encodes are 24 fps with no audio and begin on keyframes. The native 4K MP4 and WebM measure 13.40 MB and 10.36 MB. The 1080p pair measures 4.78 MB and 3.71 MB. At the opening, the unencoded frame equals the centered landing crop. The decoded MP4 averages a 2.92-level RGB difference on a 960 × 540 comparison.

The room topology check passed after increasing clearance between the floor and rug. The checker flagged the contained preview shelf and rug and the −0.615 m floor height relative to the chair-camera origin. The preview shelf is separate from the export. The room and travel require art review at physical display size. Full visual inspection of all individual masks at 200% remains pending.

## P0 refinement review

- The travel render has cropped Quillwalk spine ornaments, brass sconces, overhead ribs and walnut floorboard joints. The opening still uses the selected landing wall. The corridor is richer, though the end doors and repeating spines still read as stylized.
- The room has a modeled desk over the desk-free floor bake. The corner between the mantel and the wall holds together in the chair render. The ceiling above the shelf uses local wood infill and modeled coffer trim. The topology check passed without geometry errors. Contained trim and the camera-relative floor height were retained deliberately.
- The ladder cut-out has open gaps between its rungs. The sideboard’s floor shadow was removed. The latest front layer stacks the registered desk and arms while the existing runtime props supply the ornaments.
- The shelf plate restores the board through the old rope opening and the real wooden rung in front of the garden recess. Small local repair marks remain.
- Figure rigs have inset support behind moving joints and the climbers have a continuous fitted rope. The worlds now move on rigid planes with better matched hidden colors and a feathered stationary book rim. Some extreme-motion seams still show.

The full travel sequence, source texture crops, Blender scenes and intermediate renders are in the ignored parent worktree under `blender-work/nook-refine/`. Integration, physical displays, phone hardware and Safari remain unverified.

[Refined room swing](N-RM-01/N-RM-01_v03-swing.png) · [Refined figure proofs](P0-refined-figure-rigs.png) · [Refined world proofs](P0-refined-book-worlds.png)

### Refinement verification

Edge Chromium loaded the 1.42 MB room GLB and rendered 3,146 triangles at the chair pose. It played and sought all 57 inbox videos tested, including the 19 revised travel, figure and parallax previews. The four refined travel encodes run for 10 seconds at 24 fps without audio and start on keyframes. The 4K files are 13.60 MB and 12.24 MB. The 1080p files are 5.07 MB and 4.53 MB.

The unencoded opening frame equals the selected centered wall crop. Decoded H.264 averaged a 2.54-level RGB difference at 960 × 540. For the fifteen revised rig and parallax clips, the raw closing step stayed comparable to adjacent frames. The closer group composite shows where the now-stationary balcony and plinth sit. A blurred remainder under the climber rope and some joint and depth-mask edges still need close art review.

When integrating the room, use the GLB desk as the supporting surface and place the runtime props at the current desk coordinates. Review the change in camera projection with the renderer’s live framing.

[Recorded asset checks](manifest.json) · [Shelf reassembly comparison](N-SHF-00/N-SHF-00_v03-composite-check.png)
## 2026-12-13 · P1 and P2 handoff

- The manifest links each contact sheet and measured version record. The existing P0 review issues still apply.
- Match the eight portal candidates to the original caller's masking and placement. The original WebPs decoded as opaque. Review the Nook's cropped chair arm and fireplace at picker size.
- For the shell, run a fresh 16-bit depth inference, re-register the cut-outs and verify the areas behind the fire, window and desk before substituting the original shell.
- Use the existing firebox rectangle and screen blend with the six-second fire. Check the composite brightness in the room.
- Keep the original prop entry points, recheck the five revised meshes at runtime scale, and validate the fire-side lighting and surface contact.
- Drive the lamp texture from the indexed eight frames. Inspect the cut-out bracket edges in the live shelf.
- Bind the new book mesh to the atlas entries and review the full spine row at 4K. Clear the painted ladder and rail before adding the P2 layers to the shelf.
- Menu frame decisions at 2× in Chromium: bookcase — keep, gramophone — keep, window — keep, mantel — keep, blotter — keep. The inspected corners showed continuous edges.
- Optional afternoon and night window loops were deferred. Full-resolution visual QA for all exports, Safari, a physical 4K display and a real phone remain open.

## 2026-12-13 · Optional window loops

The twelve previously deferred loops are in N-RM-05 v02. Use the matching still or new poster as the static fallback and for reduced motion. The source masks keep the atmosphere outside the animated regions steady. Space views have a single still and fall outside the afternoon and night batch. Check live compositing before rollout.

## 2026-12-14 · Nook Round 2

Use N-TRV-02 for review in place of the rejected Blender corridor. The current center-cover landing wall and frame zero have a visible scale difference. Use the overlay to check the transition before substituting the video.

N-PRT-03 uses the existing seven opening rectangles. The world layers share a 540 × 810 canvas. Door leaves have their own crop and a hinge pivot in the metadata. The street leaf was sourced from the second street vignette on the same wall. Check placement and reduced-motion poster behavior in the live page.

## 2026-12-14 · Nook Round 3

Use `N-SHF-30/N-SHF-30_v01.webp` for the in-room shelf picture with the exact 2.52:1 opening. The plate retains its original proportions and adds pilasters at the sides. See `layout.json` for the new coordinates. The empty and layer candidates still need rail-only cleanup, fresh cut-outs and a live seam check.
