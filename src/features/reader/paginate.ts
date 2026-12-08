import type { Choice, Passage } from '../../adapters/contracts';

/**
 * Quillwalk's own pagination (REA_READING_ENGINE §4): story entries become blocks, and blocks are
 * poured into pages measured in a hidden page with the reader's exact CSS. Paragraphs split at word
 * boundaries; headings and choices never split; choices always sit at the foot of the last page.
 */
export type Block =
  | { id: string; kind: 'chapter'; text: string; sub?: string }
  | { id: string; kind: 'decision'; text: string }
  | { id: string; kind: 'p'; text: string; cont?: boolean; first?: boolean }
  | { id: string; kind: 'end'; text: string };

export interface PageModel { blocks: Block[]; choices?: Choice[] }

export function blocksFrom(passages: Passage[], workTitle: string, streaming?: { id: string; paragraphs: string[] }): Block[] {
  const out: Block[] = [];
  passages.forEach((p, pi) => {
    if (pi === 0) out.push({ id: `${p.id}-h`, kind: 'chapter', text: 'Chapter One', sub: workTitle });
    if (p.decision) out.push({ id: `${p.id}-d`, kind: 'decision', text: p.decision.chosen });
    p.paragraphs.filter((t) => !t.startsWith('You decide:')).forEach((t, i) => out.push({ id: `${p.id}-${i}`, kind: 'p', text: t, first: pi === 0 && i === 0 }));
    if (p.end) out.push({ id: `${p.id}-end`, kind: 'end', text: 'End of Chapter One' });
  });
  if (streaming) {
    if (passages.length === 0) out.push({ id: 'stream-h', kind: 'chapter', text: 'Chapter One', sub: workTitle });
    streaming.paragraphs.forEach((t, i) => {
      if (t.startsWith('You decide:')) out.push({ id: `${streaming.id}-d`, kind: 'decision', text: t.replace(/^You decide:\s*/, '') });
      else out.push({ id: `${streaming.id}-${i}`, kind: 'p', text: t, first: passages.length === 0 && i === 0 });
    });
  }
  return out;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export function blockHtml(b: Block): string {
  switch (b.kind) {
    case 'chapter': return `<header class="qw-leaf__chapter" data-block="${b.id}"><span class="qw-leaf__ornament" aria-hidden="true">❦</span><h2>${esc(b.text)}</h2>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}</header>`;
    case 'decision': return `<p class="qw-leaf__decision" data-block="${b.id}"><span class="sr-only">You chose: </span>${esc(b.text)}</p>`;
    case 'end': return `<p class="qw-leaf__end" data-block="${b.id}">~ ${esc(b.text)} ~</p>`;
    default: return `<p class="qw-leaf__p${b.first ? ' qw-leaf__p--first' : ''}${b.cont ? ' qw-leaf__p--cont' : ''}" data-block="${b.id}">${esc(b.text)}</p>`;
  }
}

export function choicesHtml(choices: Choice[], custom: string, failNext: boolean): string {
  return `<section class="qw-leaf__choices" aria-labelledby="choices-heading" data-opf-no-flip>
    <h3 id="choices-heading">What do you do?</h3>
    <ul>${choices.map((c) => `<li><button type="button" class="qw-leaf__choice" data-choice-id="${esc(c.id)}">${esc(c.text)}</button></li>`).join('')}</ul>
    <form class="qw-leaf__custom" data-custom-form>
      <label for="custom-action">Or write your own action</label>
      <span class="qw-leaf__custom-row"><input id="custom-action" name="custom" maxlength="200" autocomplete="off" placeholder="I ask the clerk what he saw…" value="${esc(custom)}" /><button type="submit" class="qw-leaf__write">Write it</button></span>
    </form>
    <label class="qw-leaf__proto"><input type="checkbox" data-fail-next ${failNext ? 'checked' : ''} /> Prototype: simulate a lost connection on the next page</label>
  </section>`;
}

/** Splits blocks into pages, measuring inside `content` (a hidden page body with the reader's CSS). */
export function paginate(blocks: Block[], choices: Choice[] | undefined, content: HTMLElement, choicesMarkup: string): PageModel[] {
  const pages: PageModel[] = [];
  let cur: Block[] = [];
  const fits = (list: Block[], extra = '') => {
    content.innerHTML = list.map(blockHtml).join('') + extra;
    return content.scrollHeight <= content.clientHeight + 1;
  };
  const flush = () => { pages.push({ blocks: cur }); cur = []; };

  for (const block of blocks) {
    if (fits([...cur, block])) { cur.push(block); continue; }
    if (block.kind === 'p') {
      let words = block.text.split(/\s+/);
      let piece: Block = block;
      // Pour the paragraph across as many pages as it needs.
      for (;;) {
        let lo = 0, hi = words.length;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (fits([...cur, { ...piece, text: words.slice(0, mid).join(' ') }])) lo = mid; else hi = mid - 1;
        }
        if (lo >= Math.min(8, words.length) && lo < words.length) {
          cur.push({ ...piece, text: words.slice(0, lo).join(' ') });
          flush();
          words = words.slice(lo);
          piece = { ...piece, id: `${block.id}~${lo}`, cont: true, first: false } as Block;
          continue;
        }
        if (lo >= words.length) { cur.push({ ...piece, text: words.join(' ') }); break; }
        if (cur.length) { flush(); continue; }
        cur.push({ ...piece, text: words.join(' ') }); break; // a single unbreakable giant: accept overflow
      }
      continue;
    }
    if (cur.length) flush();
    cur.push(block);
  }
  if (choices?.length) {
    if (fits(cur, choicesMarkup)) pages.push({ blocks: cur, choices });
    else { if (cur.length) flush(); pages.push({ blocks: [], choices }); }
  } else if (cur.length || pages.length === 0) flush();
  content.innerHTML = '';
  return pages;
}
