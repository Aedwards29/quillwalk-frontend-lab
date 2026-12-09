"""Builds the layered room's scene data from the generated empty-room plate.

Usage: python3 scripts/make-room-scene.py
Reads public/art/room/room-shell-2560.webp, room-shell-depth.png and the photoreal master, and writes:
- public/art/room/scene-depth.png: calibrated depth for the plate mesh (16-bit split into R = high,
  G = low byte, inverse depth as produced by Depth Anything, white = near). Blue is the window-glass
  mask (glass is cut out of the plate so the view behind it shows through).
- public/art/room/window-view.webp: the master's view through the window with the glazing bars
  painted out, for a plane set well behind the glass.
- public/art/room/fire.webp: the master's fire and grate with alpha, for the firebox.
- src/features/sanctuary/layered/scene.ts: camera intrinsics, depth calibration and the shelf
  compartments the 3D books fill.

The plate is treated as a photograph from a camera at the origin looking down -Z. The left bookcase
front is the plane X = -1 (scene units), which fixes the scale: shelves are lines through the
vanishing point, and the depth map is calibrated against that plane.
"""
import json
import cv2
import numpy as np
from PIL import Image

W, H = 2560, 1080
CX, CY, F = 1230.0, 482.0, 1600.0   # left-wall vanishing point (Hough fit) and focal length, plate px

plate = np.asarray(Image.open('public/art/room/room-shell-2560.webp').convert('RGB')).astype(np.float32)
D = cv2.imread('public/art/room/room-shell-depth.png', cv2.IMREAD_UNCHANGED).astype(np.float32)
D = cv2.resize(D, (W, H), interpolation=cv2.INTER_AREA) / 65535.0

# ── Depth calibration against the bookcase front (X = -1): 1/z = a·d + b.
vv, uu = np.mgrid[0:H, 0:W].astype(np.float32)
du = np.where(np.abs(uu - CX) < 1, 1, uu - CX)
m = (vv - CY) / du
reg = (uu > 5) & (uu < 860) & (m > -0.72) & (m < 0.95)
zt = -F / du[reg]
A = np.stack([D[reg], np.ones(reg.sum(), np.float32)], 1)
y = 1 / zt
sol = np.linalg.lstsq(A, y, rcond=None)[0]
for _ in range(5):
    r = np.abs(A @ sol - y)
    k = r < np.percentile(r, 60)
    sol = np.linalg.lstsq(A[k], y[k], rcond=None)[0]
a, b = (float(v) for v in sol)

Z = 1 / np.clip(a * D + b, 1e-3, None)

# ── Window glass: bright, unsaturated pixels inside the window opening.
glass = np.zeros((H, W), np.float32)
x0, y0, x1, y1 = 1405, 150, 1660, 612
win = plate[y0:y1, x0:x1]
g = ((win.mean(2) > 150) & (win.max(2) - win.min(2) < 60)).astype(np.uint8)
g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
glass[y0:y1, x0:x1] = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 0.8)

# Depth: keep the glass at the window's own depth (the frame), not the misty white the model saw.
d16 = np.clip(D * 65535, 0, 65535).astype(np.uint16)
rgb = np.dstack([(d16 >> 8).astype(np.uint8), (d16 & 255).astype(np.uint8), (glass * 255).astype(np.uint8)])
Image.fromarray(rgb, 'RGB').save('public/art/room/scene-depth.png', optimize=True)

# ── Master → plate mapping (master 3840 wide; plate 2560 here = 5120 / 2).
master = np.asarray(Image.open('public/art/nook-master-photoreal.webp').convert('RGB')).astype(np.float32)
def master_crop(px0, py0, px1, py1):
    """Plate-pixel rect → the matching master pixels, resampled to the plate's scale."""
    mx0, mx1 = (px0 * 2 - 609.5) / 1.015873, (px1 * 2 - 609.5) / 1.015873
    my0, my1 = py0 * 2, py1 * 2
    c = Image.fromarray(master.astype(np.uint8)).crop((int(mx0), int(my0), int(mx1), int(my1)))
    return np.asarray(c.resize((px1 - px0, py1 - py0), Image.LANCZOS)).astype(np.float32)

# Window view: the master's own glass (its window is narrower than the plate's), glazing bars and
# the curtain edges painted out, scaled to fill the plate's window plus a margin for parallax.
src = Image.fromarray(master.astype(np.uint8)).crop((2290, 600, 2580, 1150))
v = np.asarray(src).astype(np.float32)
lum = v.mean(2)
wood = (v[..., 0] > v[..., 1]) & (v[..., 1] >= v[..., 2]) & (v[..., 0] - v[..., 2] > 35) & (lum < 135)
velvet = (v[..., 1] > v[..., 0] + 8) & (lum < 70)
bars = cv2.dilate((wood | velvet).astype(np.uint8), np.ones((5, 5), np.uint8))
view = cv2.inpaint(v.astype(np.uint8), bars, 11, cv2.INPAINT_TELEA)
pw, ph = (x1 - x0) + 160, (y1 - y0) + 120
view = np.asarray(Image.fromarray(view).resize((pw, ph), Image.LANCZOS))
Image.fromarray(view).save('public/art/room/window-view.webp', quality=86, method=6)

