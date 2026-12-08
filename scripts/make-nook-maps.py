"""Builds public/art/nook-maps.png, the hand-made maps for the illustrated nook.

Red: depth. Green: window glass (where a video or sky shows through the painted frame).
Blue: the fireplace opening, minus the iron grate in front (where a fire video shows).

The room in the refined master painting is a box seen from the armchair. For a box, how near a
wall, floor or ceiling point is grows in step with its distance from the vanishing point, so the
shell is computed from the painting's back-wall rectangle. Furniture standing on the floor takes
the nearness of the floor where it stands. Output: 8-bit grey, 0 = back wall, 255 = nearness 4.
Coordinates are in pixels of the 1672 x 941 master.
Usage: python3 scripts/make-nook-depth.py <refined-master.png>
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1672, 941
VP = (850.0, 440.0)                     # vanishing point
BACK = (500.0, 113.0, 1207.0, 593.0)    # back wall: left, top, right, bottom
NEAR_MAX = 4.0

ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
vx, vy = VP
l, t, r, b = BACK
d = np.ones((H, W), np.float32)
d = np.maximum(d, (vx - xs) / (vx - l))   # left wall
d = np.maximum(d, (xs - vx) / (r - vx))   # right wall
d = np.maximum(d, (ys - vy) / (b - vy))   # floor
d = np.maximum(d, (vy - ys) / (vy - t))   # ceiling

def floor_at(y: float) -> float:
    return max(1.0, (y - vy) / (b - vy))

img = Image.fromarray(np.zeros((H, W), np.float32), mode='F')
layer = ImageDraw.Draw(img)
over = np.zeros((H, W), np.float32)

def put(poly, value):
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    a = np.asarray(m) > 0
    over[a] = value

# Back-wall furniture: the cabinet with the radio and clock, the lamp and plant on it.
put([(727, 400), (925, 400), (925, 600), (727, 600)], floor_at(600))
# Fern in its brass pot by the window.
put([(1160, 460), (1280, 460), (1260, 630), (1180, 630)], floor_at(630))
# Pendant lamp hanging from the ceiling.
put([(780, 0), (890, 0), (890, 175), (780, 175)], 1.45)
# Desk: top, then front face, then everything standing on it.
put([(520, 607), (1160, 607), (1175, 690), (500, 690)], floor_at(800))
put([(500, 690), (1175, 690), (1170, 875), (505, 875)], floor_at(875))
for poly in (
    [(565, 470), (665, 470), (665, 620), (565, 620)],      # desk lamp
    [(1080 + 50 * np.cos(a), 548 + 52 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 40)],  # armillary rings
    [(1060, 590), (1100, 590), (1112, 640), (1048, 640)],  # armillary stand
    [(925, 560), (965, 560), (965, 625), (925, 625)],      # hourglass
    [(965, 585), (1060, 585), (1060, 645), (965, 645)],    # books
    [(670, 540), (715, 540), (715, 630), (670, 630)],      # quill and inkwell
    [(1085, 615), (1130, 615), (1130, 665), (1085, 665)],  # small dial
    [(640, 620), (700, 620), (700, 655), (640, 655)],      # teacup
):
    put(poly, floor_at(790))
# Armchair arms in the corners, nearest of all.
put([(0, 820), (400, 820), (400, 941), (0, 941)], NEAR_MAX)
put([(1355, 850), (1640, 850), (1640, 941), (1355, 941)], NEAR_MAX)
# Mantel and fireplace stand a little proud of the right wall.
mantel = np.zeros((H, W), bool)
m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(1280, 415), (1650, 415), (1650, 820), (1290, 820)], fill=255)
mantel = np.asarray(m) > 0
d[mantel] += 0.12

d = np.where(over > 0, over, d)
d = np.clip((d - 1.0) / (NEAR_MAX - 1.0), 0, 1)
depth = Image.fromarray((d * 255).astype(np.uint8), mode='L').resize((W // 2, H // 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(4.4))

import sys
art = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255
r, g, b = art[..., 0], art[..., 1], art[..., 2]
v = art.max(-1); s = (v - art.min(-1)) / (v + 1e-5)

# Glass: inside the window, everything that isn't the painted wooden frame.
gx0, gy0, gx1, gy1 = 990, 140, 1162, 505
frame = (v < 0.5) & (r > g * 1.08) & (g >= b * 0.95) & ((r - b) > 0.08)
win = np.zeros((H, W), bool); win[gy0:gy1, gx0:gx1] = True
fm = frame & win
clean = fm.copy()                            # the arch tracery (above y 290) has no foliage to confuse it
# Below the arch the frame is a plain grid, so rebuild it from whole columns and rows of frame colour;
# the dark foliage in the view below would otherwise read as frame.
lo = fm[290:505, 997:1156]
cols = lo.mean(axis=0) > 0.55
rows = lo.mean(axis=1) > 0.55
grid = np.zeros_like(lo)
grid[:, cols] = True
grid[rows, :] = True
grid = np.asarray(Image.fromarray((grid * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
clean[290:505, :] = False
clean[290:505, 997:1156] = grid
curtain = win & (g > r) & ((np.arange(W)[None, :] < 1003) | (np.arange(W)[None, :] > 1150))
arch = Image.new('L', (W, H), 0)
ad = ImageDraw.Draw(arch)
ad.rectangle([997, 250, 1155, 503], fill=255)
ad.ellipse([997, 142, 1155, 358], fill=255)
glass = win & (np.asarray(arch) > 0) & ~clean & ~curtain
glass_img = Image.fromarray((glass * 255).astype(np.uint8), mode='L').resize((W // 2, H // 2), Image.LANCZOS)

# Fire: the arched opening, minus the dark iron grate standing in front.
fire = Image.new('L', (W, H), 0)
fd = ImageDraw.Draw(fire)
fd.rectangle([1372, 585, 1500, 700], fill=255)
fd.ellipse([1372, 530, 1500, 640], fill=255)
fire = np.asarray(fire) > 0
grate = (v < 0.36) & (s < 0.75)
fire_m = fire & ~(grate & (np.arange(H)[:, None] > 620))
fire_img = Image.fromarray((fire_m * 255).astype(np.uint8), mode='L').resize((W // 2, H // 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))

Image.merge('RGB', (depth, glass_img, fire_img)).save('public/art/nook-maps.png', optimize=True)
print('wrote public/art/nook-maps.png', depth.size)
