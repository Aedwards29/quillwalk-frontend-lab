# Video brief: clips to make in Gemini (Veo) or ChatGPT (Sora)

Use this to make the fire, weather, window views and book nooks move like film. Make each clip in Gemini
(**Video**, Veo) or ChatGPT (**Sora**) and save it to:

```
C:\Users\Auson\quillwalk-frontend-lab\video-in\<name>.mp4
```

Name each file exactly as given below. That's all you need to do. Claude trims each clip into a
seamless loop, compresses it, and puts it into the room. You don't need to edit anything.

## How to make each clip

- **Settings:** 8 seconds, 1080p (720p is fine), **no audio** (the room has its own sound).
- **Upload the picture** listed for the clip as the starting image ("image to video" / "start frame").
  The video then matches the room's own paintings exactly.
- **Paste the prompt** given for the clip. Every prompt ends with the same rules about the camera and
  looping, so keep them in.
- **Make two or three tries** of each clip and keep the best. Reject any that:
  - move the camera
  - add people
  - change the picture's composition
  - flicker
- **Weather clips** are made on pure black, with no picture uploaded. The room lays them over the window,
  so the black disappears and only the rain, snow or mist shows.

The rule line to end every prompt with:

> Locked-off static camera, no camera movement, no zoom, no cuts. Gentle continuous natural motion only,
> the same speed from start to end so it can loop. Keep the composition, lighting and painting style of the
> image exactly. No people, no text.

---

## 1. Fire (do this first)

| File | Upload | Ratio |
|---|---|---|
| `fire.mp4` | `C:\Users\Auson\quillwalk-frontend-lab\public\art\room\room-shell-2560.webp` cropped to the fireplace, or no image | 3:4 or 9:16 |

> A cosy log fire burning in a stone fireplace with a wrought-iron grate, seen straight on: tall golden
> flames licking up from glowing logs, embers pulsing orange-red underneath, a few sparks rising, warm
> light flickering on the soot-dark brick at the back. Photoreal, rich and warm, softly lit. Locked-off
> static camera … (rule line)

## 2. Weather overlays (no picture: on black)

| File | Prompt |
|---|---|
| `rain-glass.mp4` | Raindrops running down a window pane, seen close up against a pure black background: beads gather, then trickle down in wandering streaks, fine drizzle hits the glass. Only the water is lit, softly, from the side. Pure black everywhere else. (rule line) |
| `rain-fall.mp4` | Steady rain falling through darkness, fine silver streaks at a slight angle, some nearer and blurred, pure black background. (rule line) |
| `snow.mp4` | Soft snowflakes drifting down through darkness, large near flakes slightly out of focus, small far ones sharp, a gentle sideways drift, pure black background. (rule line) |
| `mist.mp4` | Slow wisps of pale mist and fog drifting sideways across a pure black background, soft and thin, never covering more than half the frame. (rule line) |
| `storm.mp4` | Heavy wind-driven rain lashing at a slant through darkness, gusts that come and go, pure black background. (rule line) |

Ratio 16:9 for all five.

## 3. Window views (upload the painting, 16:9)

Start with one per place, at the time of day shown. The other times of day can follow the same way.

| File | Upload (`C:\Users\Auson\quillwalk-frontend-lab\public\art\window\…`) | What should move |
|---|---|---|
| `harbour-afternoon.mp4` | `harbour-afternoon.webp` | Water gently rippling and glinting, moored boats bobbing slightly, gulls gliding far off, clouds drifting slowly. |
| `countryside-afternoon.mp4` | `countryside-afternoon.webp` | Grass and trees swaying in a light breeze, clouds drifting slowly across the sky, a few birds far off. |
| `snowpeak-morning.mp4` | `snowpeak-morning.webp` | Snow blowing off the high ridges, low cloud drifting through the valley, pines stirring. |
| `valley-sunset.mp4` | `valley-sunset.webp` | A river glinting in the low sun, mist settling in the valley, clouds slowly glowing and drifting. |
| `dragon-afternoon.mp4` | `dragon-afternoon.webp` | The distant dragon wheeling slowly in a wide circle, clouds drifting, banners on the castle stirring. |
| `siege-night.mp4` | `siege-night.webp` | Torches and fires flickering on the walls, smoke drifting up, distant figures too small to make out moving along the ramparts. |
| `moonbase.mp4` | `moonbase.webp` | Lights on the base blinking, a slow rover far off, Earth hanging still, stars twinkling faintly. |
| `spacebattle.mp4` | `spacebattle.webp` | Distant ships drifting and turning, faint laser flashes far off, nebula glowing gently. |

Prompt for each: *"Bring this painting to life: (What should move). Everything else stays still."* Then
add the rule line.

### Times of day and weather: what to make, and what not to

- **One clip per painting.** Each place already has a morning, afternoon, sunset and night painting, so
  make one clip from each: 4 clips per place. The room already crossfades between times of day, so it
  crossfades between the clips the same way. Start with **afternoon and night** for every place (the two
  most often seen), then add morning and sunset.
- **Weather is never baked into a view.** Rain, snow, mist and storm are the overlays in section 2,
  laid over whichever view is showing. 5 weather clips cover every place at every time, instead of
  4 × 5 = 20 versions of each place.
- **Lighting stays live.** Dimming for night, lightning flashes, and the window's glow on the room are
  drawn by the room itself over the clip, so they never have to be in the video.
- Space scenes (`moonbase`, `spacebattle`, `departure`) have no times of day: one clip each.

So a complete set is about 37 clips:
- 7 places × 4 times
- 3 space scenes
- 5 weather overlays
- the fire
- 5 nooks

That's too many for one sitting, because Gemini limits how many videos a day you can make. Do it in this
order: fire and rain first; then afternoon and night for every place; then the nooks; then the rest.

## 4. Book nooks (upload the world, 9:16)

| File | Upload (`C:\Users\Auson\quillwalk-frontend-lab\meshy-jobs\nooks\…`) | What should move |
|---|---|---|
| `nook-grotto.mp4` | `grotto.png` | The waterfall pouring, the pool rippling, mist rising from the spray, the lantern flickering. |
| `nook-library.mp4` | `library.png` | Lamps along the vaulted hall gently flickering, dust motes turning in the light, the polished floor's reflections shimmering. |
| `nook-falls.mp4` | `falls.png` | The jungle waterfall pouring, spray and mist drifting, fireflies blinking among the leaves. |
| `nook-alley.mp4` | `alley.png` | Gas lamps flickering, light mist drifting down the alley, wet cobbles glinting. |
| `nook-garden.mp4` | `garden.png` | Fireflies blinking over the path, lanterns glowing softly, leaves stirring in an evening breeze. |

Prompt for each: *"Bring this painting to life: (What should move)."* Then add the rule line.

---

## What Claude does with them

- **Seamless loops, with no editing for you:** the room plays each clip with a second copy of itself half
  a cycle apart and crossfades between the two. The seam never shows, even if the end of a clip doesn't
  match its start.
- **Compression:** each clip goes to web-sized video (about 1–3 MB).
- **Placement:**
  - the fire goes into the firebox
  - the weather goes over the window glass
  - each window view replaces its painting
  - each nook world plays inside its arch
- **Reduced motion:** the paintings still show when someone has turned motion down.
- **Records:** each clip is logged in ASSET_PROVENANCE.md as generated by you with Gemini or Sora, along
  with the prompt used.