# Fire: what the master has in the firebox that the empty plate does not.
fx0, fy0, fx1, fy1 = 1880, 596, 2082, 832
fire = master_crop(fx0, fy0, fx1, fy1)
diff = np.abs(fire - plate[fy0:fy1, fx0:fx1]).mean(2)
opening = (plate[fy0:fy1, fx0:fx1].mean(2) < 85).astype(np.uint8)
opening = cv2.morphologyEx(opening, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
opening = cv2.GaussianBlur(cv2.erode(opening, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 2.5)
alpha = np.clip((cv2.GaussianBlur(diff, (0, 0), 2.0) - 18) / 30, 0, 1) * opening
Image.fromarray(np.dstack([fire, alpha * 255]).astype(np.uint8), 'RGBA').save('public/art/room/fire.webp', quality=88, method=6)

# ── Shelf compartments. Shelf boards are lines through the vanishing point: on X = -1 the slope
# (v - cy) / (u - cx) equals the board's height Y. Sections are vertical stiles, u = const, at
# depth Z = F / (u - cx). Board slopes were read off the rectified bookcase, refined to the
# strongest edge within a few pixels.
SECTIONS = [  # (u0, u1, [board Y from top to bottom])
    (14, 236, [0.392, 0.245, 0.091, -0.080, -0.243]),
    (270, 554, [0.606, 0.438, 0.264, 0.085, -0.088, -0.248]),
    (580, 746, [0.651, 0.451, 0.277, 0.091, -0.091, -0.267]),
    (767, 860, [0.686, 0.486, 0.285, 0.096, -0.088, -0.275]),
]
rect = None
def rectified():
    global rect
    if rect is None:
        ms = np.linspace(1.9, -0.75, 1325)
        U, M = np.meshgrid(np.arange(0, 1060, 1.0), ms)
        V = CY + M * (U - CX)
        r = cv2.remap(plate.astype(np.uint8), U.astype(np.float32), V.astype(np.float32), cv2.INTER_LINEAR)
        rect = (cv2.cvtColor(r, cv2.COLOR_RGB2GRAY).astype(np.float32), ms)
    return rect

def refine(u0, u1, yb):
    g, ms = rectified()
    gy = np.abs(np.diff(g, axis=0))[:, u0:u1].mean(1)
    i = int(np.argmin(np.abs(ms - yb)))
    w = gy[max(0, i - 8): i + 9]
    return float(ms[max(0, i - 8) + int(np.argmax(w))])

compartments = []
for u0, u1, boards in SECTIONS:
    ys = [refine(u0, u1, yb) for yb in boards]
    z0, z1 = F / (u0 - CX), F / (u1 - CX)
    for top, bottom in zip(ys[:-1], ys[1:]):
        compartments.append({'z0': round(z0, 4), 'z1': round(z1, 4), 'y0': round(bottom + 0.012, 4), 'y1': round(top - 0.014, 4)})

ring = (cv2.dilate(g, np.ones((15, 15), np.uint8)) > 0) & (g == 0)
zw = float(np.median(Z[y0:y1, x0:x1][ring]))
zf = float(np.median(Z[fy0:fy1, fx0:fx1][opening > 0.5]))

# ── Desk top: a horizontal plane, Y from the calibrated depth along its front edge. Objects stand
# on it at plate pixels laid out like the master's desk (scene units: the desk is about 1.8 m wide
# and 0.97 units, so 1 unit is about 1.85 m).
Yd = float(-(785 - CY) / F * np.median(Z[783:788, 1200:1360]))
DESK_ITEMS = {  # plate px of each object's footprint centre, and its height in scene units
    # Kept back from the front edge (v 785) so nothing overhangs it.
    # Composed, not lined up: the lamp back-left on the desk (clear of its corner), a reading stack under
    # it, inkwell and cup towards the sitter, hourglass and armillary back-right.
    'lamp': (1022, 724, 0.29), 'books': (1092, 752, 0.065), 'inkwell': (1176, 740, 0.15),
    'teacup': (1262, 764, 0.045), 'hourglass': (1408, 734, 0.12), 'armillary': (1560, 722, 0.23),
}
desk = {}
for k, (u, v, h) in DESK_ITEMS.items():
    z = -Yd * F / (v - CY)
    desk[k] = {'x': round((u - CX) / F * z, 4), 'y': round(Yd, 4), 'z': round(-z, 4), 'h': h}

ts = f"""/* Generated by scripts/make-room-scene.py from the empty-room plate. Do not edit by hand. */
/** Plate size the intrinsics refer to, and the camera: principal point (the left wall's vanishing
 *  point) and focal length, in plate pixels. */
export const PLATE = {{ w: {W}, h: {H} }} as const;
export const CAMERA = {{ cx: {CX}, cy: {CY}, f: {F} }} as const;
/** Depth: 1 / z = a·d + b, d the inverse depth stored in scene-depth.png (0..1). */
export const DEPTH = {{ a: {a:.6f}, b: {b:.6f} }} as const;
/** Shelf compartments on the bookcase front (X = -1): Z range along the wall, Y range for books. */
export const COMPARTMENTS: readonly {{ z0: number; z1: number; y0: number; y1: number }}[] = {json.dumps(compartments)};
/** Window glass and firebox, in plate pixels. */
export const WINDOW = {{ x0: {x0}, y0: {y0}, x1: {x1}, y1: {y1}, pad: [80, 60] as const, z: {zw:.3f} }} as const;
/** Desk objects: where each stands (desk top, scene units) and how tall it is. */
export const DESK: Record<string, {{ x: number; y: number; z: number; h: number }}> = {json.dumps(desk)};
export const FIREBOX = {{ x0: {fx0}, y0: {fy0}, x1: {fx1}, y1: {fy1}, z: {zf:.3f} }} as const;
"""
open('src/features/sanctuary/layered/scene.ts', 'w').write(ts)
print('depth a,b', a, b, 'compartments', len(compartments))
