import { Link, Navigate, useParams } from 'react-router';
import { useLibrary } from '../../state/library';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';

/** Holding page for Chapter One. The reader and mock story engine arrive in Milestone 4. */
export function ReadPlaceholderPage() {
  const { storyId } = useParams();
  const story = useLibrary((s) => s.stories.find((x) => x.id === storyId));
  if (!story) return <Navigate to="/nook" replace />;
  return (
    <>
      <RoomBackdrop art="nook" dim focus />
      <main id="main" className="relative z-10 grid min-h-dvh place-items-center p-6">
        <section className="qw-lantern max-w-md p-6 text-center">
          <h1 className="font-display text-2xl text-parchment">Chapter One</h1>
          <p className="mt-3 text-parchment-dim">Your story, as {story.character.name}, is saved on this device. The reader arrives in the next milestone.</p>
          <Link to="/nook" className="qw-btn qw-btn--ember mt-5 inline-flex">Back to the nook</Link>
        </section>
      </main>
    </>
  );
}
