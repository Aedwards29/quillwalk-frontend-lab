import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useSession } from '../../state/session';
import './entrance.css';

const FULL_MS = 2800;
const REDUCED_MS = 300;
/** Hard ceiling: the reader can never be stuck in the entrance. */
const WATCHDOG_MS = 4500;

export function EntrancePage() {
  const navigate = useNavigate();
  const reader = useSession((s) => s.reader);
  const motion = usePreferences((s) => s.motion);
  const markEntered = usePreferences((s) => s.markEntered);
  const reduced = prefersReducedMotion(motion);
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);
  const skipRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    markEntered();
    navigate('/nook', { replace: true });
  }, [markEntered, navigate]);

  useEffect(() => {
    document.title = 'Quillwalk · Entering';
    skipRef.current?.focus();
    const t1 = window.setTimeout(() => setLeaving(true), (reduced ? REDUCED_MS : FULL_MS) - 250);
    const t2 = window.setTimeout(finish, reduced ? REDUCED_MS : FULL_MS);
    const t3 = window.setTimeout(finish, WATCHDOG_MS);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    return () => { [t1, t2, t3].forEach(window.clearTimeout); window.removeEventListener('keydown', onKey); };
  }, [finish, reduced]);

  if (!reader) return <Navigate to="/" replace />;

  return (
    <main id="main" className={`qw-entrance ${reduced ? 'qw-entrance--reduced' : ''} ${leaving ? 'qw-entrance--leaving' : ''}`}>
      <h1 className="sr-only">Entering your reading nook</h1>
      <div className="qw-entrance__stage" aria-hidden="true">
        <img className="qw-entrance__art qw-entrance__art--open" src="/art/entrance-open.webp"
          srcSet="/art/entrance-open-960.webp 960w, /art/entrance-open.webp 1672w" sizes="100vw" alt="" />
        <img className="qw-entrance__art qw-entrance__art--closed" src="/art/entrance-closed.webp"
          srcSet="/art/entrance-closed-960.webp 960w, /art/entrance-closed.webp 1672w" sizes="100vw" alt="" />
        <div className="qw-entrance__light" />
      </div>
      <p className="qw-entrance__caption" aria-live="polite">The door opens onto lamplight&hellip;</p>
      <button ref={skipRef} type="button" className="qw-btn qw-btn--quiet qw-entrance__skip" onClick={finish}>
        Skip <span className="sr-only">entrance animation</span><span aria-hidden="true">→</span>
      </button>
    </main>
  );
}
