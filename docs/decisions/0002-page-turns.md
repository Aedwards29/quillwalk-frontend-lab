# 0002: Custom CSS page turns for the book's opening pages

Date: 2026-12-07. Status: accepted for Milestone 3.

## Context
The opening pages (title, world, character, preferences, prologue) hold form controls. Page-flip libraries such as OpenPageFlip (MIT, successor to StPageFlip) render pages to canvas or clone DOM, which breaks focus order, form state and screen-reader output.

## Decision
Each page is a real HTML `<article>`. Turning a page is a short CSS 3D rotate-in. Focus moves to the new page heading, and the page number is announced. Reduced motion removes the animation. The cover opens with a CSS hinge rotation.

## Consequences
- Fully accessible forms with no library weight (the initial JS bundle stays under budget).
- The turn is a suggestion of paper, not a physical simulation. OpenPageFlip stays deferred. It could be revisited for the reader in Milestone 4, but only if it can keep the text as live DOM.
