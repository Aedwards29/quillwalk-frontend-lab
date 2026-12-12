---
name: Quillwalk
description: Living novels, published as the Quillwalk Library series, one flat colour per kind of story.
colors:
  night: "#120E0C"
  ink: "#1E1713"
  parchment: "#F4E8D0"
  parchment-dim: "#C4B49A"
  rule: "#3B2C22"
  caption-ink: "#65523F"
  ember-dim: "#6E5A46"
  ember: "#D4A84B"
  gothic: "#6E1A2B"
  science-fiction: "#1F3A52"
  fantasy: "#1F4A2E"
  mystery: "#46284A"
  romance: "#8E1B3A"
  adventure: "#94401A"
typography:
  display:
    fontFamily: "Young Serif, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(2.35rem, min(5.3vw, 7.2vh), 5.6rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.022em"
  headline:
    fontFamily: "Young Serif, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(1.9rem, 3.4vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Young Serif, Iowan Old Style, Georgia, serif"
    fontSize: "1.4rem"
    fontWeight: 400
    lineHeight: 1.15
  body:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"ss01\""
  reading:
    fontFamily: "Literata Variable, Georgia, serif"
    fontSize: "1.02rem"
    fontWeight: 400
    lineHeight: 1.68
  label:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 650
    lineHeight: 1.2
  volume-number:
    fontFamily: "Schibsted Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    letterSpacing: "0.04em"
    fontFeature: "\"tnum\", \"lnum\""
rounded:
  paper: "2px"
  panel: "3px"
spacing:
  slip-gap: "2px"
  control-height: "46px"
  gutter: "clamp(1rem, 3vw, 2.75rem)"
  band-inset: "10px"
components:
  button-primary:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.night}"
    typography: "{typography.label}"
    rounded: "{rounded.paper}"
    padding: "0.65rem 1.35rem"
    height: "{spacing.control-height}"
  button-primary-hover:
    backgroundColor: "{colors.ember}"
    textColor: "{colors.night}"
  button-primary-on-paper:
    backgroundColor: "{colors.night}"
    textColor: "{colors.parchment}"
    rounded: "{rounded.paper}"
    padding: "0.65rem 1.35rem"
    height: "{spacing.control-height}"
  button-primary-on-paper-hover:
    backgroundColor: "{colors.gothic}"
    textColor: "{colors.parchment}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.parchment}"
    rounded: "{rounded.paper}"
    padding: "0.65rem 1.35rem"
    height: "{spacing.control-height}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.parchment-dim}"
    padding: "0.65rem 1.35rem"
    height: "{spacing.control-height}"
  room-slip:
    backgroundColor: "{colors.night}"
    textColor: "{colors.parchment}"
    padding: "0 1.1rem"
    height: "{spacing.control-height}"
  room-slip-selected:
    backgroundColor: "{colors.ember}"
    textColor: "{colors.night}"
  input-on-paper:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    rounded: "{rounded.paper}"
    padding: "0.5rem 0.75rem"
    height: "{spacing.control-height}"
  bookplate:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.night}"
    padding: "2rem 1.5rem 1.6rem"
    width: "min(84%, 20rem)"
---

# Design System: Quillwalk

## Overview

**Creative North Star: "The Quillwalk Library series"**

Every story is a numbered volume in one colour-coded paperback series, and the reader holds it. The system is offset printing, not furniture: colour laid down flat and fully committed, a three-band jacket grammar (genre colour, a parchment title band, genre colour again), hairline rules set inside the band edges, and type that sits on the page like ink. Series ink (#120E0C) is the ground everywhere the reader is between books; the volume in hand lends its genre colour to the page it opens onto; jacket white is the paper you read on.

Density is low and confident. A screen carries one jacket's worth of information: a title band, one or two actions, the volumes themselves. Ornament comes from the series furniture (volume numbers, the quill colophon, each book's own printed device, the bookplate), never from texture, gradient or glass. Marigold is held back for whatever is live under the reader's hand.

The photographed Timeless Reading Nook is the one place that is not printed. Its carved frames, wood, brass and fire belong to the room picture and keep their depth. What sits inside those frames takes the series: a parchment title band, flat ink controls, marigold for the chosen state.

