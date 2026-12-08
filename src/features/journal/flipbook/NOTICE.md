# Flipbook core: adapted from "The Book of Qbject"

`page.ts` and the page/spine layout, progress-to-turn mapping and camera framing in `flipbook.ts` are adapted from
[Qbject/the-book-of-qbject](https://github.com/Qbject/the-book-of-qbject) (`src/page.ts`, `src/flipbook.ts`,
`src/sliding-number.ts`, `src/util.ts`), MIT License, Copyright (c) 2025 Qbject. Its images and videos are
**not** covered by that licence and none are used here: every texture is drawn by us at runtime.

Changes: textures come from our own canvases; no gsap, dat.gui, stats.js, video overlay or intro overlay; one
render loop driven by the caller; a "sleeping / awake / open" intro and light spill of our own.

MIT License

Copyright (c) 2025 Qbject

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
