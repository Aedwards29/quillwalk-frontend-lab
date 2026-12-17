#!/usr/bin/env python3
"""Offline: the room's left bookcase wall, seen square on (public/art/room/wall-left.webp).

The room plate is one photograph from the centre of the room, lifted into relief. Seen from across the room
(the bookshelf view) the left wall is far off to one side and its relief streaks. But that wall is a plane
(x = -1 in scene.ts), so the plate can be unwrapped onto it exactly: for each wall point (z, y), project it
through the plate's camera (CAMERA in scene.ts) and read the plate there. Only the camera model is used, no
model weights. Where the plate has nothing (past its edges) the picture is transparent.

  python3 -I scripts/make-wall-left.py

Wall extent must match WALL in src/features/sanctuary/shelf/shelfRig.ts.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public/art/room/room-shell-2560.webp'
OUT = ROOT / 'public/art/room/wall-left.webp'
CX, CY, F = 1230.0, 482.0, 1600.0   # scene.ts CAMERA
Z0, Z1, Y0, Y1 = -4.4, -0.6, -0.62, 1.6   # wall extent in scene units (z far to near, y bottom to top); the floor line is at the bottom
W = 2048
H = round(W * (Y1 - Y0) / (Z1 - Z0))

im = np.asarray(Image.open(SRC).convert('RGB'), np.float32)
sh, sw = im.shape[:2]
# Output x runs along the wall as the shelf's x does: from the near end (z = Z1) to the far end (Z0).
zs = Z1 + (Z0 - Z1) * (np.arange(W) + 0.5) / W
ys = Y1 - (Y1 - Y0) * (np.arange(H) + 0.5) / H
Z, Y = np.meshgrid(zs, ys)
px = CX - F / -Z          # x = -1: px = CX + F * x / |z|
py = CY - F * Y / -Z
ok = (px >= 0) & (px <= sw - 1) & (py >= 0) & (py <= sh - 1)
x0 = np.clip(np.floor(px).astype(int), 0, sw - 2); y0 = np.clip(np.floor(py).astype(int), 0, sh - 2)
fx = (np.clip(px, 0, sw - 1) - x0)[..., None]; fy = (np.clip(py, 0, sh - 1) - y0)[..., None]
c = (im[y0, x0] * (1 - fx) * (1 - fy) + im[y0, x0 + 1] * fx * (1 - fy) + im[y0 + 1, x0] * (1 - fx) * fy + im[y0 + 1, x0 + 1] * fx * fy)
# Feather the alpha over the last 12 plate px so the picture's edge isn't a hard line.
d = np.minimum.reduce([px, sw - 1 - px, py, sh - 1 - py])
a = np.where(ok, np.clip(d / 12.0, 0, 1), 0)
out = np.dstack([c, a[..., None] * 255]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(OUT, quality=86, method=4)
print('wrote', OUT, W, H)
