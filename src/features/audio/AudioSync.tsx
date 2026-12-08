import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { audio } from './audioController';
import { useEnvironment } from '../../state/environment';
import { useAudioMix } from '../../state/audio';
import { usePreferences } from '../../state/preferences';

export const LIGHTNING_EVENT = 'qw:lightning';

/**
 * Keeps the sound in step with the app (REA_ATMOSPHERE_AUDIO §3): weather beds follow the weather,
 * weather and fire step back while a book is open, thunder follows a flash after 0.8 to 3 s, and M
 * mutes or unmutes everything. Nothing plays until the reader has turned sound on.
 */
export function AudioSync() {
  const { pathname } = useLocation();
  const weather = useEnvironment((s) => s.weather);
  const enabled = usePreferences((s) => s.soundEnabled);
  const master = useAudioMix((s) => s.master);
  const muted = useAudioMix((s) => s.muted);
  const reading = pathname.startsWith('/read/') || pathname.startsWith('/book/');

  useEffect(() => { if (enabled) audio.setWeather(weather); }, [weather, enabled]);
  useEffect(() => { if (enabled) audio.duck(reading); }, [reading, enabled]);
  useEffect(() => { audio.setMaster(master); }, [master]);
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