**Key Characteristics:**
- Flat, offset-printed colour; one colour per kind of story.
- The three-band jacket as the recurring layout grammar on covers, the book page and the reader.
- Young Serif display, Schibsted Grotesk furniture, Literata for reading.
- Square-cut forms (2px) throughout.
- Marigold reserved for the live state.
- The room picture keeps its material depth; series content sits inside it.

## Colors

A dark-ink series with jacket-white paper, six flat genre colours, and one marigold for the live state.

### Primary
- **Series Ink** (night): the ground of every non-room screen (opening page, reader shell, book bar, room menu slips, panel close buttons) and the ink of all type on paper.
- **Jacket White** (parchment): type on ink; the white title band of every jacket; the reading leaf; the primary button on ink.

### Secondary: the genre colours
Each kind of story owns one flat colour; parchment type passes 4.5:1 on all six (Dark Academia theme, 2026-12-12). A colour appears only in connection with its genre or the volume in hand: the cover bands, the book page field, the reader's spine strip, drop cap, ornament and bookplate rule.
- **Gothic Oxblood** (gothic): Dracula, Frankenstein. Also the series' first colour, so it sets the promise line on the opening page and the hover of the ink button on paper.
- **Deep Lagoon Teal** (science-fiction): The Time Machine.
- **Moss Cloth Green** (fantasy): Alice, Oz.
- **Detective Navy** (mystery): Sherlock Holmes.
- **Rose Madder** (romance): Pride and Prejudice.
- **Rust Red** (adventure): Treasure Island. Adventure is rust, not marigold, so marigold stays unambiguous as the live state.

### Tertiary
- **Live Marigold** (ember): selected and pressed states (room slips, top-bar toggles, window and shelf filters), pointer-over on the primary button and panel close, the focus ring, text selection, the skip link, `accent-color` and caret.

### Neutral
- **Bound Ink** (ink): body text on jacket-white leaves and inputs; the step panels on the opening page.
- **Faded Jacket** (parchment-dim): secondary text on ink (descriptions, status lines, quiet buttons).
- **Printer's Rule** (rule): hairline dividers on ink, panel borders, and author lines on the white title band.
- **Caption Ink** (caption-ink): captions, counts and small print on paper.
- **Warm Slate** (ember-dim): running heads and folios on leaves, and muted borders on ink. Despite its token name it is a warm grey, not a marigold.

### Named Rules
**The Live Colour Rule.** Marigold marks only what is live under the reader's hand: chosen, pressed, focused or pointed at. It is never a heading colour, a decoration or a genre.

**The One Book In Hand Rule.** Outside the cover and series lists, a genre colour appears only when its volume is in hand, and then it colours that whole context: the book page field, the reader's spine strip, drop cap and ornaments.

**The Flat Ink Rule.** Colour is laid down flat. No gradients, glow or glass on any series surface; depth comes from the objects (a jacket, a leaf), not from the paint.

## Typography

**Display Font:** Young Serif (with Iowan Old Style, Georgia)
**Body Font:** Schibsted Grotesk (with Helvetica Neue, Arial), stylistic set 01
**Reading Font:** Literata Variable (with Georgia)

**Character:** A heavy, warm old-style display serif for titles, set against a firm newspaper grotesk for everything a publisher prints around a book (numbers, genres, buttons, captions). Long-form story text gets its own bookish serif.

### Hierarchy
- **Display** (400, clamp(2.35rem, min(5.3vw, 7.2vh), 5.6rem), 1.02, -0.022em): the opening page's title band only.
- **Headline** (400, clamp(1.9rem, 3.4vw, 3rem), 1.05): section titles on ink; chapter titles on leaves (1.75em).
- **Title** (400, 1.4rem, 1.15): step titles, panel heads (clamp(1.15rem, 6cqi, 1.6rem), scaling with the frame), cover titles (11.5cqi), bookplate name.
- **Body** (400, 1rem to 1.25rem, 1.5): UI prose on ink and on the title band; ledes held to 34ch, step copy to 36ch.
- **Reading** (400, 1.02rem times the reader scale, 1.68): story text on leaves, 1.4em indents, first paragraph with a three-line drop cap in the volume's colour.
- **Label** (650, 0.875rem to 1rem): buttons, top-bar and room-menu slips, panel close, sentence case, no tracking.
- **Volume Number** (700, 7.5cqi on covers, 0.78rem on spines, +0.04em, tabular lining figures): "No. 01" through "No. 08".

