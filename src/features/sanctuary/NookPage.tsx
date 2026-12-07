import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Wordmark } from '../../design-system/Wordmark';
import { Dialog } from '../../design-system/Dialog';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import { useSession } from '../../state/session';
import { usePreferences, type MotionPreference } from '../../state/preferences';
import { TIMELESS_NOOK, type Hotspot } from './rooms';

const room = TIMELESS_NOOK;

export function NookPage() {
  const navigate = useNavigate();
  const { reader, signOut } = useSession();
  const { motion, setMotion, soundEnabled, setSoundEnabled } = usePreferences();
  const [panel, setPanel] = useState<null | 'mantel' | 'settings'>(null);
  const [notice, setNotice] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { document.title = `Quillwalk · ${room.displayName}`; headingRef.current?.focus(); }, []);

  if (!reader) return <Navigate to="/" replace />;

  const activate = (h: Hotspot) => {
    if (h.id === 'mantel' || h.id === 'settings') { setPanel(h.id); return; }
    setNotice(`${h.label}: arriving in Milestone ${h.availableFrom}. ${h.description}`);
  };

  return (
    <>
      <RoomBackdrop dim />
      <div className="relative z-10 flex min-h-dvh flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Wordmark compact className="h-auto w-28 sm:w-40" />
          <div className="flex items-center gap-1">
            <button
              type="button" className="qw-btn qw-btn--quiet whitespace-nowrap px-2 text-sm sm:px-3 sm:text-base"
              aria-pressed={soundEnabled} onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? 'Sound on' : 'Sound off'}
            </button>
            <button type="button" className="qw-btn qw-btn--quiet whitespace-nowrap px-2 text-sm sm:px-3 sm:text-base" onClick={() => setPanel('settings')}>Comfort</button>
            <button type="button" className="qw-btn qw-btn--quiet whitespace-nowrap px-2 text-sm sm:px-3 sm:text-base" onClick={() => { void signOut(); navigate('/'); }}>Leave</button>
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col items-center justify-center px-5 pb-16 pt-6">
          <h1 ref={headingRef} tabIndex={-1} className="text-center text-3xl sm:text-4xl">{room.displayName}</h1>
          <p className="mt-3 max-w-xl text-center text-pretty text-parchment-dim">{room.summary}</p>
          <p className="mt-2 text-center text-xs text-parchment-dim/80">
            Illustrated placeholder. The 3D room arrives in Milestone 2; this menu stays as its accessible twin.
          </p>

          <nav aria-label="Room" className="qw-lantern mt-8 w-full max-w-2xl p-3 sm:p-4">
            <h2 className="sr-only">Room menu</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {room.hotspots.map((h) => {
                const ready = h.availableFrom <= 1;
                return (
                  <li key={h.id}>
                    <button
                      type="button" onClick={() => activate(h)}
                      className="group flex min-h-16 w-full flex-col items-start rounded-lg border border-transparent px-4 py-3 text-left transition-colors hover:border-ember-dim/50 hover:bg-night/50"
                    >
                      <span className="flex w-full items-center justify-between gap-2 font-display text-lg text-parchment group-hover:text-ember-bright">
                        {h.label}
                        {!ready && <span className="font-sans text-xs font-medium text-teal-bright">Coming in M{h.availableFrom}</span>}
                      </span>
                      <span className="text-sm text-parchment-dim">{h.description}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <p aria-live="polite" className="mt-4 min-h-6 max-w-xl text-center text-sm text-parchment-dim">{notice}</p>
        </main>
      </div>

      <Dialog open={panel === 'mantel'} title="Keepsakes of your journeys" onClose={() => setPanel(null)}>
        <p className="font-display text-lg text-ember">Coming soon</p>
        <p className="mt-2 text-parchment-dim">
          One day the mantel will hold what your stories leave behind: a medal from a campaign, a letter from a friend, a crown you earned.
          For now it holds the nook&rsquo;s own heirlooms, which are decorations and not achievements.
        </p>
      </Dialog>

      <Dialog open={panel === 'settings'} title="Comfort settings" onClose={() => setPanel(null)}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-parchment-dim">Motion</legend>
          {([['system', 'Follow my device'], ['reduced', 'Reduce motion'], ['full', 'Full motion']] as [MotionPreference, string][]).map(([v, label]) => (
            <label key={v} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="motion" value={v} checked={motion === v} onChange={() => setMotion(v)} className="size-5 accent-[var(--color-ember)]" />
              {label}
            </label>
          ))}
        </fieldset>
        <label className="mt-4 flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={soundEnabled} onChange={(e) => setSoundEnabled(e.target.checked)} className="size-5 accent-[var(--color-ember)]" />
          Room sound (music and ambience arrive in Milestone 2)
        </label>
      </Dialog>
    </>
  );
}
