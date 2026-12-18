import '@openpageflip/core/styles.css';
import { createBook, computeLayout, type Book } from '@openpageflip/core';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { ChapterIntro } from './ChapterIntro';
import { audio } from '../audio/audioController';
import type { Passage, WorkSummary } from '../../adapters/contracts';
import { adapters } from '../../adapters';
import { FAIL_FLAG } from '../../adapters/mock/story';
import { worldFor } from '../../fixtures/worlds';
import { useLibrary } from '../../state/library';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { GENRE_COLOUR } from '../book/series';
import { IconBack, IconClose, IconMinus, IconNext, IconPlus } from '../../design-system/icons';
import { blockHtml, blocksFrom, choicesHtml, paginate, type PageModel } from './paginate';
import { lower, translate, useLanguage, useLocale, useT } from '../../i18n';
import './reader.css';

type Request = { beatId: string; choiceId?: string; customText?: string; idempotencyKey: string };
const FONT_KEY = 'qwlab.reader.fontScale';
const SCALES = [0.9, 1, 1.12, 1.25, 1.4];
// Page ratio: a book page on wide screens, a taller leaf on phones. The book stretches to fit.
const BASE = typeof window !== 'undefined' && window.innerWidth < 700 ? { width: 520, height: 880 } : { width: 520, height: 720 };
const LAYOUT = { size: 'stretch', width: BASE.width, height: BASE.height, minWidth: 280, maxWidth: 2000, layout: 'auto', binding: 'left' } as const;
/** Prototype tools (the simulated lost connection) show only with ?debug, never in the story for readers. */
const debugTools = () => new URLSearchParams(window.location.search).has('debug') || localStorage.getItem('qwlab.debug') === '1';
const escHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const RULE = '<svg viewBox="0 0 120 14" width="120" height="14" aria-hidden="true"><path d="M4 7h44M72 7h44" stroke="currentColor" stroke-width="1"/><path d="M60 1.5 65.5 7 60 12.5 54.5 7z" fill="currentColor"/></svg>';

/**
 * The reading view (REA_READING_ENGINE): our pagination over an append-only story log, turned by
 * OpenPageFlip (MIT). Story text on the page, the character in a spine strip on the outer edge,
 * choices at the foot of the last page. Pages are plain HTML, so text, forms and screen readers work.
 */
