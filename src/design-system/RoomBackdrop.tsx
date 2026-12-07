/**
 * Placeholder atmosphere painted in CSS: lamplight from the left, cool window light from the right.
 * Purely decorative. Replaced by the 3D Nook (or its static fallback render) in Milestone 2.
 */
export function RoomBackdrop({ dim = false }: { dim?: boolean }) {
  return (
    <div aria-hidden="true" className={`qw-room ${dim ? 'qw-room--dim' : ''}`}>
      <div className="qw-room__window" />
      <div className="qw-room__shelves" />
      <div className="qw-room__lamp" />
      <div className="qw-room__fire" />
      <div className="qw-room__vignette" />
    </div>
  );
}
