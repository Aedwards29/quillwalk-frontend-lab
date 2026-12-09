"""The window frame at full resolution, cut clean from its glass.

The room plate (room-shell-2560.webp) is half the painting's resolution, and its glass mask comes
from the depth pass, so where the frame meets the glass the plate kept a rim of the painted white
glass: a pale line along every glazing bar and white specks in the points of the tracery. This
cuts the window from the full painting (room-shell.png, 5120 x 2160) instead:

  * glass is the pale, unsaturated paint inside the frame; alpha ramps across the anti-aliased edge;
  * the colour of every part-transparent edge pixel is taken from the nearest solid wood, so no
    glass white is left in it (the view outside shows through the edge instead);
  * the crop is drawn over the plate at the plate's own relief (see WindowFrame in LayeredNook.tsx),
    and the plate is cut away under it.

Output: public/art/room/window-frame.webp, RGBA, the plate rectangle WINDOW_RECT at twice its size.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ROOM = ROOT / 'public' / 'art' / 'room'
# Plate pixels (2560 x 1080); keep in step with FRAME_CELLS in src/features/sanctuary/layered/LayeredNook.tsx.
# The edges lie on the plate mesh's grid (2.5 px) so the frame's mesh meets the plate's exactly.
X0, Y0, X1, Y1 = 1417.5, 175.0, 1657.5, 622.5
S = 2  # the painting is twice the plate

src = np.asarray(Image.open(ROOM / 'room-shell.png').convert('RGB')).astype(np.float32) / 255
x0, y0, x1, y1 = int(X0 * S), int(Y0 * S), int(X1 * S), int(Y1 * S)
c = src[y0:y1, x0:x1]
h, w = c.shape[:2]

# Where the plate already found glass, grown a little: only there can the painting be glass (the
# pale highlights on the sill and the wall stay wood).
dm = np.asarray(Image.open(ROOM / 'scene-depth.png').convert('RGB'))[..., 2].astype(np.float32) / 255
dm = cv2.resize(dm, (dm.shape[1] * S, dm.shape[0] * S), interpolation=cv2.INTER_LINEAR)[y0:y1, x0:x1]
# Grown well past the points of the tracery, which the depth pass rounded off.
near = cv2.dilate((dm > 0.3).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (29, 29))) > 0
# The bottom rail and sill: the glass stops at the foot of the lowest panes (big blobs in the mask).
n_, lab_, st_, _ = cv2.connectedComponentsWithStats((dm > 0.5).astype(np.uint8), 8)
big = [i for i in range(1, n_) if st_[i, cv2.CC_STAT_AREA] > 3000]
foot = max(st_[i, cv2.CC_STAT_TOP] + st_[i, cv2.CC_STAT_HEIGHT] for i in big)
near[foot + 3:] = False

lum = c @ np.array([0.299, 0.587, 0.114], np.float32)
mx, mn = c.max(2), c.min(2)
sat = (mx - mn) / np.maximum(mx, 1e-3)
# Glass paint is pale and nearly grey; wood is darker and warm; the brass handles are bright but warm.
glass = np.clip((lum - 0.42) / (0.70 - 0.42), 0, 1) * np.clip((0.42 - sat) / (0.42 - 0.22), 0, 1)
glass *= near
# Fill the panes solid (a pale cloud in the painted view may be darker than the threshold), then
# keep the soft edge only where the paint really changes.
solid = (glass > 0.5).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
fill = np.zeros_like(solid)
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] > 4:  # small pockets in the tracery are glass too
        m = (lab == i).astype(np.uint8)
        # close small holes in the pane
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
        fill |= m
core = cv2.erode(fill, np.ones((5, 5), np.uint8))
glass = np.maximum(glass * (cv2.dilate(fill, np.ones((5, 5), np.uint8)) > 0), core.astype(np.float32))
# Edges a touch tighter towards the glass: a sliver of wood is better than a sliver of white.
alpha = 1 - np.clip(glass * 1.25 - 0.1, 0, 1)
alpha = cv2.GaussianBlur(alpha, (3, 3), 0.6)

# Decontaminate: each pixel that is not solid wood takes the colour of the nearest solid wood.
solid_wood = alpha > 0.97
_, idx = cv2.distanceTransformWithLabels((~solid_wood).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
ys, xs = np.where(solid_wood)
lut = np.zeros((idx.max() + 1, 2), np.int32)
# labels for DIST_LABEL_PIXEL number the zero pixels in row-major order
order = np.argwhere(solid_wood)
lut[np.arange(1, len(order) + 1)] = order
nearest = lut[idx]
wood = c[nearest[..., 0], nearest[..., 1]]
# A little shade where the wood meets the glass: a rebate, not a glow.
edge = np.clip(1 - alpha, 0, 1)[..., None]
out = np.where(solid_wood[..., None], c, wood * (1 - 0.25 * edge))

rgba = np.dstack([out, alpha]).clip(0, 1)
Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), 'RGBA').save(ROOM / 'window-frame.webp', quality=92, method=6)
print('window-frame.webp', w, 'x', h, 'glass', round(float((alpha < 0.5).mean()), 3))