### Named Rules
**The No Italic Display Rule.** Young Serif has no italic. Emphasis in a display line is carried by a genre colour (the promise line is set in Gothic Oxblood), never by a synthesised slant.

**The Sentence Case Rule.** Series furniture and controls are set in sentence case with no added tracking; only the volume number is tracked, and only slightly.

**The Live Text Rule.** Titles on covers, spines and plates are live text, never baked into an image.

## Layout

The opening page is the library's closed doors (owner's preference, 2026-12-09): the entrance art fills the screen, and the wordmark, the title (its promise line in marigold, the doorway's light), the lede and the way in stand centred over a soft pool of shadow so they never sit on the carving or the doors' seam. "Enter" walks you through those same doors into the nook. The "how it works" steps follow below on series ink. Content is held to 26rem for the actions, 72rem for the steps, and 44rem for a book-page sheet.

Gutters are `clamp(1rem, 3vw, 2.75rem)`; vertical padding is viewport-aware (`clamp(2rem, 5.5vh, 4.5rem)`) so a page's opening stays inside the first viewport. Controls are 46px tall (44px minimum for touch). Grouped flat slips (room menu, step panels) sit 2px apart so the ink shows through as a printed gutter.

Responsive behaviour: below 860px the band stacks to one column and the steps to one. Below 640px the reader drops its centred title. Below 480px top-bar labels collapse to icons with screen-reader text. Breakpoints in use: 480px, 640px, 860px, 1536px (wider room panels).

**The Whole Series Rule.** Wherever the series is listed (the bookshelf), it is shown whole, never cropped to a carousel.

**The Uneven Shelf Rule.** Volumes share a width, not a pressing: every 3n+1 volume is 0.97x and every 4n+2 is 1.03x, so the row reads as real books.

## Elevation & Depth

The series is flat. Surfaces do not float over each other; panels, slips and bands sit on the ink with no shadow. Depth belongs only to physical objects: a jacket casts a short paperback shadow, a page sheet casts a soft drop, a leaf shades toward its gutter. The photographed room keeps its own carved, lit material depth outside this rule.

### Shadow Vocabulary
- **Jacket** (`box-shadow: 0 1px 0 rgb(0 0 0 / 0.25), 0 14px 26px -8px rgb(0 0 0 / 0.55)`): every cover at rest.
- **Jacket lifted** (`box-shadow: 0 1px 0 rgb(0 0 0 / 0.25), 0 26px 40px -10px rgb(0 0 0 / 0.5)`): the volume on the book page stage, as the reader comes near.
- **Sheet** (`box-shadow: 0 24px 48px -12px rgb(0 0 0 / 0.45)`): the book page's setup sheet.
- **Gutter shade** (`box-shadow: inset ±18px 0 24px -16px rgb(40 30 20 / 0.28)`): the inner edge of each leaf in a spread.
- **Message card** (`box-shadow: 0 18px 40px rgb(0 0 0 / 0.35)`): dialogs over the room or a page.

### Named Rules
**The Objects Cast, Surfaces Don't Rule.** Only things that are books or paper cast shadows. Bars, slips, buttons, bands and panels are flat.

## Shapes

Square-cut throughout. Paper and controls take a 2px corner (paper); message cards 3px (panel); jackets are 1px at the spine and 2px at the fore-edge, as a paperback is. Grouped controls are slips butted 2px apart rather than rounded chips.

Borders are printing rules: 1.5px for buttons, inputs and option cards, 1px hairlines between sections. The title band carries a hairline set 10px inside each long edge (an 11px inset shadow in ink over a 10px one in jacket white); the cover's title band repeats this at jacket scale (1.6cqi white with a 0.6cqi line of the band colour). The bookplate is a 1.5px ink frame with a second rule 5px inside it.

## Components

### Buttons
Flat printed slabs in the series grotesk.
- **Shape:** square-cut (2px), 1.5px border, 46px tall, `0.65rem 1.35rem` padding, weight 650.
- **Primary on ink:** jacket white with ink text; on hover it takes marigold. On a white band or page it inverts to ink with jacket-white text and hovers to Gothic Oxblood (or to the volume's own colour on the book page).
- **Outline:** transparent with a jacket-white border at 55%, full white on hover; on paper, ink text and ink border.
- **Quiet:** borderless faded-jacket text that brightens on hover.
- **Focus:** a 2px ink gap and a 2px marigold ring; on paper, a 2px white gap and a 2px ink ring.
- **Disabled:** 38 to 40% opacity.

### Room menu and top bar
- **Style:** a row of flat ink slips 2px apart, 46px tall, sentence-case grotesk at weight 650. Hover lifts the ink to #2A2623; the chosen place or the toggled sound takes marigold with ink text.
- **Top bar:** ink slips divided by a 1px rule line; labels collapse to icons under 480px.
- **Panel head:** inside the room's frames, a parchment title band with the ink title and an ink "close" slip that turns marigold on hover.

### Inputs / Fields
- **Style:** white field, 1.5px ink border at 50%, 2px corner, 46px tall (40px inside a leaf), ink text.
- **Option cards:** white with a 1.5px border at 22%; when checked, a full ink border plus a 1px inset ink line and a 7% wash of the volume's colour.
- **Focus:** the on-paper ring (2px white, 2px ink).

### The Jacket (signature)
The cover of every volume: a 2:3 jacket in three bands (32%, the rest, 30%). The top band in genre colour carries "No. 0n", the quill colophon and the genre name; the jacket-white title band carries the live title in Young Serif and the author in grotesk; the foot band carries the volume's own printed device (bat, galvanic spark, clock, keyhole, twister, magnifying glass, letter, X marks the spot) and the "Quillwalk" imprint. A 1px spine-fold hairline sits at 3.2% from the left. Sized through one variable (4.5rem, 6.75rem, 9rem, up to 17rem); the small sizes drop the genre, author and imprint.

### The Spine
On phones each volume stands spine-out: a genre-coloured strip with the colophon at the head, the short title running top to bottom, and the volume number at the foot, with white rules inset at head and tail.

### The Book Page
The volume's own colour, flat and edge to edge: the jacket opened out. The cover sits on the field with a 2px jacket-white outline so its bands don't merge with the ground; on opening, it swings on its spine to show an endpaper in the same colour, and a jacket-white setup sheet takes its place.

### The Reader
Series ink around jacket-white leaves in a two-page spread. Each leaf has a 1.9rem spine strip in the volume's colour carrying the reader's name and role; running heads and folios in warm-slate grotesk; a drop cap and ornaments in the volume's colour. Choices sit at the foot of the turn's last leaf as white, square-cut options that take a wash of the volume's colour on hover, with an ink "Write it" button.

### The Bookplate
The first page of every story is an ex libris plate made out to the reader: a double ink frame, "Ex libris" in the volume's colour, the reader's name in Young Serif, their role in italic Literata, a small rule-and-lozenge ornament, then the work and author.

### The Wordmark
The quill colophon (a quill whose nib writes a path, leaned 32 degrees) with "Quillwalk" in Young Serif outlined to paths. Single colour, taking the surrounding text colour; compact form is the quill alone.

## Do's and Don'ts

### Do:
- **Do** lay every series colour down flat: genre bands, the book field, slips and buttons are single fills.
- **Do** use the three-band jacket (genre, jacket white, genre) for anything that presents a volume, and the white title band for the primary message of a page.
- **Do** give each volume its colour only where that volume is in hand or listed.
- **Do** reserve marigold (ember) for chosen, pressed, focused and pointed-at states.
- **Do** keep corners at 2px and borders at 1.5px; group controls as slips 2px apart.
- **Do** set titles in Young Serif, furniture and controls in Schibsted Grotesk sentence case, and story text in Literata.
- **Do** show the series whole wherever it is listed, all eight volumes.
- **Do** open on the library's closed doors; it is the owner's chosen first impression.
- **Do** leave the photographed room's carved frames, wood, brass and fire as they are, and put series content inside them.
- **Do** keep the entrance doors' warm glow; it is the room's light, kept at the owner's request.

### Don't:
- **Don't** use marigold for headings, decoration or a genre; adventure is rust.
- **Don't** put gradients, glow, glass or blur on a series surface.
- **Don't** round series controls into pills or soft cards.
- **Don't** fake an italic in Young Serif; carry emphasis with a genre colour.
- **Don't** bake titles into cover images.
- **Don't** let bars, slips or panels cast shadows; only jackets, sheets and leaves do.
