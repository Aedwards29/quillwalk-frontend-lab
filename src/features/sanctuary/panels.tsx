import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useSession } from '../../state/session';
import { FIRE_COLOURS, LAMP_COLOURS, useEnvironment, type FireColour, type LampColour, type TimeOfDay, type Weather } from '../../state/environment';
import { usePreferences, type MotionPreference } from '../../state/preferences';
import { PRESETS, matchingPreset, useAudioMix, type MusicChoice, type SoundPreset } from '../../state/audio';
import { audio, CHANNELS, type Channel } from '../audio/audioController';
import { adapters } from '../../adapters';
import { Link } from 'react-router';
import type { Genre, GenreId, WorkSummary } from '../../adapters/contracts';
import { BookCover } from '../book/BookCover';
import { useLibrary } from '../../state/library';
import '../book/book.css';
import { SAMPLE_MILESTONES, SAMPLE_PLAYTHROUGHS } from '../../fixtures/journal';
import { useNook } from '../../state/nook';
import { useShelf } from '../../state/shelf';
import { ROOM_CHOICES, TIMELESS_NOOK } from './rooms';
import { MUSIC, SCENES, sceneById, sceneImage, sceneThumb, type MusicStyle } from './windowScenes';

const pill = 'min-h-11 rounded-[2px] border-[1.5px] px-4 text-sm font-semibold transition-colors aria-pressed:border-ember aria-pressed:bg-ember aria-pressed:text-night border-ember-dim/50 text-parchment hover:border-ember';

function Choice<T extends string>({ legend, value, options, onChange }: { legend: string; value: T; options: [T, string][]; onChange(v: T): void }) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-sm text-parchment-dim">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <button key={v} type="button" className={pill} aria-pressed={value === v} onClick={() => onChange(v)}>{label}</button>
        ))}
      </div>
    </fieldset>
  );
}

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange(v: boolean): void; hint?: string }) {
  return (
    <label className="mt-3 flex min-h-11 items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[var(--color-ember)]" />
      <span>{label}{hint && <span className="block text-xs text-parchment-dim">{hint}</span>}</span>
    </label>
  );
}

