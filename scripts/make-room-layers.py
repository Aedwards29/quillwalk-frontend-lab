"""Placeholder plates for the layered room, cut from the photoreal master until the generated
empty-room plate and cut-outs arrive (see /mnt/project-files/room-rebuild/ASSET_SPEC.md).

Usage: python3 scripts/make-room-layers.py <photoreal-master.png>
Writes public/art/room/{shell,front,ladder}.webp at 2560 x 1440 (alpha on front and ladder).
- shell: the room with the desk, chairs and ladder painted out (plate from nook-back.webp) and the
  book slots darkened, because the books are real 3D meshes in front of it.
- front: the desk, everything on it and the armchairs, with alpha (front-layer mask).
- ladder: the rolling ladder, with alpha.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 2560, 1440
art = Image.open(sys.argv[1]).convert('RGB').resize((W, H), Image.LANCZOS)
a = np.asarray(art).astype(np.float32)

def mask(path, ch, blur=1.2):
    m = Image.open(path).convert('RGB').split()[ch].resize((W, H), Image.BICUBIC)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255

maps_b = mask('public/art/nook-maps.png', 2)
yy, xx = np.mgrid[0:H, 0:W]
sx, sy = xx * 1672 / W, yy * 941 / H
hearth = (sx >= 1360) & (sx <= 1512) & (sy >= 505) & (sy <= 715)
front = np.where(hearth, 0, maps_b)
front = np.clip((front - 0.2) / 0.6, 0, 1)
ladder = np.clip((mask('public/art/nook-objects.png', 0) - 0.2) / 0.6, 0, 1)

back = np.asarray(Image.open('public/art/nook-back.webp').convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32)
shell = a.copy()
# Painted-out regions: grow the masks a little so no edge of the moved object is left behind.
grow = lambda m, r: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(r)).filter(ImageFilter.GaussianBlur(r / 2))).astype(np.float32) / 255
f2, l2 = grow(front, 9), grow(ladder, 7)
out = np.maximum(f2, l2)[..., None]
shell = shell * (1 - out) + back * out
# Book runs: the dark back of the shelf, feathered, because real 3D books stand there.
import re
runs = [tuple(map(int, m)) for m in re.findall(r'\[(\d+), (\d+), (\d+), (\d+)\]', open('src/features/sanctuary/layered/shelves.ts').read())]
slot = np.zeros((H, W), np.float32)
k = W / 1672
for x0, y0, x1, y1 in runs:
    slot[int((y0 - 3) * k):int((y1 + 1) * k), int((x0 - 2) * k):int((x1 + 2) * k)] = 1
slot = (np.asarray(Image.fromarray((slot * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32) / 255)[..., None]
slot = slot * (1 - l2[..., None])
shelf_back = np.array([22, 13, 8], np.float32)
depth_shade = np.clip((yy[..., None] % 1) + 1, 0, 1)
shell = shell * (1 - slot) + (shelf_back + 0.1 * shell) * slot

Image.fromarray(np.clip(shell, 0, 255).astype(np.uint8)).save('public/art/room/shell.webp', quality=82, method=6)
for name, m in (('front', front), ('ladder', ladder)):
    rgba = np.dstack([a, m * 255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(f'public/art/room/{name}.webp', quality=86, method=6)
print('wrote room layers', W, H)