export function ReaderPage() {
  const { storyId = '' } = useParams();
  const navigate = useNavigate();
  const reader = useSession((s) => s.reader);
  const story = useLibrary((s) => s.stories.find((x) => x.id === storyId));
  const touch = useLibrary((s) => s.touch);
  const reduced = prefersReducedMotion(usePreferences((s) => s.motion));
  const t = useT();
  const locale = useLocale();

  const [work, setWork] = useState<WorkSummary | null>(null);
  const location = useLocation();
  // A story just begun opens with its chapter introduction (only then, not on resume).
  const [intro, setIntro] = useState(() => (location.state as { intro?: boolean } | null)?.intro === true);
  const endIntro = useCallback(() => {
    setIntro(false);
    navigate('.', { replace: true, state: null });
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.qw-reader__title')?.focus());
  }, [navigate]);
  const [passages, setPassages] = useState<Passage[] | null>(null);
  const [streaming, setStreaming] = useState<{ id: string; paragraphs: string[] } | null>(null);
  const [error, setError] = useState<{ message: string; retry?: Request } | null>(null);
  const [scale, setScale] = useState(() => Number(localStorage.getItem(FONT_KEY) ?? 1) || 1);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [pages, setPages] = useState<PageModel[]>([]);
  const [at, setAt] = useState(0);
  const [single, setSingle] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [drawer, setDrawer] = useState(false);
  // The real page's text box, once the book is on screen; pagination measures against it so no line is ever clipped.
  const contentBox = useRef<{ key: string; w: number; h: number } | null>(null);
  const [repour, setRepour] = useState(0);
  const repours = useRef(0);
  useEffect(() => { void document.fonts?.ready.then(() => setRepour((r) => r + 1)); }, []);

  const stageRef = useRef<HTMLDivElement>(null);
  const bookEl = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const book = useRef<Book | null>(null);
  const custom = useRef('');
  const drawerRef = useRef(false);
  drawerRef.current = drawer;
  const drawerBtn = useRef<HTMLButtonElement>(null);
  const failNext = useRef(false);
  const pendingAnchor = useRef<string | null>(story?.anchor ?? null);
  const busy = streaming !== null;

  const storyCharacter = story?.character;
  const character = useMemo(() => {
    if (!storyCharacter || !work) return null;
    const world = worldFor(work.id, work.genre);
    const c = storyCharacter;
    return {
      name: c.name || translate('The Traveller'),
      background: world.backgrounds.find((b) => b.id === c.background)?.label ?? '',
      location: world.locations.find((l) => l.id === c.location)?.label ?? '',
      relationship: world.relationships.find((r) => r.id === c.relationship)?.label ?? '',
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyCharacter, work, locale]);

  /* ---------- story engine ---------- */
  const send = useCallback(async (req: Request) => {
    setError(null);
    const sid = `s${Date.now()}`;
    setStreaming({ id: sid, paragraphs: [] });
    try {
      for await (const chunk of adapters.story.decide(storyId, { ...req, language: useLanguage.getState().locale })) {
        if (chunk.type === 'paragraph') setStreaming((s) => (s ? { ...s, paragraphs: [...s.paragraphs, chunk.text] } : s));
        else if (chunk.type === 'error') { setError({ message: chunk.message, ...(chunk.retryable ? { retry: req } : {}) }); return; }
      }
      const h = await adapters.story.history(storyId, { language: useLanguage.getState().locale });
      const last = h.at(-1);
      pendingAnchor.current = last ? (last.decision ? `${last.id}-d` : `${last.id}-0`) : null;
      setPassages(h);
      custom.current = '';
    } catch {
      setError({ message: translate('The page could not be written.'), retry: req });
    } finally {
      setStreaming(null);
    }
  }, [storyId]);

  useEffect(() => {
    if (!story) return;
    let live = true;
    void adapters.catalogue.work(story.workId).then((w) => live && setWork(w));
    void adapters.story.history(storyId, { language: useLanguage.getState().locale }).then((h) => {
      if (!live) return;
      setPassages(h);
      if (h.length === 0) void send({ beatId: 'start', idempotencyKey: `${storyId}:start` });
    }).catch(() => live && setError({ message: translate('This story could not be found on this device.') }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId]);

  // Live translation: when the reader changes language, the whole story so far is re-told in it, at the same place.
  const firstLocale = useRef(locale);
  useEffect(() => {
    if (!story || firstLocale.current === locale) return;
    firstLocale.current = locale;
    let live = true;
    void adapters.catalogue.work(story.workId).then((w) => live && setWork(w));
    void adapters.story.history(storyId, { language: useLanguage.getState().locale }).then((h) => {
      if (!live) return;
      pendingAnchor.current = useLibrary.getState().stories.find((x) => x.id === storyId)?.anchor ?? null;
      setPassages(h);
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  useEffect(() => { if (work) document.title = `Quillwalk · ${work.title}`; }, [work]);
  useEffect(() => { localStorage.setItem(FONT_KEY, String(scale)); }, [scale]);

  /* ---------- layout: measure the stage, derive the page size ---------- */
  useLayoutEffect(() => {
    const el = bookEl.current; if (!el) return;
    let t = 0;
    const measure = () => setSize((prev) => {
      const w = Math.floor(el.clientWidth), h = Math.floor(el.clientHeight);
      return prev && prev.w === w && prev.h === h ? prev : { w, h };
    });
    measure();
    const ro = new ResizeObserver(() => { window.clearTimeout(t); t = window.setTimeout(measure, 150); });
    ro.observe(el);
    return () => { ro.disconnect(); window.clearTimeout(t); };
  }, [!!story]);

  const layout = useMemo(() => (size ? computeLayout(size.w, size.h, LAYOUT) : null), [size]);

  /* ---------- paginate whenever content, size or type changes ---------- */
  useLayoutEffect(() => {
    if (!layout || !passages || !work || !measureRef.current) return;
    const leaf = measureRef.current;
    leaf.style.width = `${layout.rect.pageWidth}px`;
    leaf.style.height = `${layout.rect.height}px`;
    leaf.classList.toggle('qw-leaf--single', layout.orientation === 'portrait');
    const content = leaf.querySelector<HTMLElement>('.qw-leaf__content')!;
    const key = `${layout.rect.pageWidth}x${layout.rect.height}x${layout.orientation}`;
    const box = contentBox.current?.key === key ? contentBox.current : null;
    content.style.flex = box ? 'none' : '';
    content.style.width = box ? `${box.w}px` : '';
    content.style.height = box ? `${box.h}px` : '';
    const last = passages.at(-1);
    const choices = !streaming && last?.choices?.length ? last.choices : undefined;
    const blocks = blocksFrom(passages, streaming ?? undefined);
    setSingle(layout.orientation === 'portrait');
    setPages(paginate(blocks, choices, content, choices ? choicesHtml(choices, '', debugTools() ? false : null) : ''));
  }, [layout, passages, streaming, work, scale, repour, locale]);

  /* ---------- build page elements and hand them to OpenPageFlip ---------- */
  // On a two-page spread the book opens on a bookplate facing the first page, and an odd last page
  // gets a quiet facing leaf, so a spread is never half a book. A single page (phones) has neither.
  const lead = single ? 0 : 1;
  const tail = single ? 0 : (lead + pages.length) % 2;
  useLayoutEffect(() => {
    const host = bookEl.current; if (!host || !pages.length || !character || !work) return;
    const total = pages.length;
    const debug = debugTools();
    const spine = `${character.name} · ${character.background} · ${character.location}`;
    const sheet = (label: string, html: string, page: number) => {
      const el = document.createElement('div');
      el.className = 'qw-sheet';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-roledescription', 'page');
      el.setAttribute('aria-label', label);
      el.dataset.page = String(page);
      el.innerHTML = html;
      return el;
    };
    const els = pages.map((pg, i) => sheet(translate('Page {n} of {total}', { n: i + 1, total }), `<div class="qw-leaf">
        <div class="qw-leaf__spine" aria-hidden="true"><span>${escHtml(spine)}</span></div>
        <div class="qw-leaf__body">
          <p class="qw-leaf__running" aria-hidden="true">${pg.blocks[0]?.kind === 'chapter' ? '&nbsp;' : escHtml(work.title)}</p>
          <div class="qw-leaf__content">${pg.blocks.map(blockHtml).join('')}${pg.choices ? choicesHtml(pg.choices, custom.current, debug ? failNext.current : null) : ''}</div>
          <p class="qw-leaf__folio" aria-hidden="true">${i + 1}</p>
        </div></div>`, lead + i));
    if (lead) {
      els.unshift(sheet(translate('Bookplate'), `<div class="qw-leaf qw-leaf--plate"><div class="qw-plate">
        <div class="qw-plate__frame">
          <p class="qw-plate__ex">${escHtml(translate('Ex libris'))}</p>
          <p class="qw-plate__name">${escHtml(character.name)}</p>
          <p class="qw-plate__role">${escHtml([character.background, character.location].filter(Boolean).join(' · '))}</p>
          <span class="qw-plate__rule">${RULE}</span>
          <p class="qw-plate__work">${escHtml(work.title)}</p>
          <p class="qw-plate__author">${escHtml(work.author)}</p>
        </div></div></div>`, 0));
    }
    if (tail) els.push(sheet(translate('Facing page'), `<div class="qw-leaf qw-leaf--blank"><span class="qw-blank__rule">${RULE}</span></div>`, lead + total));
    const pageOf = (anchor: string | null) => {
      if (!anchor) return -1;
      const base = anchor.split('~')[0];
      const i = pages.findIndex((pg) => pg.blocks.some((b) => b.id === anchor || b.id.split('~')[0] === base));
      return i < 0 ? -1 : lead + i;
    };
    const target = pageOf(pendingAnchor.current);
    pendingAnchor.current = null;

    if (!book.current) {
      book.current = createBook(host, {
        ...LAYOUT, pages: els, autoSize: false, flipDuration: reduced ? 1 : 750, shadowOpacity: 0.3, hover: !reduced,
        startPage: target >= 0 ? target : Math.max(0, lead + total - 1),
      });
      book.current.on('flip', ({ page }) => { setAt(page); audio.pageTurn(); });
      book.current.on('init', ({ page }) => setAt(page));
    } else {
      book.current.setPages(els);
      // OpenPageFlip leaves replaced elements in the container; remove the stale ones.
      host.querySelectorAll(':scope > .qw-sheet').forEach((n) => { if (!els.includes(n as HTMLDivElement)) n.remove(); });
      if (target >= 0) {
        const b = book.current;
        if (reduced) b.turnTo(target);
        else void b.flipTo(target).then((ok) => {
          // As with page turns, a refused flip (seen on narrow single-page layouts) falls back to an instant turn.
          if (book.current !== b) return;
          if (!ok || Math.abs(b.page - target) > 1) b.turnTo(target);
          setAt(b.page);
        });
      }
    }
    setAt(book.current.page);
    // Check the real pages against the measurement: if the live text box differs (sub-pixel layout,
    // late fonts, a larger type size), measure against the real box and pour the pages again.
    const raf = requestAnimationFrame(() => {
      if (!layout) return;
      const shownText = [...host.querySelectorAll<HTMLElement>('.qw-sheet .qw-leaf__content')].filter((c) => c.clientHeight > 0);
      const live = shownText[0]; if (!live) return;
      const key = `${layout.rect.pageWidth}x${layout.rect.height}x${layout.orientation}`;
      const prev = contentBox.current?.key === key ? contentBox.current : null;
      if (!prev) repours.current = 0;
      const over = Math.max(0, ...shownText.map((c) => c.scrollHeight - c.clientHeight));
      const w = live.clientWidth;
      const h = Math.min(live.clientHeight, prev?.h ?? Infinity) - (over > 1 ? over + 2 : 0);
      if (prev && Math.abs(prev.w - w) <= 1 && Math.abs(prev.h - h) <= 1) return;
      if (repours.current++ >= 4) return;
      contentBox.current = { key, w, h };
      setRepour((r) => r + 1);
    });
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, character, work, reduced, lead, tail]);

  useEffect(() => () => { book.current?.destroy(); book.current = null; }, []);

  /* ---------- page change: announce, remember position, focus the choices on arrival ---------- */
  useEffect(() => {
    if (!pages.length) return;
    // Story page numbers: the bookplate and the facing leaf aren't counted.
    const shown = (single ? [at] : [at, at + 1]).map((p) => p - lead).filter((p) => p >= 0 && p < pages.length);
    if (!shown.length) return;
    setAnnounce(shown.length > 1 ? t('Pages {a} and {b} of {total}', { a: shown[0]! + 1, b: shown[1]! + 1, total: pages.length }) : t('Page {n} of {total}', { n: shown[0]! + 1, total: pages.length }));
    const first = pages[shown[0]!]?.blocks[0]?.id;
    if (first && !busy) touch(storyId, first);
  }, [at, pages, single, lead, busy, storyId, touch, t]);

  /* ---------- delegated interactions inside the pages ---------- */
  const decide = useCallback((choiceId?: string, text?: string) => {
    const last = passages?.at(-1);
    if (!last || busy) return;
    if (failNext.current) { localStorage.setItem(FAIL_FLAG, '1'); failNext.current = false; }
    const req: Request = choiceId
      ? { beatId: last.id, choiceId, idempotencyKey: `${storyId}:${last.id}:${choiceId}` }
      : { beatId: last.id, customText: text!, idempotencyKey: `${storyId}:${last.id}:custom:${text!.toLowerCase()}` };
    void send(req);
  }, [passages, busy, storyId, send]);

  useEffect(() => {
    const host = bookEl.current; if (!host) return;
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-choice-id]');
      if (btn) decide(btn.dataset.choiceId);
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = (e.target as HTMLElement).closest('[data-custom-form]'); if (!form) return;
      e.preventDefault();
      const v = (form.querySelector('input') as HTMLInputElement).value.trim();
      if (v) decide(undefined, v.slice(0, 200));
    };
    const onInput = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t.id === 'custom-action') custom.current = t.value;
      if (t.matches('[data-fail-next]')) failNext.current = t.checked;
    };
    host.addEventListener('click', onClick);
    host.addEventListener('submit', onSubmit);
    host.addEventListener('input', onInput);
    host.addEventListener('change', onInput);
    return () => { host.removeEventListener('click', onClick); host.removeEventListener('submit', onSubmit); host.removeEventListener('input', onInput); host.removeEventListener('change', onInput); };
  }, [decide]);

  const flip = useCallback((dir: 1 | -1) => {
    const b = book.current; if (!b) return;
    if (reduced) { if (dir > 0) b.turnNext(); else b.turnPrev(); setAt(b.page); }
    else void (dir > 0 ? b.flipNext() : b.flipPrev()).then((ok) => {
      // A flip can be refused (e.g. mid-layout on a narrow screen); fall back to an instant turn.
      if (!ok && book.current === b) { if (dir > 0) b.turnNext(); else b.turnPrev(); }
      if (book.current === b) setAt(b.page);
    });
  }, [reduced]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') flip(1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') flip(-1);
      // Escape closes the character card; it never throws you out of the book. Leave by the link.
      if (e.key === 'Escape' && drawerRef.current) { setDrawer(false); drawerBtn.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip]);

  if (!reader) return <Navigate to="/" replace />;
  if (!story) return <Navigate to="/nook" replace />;

  const step = single ? 1 : 2;
  const atEnd = at + step >= lead + pages.length + tail;
  const tailGrew = busy && !atEnd;

  return (
    <>
      {intro && work && character && (
        <ChapterIntro kicker={t('Chapter One')} title={work.title} reduced={reduced}
          line={t('{name}, {background}, steps into the story.', { name: character.name, background: lower(character.background, locale) })} onDone={endIntro} />
      )}
      <div className="qw-reader" inert={intro && !!work && !!character} data-large={scale > 1.05 || undefined} style={{ ['--reader-scale' as string]: scale, ['--band' as string]: work ? GENRE_COLOUR[work.genre] : undefined }}>
        <header className="qw-reader__bar">
          <Link to="/nook" state={{ returnBook: story?.workId }} className="qw-btn qw-btn--quiet"><IconBack size={16} /><span className="max-sm:sr-only">{t('Return to the nook')}</span><span className="sm:hidden" aria-hidden="true">{t('Nook')}</span></Link>
          <h1 className="qw-reader__title" tabIndex={-1}>{work?.title ?? ''}<span className="sr-only">, {t('Chapter One')}</span></h1>
          <div className="flex items-center gap-1">
            <button ref={drawerBtn} type="button" className="qw-btn qw-btn--quiet !px-3" aria-expanded={drawer} aria-controls="character-drawer" onClick={() => setDrawer((d) => !d)}>
              {single ? t('You') : t('Your character')}
            </button>
            <span role="group" aria-label={t('Text size')} className="flex">
              <button type="button" className="qw-btn qw-btn--quiet !px-2" onClick={() => setScale(SCALES[Math.max(0, SCALES.indexOf(scale) - 1)] ?? 1)} disabled={scale <= SCALES[0]!}>A<span className="sr-only">{t(': smaller text')}</span><IconMinus /></button>
              <button type="button" className="qw-btn qw-btn--quiet !px-2 text-lg" onClick={() => setScale(SCALES[Math.min(SCALES.length - 1, SCALES.indexOf(scale) + 1)] ?? 1)} disabled={scale >= SCALES.at(-1)!}>A<span className="sr-only">{t(': larger text')}</span><IconPlus /></button>
            </span>
          </div>
        </header>

        {drawer && character && (
          <section id="character-drawer" className="qw-reader__drawer" aria-label={t('Your character')}>
            <button type="button" className="qw-reader__drawer-close" aria-label={t('Close the character card')} onClick={() => { setDrawer(false); drawerBtn.current?.focus(); }}><IconClose size={16} /></button>
            <dl>
              <div><dt>{t('Name')}</dt><dd>{character.name}</dd></div>
              <div><dt>{t('Background')}</dt><dd>{character.background}</dd></div>
              <div><dt>{t('Began in')}</dt><dd>{character.location}</dd></div>
              <div><dt>{t('Place in the story')}</dt><dd>{character.relationship}</dd></div>
            </dl>
          </section>
        )}

        <main id="main" className="qw-reader__stage" ref={stageRef}>
          <div ref={bookEl} className={`qw-reader__book ${single ? 'qw-reader__book--single' : ''}`} />
          {!pages.length && !error && <p role="status" className="qw-reader__loading">{t('Finding your page…')}</p>}
        </main>

        <div className="qw-reader__controls">
          <button type="button" className="qw-btn qw-btn--quiet" onClick={() => flip(-1)} disabled={at === 0}><IconBack size={16} /><span>{t('Previous page')}</span></button>
          <p className="qw-reader__status" role="status" aria-live="polite">
            {busy ? t('The ink is still drying…') : announce}
          </p>
          <button type="button" className={`qw-btn ${tailGrew ? 'qw-btn--ember' : 'qw-btn--quiet'}`} onClick={() => flip(1)} disabled={atEnd}>
            <span>{tailGrew ? t('More on the next page') : t('Next page')}</span><IconNext size={16} />
          </button>
        </div>

        {error && (
          <div role="alert" className="qw-reader__error">
            <p>{error.message}</p>
            {error.retry && <button type="button" className="qw-btn qw-btn--ember mt-2" onClick={() => void send(error.retry!)}>{t('Try again')}</button>}
          </div>
        )}
      </div>
      {/* hidden page used to measure text for pagination */}
      <div className="qw-reader__measure" aria-hidden="true" data-large={scale > 1.05 || undefined} style={{ ['--reader-scale' as string]: scale, ['--band' as string]: work ? GENRE_COLOUR[work.genre] : undefined }}>
        <div ref={measureRef} className="qw-leaf">
          <div className="qw-leaf__spine" />
          <div className="qw-leaf__body"><p className="qw-leaf__running">&nbsp;</p><div className="qw-leaf__content" /><p className="qw-leaf__folio">0</p></div>
        </div>
      </div>
    </>
  );
}
