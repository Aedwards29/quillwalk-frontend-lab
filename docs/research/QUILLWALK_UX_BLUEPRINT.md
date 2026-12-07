# Quillwalk UX Blueprint

**Status:** proposal for approval, 7 December 2026. All flows run on mock data.

## 1. Journey

```
Welcome ─┬─ Enter as guest ──────────────┐
         ├─ Sign in (simulated) ─────────┤
         └─ Create account (simulated) ──┤
                                         ▼
                      Entrance (≤4 s, skippable; reduced motion = 300 ms fade)
                                         ▼
                      SEATED (armchair, default view) ◄────────────────┐
     ┌──────────┬──────────┬──────────┬──────────┬──────────┐          │
     ▼          ▼          ▼          ▼          ▼          ▼          │
 Bookshelf    Desk      Mantel     Window    Gramophone  Settings      │
     │      (resume)  (Coming Soon) (weather)  (audio)                 │
     ▼                                                                 │
 Genre → Book list → Inspect cover → Open book                         │
                                         ▼                             │
     Title page → World intro → Character → Preferences → Prologue     │
             (Express setup jumps straight to Prologue)                │
                                         ▼                             │
              READER: Chapter 1 → decisions → chapters ── Return ──────┘
```

Returning visitors land on a "Welcome back" card with two choices: **Resume "Dracula, Ch. 3"** or **Enter the Nook**.

## 2. Screen inventory

| ID | Screen | Rendering | Notes |
|---|---|---|---|
| S0 | Welcome | HTML over a still image of the room | Wordmark, tagline, three entry buttons, "Demo: no real account" notice |
| S1 | Entrance | Canvas camera move | Door opens into lamplight. Skip button in the top right. |
| S2 | Seated | Canvas plus the HTML Room menu | Hotspot chips. Room menu button (keyboard `M`). |
| S3 | Bookshelf | Canvas close-up plus an HTML genre rail | Genres as brass shelf labels |
| S4 | Book list | HTML list or carousel beside the shelf | Search and filter. Covers rendered from tokens. |
| S5 | Book inspect | Canvas: the book floats to the reader, who can rotate it | "Open", "Back" |
| S6 | Intro pages | HTML pages with optional page turns | Title, world, character, preferences, prologue |
| S7 | Reader | HTML only, canvas paused | See §6 |
| S8 | Mantel | Canvas close-up plus an HTML card | "Achievements: Coming Soon". Decorative items are labelled "Heirlooms of the Nook". |
| S9 | Window | Canvas close-up plus an HTML panel | Time and weather, Automatic or Manual |
| S10 | Gramophone | HTML panel | Channels and volumes, track list, mute all |
| S11 | Settings | HTML sheet | Motion, flashing, particles, sound, text size, contrast, language |
| S12 | Library | Shelf section "My Stories" plus an HTML list | In progress, completed, bookmarked |
| S13 | Fallback room | Static illustrated room with an image map, plus the HTML Room menu | When there's no WebGL, low memory, or the user chooses it |
| S14 | Error and recovery | HTML | Model failed, narrative failed with retry, missing story |

## 3. Interaction state machine

The states are: `welcome → entering → seated ⇄ {shelf, shelf.genre, shelf.inspect, desk, mantel, window, audio, settings} → opening → intro.{title, world, character, prefs, prologue} → reading → returning → seated`.

- Every state has a `BACK` event, and `Esc` always triggers it.
- Every state has a `HOME` event that goes to `seated` instantly.
- Camera tweens are interruptible. A new event cancels the current tween and starts from the camera's current pose, so the user can never get stuck.
- A watchdog sends the app to `seated` if any transition takes more than 3 s.
- The URL mirrors the state (`/nook`, `/nook/shelf/gothic`, `/book/dracula/setup/character`, `/read/:storyId/ch/3`). That keeps Refresh and Back correct.
- Reduced motion replaces every tween with a 150 to 300 ms cross-fade.

## 4. Seated camera

- **Look-around:**
  - Yaw is clamped to ±35° on desktop and ±25° on mobile. Pitch is clamped to −10° to +15°.
  - Damping is about 0.25 s, adapting Questopia's spherical damping.
- **Inputs:**
  - Mouse: drag, plus a subtle parallax as the pointer moves.
  - Touch: one-finger drag.
  - Keyboard: arrow keys look around, `Tab` cycles hotspots, `Enter` opens one.
- **Viewpoints:** predefined per hotspot in the room manifest (`cameraPose`, `target`, `fov`).

## 5. Layouts

