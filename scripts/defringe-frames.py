"""Takes the magenta out of the menu frames' edges.

The frame art (public/art/room/frames/*.webp) was cut from a magenta key, and the cut left a pink rim
along every edge and solid pink in small enclosed holes (the window's tracery spandrels show it most).
This despills the edges and clears the holes, in place; run it once on the art as generated.

  * A pixel that is clearly the key (red and blue both well above green) becomes transparent.
  * Elsewhere the magenta excess (the part of red and blue above green) is taken out of red and blue,
    and part-transparent edge pixels lose alpha in proportion to how much key was in them.
  * Edge pixels then take the colour of the nearest solid frame pixel, so no tint is left at all.
"""
from pathlib import Path
import sys
import cv2
import numpy as np
from PIL import Image

DIR = Path(__file__).resolve().parents[1] / 'public' / 'art' / 'room' / 'frames'
NAMES = sys.argv[1:] or ['window', 'bookcase', 'gramophone', 'mantel', 'blotter']

for name in NAMES:
    p = DIR / f'{name}.webp'
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3] / 255
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    spill = np.clip(np.minimum(r, b) - g, 0, None)
    key = (r > g + 45) & (b > g + 45)
    before = int(((spill > 25) & (al > 0.08)).sum())
    # Despill.
    rgb[..., 0] -= spill; rgb[..., 2] -= spill
    al = np.where(key, 0, al)
    edge = al < 0.98
    al = np.where(edge, al * (1 - np.clip(spill / 90, 0, 1)), al)
    # Edge pixels: colour from the nearest solid pixel.
    solid = al >= 0.98
    if solid.any():
        _, lab = cv2.distanceTransformWithLabels((~solid).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        order = np.argwhere(solid)
        lut = np.zeros((lab.max() + 1, 2), np.int32); lut[1:len(order) + 1] = order
        near = lut[lab]
        rgb = np.where(solid[..., None], rgb, rgb[near[..., 0], near[..., 1]])
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(al, 0, 1) * 255]).astype(np.uint8)
    after_spill = np.clip(np.minimum(out[..., 0], out[..., 2]).astype(int) - out[..., 1], 0, None)
    after = int(((after_spill > 25) & (out[..., 3] > 20)).sum())
    Image.fromarray(out, 'RGBA').save(p, quality=90, method=6)
    print(f'{name}: magenta pixels {before} -> {after}')
