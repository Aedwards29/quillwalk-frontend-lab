"""Builds public/art/nook-maps.png, the hand-made maps for the illustrated nook.

Red: depth. Green: window glass (where a video or sky shows through the painted frame).
Blue: the fireplace opening, minus the iron grate in front (where a fire video shows). Outside the
hearth box (x 1360-1512, y 505-715) blue instead marks the front layer: the desk, everything on it and
the two armchairs, cut out with GrabCut so they glide over the room as a layer of their own. Depth is
blurred separately inside and outside that layer, so its edges stay crisp.
Also writes public/art/nook-back.webp: the painting with the front layer painted out (inpainted). It
shows in the thin slivers the desk uncovers as you look around.
Needs numpy, pillow and opencv-python-headless.

The room in the refined master painting is a box seen from the armchair. For a box, how near a
wall, floor or ceiling point is grows in step with its distance from the vanishing point, so the
shell is computed from the painting's back-wall rectangle. Furniture standing on the floor takes
the nearness of the floor where it stands. Output: 8-bit grey, 0 = back wall, 255 = nearness 4.
Coordinates are in pixels of the 1672 x 941 master.
Usage: python3 scripts/make-nook-maps.py <refined-master.png>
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

import sys
import cv2
import json
src = np.asarray(Image.open(sys.argv[1]).convert('RGB'))

# --- Front layer: the desk and what stands on it, and the two armchair backs. ---
def polys_mask(polys):
    m = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(m)
    for p in polys: dr.polygon([tuple(map(float, q)) for q in p], fill=255)
    return np.asarray(m) > 0
FRONT = [
    [(512, 608), (1170, 608), (1178, 700), (505, 700)],    # desk top and apron
    [(515, 690), (712, 690), (712, 862), (515, 862)],      # left pedestal
    [(960, 690), (1166, 690), (1166, 862), (960, 862)],    # right pedestal
    [(578, 472), (652, 472), (662, 520), (568, 520)], [(605, 515), (625, 515), (628, 610), (602, 610)],
    [(588, 598), (640, 598), (640, 620), (588, 620)],      # desk lamp: shade, stem, foot
    [(1080 + 46 * np.cos(a), 548 + 48 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 40)],
    [(1080 + 62 * np.cos(a), 548 + 15 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 40)],
    [(1065, 592), (1098, 592), (1110, 640), (1052, 640)],  # armillary, its ring, and stand
    [(920, 555), (972, 555), (972, 627), (920, 627)],      # hourglass
    [(965, 580), (1060, 580), (1060, 640), (965, 640)],    # books
    [(665, 535), (718, 535), (718, 630), (665, 630)],      # quill
    [(1080, 610), (1135, 610), (1135, 668), (1080, 668)],  # dial
    [(630, 615), (705, 615), (705, 658), (630, 658)],      # teacup
    [(40, 941), (60, 880), (150, 835), (300, 825), (390, 870), (400, 941)],               # left armchair
    [(1365, 941), (1390, 880), (1480, 855), (1600, 858), (1672, 880), (1672, 941)],       # right armchair
]
probable = polys_mask(FRONT)
sure = cv2.erode(probable.astype(np.uint8), np.ones((13, 13), np.uint8)) > 0
outer = cv2.dilate(probable.astype(np.uint8), np.ones((17, 17), np.uint8)) > 0
gc = np.full((H, W), cv2.GC_BGD, np.uint8)
gc[outer] = cv2.GC_PR_BGD; gc[probable] = cv2.GC_PR_FGD; gc[sure] = cv2.GC_FGD
cv2.setRNGSeed(7)
cv2.grabCut(cv2.cvtColor(src, cv2.COLOR_RGB2BGR), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
fg = ((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)).astype(np.uint8)
_, lab = cv2.connectedComponents(fg)
fg = np.isin(lab, np.unique(lab[sure])) & (lab > 0)
fg = cv2.morphologyEx(fg.astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
# Shave off thin slivers of rug and floor GrabCut caught along the edges, then smooth the outline so it
# never shows a stair-stepped cut on a big screen.
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
fg = cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 2.0) > 127

# Depth, half size, blurred inside and outside the front layer separately (normalised convolution).
def blur_within(values, inside, sigma):
    v = cv2.GaussianBlur(np.where(inside, values, 0).astype(np.float32), (0, 0), sigma)
    w = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), sigma)
    return v / np.maximum(w, 1e-4)
hw, hh = W // 2, H // 2
dh = cv2.resize(d.astype(np.float32), (hw, hh), interpolation=cv2.INTER_AREA)
fgh = cv2.resize(fg.astype(np.float32), (hw, hh), interpolation=cv2.INTER_AREA)
fgb = fgh > 0.5
dd = np.where(fgb, blur_within(dh, fgb, 4.4), blur_within(dh, ~fgb, 4.4))
depth = Image.fromarray((np.clip(dd, 0, 1) * 255).astype(np.uint8), mode='L')

# The room behind the front layer. Looking around only ever uncovers thin vertical slivers beside the desk
# and chairs, so each hidden run of a row is filled by mirroring the rug or floor on either side of it:
# real texture, not a smear. Full size, so it holds up on big screens.
def mirror_fill(img, hole):
    out = img.copy()
    for y in range(hole.shape[0]):
        row = hole[y]
        if not row.any():
            continue
        xs = np.flatnonzero(np.diff(np.concatenate(([0], row.astype(np.int8), [0]))))
        for a, b in zip(xs[::2], xs[1::2]):
            mid = (a + b) // 2
            for i in range(a, b):
                if (i < mid and a > 0) or b >= W:
                    j = max(0, a - 1 - (i - a))
                    while j > 0 and row[j]: j -= 1
                else:
                    j = min(W - 1, b + (b - 1 - i))
                    while j < W - 1 and row[j]: j += 1
                out[y, i] = img[y, j]
    return out
holes = cv2.dilate(fg.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0
back = mirror_fill(src, holes)
back = np.where(holes[..., None], cv2.GaussianBlur(back, (0, 0), sigmaX=0.6, sigmaY=1.6), back)
# Only the filled runs are ever shown, so everything else is reduced to a blur that costs nothing to store.
band = cv2.dilate(holes.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
back = np.where(band[..., None], back, cv2.GaussianBlur(src, (0, 0), 12))

# --- Moving objects, each cut to its real outline (never a rectangle). ---
# objects.png: red = the library ladder (always stays in front of the books), green = the hourglass,
# blue = the quill's feather. The room behind each is painted in on the back plate, so what moves has a
# real background. Seeds are rough shapes; GrabCut finds the true edge. Rerun on new art by moving seeds.
def cut(probable_polys, sure_polys, iters=5):
    pm = polys_mask(probable_polys); sm = polys_mask(sure_polys)
    gc2 = np.full((H, W), cv2.GC_BGD, np.uint8)
    gc2[cv2.dilate(pm.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0] = cv2.GC_PR_BGD
    gc2[pm] = cv2.GC_PR_FGD; gc2[sm] = cv2.GC_FGD
    cv2.grabCut(cv2.cvtColor(src, cv2.COLOR_RGB2BGR), gc2, None, np.zeros((1, 65)), np.zeros((1, 65)), iters, cv2.GC_INIT_WITH_MASK)
    m = ((gc2 == cv2.GC_FGD) | (gc2 == cv2.GC_PR_FGD)).astype(np.uint8)
    _, lab = cv2.connectedComponents(m)
    m = np.isin(lab, np.unique(lab[sm])) & (lab > 0)
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.8)
def line_poly(a, b, w):
    a = np.array(a, float); b = np.array(b, float); n = np.array([-(b - a)[1], (b - a)[0]]); n = n / np.linalg.norm(n) * w / 2
    return [tuple(a + n), tuple(b + n), tuple(b - n), tuple(a - n)]
ladder = cut([[(386, 186), (458, 200), (545, 622), (468, 655)]],
             [line_poly((398, 210), (476, 630), 4), line_poly((452, 222), (532, 606), 4)])
hourglass = cut([[(926, 560), (968, 560), (968, 632), (926, 632)]], [[(938, 572), (956, 572), (956, 622), (938, 622)]])
quill = cut([[(670, 538), (712, 538), (712, 612), (670, 612)]], [line_poly((684, 556), (697, 604), 5)])
# Each book spine's own shape inside its slot: from the top of the book (not the dark gap above a short
# one) to the shelf. Books the ladder stands across are left in place (the ladder stays in front).
spine_rects = json.load(open('src/features/sanctuary/painted/spines.json'))
lum = src.astype(np.float32).mean(-1) / 255
books = np.zeros((H, W), np.float32)
for x0, y0, x1, y1 in spine_rects:
    if (ladder[y0:y1, x0:x1] > 0.5).mean() > 0.1:
        continue
    rows = lum[y0:y1, x0 + 1:x1 - 1].mean(1)
    med = float(np.median(rows))
    top = next((i for i, v in enumerate(rows) if v > 0.6 * med), 0)
    books[y0 + top:y1, x0 + 1:x1 - 1] = 1
# Leaves of the trailing ivy hang in front of some books: they stay put.
ivy = (src[..., 1].astype(np.int16) > src[..., 0].astype(np.int16) + 6) & (src[..., 1] > 40)
ivy = cv2.dilate(ivy.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
books[ivy] = 0
books = cv2.GaussianBlur(books, (0, 0), 0.7)
# Green holds the books on the left (x < 640) and the hourglass on the right; they never meet.
xs_ = np.arange(W)[None, :]
green = np.where(xs_ < 640, books, hourglass)
objects = np.stack([ladder, green, quill], -1)
Image.fromarray((np.clip(objects, 0, 1) * 255).astype(np.uint8)).save('public/art/nook-objects.png', optimize=True)

# The plate behind them: books behind the ladder, the desk and wall behind the hourglass and quill.
spine_rects = json.load(open('src/features/sanctuary/painted/spines.json'))
shelf = np.zeros((H, W), bool)
for x0, y0, x1, y1 in spine_rects: shelf[y0:y1, x0:x1] = True
fill = ((ladder > 0.2) & cv2.dilate(shelf.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)) | (cv2.dilate((hourglass > 0.2).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0) | (cv2.dilate((quill > 0.2).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0)
painted_in = cv2.cvtColor(cv2.inpaint(cv2.cvtColor(src, cv2.COLOR_RGB2BGR), fill.astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
keep = shelf | (cv2.dilate(fill.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0)
back = np.where(keep[..., None] & ~band[..., None], painted_in, back)
Image.fromarray(back).save('public/art/nook-back.webp', quality=72, method=6)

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
fire_img = np.asarray(Image.fromarray((fire_m * 255).astype(np.uint8), mode='L').resize((W // 2, H // 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5)))
# Pack the front layer into blue outside the hearth box (the two never meet).
yy, xx = np.mgrid[0:hh, 0:hw] * 2
in_hearth = (xx >= 1360) & (xx <= 1512) & (yy >= 505) & (yy <= 715)
# Grown by a pixel so the soft fringe painted around each object travels with it.
fg_small = np.asarray(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).resize((hw, hh), Image.LANCZOS))
assert not (fg_small[in_hearth] > 0).any(), 'front layer overlaps the hearth box'
fire_img = Image.fromarray(np.where(in_hearth, fire_img, fg_small).astype(np.uint8), mode='L')

Image.merge('RGB', (depth, glass_img, fire_img)).save('public/art/nook-maps.png', optimize=True)
print('wrote public/art/nook-maps.png', depth.size)
