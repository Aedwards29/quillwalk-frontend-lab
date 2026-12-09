---
version: 1
slug: "src-features-welcome-welcomepage-tsx"
primary_target: "src/features/welcome/WelcomePage.tsx"
related_targets: ["src/features/book/BookCover.tsx","src/features/reader/ReaderPage.tsx","src/features/sanctuary/NookPage.tsx"]
---

# Opening page (welcome) and the Quillwalk Library world

Scope: the opening page (`/`), and the world it sets for the whole journey: logo, type, colour, panels, covers, book and reader chrome. Mode: Persuade for the opening page; Read for the book and reader; the nook room painting stays as it is.

Audience: all ages, UK/EU, newcomers and returning readers on phones and desktops. Job: understand "living novels" in seconds and step in. Action: Enter as a guest (working, on the first viewport); Sign in / Create account (simulated). Proof: the real eight-book catalogue, shown as the series. Constraints: no invented claims, simulations labelled, WCAG 2.2 AA, reduced motion honoured, WebGL-free route to every action.

## Direction contract

THESIS: Quillwalk is a publisher's series. Every story is a numbered volume in one bold, colour-coded library, and you are its reader. It refuses the category's dark-hero-over-a-picture with a gold button, and the cream-and-serif bookshop page.

OWN-WORLD: Flat offset-printed colour with no gradients, glow or glass. One colour per kind of story: gothic oxblood, science-fiction teal, fantasy green, mystery indigo, romance rose and adventure marigold, plus series ink and bright jacket white. A three-band grammar, colour / white title band / colour, carries the covers, the panels' headers and the opening page. Young Serif sets titles. Schibsted Grotesk sets the series furniture: numbers, authors, buttons and labels. Literata stays as the reading face. A redrawn quill colophon is the only mark.

STORY: The visitor sees the whole library at once and understands that each volume is a world to walk into. They believe it because the real eight books stand there, colour-coded. They step in as a guest, or open a volume to begin.

FIRST VIEWPORT: The page is one jacket. The top band is solid series ink, with the quill colophon and the series name set small. The middle white title band holds the headline in Young Serif at display size, one line of supporting copy, and the primary action "Enter as a guest" with Sign in and Create account beside it. The bottom band is the front list: eight volumes standing spine-up along the page foot, flat genre colours, each showing its series number and title. A volume lifts when pointed at, and choosing one opens that book. A "How it works" link below the actions scrolls to three plain steps and the prototype note.

FORM: Colour-coded paperback series (mid-century publisher's series grammar), position 6 on my ordered list. seed:0d75ca86bdeb554c

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment
The front list along the foot of the page: the actual library standing in its series colours, and a volume lifting as you reach for it.

## Unresolved
- The user has not yet picked on the decision page; the assigned direction is being built and can be swapped if they choose otherwise.
- The in-room menu frames (painted bookcase, gramophone and so on) belong to the room art. Panel content inside them adopts the series type and colour.
