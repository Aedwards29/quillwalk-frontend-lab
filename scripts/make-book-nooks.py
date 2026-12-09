"""Book nooks for the bookcase: small carved arched niches standing between the books, each with a
world inside (after the owner's illustration of the nook, quillwalk_timeless_reading_nook_v4).

Inputs (Meshy text-to-image, GPT Image 2.5, 1024 x 1536; see ASSET_PROVENANCE.md) in meshy-jobs/nooks/:
  <world>.png          the seven worlds
  frame-<style>.png    two carved frames on a magenta key

Outputs in public/art/room/nooks/:
  <world>.webp         1152 px tall
  frame-<style>.webp   keyed to alpha, cropped to the frame, edges coloured from solid wood
  nooks.json           per frame: its aspect and its arched opening (fractions of the frame), which
                       the doors and the world behind are cut to (BookNooks.tsx)
"""
from pathlib import Path
import json
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'meshy-jobs' / 'nooks'
OUT = ROOT / 'public' / 'art' / 'room' / 'nooks'
OUT.mkdir(parents=True, exist_ok=True)
WORLDS = ['grotto', 'library', 'falls', 'alley', 'canal', 'garden', 'cloister']

for w in WORLDS:
    im = Image.open(SRC / f'{w}.png').convert('RGB').resize((768, 1152), Image.LANCZOS)
    im.save(OUT / f'{w}.webp', quality=84, method=6)

meta = {}
for style in ['arch', 'lattice']:
    a = np.asarray(Image.open(SRC / f'frame-{style}.png').convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = np.clip(np.minimum(r, b) - g, 0, None)
    # Alpha from how much key is in the pixel: full key -> 0, wood -> 1.
    al = 1 - np.clip((spill - 30) / 110, 0, 1)
    rgb = a.copy(); rgb[..., 0] -= spill * (1 - al); rgb[..., 2] -= spill * (1 - al)
    solid = al > 0.97
    _, lab = cv2.distanceTransformWithLabels((~solid).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    order = np.argwhere(solid); lut = np.zeros((lab.max() + 1, 2), np.int32); lut[1:len(order) + 1] = order
    near = lut[lab]
    rgb = np.where(solid[..., None], rgb, rgb[near[..., 0], near[..., 1]])
    # Crop to the frame.
    ys, xs = np.where(al > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb, al = rgb[y0:y1, x0:x1], al[y0:y1, x0:x1]
    H, W = al.shape
    # The opening: the key region connected to the centre (the lattice's holes are separate pieces).
    hole = (al < 0.5).astype(np.uint8)
    n, lab2, st, _ = cv2.connectedComponentsWithStats(hole, 4)
    c = lab2[H * 6 // 10, W // 2]
    op = lab2 == c
    oy, ox = np.where(op)
    ou0, ou1, ov0, ov1 = float(ox.min() / W), float((ox.max() + 1) / W), float(oy.min() / H), float((oy.max() + 1) / H)
    # Where the arch springs: the first row (from the top) at which the opening is nearly full width.
    widths = np.array([op[y].sum() for y in range(H)])
    full = np.median(widths[widths > 0][len(widths[widths > 0]) // 2:]) * 0.97
    spring = int(np.argmax(widths >= full)) / H
    out = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8)
    img = Image.fromarray(out, 'RGBA')
    k = 640 / H
    img.resize((round(W * k), 640), Image.LANCZOS).save(OUT / f'frame-{style}.webp', quality=88, method=6)
    meta[style] = {'aspect': round(W / H, 4), 'opening': {'u0': round(ou0, 4), 'u1': round(ou1, 4), 'v0': round(ov0, 4), 'v1': round(ov1, 4), 'spring': round(spring, 4)}}
    print(style, W, H, meta[style])

(OUT / 'nooks.json').write_text(json.dumps(meta, indent=1))
for p in sorted(OUT.iterdir()): print(p.name, p.stat().st_size // 1024, 'KB')
