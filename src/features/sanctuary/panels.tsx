import { useEffect, useState } from 'react';
import { useEnvironment, type TimeOfDay, type Weather } from '../../state/environment';
import { usePreferences, type MotionPreference } from '../../state/preferences';
import { useAudioMix } from '../../state/audio';
import { audio, CHANNELS } from '../audio/audioController';
import { adapters } from '../../adapters';
import type { Genre } from '../../adapters/contracts';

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
      <Toggle label="Animated fire and weather" checked={env.animateAtmosphere} onChange={env.setAnimateAtmosphere} hint="Turn off to keep the room still and save battery." />
      <Toggle label="Distant lightning in thunderstorms" checked={env.lightning} onChange={env.setLightning} />
    </div>
  );
}

export function BookshelfPanel() {
  const [genres, setGenres] = useState<Genre[] | null>(null);
  useEffect(() => { void adapters.catalogue.genres().then(setGenres); }, []);
  return (
    <div>
      <p className="text-parchment-dim">Choosing a book, the cover reveal and opening it arrive in Milestone 3. These are the shelves that will hold them.</p>
      <ul className="mt-4 flex flex-col gap-2" aria-busy={!genres}>
        {(genres ?? []).map((g) => (
          <li key={g.id} className="rounded-md border border-ember-dim/30 px-3 py-2">
            <span className="font-display text-ember-bright">{g.label}</span>
            <span className="block text-sm text-parchment-dim">{g.blurb}</span>
          </li>
        ))}
        {!genres && <li className="text-sm text-parchment-dim">Reading the shelf labels…</li>}
      </ul>
    </div>
  );
}

export function DeskPanel() {
  return <p className="text-parchment-dim">No story is open yet. When you begin one, it will wait for you here, open at your page.</p>;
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
