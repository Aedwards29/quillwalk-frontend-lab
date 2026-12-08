/**
 * Concept art backdrops supplied by the owner in the handoff (see ASSET_PROVENANCE.md).
 * `doors` is the closed entrance (welcome screen); `nook` is the refined master render,
 * used as the illustrated room when 3D is off or unavailable. Purely decorative.
 */
import { NOOK_ART, NOOK_SRCSET } from '../features/sanctuary/painted/art';

type Art = 'doors' | 'nook';

const SRC: Record<Art, string> = { doors: '/art/entrance-closed', nook: '/art/nook-master' };

export function RoomBackdrop({ art = 'doors', dim = false, focus = false }: { art?: Art; dim?: boolean; focus?: boolean }) {
  const base = SRC[art];
  return (
    <div aria-hidden="true" className={`qw-room qw-room--${art} ${dim ? 'qw-room--dim' : ''} ${focus ? 'qw-room--focus' : ''}`}>
      <img
        className="qw-room__art"
        src={art === 'nook' ? `${NOOK_ART}-1920.webp` : `${base}.webp`}
        srcSet={art === 'nook' ? NOOK_SRCSET : `${base}-960.webp 960w, ${base}.webp 1672w`}
        sizes="100vw"
        alt=""
        decoding="async"
        fetchPriority="high"
      />
      <div className="qw-room__vignette" />
    </div>
  );
}
