import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '../../design-system/Dialog';
import { useSession } from '../../state/session';
import { usePreferences } from '../../state/preferences';
import { Wordmark } from '../../design-system/Wordmark';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import './welcome.css';

type DemoMode = null | 'sign-in' | 'create';

/**
 * The opening page is the bookshelf wall with its carved double door and the little doors to other worlds.
 * The wordmark and promise stand above it and the way in below, leaving the door clear; "Enter" travels through
 * that same door, down the shelves, to the chosen scene.
 */
export function WelcomePage() {
  const navigate = useNavigate();
  const { reader, status, error, enterAsGuest, enterDemoAccount, signOut } = useSession();
  const hasEntered = usePreferences((s) => s.hasEntered);
  const [demo, setDemo] = useState<DemoMode>(null);
  const busy = status === 'loading';

  useEffect(() => { document.title = 'Quillwalk · Living novels'; }, []);

  const goIn = () => navigate(hasEntered ? '/nook' : '/enter');
  const onGuest = async () => {
    await enterAsGuest();
    if (useSession.getState().reader) goIn();
  };
  const onDemoSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('displayName') ?? '');
    await enterDemoAccount(name);
    if (useSession.getState().reader) { setDemo(null); goIn(); }
  };

  return (
    <>
      {/* The closed doors of the library: the owner's preferred way in. */}
      <RoomBackdrop art="portal" />
      <main id="main" className="qw-doorway">
        <div aria-hidden="true" className="qw-doorway__pool" />
        <Wordmark className="qw-doorway__mark" />
        <h1 id="welcome-title" className="qw-doorway__title">
          Audiobooks you hear. Comics you see. <em>Living novels you live.</em>
        </h1>
        <p className="qw-doorway__lede">Step into great books as someone of your own making, and choose where the story goes.</p>
        {reader ? (
          <div className="qw-doorway__actions" role="group" aria-label="Welcome back">
            <p className="qw-doorway__back">Welcome back, {reader.displayName}. Your nook is as you left it.</p>
            <button type="button" className="qw-btn qw-btn--ember qw-doorway__primary" onClick={goIn}>Enter the Nook</button>
            <button type="button" className="qw-btn qw-btn--quiet" onClick={() => void signOut()}>Not you? Start fresh</button>
          </div>
        ) : (
          <div className="qw-doorway__actions">
            <button type="button" className="qw-btn qw-btn--ember qw-doorway__primary" onClick={() => void onGuest()} disabled={busy} aria-busy={busy}>
              {busy ? 'Opening the door…' : 'Enter as a guest'}
            </button>
            <div className="qw-doorway__pair">
              <button type="button" className="qw-btn qw-btn--brass" onClick={() => setDemo('sign-in')}>Sign in</button>
              <button type="button" className="qw-btn qw-btn--brass" onClick={() => setDemo('create')}>Create account</button>
            </div>
          </div>
        )}
        {status === 'error' && (
          <p role="alert" className="qw-doorway__error">
            The door stuck: {error}. <button type="button" className="underline" onClick={() => void onGuest()}>Try again</button>
          </p>
        )}
        <a className="qw-doorway__how" href="#how">How it works</a>
      </main>

      <section id="how" className="qw-how" aria-labelledby="how-title">
        <div className="qw-how__inner">
          <h2 id="how-title" className="qw-how__title">How a living novel works</h2>
          <ol className="qw-how__steps">
            <li><span className="qw-how__n" aria-hidden="true">1</span><h3>Choose a book</h3><p>Take a volume from the shelf in your reading nook: a gothic tale, a voyage, a mystery.</p></li>
            <li><span className="qw-how__n" aria-hidden="true">2</span><h3>Become someone</h3><p>Name a character of your own. The famous characters stay themselves; you walk in beside them.</p></li>
            <li><span className="qw-how__n" aria-hidden="true">3</span><h3>Choose where it goes</h3><p>At each turn, pick what you do or write it yourself, and the next page is written for you.</p></li>
          </ol>
          <p className="qw-how__note">Frontend Lab prototype. Accounts and stories are simulated, and nothing you type is sent anywhere.</p>
          <button type="button" className="qw-btn qw-btn--ember" onClick={() => (reader ? goIn() : void onGuest())} disabled={busy}>
            {reader ? 'Go to my nook' : 'Try it now as a guest'}
          </button>
        </div>
      </section>

      <Dialog open={demo !== null} title={demo === 'create' ? 'Create an account' : 'Sign in'} onClose={() => setDemo(null)}>
        <p className="text-parchment-dim">
          This is a demonstration. Real accounts aren&rsquo;t available here, so there&rsquo;s no email or password.
          Choose a name for your reader and we&rsquo;ll keep it on this device only.
        </p>
        <form className="mt-5 flex flex-col gap-4" onSubmit={(e) => void onDemoSubmit(e)}>
          <label className="flex flex-col gap-1.5 text-left text-sm">
            <span>What should the story call you? <span className="text-parchment-dim">(optional)</span></span>
            <input
              name="displayName" maxLength={40} autoComplete="off" spellCheck={false}
              className="min-h-11 rounded-[2px] border border-[#4A3A2E] bg-night px-3 text-base text-parchment placeholder:text-parchment-dim/70"
              placeholder="e.g. Mina"
            />
          </label>
          <button type="submit" className="qw-btn qw-btn--ember" disabled={busy}>
            {demo === 'create' ? 'Create demo reader' : 'Continue as demo reader'}
          </button>
        </form>
      </Dialog>
    </>
  );
}
