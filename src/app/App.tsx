import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { WelcomePage } from '../features/welcome/WelcomePage';
import { NookPage } from '../features/sanctuary/NookPage';
import { BookPage } from '../features/book/BookPage';
import { ReaderPage } from '../features/reader/ReaderPage';
import { useSession } from '../state/session';
import { AudioSync } from '../features/audio/AudioSync';
import { usePreferences, prefersReducedMotion } from '../state/preferences';
import { initLanguage, useT } from '../i18n';

export function App() {
  const restore = useSession((s) => s.restore);
  // Wait for the stored reader before routing, so a refresh never bounces to the welcome screen.
  const [restored, setRestored] = useState(false);
  const motion = usePreferences((s) => s.motion);

  const t = useT();

  // Wait for the stored reader and the chosen language's words, so the first paint is already in that language.
  useEffect(() => { void Promise.all([restore(), initLanguage().catch(() => undefined)]).finally(() => setRestored(true)); }, [restore]);
  useEffect(() => {
    document.documentElement.dataset.motion = prefersReducedMotion(motion) ? 'reduced' : 'full';
  }, [motion]);

  if (!restored) return null;

  return (
    <>
      <a href="#main" className="skip-link">{t('Skip to content')}</a>
      <AudioSync />
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/enter" element={<NookPage entering />} />
        <Route path="/nook" element={<NookPage />} />
        <Route path="/book/:id" element={<BookPage />} />
        <Route path="/read/:storyId" element={<ReaderPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
