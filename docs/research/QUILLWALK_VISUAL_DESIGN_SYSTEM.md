# Quillwalk Visual Design System (proposal)

The brand is preserved as verified in `Asset-Manager/BRAND.md` and `client/src/index.css` at commit `5cbe472`.

## 1. Brand assets to copy (on approval)

Copy these from `client/public/assets/`:
- `quillwalk-wordmark-on-dark` and `-on-light`, in .png and .webp
- `quillwalk-wordmark-compact-*`
- `quillwalk-icon-on-dark` and `-on-light`
- `quillwalk-icon-192.png` and `quillwalk-icon-512.png`
- `quillwalk-mark.jpg`

The wordmark is a navy quill whose nib turns into a winding path, with an ember-gold nib. It is set in a high-contrast serif, with "Living novels" in spaced gold.

## 2. Colour tokens

| Token | Value | Use |
|---|---|---|
| `--qw-night` | #0F0A14 | App background, night reader |
| `--qw-ink` | #1B1426 | Panels, body text on parchment |
| `--qw-parchment` | #F4E8D0 | Reader page, text on dark |
| `--qw-parchment-dim` | #C9B896 | Secondary text on dark |
| `--qw-ember` | #D4A84B | Primary accent, focus ring, chosen path |
| `--qw-ember-bright` | #E8C36A | Hover |
| `--qw-ember-dim` | #A8843A | Borders |
| `--qw-teal` | #3D8B8B | Secondary accent, links, progress |
| `--qw-burgundy` | #722F37 | Gothic genre, destructive actions |

Contrast to verify when implemented:
- Ink on Parchment is about 14:1 **[A]**.
- Ember on Night is about 8:1 **[A]**.
- Teal on Night is about 4.6:1 **[A]**, so it is fine for large text and UI. Check it carefully for body text.

Retire the off-brand `rgba(201,162,39)` gold.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Display | Playfair Display (existing) | Titles, chapter headings, the welcome screen |
| UI | Inter (existing) | Controls and labels |
| Body reading | **Literata** (OFL) [R] | Designed for long-form screen reading. Selectable alternatives are Atkinson Hyperlegible (OFL) and the system serif. |

Fonts are self-hosted, subsetted WOFF2 files, not a Google `@import`. That improves privacy, which matters for a UK and EU audience, and loading speed. **[Q]** Approve Literata.

**Type scale:** 1.25 ratio, with a 18 px reader base and 15 px UI base.

## 4. Spacing, radius and elevation

- Spacing follows a 4 px grid: 4, 8, 12, 16, 24, 32, 48, 64.
- Radius is 4 px for paper and 10 px for panels.
- Elevation is subtle warm shadows. Glass blur is used for at most one overlay layer, and is never stacked.

## 5. Components

- **Buttons:** Ember (primary), Brass outline (secondary), and Quiet text (tertiary).
- **Panels:**
  - Lantern panel: Ink at 88%, an ember hairline border, a parchment title.
  - Paper sheet: for anything in-book.
- **Chips and lists:** Hotspot chip, Room menu list, Book card, Genre shelf label (brass plaque).
- **Reader:** chapter ornament, path choice (marginal note), "Write your own path" field, progress ribbon, bookmark ribbon.
- **Status:** "Coming Soon" plaque, toast, skeleton lines, "The quill slipped" error card.

## 6. Genre themes (one engine, token sets)

Each theme supplies these tokens: `cover.cloth`, `cover.foil`, `cover.pattern`, `cover.grain` (the same shape as Casebound's `book.json`), `spine.type`, `ornament`, `page.paper`, `reader.bg`, `accent`, `transition` and `sound.profile`.

| Genre | Cloth / foil | Ornament | Reader background | Accent |
|---|---|---|---|---|
| Fantasy | Oxblood leather, gold | Knotwork border | Warm parchment | Ember |
| Gothic | Black leather, silver | Engraved arches | Night parchment | Burgundy |
| Sci-fi | Slate synthetic, pewter foil | Geometric rules | Cool grey paper | Teal |
| Mystery | Bottle-green cloth, brass | Case-file stamp | Manila | Brass |
| Romance | Ivory linen, rose gold | Floral corners | Ivory | Rose #B76E79 |
| Historical | Tan buckram, blind emboss | Map cartouche | Aged cream | Sepia |

## 7. Iconography

Use a single line-icon set: Lucide (ISC). Add 6 custom glyphs for the quill, gramophone, mantel, window, bookshelf and ink drop. Never use emoji as UI icons, which the current app does (📚, 📖).

## 8. Motion principles

- Motion is weighted and quiet, using critically damped springs with no overshoot.
- Durations:
  - UI: 150 to 250 ms
  - Camera: 700 to 1,200 ms
  - Book open: about 900 ms
  - Page turn: about 600 ms
- Everything can be interrupted, and reduced motion replaces it with a fade.
- No looping attention-grabbers near text.

## 9. Sound principles

- Sound is muted by default, and nothing plays on arrival.
- Sounds are diegetic first, coming from the fire, rain, pages and gramophone.
- UI sounds are under 150 ms and at least 18 dB under the music.
- Every channel has its own slider, and "Mute all" is always one tap away.
