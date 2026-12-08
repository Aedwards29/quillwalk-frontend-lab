"""Builds public/art/nook-depth.png, the hand-made depth map for the illustrated nook.

The room in the refined master painting is a box seen from the armchair. For a box, how near a
wall, floor or ceiling point is grows in step with its distance from the vanishing point, so the
shell is computed from the painting's back-wall rectangle. Furniture standing on the floor takes
the nearness of the floor where it stands. Output: 8-bit grey, 0 = back wall, 255 = nearness 4.
Coordinates are in pixels of the 1672 x 941 master.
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
out = Image.fromarray((d * 255).astype(np.uint8), mode='L').resize((W // 4, H // 4), Image.LANCZOS)
out = out.filter(ImageFilter.GaussianBlur(2.2))
out.save('public/art/nook-depth.png', optimize=True)
print('wrote public/art/nook-depth.png', out.size)
