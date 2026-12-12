/**
 * Decorative backdrops behind the book and the reader. `nook` is the layered room's own plate (the same
 * room you sit in), blurred so the page holds attention; `doors` is the closed entrance art.
 */
type Art = 'doors' | 'nook' | 'portal';

export function RoomBackdrop({ art = 'doors', dim = false, focus = false }: { art?: Art; dim?: boolean; focus?: boolean }) {
  const src = art === 'nook' ? '/art/room/room-shell-2560.webp' : art === 'portal' ? '/art/portal/bookshelf-full.webp' : '/art/entrance-closed.webp';
  const srcSet = art === 'nook' ? undefined
    : art === 'portal' ? '/art/portal/bookshelf-1280.webp 1280w, /art/portal/bookshelf-1920.webp 1920w, /art/portal/bookshelf-full.webp 3061w'
    : '/art/entrance-closed-960.webp 960w, /art/entrance-closed.webp 1672w';
  return (
    <div aria-hidden="true" className={`qw-room qw-room--${art} ${dim ? 'qw-room--dim' : ''} ${focus ? 'qw-room--focus' : ''}`}>
      <img className="qw-room__art" src={src} srcSet={srcSet} sizes="100vw" alt="" decoding="async" fetchPriority="high" />
      <div className="qw-room__vignette" />
    </div>
  );
}
