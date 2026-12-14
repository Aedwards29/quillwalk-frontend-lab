import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '../../design-system/Dialog';
import { Wordmark } from '../../design-system/Wordmark';
import { useSession } from '../../state/session';
import { usePreferences } from '../../state/preferences';
import './cleanLanding.css';

type DemoMode = null | 'sign-in' | 'create';

export function CleanDoorwayLanding({
  nookPath,
  badge,
  artSrc = '/art/variations/landing-doors.webp',
}: {
  nookPath: string;
  badge: string;
  artSrc?: string;
}) {
  const navigate = useNavigate();
  const { reader, status, error, enterAsGuest, enterDemoAccount, signOut } = useSession();
  const markEntered = usePreferences((s) => s.markEntered);
  const [demo, setDemo] = useState<DemoMode>(null);
  const [opening, setOpening] = useState(false);
  const busy = status === 'loading' || opening;

  useEffect(() => {
    document.title = `Quillwalk · ${badge}`;
  }, [badge]);

  const enterThroughDoors = () => {
    setOpening(true);
    markEntered();
    window.setTimeout(() => {
      navigate(nookPath);
    }, 680);
  };

  const onGuest = async () => {
    await enterAsGuest();
    if (useSession.getState().reader) enterThroughDoors();
  };

  const onDemoSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('displayName') ?? '');
    await enterDemoAccount(name);
    if (useSession.getState().reader) {
      setDemo(null);
      enterThroughDoors();
    }
  };

  return (
    <div className={`qw-clean-land ${opening ? 'is-opening' : ''}`}>
      <div className="qw-clean-land__backdrop" aria-hidden="true">
        <img src={artSrc} alt="" className="qw-clean-land__img" />
        <div className="qw-clean-land__seam" />
        <div className="qw-clean-land__vignette" />
      </div>

      <main id="main" className="qw-clean-land__hero">
        <div className="qw-clean-land__top">
          <span className="qw-clean-land__edition">{badge}</span>
          <Wordmark className="qw-clean-land__mark" />
          <h1 className="qw-clean-land__title">
            Audiobooks you hear. Comics you see.
            <em>Living novels you live.</em>
          </h1>
          <p className="qw-clean-land__sub">
            Step into classic works as someone of your own making, and shape where the story leads.
          </p>
        </div>

        <div className="qw-clean-land__bottom">
          {reader ? (
            <div className="qw-clean-land__actions" role="group" aria-label="Welcome back">
              <p className="qw-clean-land__back">Welcome back, {reader.displayName}. Your lamp is still lit.</p>
              <button type="button" className="qw-btn qw-btn--ember qw-clean-land__primary" onClick={enterThroughDoors} disabled={busy}>
                {opening ? 'Opening the study…' : 'Enter the Reading Nook'}
              </button>
              <button type="button" className="qw-btn qw-btn--quiet" onClick={() => void signOut()}>
                Not you? Start fresh
              </button>
            </div>
          ) : (
            <div className="qw-clean-land__actions">
              <button type="button" className="qw-btn qw-btn--ember qw-clean-land__primary" onClick={() => void onGuest()} disabled={busy} aria-busy={busy}>
                {busy ? 'Opening the study…' : 'Enter as a guest'}
              </button>
              <div className="qw-clean-land__pair">
                <button type="button" className="qw-btn qw-btn--brass" onClick={() => setDemo('sign-in')}>Sign in</button>
                <button type="button" className="qw-btn qw-btn--brass" onClick={() => setDemo('create')}>Create account</button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <p role="alert" className="qw-clean-land__error">
              The door stuck: {error}. <button type="button" className="underline" onClick={() => void onGuest()}>Try again</button>
            </p>
          )}

          <a className="qw-clean-land__how-link" href="#how">How a living novel works ↓</a>
        </div>
      </main>

      <section id="how" className="qw-clean-how" aria-labelledby="how-title">
        <div className="qw-clean-how__inner">
          <p className="qw-clean-how__kicker">The Reading Ritual</p>
          <h2 id="how-title" className="qw-clean-how__title">A room of your own, and stories that answer back.</h2>
          <ol className="qw-clean-how__steps">
            <li>
              <span className="qw-clean-how__n" aria-hidden="true">01</span>
              <h3>Take a volume from the shelf</h3>
              <p>Choose from Gothic tales, voyages, mysteries, or romances—or bring your own book onto the shelf.</p>
            </li>
            <li>
              <span className="qw-clean-how__n" aria-hidden="true">02</span>
              <h3>Become someone inside it</h3>
              <p>Name your character, choose a calling and starting place, and open onto your own Ex libris bookplate.</p>
            </li>
            <li>
              <span className="qw-clean-how__n" aria-hidden="true">03</span>
              <h3>Choose where the page turns</h3>
              <p>At every beat, pick a path or write your own action in your own words as the next passage unfolds.</p>
            </li>
          </ol>
          <div className="qw-clean-how__foot">
            <p className="qw-clean-how__note">Frontend prototype running locally with simulated accounts and branching Chapter One prose.</p>
            <button type="button" className="qw-btn qw-btn--ember" onClick={() => (reader ? enterThroughDoors() : void onGuest())} disabled={busy}>
              {reader ? 'Step into the Nook' : 'Try it now as a guest'}
            </button>
          </div>
        </div>
      </section>

      <Dialog open={demo !== null} title={demo === 'create' ? 'Create an account' : 'Sign in'} onClose={() => setDemo(null)}>
        <p className="text-parchment-dim">
          This prototype uses local simulated readers—no email or password required. Choose a name and we&rsquo;ll keep your study on this device.
        </p>
        <form className="mt-5 flex flex-col gap-4" onSubmit={(e) => void onDemoSubmit(e)}>
          <label className="flex flex-col gap-1.5 text-left text-sm">
            <span>What should the story call you? <span className="text-parchment-dim">(optional)</span></span>
            <input
              name="displayName" maxLength={40} autoComplete="off" spellCheck={false}
              className="min-h-11 rounded-[2px] border border-[#4A3A2E] bg-night px-3 text-base text-parchment placeholder:text-parchment-dim/70"
              placeholder="e.g. Clara Vance"
            />
          </label>
          <button type="submit" className="qw-btn qw-btn--ember" disabled={busy}>
            {demo === 'create' ? 'Create demo reader' : 'Continue as demo reader'}
          </button>
        </form>
      </Dialog>
    </div>
  );
}
