import { translate } from '../i18n';
/**
 * The original Quillwalk logo, restored at the owner's request (2026-12-12): the quill whose nib writes a
 * winding path, with the gold Ember nib, as drawn for the Quillwalk app header (Aedwards29/quillwalk,
 * Asset-Manager/BRAND.md). The files are the owner's own brand assets in `public/brand/`.
 */

/** The quill on its own, one colour (currentColor): the original icon used as a mask, for covers and stamps. */
export function QuillMark({ className = '', title }: { className?: string; title?: string }) {
  return (
    <span
      className={`qw-quillmark ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    />
  );
}

/**
 * The Quillwalk lockup on a dark ground: quill, wordmark and "Living novels". `compact` shows the quill alone
 * for small spaces such as the room's top bar.
 */
export function Wordmark({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  if (compact) {
    return (
      <picture className={className}>
        <source type="image/webp" srcSet="/brand/quillwalk-icon-on-dark.webp" />
        <img src="/brand/quillwalk-icon-on-dark.png" alt="Quillwalk" width={91} height={160} decoding="async" className="qw-logo-img" />
      </picture>
    );
  }
  return (
    <picture className={className}>
      <source type="image/webp" srcSet="/brand/quillwalk-wordmark-on-dark.webp" />
      <img src="/brand/quillwalk-wordmark-on-dark.png" alt={translate('Quillwalk, living novels')} width={450} height={176} decoding="async" className="qw-logo-img" />
    </picture>
  );
}

/**
 * The logo as the original app header shows it: the full wordmark when there is room, the compact wordmark
 * on narrower screens and the quill alone on the smallest. Sizes are set in `.qw-nooklogo` (tokens.css).
 */
export function HeaderLogo({ className = '' }: { className?: string }) {
  return (
    <span className={`qw-nooklogo ${className}`} role="img" aria-label="Quillwalk">
      <picture className="qw-nooklogo__full" aria-hidden>
        <source type="image/webp" srcSet="/brand/quillwalk-wordmark-on-dark.webp" />
        <img src="/brand/quillwalk-wordmark-on-dark.png" alt="" width={450} height={176} decoding="async" />
      </picture>
      <picture className="qw-nooklogo__compact" aria-hidden>
        <source type="image/webp" srcSet="/brand/quillwalk-wordmark-compact-on-dark.webp" />
        <img src="/brand/quillwalk-wordmark-compact-on-dark.png" alt="" width={450} height={176} decoding="async" />
      </picture>
      <picture className="qw-nooklogo__icon" aria-hidden>
        <source type="image/webp" srcSet="/brand/quillwalk-icon-on-dark.webp" />
        <img src="/brand/quillwalk-icon-on-dark.png" alt="" width={91} height={160} decoding="async" />
      </picture>
    </span>
  );
}
