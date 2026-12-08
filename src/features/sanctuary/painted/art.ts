/**
 * The nook master art. The photoreal master (3840 x 2160, same framing as the original
 * 1672 x 941 painting, see ASSET_PROVENANCE.md) comes in three widths; pick the smallest
 * that still covers the screen so big and high-density displays get real detail.
 */
export const NOOK_ART = '/art/nook-master-photoreal';
export const NOOK_SRCSET = `${NOOK_ART}-960.webp 960w, ${NOOK_ART}-1920.webp 1920w, ${NOOK_ART}.webp 3840w`;

export function nookArtFor(cssWidth: number, dpr: number, maxTexture = 4096): string {
  const need = cssWidth * Math.min(dpr || 1, 2) * 1.1; // a little head-room for lean and zoom
  if (need > 1920 && maxTexture >= 3840) return `${NOOK_ART}.webp`;
  return `${NOOK_ART}-1920.webp`;
}
