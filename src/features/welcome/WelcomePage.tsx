import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Wordmark } from '../../design-system/Wordmark';
import { Dialog } from '../../design-system/Dialog';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import { useSession } from '../../state/session';
import { usePreferences } from '../../state/preferences';

type DemoMode = null | 'sign-in' | 'create';

export function WelcomePage() {
  const navigate = useNavigate();
  const { reader, status, error, enterAsGuest, enterDemoAccount, signOut } = useSession();
  const hasEntered = usePreferences((s) => s.hasEntered);
  const [demo, setDemo] = useState<DemoMode>(null);
  const busy = status === 'loading';
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { document.title = 'Quillwalk · Welcome'; }, []);

  const goIn = () => navigate(hasEntered ? '/nook' : '/enter');

  const onGuest = async () => {
    await enterAsGuest();
    if (useSession.getState().reader) navigate('/enter');
  };

  const onDemoSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('displayName') ?? '');
    await enterDemoAccount(name);
    if (useSession.getState().reader) { setDemo(null); navigate('/enter'); }
  };

  return (
    <>
      <RoomBackdrop />
      <main id="main" className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
        {/* A soft pool of shadow behind the words, so they don't sit on the door's carving and seam. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_62%_58%_at_50%_52%,rgb(15_10_20/0.78),rgb(15_10_20/0.5)_45%,transparent_78%)] max-sm:bg-[radial-gradient(ellipse_95%_60%_at_50%_52%,rgb(15_10_20/0.75),rgb(15_10_20/0.45)_55%,transparent_85%)]" />
        <Wordmark className="h-auto w-[min(78vw,22rem)] drop-shadow-[0_6px_24px_rgb(0_0_0/0.6)]" />
        <h1 ref={headingRef} className="mt-6 max-w-2xl text-balance text-3xl leading-tight text-parchment sm:text-4xl md:text-5xl">
          Audiobooks you hear. Comics you see. <span className="text-ember">Living novels you live.</span>
        </h1>
        <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-parchment/90">
          Step into the worlds of great books, become someone of your own making, and choose where the story goes.
        </p>

        {reader ? (
          <section aria-label="Welcome back" className="qw-lantern mt-10 w-full max-w-md p-6">
            <p className="font-display text-xl">Welcome back, {reader.displayName}.</p>
            <p className="mt-1 text-sm text-parchment-dim">Your reading nook is just as you left it.</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button type="button" className="qw-btn qw-btn--ember" onClick={goIn}>Enter the Nook</button>
              <button type="button" className="qw-btn qw-btn--quiet" onClick={() => void signOut()}>Not you? Start fresh</button>
            </div>
          </section>
        ) : (
          <div className="mt-10 flex w-full max-w-md flex-col gap-3">
            <button type="button" className="qw-btn qw-btn--ember w-full" onClick={() => void onGuest()} disabled={busy} aria-busy={busy}>
              {busy ? 'Opening the door…' : 'Enter as a guest'}
            </button>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" className="qw-btn qw-btn--brass flex-1" onClick={() => setDemo('sign-in')}>Sign in</button>
              <button type="button" className="qw-btn qw-btn--brass flex-1" onClick={() => setDemo('create')}>Create account</button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <p role="alert" className="mt-4 text-sm text-ember-bright">
            The door stuck: {error}. <button type="button" className="underline" onClick={() => void onGuest()}>Try again</button>
          </p>
        )}

        <p className="mt-10 max-w-md text-xs leading-relaxed text-parchment-dim">
          Frontend Lab prototype. Accounts and stories are simulated, and nothing you type is sent anywhere.
        </p>
      </main>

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
              className="min-h-11 rounded-md border border-ember-dim/60 bg-night px-3 text-base text-parchment placeholder:text-parchment-dim/60"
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
