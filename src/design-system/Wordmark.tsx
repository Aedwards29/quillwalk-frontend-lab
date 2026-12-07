export function Wordmark({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const name = compact ? 'quillwalk-wordmark-compact-on-dark' : 'quillwalk-wordmark-on-dark';
  return (
    <picture>
      <source srcSet={`/brand/${name}.webp`} type="image/webp" />
      <img src={`/brand/${name}.png`} alt="Quillwalk" width={450} height={176} className={className} decoding="async" />
    </picture>
  );
}