export function WindowPanel() {
  const env = useEnvironment();
  const scene = sceneById(env.scene);
  const space = scene.kind === 'space';
  // The window in the panel shows the chosen view.
  useEffect(() => {
    document.documentElement.style.setProperty('--qw-scene', `url('${sceneImage(env.scene, env.time)}')`);
  }, [env.scene, env.time]);
  return (
    <div>
      {/* The window itself, with the view outside at the hour and in the weather chosen below. (The curtains are the room's own: Drawn closes them there.) */}
      <div className="qw-winview" aria-hidden="true" data-time={env.time} data-weather={space ? 'clear' : env.weather} data-space={space || undefined}>
        <div className="qw-winview__sky" />
        <div className="qw-winview__weather" />
        <div className="qw-winview__glass" />
      </div>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm text-parchment-dim">Outside the window</legend>
        <div className="qw-scenes">
          {SCENES.map((sc) => (
            <button key={sc.id} type="button" className="qw-scene" aria-pressed={env.scene === sc.id} onClick={() => env.setScene(sc.id)}>
              <img src={sceneThumb(sc.id)} alt="" width={160} height={106} />
              <span className="qw-scene__label">{sc.label}</span>
              <span className="qw-scene__blurb">{sc.blurb}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {space ? (
        <p className="mt-4 text-sm text-parchment-dim">Out in space there is no hour and no weather; the view keeps its own light.</p>
      ) : (
        <>
          <p className="mt-4 text-parchment-dim">The hour follows your device&rsquo;s clock unless you choose one. Weather here is simulated; no location is used.</p>
          <Choice legend="Time of day" value={env.mode === 'auto' ? ('auto' as const) : env.time}
            options={[['auto', 'Automatic'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['sunset', 'Sunset'], ['night', 'Night']] as ['auto' | TimeOfDay, string][]}
            onChange={(v) => (v === 'auto' ? env.setMode('auto') : env.setTime(v))} />
          <Choice legend="Weather" value={env.weather}
            options={[['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['snow', 'Snow'], ['storm', 'Thunderstorm']] as [Weather, string][]}
            onChange={env.setWeather} />
        </>
      )}
      <Choice legend="Curtains" value={env.curtains}
        options={[['open', 'Open'], ['closed', 'Drawn']] as ['open' | 'closed', string][]}
        onChange={env.setCurtains} />
      {!space && env.weather === 'storm' && (
        <Toggle label="Show distant lightning" checked={env.lightning} onChange={env.setLightning} hint="Off by default. A slow, soft glow, never rapid flashing." />
      )}
    </div>
  );
}

export function GramophonePanel() {
  const { soundEnabled, setSoundEnabled } = usePreferences();
  const { volumes, setVolume, master, setMaster, muted, setMuted, applyPreset, music, setMusic } = useAudioMix();
  const weather = useEnvironment((s) => s.weather);
  const scene = sceneById(useEnvironment((s) => s.scene));
  const preset = matchingPreset(volumes);
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  const toggle = async () => {
    if (soundEnabled) { await audio.stop(); setSoundEnabled(false); }
    else { await audio.start(volumes, master, muted); audio.setWeather(weather); setSoundEnabled(true); }
  };
  const choosePreset = (p: SoundPreset) => {
    applyPreset(p);
    const v = useAudioMix.getState().volumes;
    (Object.keys(v) as Channel[]).forEach((ch) => audio.setVolume(ch, v[ch]));
  };

  return (
    <div>
      <button type="button" className="qw-btn qw-btn--ember w-full" aria-pressed={soundEnabled} onClick={() => void toggle()}>
        {soundEnabled ? 'Lift the needle (sound off)' : 'Set the needle down (sound on)'}
      </button>
      <p className="mt-3 text-sm text-parchment-dim">
        Every sound here is made in your browser as it plays: the room, the weather, the fire, the world outside the window, and music composed afresh each time.
      </p>
      <Choice legend="Music" value={music}
        options={[['match', `To suit the window (${MUSIC[scene.music]})`], ...(Object.keys(MUSIC) as MusicStyle[]).map((m) => [m, MUSIC[m]] as [MusicChoice, string]), ['off', 'No music']] as [MusicChoice, string][]}
        onChange={setMusic} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <label className="grid min-w-[13rem] flex-1 grid-cols-[4.5rem_1fr_3rem] items-center gap-3 text-sm">
          <span>Volume</span>
          <input type="range" min={0} max={1} step={0.05} value={master} aria-valuetext={`Volume ${pct(master)}`}
            onChange={(e) => setMaster(Number(e.target.value))} />
          <span className="text-right tabular-nums text-parchment-dim" aria-hidden="true">{pct(master)}</span>
        </label>
        <button type="button" className={pill} aria-pressed={muted} onClick={() => setMuted(!muted)} aria-keyshortcuts="M">
          {muted ? 'Unmute all' : 'Mute all'}
        </button>
      </div>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm text-parchment-dim">Sound mixes</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PRESETS) as SoundPreset[]).map((p) => (
            <button key={p} type="button" className={pill} aria-pressed={preset === p} onClick={() => choosePreset(p)}>{PRESETS[p].label}</button>
          ))}
        </div>
      </fieldset>
      <details className="qw-finetune mt-4">
        <summary>Fine-tune each sound</summary>
        <div className="mt-3 flex flex-col gap-3">
          {CHANNELS.map(({ id, label }) => (
            <label key={id} className="grid grid-cols-[minmax(6rem,8.5rem)_1fr_3rem] items-center gap-3 text-sm">
              <span>{label}</span>
              <input type="range" min={0} max={1} step={0.05} value={volumes[id]} aria-valuetext={`${label} ${pct(volumes[id])}`}
                onChange={(e) => { const v = Number(e.target.value); setVolume(id, v); audio.setVolume(id, v); }} />
              <span className="text-right tabular-nums text-parchment-dim" aria-hidden="true">{pct(volumes[id])}</span>
            </label>
          ))}
        </div>
      </details>
      <p className="mt-3 text-xs text-parchment-dim">Press M anywhere to mute or unmute. Weather and fire step back while a book is open.</p>
    </div>
  );
}

/** Choosing a room. Only the Nook can be chosen at launch; the rest say "Coming soon". */
export function RoomChooser() {
  return (
    <fieldset className="mt-1">
      <legend className="mb-2 text-sm text-parchment-dim">Room</legend>
      <ul className="grid gap-2">
        {ROOM_CHOICES.map((r) => (
          <li key={r.id}>
            <button type="button" className={`qw-roomchoice ${pill} flex w-full flex-col items-start py-2 text-left`}
              aria-pressed={r.id === TIMELESS_NOOK.id} disabled={!r.available} aria-describedby={`room-${r.id}-note`}>
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className="font-display text-base font-normal">{r.displayName}</span>
                {!r.available && <span className="qw-roomchoice__soon">Coming soon</span>}
              </span>
              <span id={`room-${r.id}-note`} className="text-xs font-normal opacity-80">{r.blurb}</span>
            </button>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

export function ComfortPanel() {
  const { motion, setMotion } = usePreferences();
  const env = useEnvironment();
  const navigate = useNavigate();
  const signOut = useSession((s) => s.signOut);
  const reader = useSession((s) => s.reader);
  const [confirming, setConfirming] = useState(false);
  return (
    <div>
      <RoomChooser />
      <Choice legend="Motion" value={motion}
        options={[['system', 'Follow my device'], ['reduced', 'Reduce motion'], ['full', 'Full motion']] as [MotionPreference, string][]}
        onChange={setMotion} />
      <Toggle label="Animated fire and weather" checked={env.animateAtmosphere} onChange={env.setAnimateAtmosphere} hint="Turn off to keep the room still and save battery." />
      <Toggle label="Distant lightning in thunderstorms" checked={env.lightning} onChange={env.setLightning} hint="Off by default. A slow, soft glow, never rapid flashing." />
      <div className="qw-rule mt-6" role="presentation" />
      {confirming ? (
        <div className="mt-4" role="group" aria-labelledby="signout-q">
          <p id="signout-q" className="text-parchment">
            {reader?.kind === 'guest' ? 'Sign out and forget this guest? Saved stories on this device will be cleared.' : 'Sign out of this device?'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="qw-btn qw-btn--ember" onClick={() => { void audio.stop(); void signOut(); navigate('/'); }}>Sign out</button>
            <button type="button" className="qw-btn qw-btn--quiet" onClick={() => setConfirming(false)}>Keep me here</button>
          </div>
        </div>
      ) : (
        <button type="button" className="qw-btn qw-btn--quiet mt-4" onClick={() => setConfirming(true)}>Sign out&hellip;</button>
      )}
    </div>
  );
}

export function BookshelfPanel({ returnTo = '/v1/nook' }: { returnTo?: string }) {
  const [genres, setGenres] = useState<Genre[] | null>(null);
  const [works, setWorks] = useState<WorkSummary[] | null>(null);
  const [genre, setGenre] = useState<GenreId | 'all'>('all');
  const { uploads, addUpload, setHighlight, pull, pulled } = useShelf();
  const [added, setAdded] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => { void adapters.catalogue.genres().then(setGenres); }, []);
  useEffect(() => {
    setWorks(null);
    void adapters.catalogue.works(genre === 'all' ? undefined : { genre }).then(setWorks);
  }, [genre]);
  // Scrolling through the list lights the matching book on the shelf: the first book in view.
  useEffect(() => {
    const el = root.current; if (!el) return;
    const onScroll = (e: Event) => {
      const sc = e.target;
      if (!(sc instanceof HTMLElement) || !sc.contains(el)) return;
      const top = sc.getBoundingClientRect().top + 90;
      const first = [...el.querySelectorAll<HTMLElement>('[data-shelf-id]')].find((n) => n.getBoundingClientRect().bottom > top);
      if (first?.dataset.shelfId) setHighlight(first.dataset.shelfId);
    };
    document.addEventListener('scroll', onScroll, true);
    return () => { document.removeEventListener('scroll', onScroll, true); setHighlight(null); };
  }, [setHighlight]);
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const b = addUpload(f.name);
    setAdded(b ? `Added \u201c${b.title}\u201d to the far left of the top shelf.` : 'The shelf is full. Remove a book before adding another.');
  };
  return (
    <div ref={root}>
      <div role="group" aria-label="Shelves" className="qw-shelf-tabs">
        {[{ id: 'all' as const, label: 'All shelves' }, ...(genres ?? [])].map((g) => (
          <button key={g.id} type="button" aria-pressed={genre === g.id}
            className={pill}
            onClick={() => setGenre(g.id)}>{g.label}</button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input ref={fileInput} type="file" accept=".txt,.md,.epub,.pdf,.docx" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
        <button type="button" className="qw-btn qw-btn--brass" onClick={() => fileInput.current?.click()}>Add a book to the shelf</button>
        <p className="text-xs text-parchment-dim" role="status">{added ?? 'Simulated: the file stays on this device and is not read.'}</p>
      </div>
      {genre === 'all' && uploads.length > 0 && (
        <ul className="qw-shelf mt-5" aria-label="Books you added">
          {uploads.map((u) => (
            <li key={u.id}>
              <button type="button" className="qw-shelf__book w-full text-left" data-shelf-id={u.id} aria-pressed={pulled === u.id}
                onClick={() => pull(pulled === u.id ? null : u.id)} onMouseEnter={() => setHighlight(u.id)} onFocus={() => setHighlight(u.id)}>
                <span aria-hidden="true" className="flex h-[8.6rem] w-full flex-col items-center justify-center border-[1.5px] p-2 text-center font-display text-base leading-tight"
                  style={{ background: u.cloth, color: u.foil, borderColor: u.foil }}>{u.title}</span>
                <span className="qw-shelf__meta"><span className="qw-shelf__title">{u.title}</span><span className="qw-shelf__author">{u.author}. Pull it out on the shelf</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul className="qw-shelf mt-5" aria-busy={!works} aria-label="Books">
        {(works ?? []).map((w) => (
          <li key={w.id}>
            <Link to={`/book/${w.id}`} state={{ returnTo }} aria-label={`${w.title} by ${w.author}`} className="qw-shelf__book" data-work-id={w.id} data-shelf-id={w.id}
              onMouseEnter={() => setHighlight(w.id)} onFocus={() => setHighlight(w.id)}>
              <BookCover work={w} size="sm" />
              <span className="qw-shelf__meta"><span className="qw-shelf__title">{w.title}</span><span className="qw-shelf__author">{w.author}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!works && <p className="text-sm text-parchment-dim" role="status">Reading the shelf labels…</p>}
      {works?.length === 0 && <p className="text-sm text-parchment-dim">This shelf is waiting for its first book.</p>}
    </div>
  );
}

export function DeskPanel({ returnTo = '/v1/nook' }: { returnTo?: string }) {
  const story = useLibrary((s) => s.stories[0]);
  const [title, setTitle] = useState('');
  useEffect(() => { if (story) void adapters.catalogue.work(story.workId).then((w) => setTitle(w?.title ?? 'Your story')); }, [story]);
  const { lampLevel, setLampLevel, lampColour, setLampColour } = useEnvironment();
  const pct = Math.round(lampLevel * 100);
  return (
    <div>
      {story ? (
        <div className="rounded-[2px] border-[1.5px] border-parchment/25 p-3">
          <p className="text-sm text-parchment-dim">Open on your desk</p>
          <p className="font-display text-lg text-parchment">{title || '\u00a0'}</p>
          <p className="text-sm text-parchment-dim">as {story.character.name}</p>
          <Link to={`/read/${story.id}`} state={{ returnTo }} className="qw-btn qw-btn--ember mt-3 inline-flex">Continue reading</Link>
        </div>
      ) : (
        <p className="text-parchment-dim">No story is open yet. When you begin one, it will wait for you here, open at your page.</p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" className={pill} aria-pressed={lampLevel > 0.05} onClick={() => setLampLevel(lampLevel > 0.05 ? 0 : 0.85)}>
          {lampLevel > 0.05 ? 'Switch the lamp off' : 'Switch the lamp on'}
        </button>
      </div>
      <label htmlFor="lamp-level" className="mt-4 block text-sm text-parchment-dim">Brightness: {pct === 0 ? 'off' : `${pct}%`}</label>
      <input id="lamp-level" type="range" min={0} max={100} step={5} value={pct} className="mt-2 w-full"
        aria-valuetext={pct === 0 ? 'Lamp off' : `${pct} percent`} onChange={(e) => setLampLevel(Number(e.target.value) / 100)} />
      <Choice legend="Lamp colour" value={lampColour}
        options={(Object.keys(LAMP_COLOURS) as LampColour[]).map((c) => [c, LAMP_COLOURS[c].label]) as [LampColour, string][]}
        onChange={setLampColour} />
      <p className="mt-2 text-xs text-parchment-dim">You can also switch the desk lamp in the room itself, and draw a curtain by choosing it.</p>
      <button type="button" className="qw-btn qw-btn--brass mt-5 w-full sm:w-auto" onClick={() => useNook.getState().focus('journal')}>Open my journal</button>
    </div>
  );
}

/** The journal on the desk: saved games, finished playthroughs and major moments, until trophies arrive. */
export function JournalPanel() {
  const stories = useLibrary((s) => s.stories);
  const [titles, setTitles] = useState<Record<string, string>>({});
  useEffect(() => {
    void Promise.all(stories.map((st) => adapters.catalogue.work(st.workId).then((w) => [st.workId, w?.title ?? 'Your story'] as const)))
      .then((pairs) => setTitles(Object.fromEntries(pairs)));
  }, [stories]);
  const when = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="space-y-5">
      <button type="button" className="qw-btn qw-btn--ink" onClick={() => window.dispatchEvent(new Event('qw:journal-book'))}>Open the journal book</button>
      <section aria-labelledby="journal-saved">
        <h3 id="journal-saved" className="font-display text-lg text-parchment">Saved stories</h3>
        {stories.length ? (
          <ul className="mt-2 space-y-2">
            {stories.map((st) => (
              <li key={st.id} className="rounded-[2px] border-[1.5px] border-parchment/25 p-3">
                <p className="font-display">{titles[st.workId] ?? '\u00a0'}</p>
                <p className="text-sm text-parchment-dim">as {st.character.name} · last read {when(st.updatedAt)}</p>
                <Link to={`/read/${st.id}`} className="qw-btn qw-btn--ember mt-2 inline-flex">Continue</Link>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-parchment-dim">Stories you begin are saved here automatically, open at your page.</p>}
      </section>
      <section aria-labelledby="journal-past">
        <h3 id="journal-past" className="font-display text-lg text-parchment">Finished playthroughs</h3>
        <p className="mt-1 text-xs text-parchment-dim">Examples until your own endings are recorded.</p>
        <ul className="mt-2 space-y-2">
          {SAMPLE_PLAYTHROUGHS.map((p) => (
            <li key={p.workId} className="rounded-[2px] border-[1.5px] border-parchment/20 p-3 opacity-80">
              <p className="font-display">{p.title}</p>
              <p className="text-sm text-parchment-dim">as {p.as}: <em>{p.ending}</em></p>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="journal-moments">
        <h3 id="journal-moments" className="font-display text-lg text-parchment">Moments that mattered</h3>
        <p className="mt-1 text-xs text-parchment-dim">Examples. Your major choices and feats will be written here until trophies arrive on the mantel.</p>
        <ul className="mt-2 space-y-2">
          {SAMPLE_MILESTONES.map((m) => (
            <li key={m.title} className="border-l-2 border-ember/60 pl-3 opacity-80">
              <p className="font-display">{m.title}</p>
              <p className="text-sm text-parchment-dim">{m.detail} <span className="whitespace-nowrap">({m.workTitle})</span></p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function MantelPanel() {
  const { fireColour, setFireColour, fireOn, setFireOn } = useEnvironment();
  return (
    <div>
      <button type="button" className="qw-btn qw-btn--ember w-full sm:w-auto" aria-pressed={fireOn} onClick={() => setFireOn(!fireOn)}>
        {fireOn ? 'Put the fire out' : 'Light the fire'}
      </button>
      <p className="mt-2 text-xs text-parchment-dim">{fireOn ? 'The fire is lit.' : 'The fire is out; the embers still glow.'}</p>
      <Choice legend="Flame colour" value={fireColour}
        options={(Object.keys(FIRE_COLOURS) as FireColour[]).map((c) => [c, FIRE_COLOURS[c].label]) as [FireColour, string][]}
        onChange={setFireColour} />
      <div className="mt-5" />
      <p className="font-display text-lg text-ember">Coming soon</p>
      <p className="mt-2 text-parchment-dim">
        One day the mantel will hold what your stories leave behind: a medal from a campaign, a letter from a friend, a crown you earned.
        For now it holds the nook&rsquo;s own heirlooms, which are decorations and not achievements.
      </p>
    </div>
  );
}