- **Desktop (1440×900 and 1920×1080):**
  - The room fills the screen. A thin top bar holds the wordmark, Room menu, sound and settings.
  - The book list is a right-hand panel taking 40% of the width.
  - The reader is a two-page spread with a 62ch measure per page.
- **Laptop (1280×800):** same as desktop. The spread switches to a single page below 1200 px.
- **Tablet (768×1024):** portrait uses the mobile composition. Landscape uses a spread. Touch chips are always visible.
- **Mobile (390×844 and 360×800):**
  - The portrait camera faces the shelf and armchair.
  - The Room menu is a bottom sheet. Book selection is a horizontal cover carousel with a list toggle.
  - The reader is single-column scroll, with optional tap-to-page.
  - Targets are at least 44×44 px.

## 6. Reader

- Body type is a 17 to 21 px serif at line-height 1.6, with a maximum measure of 66ch. Headings use Playfair.
- **Settings:** size (5 steps), width (3), line spacing (3), theme (Parchment, Night, High contrast), font (Literata, Atkinson Hyperlegible, or the system font).
- **Controls:** previous and next page, a chapter list, bookmark, narration play and pause, a "Return to the Nook" button, and the settings sheet.
- **Decisions:** at a chapter or beat end, 2 to 4 choices appear as **inline marginal "paths"**. Each is a full sentence in italic serif with a small quill glyph.
  - "Write your own path…" opens a single-line field.
  - On submit, the choices become read-only, the chosen one is struck in gold, and a "the ink is drying" shimmer marks simulated generation.
- **Rereading is separate from deciding:** history is read-only, and only the newest beat has active choices. The submit button is disabled while a request is pending, which guards against double submits.
- **Streaming readiness:**
  - Text is appended paragraph by paragraph.
  - Pagination only reflows completed paragraphs. The in-progress paragraph sits in a growing tail that is never split.
  - The reader stays where it is unless they are at the end.
  - A cancelled request keeps the partial text, marked "interrupted", with Retry.
- **States:**
  - Loading uses skeleton lines.
  - Failure shows "The quill slipped. Try again", with Retry and Return.
  - Empty shows "This story hasn't begun".
  - Chapter complete shows an ornament, "Continue" and "Return to the Nook".

## 7. Loading and error states

- Progressive loading: the welcome still, then the low-detail room, then the high-detail room, then textures.
- If the 3D load takes over 8 s, show "Continue in illustrated room", which switches to S13.
- If a GLB fails, the static fallback for that object or room appears with a non-blocking toast.
- If audio is blocked, the play button shows "Tap to enable sound".

## 8. Accessibility alternatives

- The **Room menu** is an HTML `<nav>` listing every hotspot with its description from the manifest. It is the primary path for screen readers.
- The canvas has `role="img"` and an `aria-label` describing the room, and its hotspots are mirrored in the Room menu.
- A skip link jumps to the main content and the reader.
- Focus moves to each new panel's heading and returns to the invoking hotspot when the panel closes.

## 9. Wireframes (low fidelity)

```
DESKTOP SEATED                               MOBILE SEATED (portrait)
┌──────────────────────────────────────────┐ ┌───────────────────┐
│ Quillwalk        [Room ▾] [♪] [⚙]       │ │ Quillwalk  [♪][⚙]│
│                                          │ │  ┌─window──┐      │
│   ┌window┐     [mantel·Coming soon]      │ │  └─────────┘      │
│   └──────┘   ▒▒fireplace▒▒   ┌shelf──┐   │ │ ┌shelf──────────┐ │
│ [gramophone]                 │▮▮▮▮▮▮ │   │ │ │▮▮▮▮▮▮▮▮▮▮▮▮▮▮ │ │
│        (armchair arms, desk, lamp)   │   │ │ └───────────────┘ │
│  ( Resume: Dracula ch.3 )  └───────┘     │ │ (armchair, desk)  │
└──────────────────────────────────────────┘ │[Shelf][Desk][Win] │
                                             │[Mantel][Music][…] │
DESKTOP READER (spread)                      └───────────────────┘
┌──────────────────────────────────────────┐
│ ← Nook   Dracula · Chapter 3   🔖 ▶ Aa   │
│ ┌───────────────┐ ┌───────────────┐      │
│ │ text 62ch     │ │ text...       │      │
│ │               │ │  ✒ Follow the │      │
│ │               │ │    carriage…  │      │
│ │               │ │  ✒ Stay in    │      │
│ │               │ │    Whitby…    │      │
│ └───────────────┘ └───────────────┘      │
│        ‹ prev     p. 41 / 52    next ›   │
└──────────────────────────────────────────┘
```

High-fidelity mockups follow after visual direction is approved and the concept images arrive.
