import { useEffect, type ReactNode } from 'react';
import type { FrameKind, ThemePack } from './types';

/**
 * Dresses a place's menu as its object: the bookshelf menu is a small bookcase, the gramophone
 * menu a cabinet with dials, the window menu a mullioned frame, and so on. The look comes from the
 * pack's CSS; the content and its semantics are untouched, and the ornaments are hidden from
 * assistive tech.
 */
export function MenuFrame({ pack, kind, children }: { pack: ThemePack; kind: FrameKind; children: ReactNode }) {
  useEffect(() => { void pack.styles(); }, [pack]);
  return (
    <div className="qw-frame" data-theme={pack.id} data-frame={kind}>
      <div className="qw-frame__crown" aria-hidden="true">
        {kind === 'gramophone' && <><span className="qw-frame__dial" /><span className="qw-frame__horn" /><span className="qw-frame__dial" /></>}
        {kind === 'bookcase' && <span className="qw-frame__spines" />}
        {kind === 'window' && <span className="qw-frame__arch" />}
        {kind === 'mantel' && <><span className="qw-frame__corbel" /><span className="qw-frame__corbel" /></>}
      </div>
      <div className="qw-frame__body">{children}</div>
      <div className="qw-frame__foot" aria-hidden="true" />
    </div>
  );
}
