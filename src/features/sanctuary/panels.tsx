import { useShelf } from '../../state/shelf';
import { useEffect, useState, type MouseEvent } from 'react';
import { useEnvironment, type TimeOfDay, type Weather } from '../../state/environment';
import { usePreferences, type MotionPreference } from '../../state/preferences';
import { useAudioMix } from '../../state/audio';
import { audio, CHANNELS } from '../audio/audioController';
import { adapters } from '../../adapters';
import { Link } from 'react-router';
import type { Genre, GenreId, WorkSummary } from '../../adapters/contracts';
import { BookCover } from '../book/BookCover';
import { useLibrary } from '../../state/library';
import '../book/book.css';

const pill = 'min-h-11 rounded-full border px-4 text-sm transition-colors aria-pressed:border-ember aria-pressed:bg-ember aria-pressed:text-night border-ember-dim/50 text-parchment hover:border-ember';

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
  return (
    <div>
      <p className="text-parchment-dim">The hour follows your device&rsquo;s clock unless you choose one. Weather here is simulated; no location is used.</p>
      <Choice legend="Time of day" value={env.mode === 'auto' ? ('auto' as const) : env.time}
        options={[['auto', 'Automatic'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['sunset', 'Sunset'], ['night', 'Night']] as ['auto' | TimeOfDay, string][]}
        onChange={(v) => (v === 'auto' ? env.setMode('auto') : env.setTime(v))} />
      <Choice legend="Weather" value={env.weather}
        options={[['clear', 'Clear'], ['cloudy', 'Cloudy'], ['rain', 'Rain'], ['snow', 'Snow'], ['storm', 'Thunderstorm']] as [Weather, string][]}
        onChange={env.setWeather} />
      <Choice legend="Curtains" value={env.curtains}
        options={[['open', 'Open'], ['closed', 'Drawn']] as ['open' | 'closed', string][]}
        onChange={env.setCurtains} />
      {env.weather === 'storm' && (
        <Toggle label="Show distant lightning" checked={env.lightning} onChange={env.setLightning} hint="Off by default. A slow, soft glow, never rapid flashing." />
      )}
    </div>
  );
}

export function GramophonePanel() {
  const { soundEnabled, setSoundEnabled } = usePreferences();
  const { volumes, setVolume } = useAudioMix();
  const weather = useEnvironment((s) => s.weather);

  useEffect(() => { audio.setRaining(weather === 'rain' ? 0.5 : weather === 'storm' ? 0.8 : 0); }, [weather, soundEnabled]);

  const toggle = async () => {
    if (soundEnabled) { await audio.stop(); setSoundEnabled(false); }
    else { await audio.start(volumes); audio.setRaining(weather === 'rain' ? 0.5 : weather === 'storm' ? 0.8 : 0); setSoundEnabled(true); }
  };

  return (
    <div>
      <button type="button" className="qw-btn qw-btn--ember w-full" aria-pressed={soundEnabled} onClick={() => void toggle()}>
        {soundEnabled ? 'Lift the needle (sound off)' : 'Set the needle down (sound on)'}
      </button>
      <p className="mt-3 text-sm text-parchment-dim">
        Room, rain and fire sounds are synthesised in your browser. Music will play here once licensed tracks are approved.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {CHANNELS.map(({ id, label }) => (
          <label key={id} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 text-sm">
            <span>{label}</span>
            <input type="range" min={0} max={1} step={0.05} value={volumes[id]} className="accent-[var(--color-ember)]"
              onChange={(e) => { const v = Number(e.target.value); setVolume(id, v); audio.setVolume(id, v); }} />
          </label>
        ))}
      </div>
    </div>
  );
}

export function ComfortPanel() {
  const { motion, setMotion } = usePreferences();
  const env = useEnvironment();
  return (
    <div>
      <Choice legend="Motion" value={motion}
        options={[['system', 'Follow my device'], ['reduced', 'Reduce motion'], ['full', 'Full motion']] as [MotionPreference, string][]}
        onChange={setMotion} />
      <Choice legend="Room" value={env.room}
        options={[['3d', '3D room'], ['illustrated', 'Illustrated room']] as ['3d' | 'illustrated', string][]}
        onChange={env.setRoom} />
      <Choice legend="Room detail" value={env.detail}
        options={[['auto', 'Automatic'], ['high', 'High'], ['balanced', 'Balanced'], ['low', 'Low (saves battery)']] as ['auto' | 'high' | 'balanced' | 'low', string][]}
        onChange={env.setDetail} />
      <Toggle label="Animated fire and weather" checked={env.animateAtmosphere} onChange={env.setAnimateAtmosphere} hint="Turn off to keep the room still and save battery." />
      <Toggle label="Distant lightning in thunderstorms" checked={env.lightning} onChange={env.setLightning} />
    </div>
  );
}

