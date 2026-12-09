import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { audio } from './audioController';
import { useEnvironment } from '../../state/environment';
import { useAudioMix } from '../../state/audio';
import { usePreferences } from '../../state/preferences';
import { sceneById } from '../sanctuary/windowScenes';

export const LIGHTNING_EVENT = 'qw:lightning';

/**
 * Keeps the sound in step with the app (REA_ATMOSPHERE_AUDIO §3): weather beds follow the weather,
 * weather and fire step back while a book is open, thunder follows a flash after 0.8 to 3 s, and M
 * mutes or unmutes everything. The sounds outside follow the window's scene and hour, the fire's sound
 * follows the fire, and the music suits the view unless the reader picked a style. Nothing plays until
 * the reader has turned sound on.
 */
export function AudioSync() {
  const { pathname } = useLocation();
  const weather = useEnvironment((s) => s.weather);
  const enabled = usePreferences((s) => s.soundEnabled);
  const master = useAudioMix((s) => s.master);
  const muted = useAudioMix((s) => s.muted);
  const scene = useEnvironment((s) => s.scene);
  const time = useEnvironment((s) => s.time);
  const fireOn = useEnvironment((s) => s.fireOn);
  const music = useAudioMix((s) => s.music);
  const reading = pathname.startsWith('/read/') || pathname.startsWith('/book/');

  useEffect(() => { if (enabled) audio.setWeather(weather); }, [weather, enabled]);
  useEffect(() => { if (enabled) audio.duck(reading); }, [reading, enabled]);
  useEffect(() => { audio.setMaster(master); }, [master]);
  useEffect(() => {
    const sc = sceneById(scene);
    audio.setScene(sc.ambience, sc.kind === 'earth' && time === 'night');
  }, [scene, time]);
  useEffect(() => { audio.setMusic(music === 'off' ? null : music === 'match' ? sceneById(scene).music : music); }, [music, scene]);
  useEffect(() => { audio.setFireOn(fireOn); }, [fireOn]);
  useEffect(() => { audio.setMuted(muted); }, [muted]);

  useEffect(() => {
    const timers: number[] = [];
    const onFlash = () => { timers.push(window.setTimeout(() => audio.thunder(), 800 + Math.random() * 2200)); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'm' || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (!usePreferences.getState().soundEnabled) return;
      const mix = useAudioMix.getState(); mix.setMuted(!mix.muted);
    };
    window.addEventListener(LIGHTNING_EVENT, onFlash);
    window.addEventListener('keydown', onKey);
    return () => { timers.forEach((t) => window.clearTimeout(t)); window.removeEventListener(LIGHTNING_EVENT, onFlash); window.removeEventListener('keydown', onKey); };
  }, []);
  return null;
}
