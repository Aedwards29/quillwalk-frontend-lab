import { Suspense, lazy, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { ShowcaseGallery } from '../features/showcase/ShowcaseGallery';
import { VariationSwitcher } from '../features/showcase/VariationSwitcher';
import { CleanDoorwayLanding } from '../features/shared/CleanDoorwayLanding';
import { useSession } from '../state/session';
import { AudioSync } from '../features/audio/AudioSync';
import { usePreferences, prefersReducedMotion } from '../state/preferences';

const BakedNookPage = lazy(() => import('../features/v1/BakedNookPage').then((m) => ({ default: m.BakedNookPage })));
const DioramaNookPage = lazy(() => import('../features/v2/DioramaNookPage').then((m) => ({ default: m.DioramaNookPage })));
const EditorialBookshopPage = lazy(() => import('../features/v3/EditorialBookshopPage').then((m) => ({ default: m.EditorialBookshopPage })));
const BookPage = lazy(() => import('../features/book/BookPage').then((m) => ({ default: m.BookPage })));
const ReaderPage = lazy(() => import('../features/reader/ReaderPage').then((m) => ({ default: m.ReaderPage })));
const LegacyWelcomePage = lazy(() => import('../features/welcome/WelcomePage').then((m) => ({ default: m.WelcomePage })));
const LegacyNookPage = lazy(() => import('../features/sanctuary/NookPage').then((m) => ({ default: m.NookPage })));

function RouteFallback() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        background: '#120E0C',
        color: '#D4A84B',
        fontFamily: 'var(--font-display, Georgia, serif)',
        letterSpacing: '0.16em',
        fontSize: '0.78rem',
        textTransform: 'uppercase',
      }}
    >
      Preparing the study…
    </div>
  );
}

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
      <VariationSwitcher />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<EditorialBookshopPage />} />
          <Route path="/v3" element={<EditorialBookshopPage />} />
          <Route path="/showcase" element={<ShowcaseGallery />} />
          <Route
            path="/v1"
            element={<CleanDoorwayLanding nookPath="/v1/nook" badge="3D Reading Nook · Upgraded Edition" />}
          />
          <Route path="/v1/nook" element={<BakedNookPage />} />
          <Route
            path="/v2"
            element={<CleanDoorwayLanding nookPath="/v2/nook" badge="Living Illustrated Diorama" />}
          />
          <Route path="/v2/nook" element={<DioramaNookPage />} />
          <Route path="/book/:id" element={<BookPage />} />
          <Route path="/read/:storyId" element={<ReaderPage />} />
          {/* Legacy routes preserved for side-by-side comparison */}
          <Route path="/legacy" element={<LegacyWelcomePage />} />
          <Route path="/enter" element={<LegacyNookPage entering />} />
          <Route path="/nook" element={<LegacyNookPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