/** With the 3D shelf on show, a book link takes the book off the shelf instead of leaving the room. */
function pullFromShelf(e: MouseEvent, work: WorkSummary) {
  const shelf = useShelf.getState();
  const slot = shelf.works.findIndex((w) => w.id === work.id);
  if (!shelf.live || slot < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  shelf.pull({ kind: 'work', work, slot });
}

export function BookshelfPanel() {
  const [genres, setGenres] = useState<Genre[] | null>(null);
  const [works, setWorks] = useState<WorkSummary[] | null>(null);
  const [genre, setGenre] = useState<GenreId | 'all'>('all');
  useEffect(() => { void adapters.catalogue.genres().then(setGenres); }, []);
  useEffect(() => {
    setWorks(null);
    void adapters.catalogue.works(genre === 'all' ? undefined : { genre }).then(setWorks);
  }, [genre]);
  return (
    <div>
      <div role="group" aria-label="Shelves" className="flex flex-wrap gap-2">
        {[{ id: 'all' as const, label: 'All shelves' }, ...(genres ?? [])].map((g) => (
          <button key={g.id} type="button" aria-pressed={genre === g.id}
            className={pill}
            onClick={() => setGenre(g.id)}>{g.label}</button>
        ))}
      </div>
      <ul className="qw-shelf mt-5" aria-busy={!works} aria-label="Books">
        {(works ?? []).map((w) => (
          <li key={w.id}>
            <Link to={`/book/${w.id}`} className="qw-shelf__book" data-work-id={w.id} onClick={(e) => pullFromShelf(e, w)}>
              <BookCover work={w} size="sm" />
              <span className="text-sm leading-tight text-parchment">{w.title}</span>
              <span className="text-xs text-parchment-dim">{w.author}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!works && <p className="text-sm text-parchment-dim" role="status">Reading the shelf labels…</p>}
      {works?.length === 0 && <p className="text-sm text-parchment-dim">This shelf is waiting for its first book.</p>}
    </div>
  );
}

export function DeskPanel() {
  const story = useLibrary((s) => s.stories[0]);
  const [title, setTitle] = useState('');
  useEffect(() => { if (story) void adapters.catalogue.work(story.workId).then((w) => setTitle(w?.title ?? 'Your story')); }, [story]);
  const { lampLevel, setLampLevel } = useEnvironment();
  const pct = Math.round(lampLevel * 100);
  return (
    <div>
      {story ? (
        <div className="rounded-md border border-ember-dim/40 p-3">
          <p className="text-sm text-parchment-dim">Open on your desk</p>
          <p className="font-display text-lg text-ember-bright">{title || '\u00a0'}</p>
          <p className="text-sm text-parchment-dim">as {story.character.name}</p>
          <Link to={`/read/${story.id}`} className="qw-btn qw-btn--ember mt-3 inline-flex">Continue reading</Link>
        </div>
      ) : (
        <p className="text-parchment-dim">No story is open yet. When you begin one, it will wait for you here, open at your page.</p>
      )}
      <label htmlFor="lamp-level" className="mt-5 block text-sm text-parchment-dim">Lamplight: {pct === 0 ? 'off' : `${pct}%`}</label>
      <input id="lamp-level" type="range" min={0} max={100} step={5} value={pct} className="mt-2 w-full accent-[#D4A84B]"
        aria-valuetext={pct === 0 ? 'Lamps off' : `${pct} percent`} onChange={(e) => setLampLevel(Number(e.target.value) / 100)} />
      <p className="mt-1 text-xs text-parchment-dim">You can also click the desk lamp in the room to switch the lamps on or off, and click a curtain to draw it.</p>
    </div>
  );
}

export function MantelPanel() {
  return (
    <div>
      <p className="font-display text-lg text-ember">Coming soon</p>
      <p className="mt-2 text-parchment-dim">
        One day the mantel will hold what your stories leave behind: a medal from a campaign, a letter from a friend, a crown you earned.
        For now it holds the nook&rsquo;s own heirlooms, which are decorations and not achievements.
      </p>
    </div>
  );
}
