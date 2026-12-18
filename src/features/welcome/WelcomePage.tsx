import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Dialog } from '../../design-system/Dialog';
import { useSession } from '../../state/session';
import { usePreferences } from '../../state/preferences';
import { Wordmark } from '../../design-system/Wordmark';
import { PortalWall } from '../../design-system/PortalWall';
import { useT } from '../../i18n';
import { LanguagePicker } from '../../i18n/LanguagePicker';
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
  const t = useT();

  useEffect(() => { document.title = `Quillwalk · ${t('Living novels')}`; }, [t]);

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
      <PortalWall />
      <LanguagePicker className="qw-doorway__lang" compact />
      <main id="main" className="qw-doorway">
        <div aria-hidden="true" className="qw-doorway__pool" />
        <Wordmark className="qw-doorway__mark" />
        <h1 id="welcome-title" className="qw-doorway__title">
          {t('Audiobooks you hear. Comics you see.')} <em>{t('Living novels you live.')}</em>
        </h1>
        <p className="qw-doorway__lede">{t('Step into great books as someone of your own making, and choose where the story goes.')}</p>
        {reader ? (
          <div className="qw-doorway__actions" role="group" aria-label={t('Welcome back')}>
            <p className="qw-doorway__back">{t('Welcome back, {name}. Your nook is as you left it.', { name: t(reader.displayName) })}</p>
            <button type="button" className="qw-btn qw-btn--ember qw-doorway__primary" onClick={goIn}>{t('Enter the Nook')}</button>
            <button type="button" className="qw-btn qw-btn--quiet" onClick={() => void signOut()}>{t('Not you? Start fresh')}</button>
          </div>
        ) : (
          <div className="qw-doorway__actions">
            <button type="button" className="qw-btn qw-btn--ember qw-doorway__primary" onClick={() => void onGuest()} disabled={busy} aria-busy={busy}>
              {busy ? t('Opening the door…') : t('Enter as a guest')}
            </button>
            <div className="qw-doorway__pair">
              <button type="button" className="qw-btn qw-btn--brass" onClick={() => setDemo('sign-in')}>{t('Sign in')}</button>
              <button type="button" className="qw-btn qw-btn--brass" onClick={() => setDemo('create')}>{t('Create account')}</button>
            </div>
          </div>
        )}
        {status === 'error' && (
          <p role="alert" className="qw-doorway__error">
            {t('The door stuck: {error}.', { error: error ?? '' })} <button type="button" className="underline" onClick={() => void onGuest()}>{t('Try again')}</button>
          </p>
        )}
        <a className="qw-doorway__how" href="#how">{t('How it works')}</a>
      </main>

      <section id="how" className="qw-how" aria-labelledby="how-title">
        <div className="qw-how__inner">
          <h2 id="how-title" className="qw-how__title">{t('How a living novel works')}</h2>
          <ol className="qw-how__steps">
            <li><span className="qw-how__n" aria-hidden="true">1</span><h3>{t('Choose a book')}</h3><p>{t('Take a volume from the shelf in your reading nook: a gothic tale, a voyage, a mystery.')}</p></li>
            <li><span className="qw-how__n" aria-hidden="true">2</span><h3>{t('Become someone')}</h3><p>{t('Name a character of your own. The famous characters stay themselves; you walk in beside them.')}</p></li>
            <li><span className="qw-how__n" aria-hidden="true">3</span><h3>{t('Choose where it goes')}</h3><p>{t('At each turn, pick what you do or write it yourself, and the next page is written for you.')}</p></li>
          </ol>
          <p className="qw-how__note">{t('Frontend Lab prototype. Accounts and stories are simulated, and nothing you type is sent anywhere.')}</p>
          <button type="button" className="qw-btn qw-btn--ember" onClick={() => (reader ? goIn() : void onGuest())} disabled={busy}>
            {reader ? t('Go to my nook') : t('Try it now as a guest')}
          </button>
        </div>
      </section>

      <Dialog open={demo !== null} title={demo === 'create' ? t('Create an account') : t('Sign in')} onClose={() => setDemo(null)}>
        <p className="text-parchment-dim">
          {t('This is a demonstration. Real accounts aren’t available here, so there’s no email or password. Choose a name for your reader and we’ll keep it on this device only.')}
        </p>
        <form className="mt-5 flex flex-col gap-4" onSubmit={(e) => void onDemoSubmit(e)}>
          <label className="flex flex-col gap-1.5 text-left text-sm">
            <span>{t('What should the story call you?')} <span className="text-parchment-dim">{t('(optional)')}</span></span>
            <input
              name="displayName" maxLength={40} autoComplete="off" spellCheck={false}
              className="min-h-11 rounded-[2px] border border-[#4A3A2E] bg-night px-3 text-base text-parchment placeholder:text-parchment-dim/70"
              placeholder={t('e.g. Mina')}
            />
          </label>
          <button type="submit" className="qw-btn qw-btn--ember" disabled={busy}>
            {demo === 'create' ? t('Create demo reader') : t('Continue as demo reader')}
          </button>
        </form>
      </Dialog>
    </>
  );
}
