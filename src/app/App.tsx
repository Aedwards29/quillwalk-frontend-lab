import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { WelcomePage } from '../features/welcome/WelcomePage';
import { EntrancePage } from '../features/entrance/EntrancePage';
import { NookPage } from '../features/sanctuary/NookPage';
import { BookPage } from '../features/book/BookPage';
import { ReaderPage } from '../features/reader/ReaderPage';
import { useSession } from '../state/session';
import { AudioSync } from '../features/audio/AudioSync';
import { usePreferences, prefersReducedMotion } from '../state/preferences';

export function App() {
  const restore = useSession((s) => s.restore);
  // Wait for the stored reader before routing, so a refresh never bounces to the welcome screen.
  const [restored, setRestored] = useState(false);
  const motion = usePreferences((s) => s.motion);

  useEffect(() => { void restore().finally(() => setRestored(true)); }, [restore]);
  useEffect(() => {
    document.documentElement.dataset.motion = prefersReducedMotion(motion) ? 'reduced' : 'full';
  }, [motion]);

  if (!restored) return null;

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <AudioSync />
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/enter" element={<EntrancePage />} />
        <Route path="/nook" element={<NookPage />} />
        <Route path="/book/:id" element={<BookPage />} />
        <Route path="/read/:storyId" element={<ReaderPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
