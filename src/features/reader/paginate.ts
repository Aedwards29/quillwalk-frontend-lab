import type { Choice, Passage } from '../../adapters/contracts';
import { DECISION_MARKER } from '../../fixtures/chapterOne';
import { translate as tr } from '../../i18n';

/**
 * Quillwalk's own pagination (REA_READING_ENGINE §4): story entries become blocks, and blocks are
 * poured into pages measured in a hidden page with the reader's exact CSS. Paragraphs split at word
 * boundaries; headings and choices never split. Choices sit at the foot of the last page, and when
 * they don't fit there the last paragraph or two travel with them, so a decision never faces a blank page.
 */
export type Block =
  | { id: string; kind: 'chapter'; text: string; sub?: string }
  | { id: string; kind: 'decision'; text: string }
  | { id: string; kind: 'p'; text: string; cont?: boolean; first?: boolean }
  | { id: string; kind: 'end'; text: string };

export interface PageModel { blocks: Block[]; choices?: Choice[] }

export function blocksFrom(passages: Passage[], streaming?: { id: string; paragraphs: string[] }): Block[] {
  const out: Block[] = [];
  passages.forEach((p, pi) => {
    if (pi === 0) out.push({ id: `${p.id}-h`, kind: 'chapter', text: tr('Chapter One') });
    if (p.decision) out.push({ id: `${p.id}-d`, kind: 'decision', text: p.decision.chosen });
    p.paragraphs.filter((t) => !t.startsWith(DECISION_MARKER)).forEach((t, i) => out.push({ id: `${p.id}-${i}`, kind: 'p', text: t, first: pi === 0 && i === 0 }));
    if (p.end) out.push({ id: `${p.id}-end`, kind: 'end', text: tr('End of Chapter One') });
  });
  if (streaming) {
    if (passages.length === 0) out.push({ id: 'stream-h', kind: 'chapter', text: tr('Chapter One') });
    streaming.paragraphs.forEach((t, i) => {
      if (t.startsWith(DECISION_MARKER)) out.push({ id: `${streaming.id}-d`, kind: 'decision', text: t.slice(DECISION_MARKER.length) });
      else out.push({ id: `${streaming.id}-${i}`, kind: 'p', text: t, first: passages.length === 0 && i === 0 });
    });
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export function blockHtml(b: Block): string {
  switch (b.kind) {
    case 'chapter': return `<header class="qw-leaf__chapter" data-block="${b.id}"><span class="qw-leaf__ornament" aria-hidden="true"><svg viewBox="0 0 60 12" width="60" height="12"><path d="M2 6h20M38 6h20" stroke="currentColor" stroke-width="1"/><path d="M30 1.5 34.5 6 30 10.5 25.5 6z" fill="currentColor"/></svg></span><h2>${esc(b.text)}</h2>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}</header>`;
    case 'decision': return `<p class="qw-leaf__decision" data-block="${b.id}"><span class="sr-only">${esc(tr('You chose:'))} </span>${esc(b.text)}</p>`;
    case 'end': return `<p class="qw-leaf__end" data-block="${b.id}">~ ${esc(b.text)} ~</p>`;
    default: return `<p class="qw-leaf__p${b.first ? ' qw-leaf__p--first' : ''}${b.cont ? ' qw-leaf__p--cont' : ''}" data-block="${b.id}">${esc(b.text)}</p>`;
  }
}

/** `failNext` is a prototype tool, shown only with ?debug in the address: it never sits in the story for readers. */
export function choicesHtml(choices: Choice[], custom: string, failNext: boolean | null): string {
  return `<section class="qw-leaf__choices" aria-labelledby="choices-heading" data-opf-no-flip>
    <h3 id="choices-heading">${esc(tr('What do you do?'))}</h3>
    <ul>${choices.map((c) => `<li><button type="button" class="qw-leaf__choice" data-choice-id="${esc(c.id)}">${esc(c.text)}</button></li>`).join('')}</ul>
    <form class="qw-leaf__custom" data-custom-form>
      <label for="custom-action">${esc(tr('Or write your own action'))}</label>
      <span class="qw-leaf__custom-row"><input id="custom-action" name="custom" maxlength="200" autocomplete="off" placeholder="${esc(tr('I ask the clerk what he saw…'))}" value="${esc(custom)}" /><button type="submit" class="qw-leaf__write">${esc(tr('Write it'))}</button></span>
    </form>
    ${failNext === null ? '' : `<label class="qw-leaf__proto"><input type="checkbox" data-fail-next ${failNext ? 'checked' : ''} /> Debug: simulate a lost connection on the next page</label>`}
  </section>`;
}

/**
 * Breaks a paragraph into pieces that can end a page, each keeping its trailing space, so joining them
 * gives the text back. Uses the language's own word breaks: Japanese has no spaces between words, so a
 * split on spaces alone would leave a whole paragraph unbreakable.
 */
export function splitWords(text: string, locale = typeof document !== 'undefined' ? document.documentElement.lang || 'en' : 'en'): string[] {
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (!Seg) return text.match(/\S+\s*/g) ?? [];
  const out: string[] = [];
  for (const { segment } of new Seg(locale, { granularity: 'word' }).segment(text)) {
    // Spaces and punctuation stay with the word before them, so no line or page starts with them.
    if (out.length && (/^\s+$/.test(segment) || /^[\p{P}\s]+$/u.test(segment) && !/^[«“‘(¿¡「『]/.test(segment))) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}

/** Splits blocks into pages, measuring inside `content` (a hidden page body with the reader's CSS). */
export function paginate(blocks: Block[], choices: Choice[] | undefined, content: HTMLElement, choicesMarkup: string): PageModel[] {
  const pages: PageModel[] = [];
  let cur: Block[] = [];
  const fits = (list: Block[], extra = '') => {
    content.innerHTML = list.map(blockHtml).join('') + extra;
    if (content.scrollHeight > content.clientHeight) return false;
    // The page body stretches to fill the leaf, so its scrollHeight never reads less than its height. Add up the
    // blocks' own heights instead (a flex column: margins don't collapse), ignoring the auto margin that docks the
    // choices to the foot, and keep a couple of pixels in hand so sub-pixel differences never clip a line.
    let used = 0;
    for (const el of Array.from(content.children) as HTMLElement[]) {
      const cs = getComputedStyle(el);
      const top = el.classList.contains('qw-leaf__choices') ? 0 : parseFloat(cs.marginTop) || 0;
      used += el.getBoundingClientRect().height + top + (parseFloat(cs.marginBottom) || 0);
    }
    return used <= content.clientHeight - 2;
  };
  const flush = () => { pages.push({ blocks: cur }); cur = []; };

  for (const block of blocks) {
    if (fits([...cur, block])) { cur.push(block); continue; }
    if (block.kind === 'p') {
      let words = splitWords(block.text);
      let piece: Block = block;
      // Pour the paragraph across as many pages as it needs.
      for (;;) {
        let lo = 0, hi = words.length;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (fits([...cur, { ...piece, text: words.slice(0, mid).join('').trim() }])) lo = mid; else hi = mid - 1;
        }
        if (lo >= Math.min(8, words.length) && lo < words.length) {
          cur.push({ ...piece, text: words.slice(0, lo).join('').trim() });
          flush();
          words = words.slice(lo);
          piece = { ...piece, id: `${block.id}~${lo}`, cont: true, first: false } as Block;
          continue;
        }
        if (lo >= words.length) { cur.push({ ...piece, text: words.join('').trim() }); break; }
        if (cur.length) { flush(); continue; }
        cur.push({ ...piece, text: words.join('').trim() }); break; // a single unbreakable giant: accept overflow
      }
      continue;
    }
    if (cur.length) flush();
    cur.push(block);
  }
  if (choices?.length) {
    if (fits(cur, choicesMarkup)) pages.push({ blocks: cur, choices });
    else {
      // The choices keep some of the prose they answer, without leaving the page before them half empty:
      // carry only the tail of the closing paragraph (as many words as fit above the choices), and only
      // the whole paragraph when it is short.
      let carry: Block[] = [];
      const last = cur[cur.length - 1];
      if (last && last.kind === 'p' && cur.length >= 1) {
        const words = splitWords(last.text);
        let lo = 0, hi = words.length;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (fits([{ ...last, id: `${last.id}~t`, cont: true, first: false, text: words.slice(words.length - mid).join('').trim() } as Block], choicesMarkup)) lo = mid; else hi = mid - 1;
        }
        // Carry about two lines and keep the rest; a paragraph under ~12 words travels whole.
        const take = words.length <= 12 && lo >= words.length ? words.length : Math.min(lo, 14, Math.max(0, words.length - 8));
        if (take >= 6) {
          if (take >= words.length) { carry = [last]; cur = cur.slice(0, -1); }
          else {
            const cut = words.length - take;
            cur = [...cur.slice(0, -1), { ...last, text: words.slice(0, cut).join('').trim() }];
            carry = [{ ...last, id: `${last.id}~${cut}`, cont: true, first: false, text: words.slice(cut).join('').trim() } as Block];
          }
        }
      }
      if (cur.length) flush();
      pages.push({ blocks: carry, choices });
    }
  } else if (cur.length || pages.length === 0) flush();
  content.innerHTML = '';
  return pages;
}
