"""Re-cut the two armchair arms from the photoreal master, without the floor, rug and skirting that the
first depth-based cut left on them (owner report 2026-12-12: "the armchair arms have floor ... on them").

Each arm's outline is traced by hand; GrabCut refines a narrow band either side of it. The result is feathered by a pixel, trimmed to its
bounding box, and written next to the old cut-outs (PNG master + WebP for the web). The trimmed offsets
go to layers.json so the cut stays traceable to the master.

    python3 scripts/clean-armchairs.py /path/to/nook-master-photoreal-3840.png
"""
import json, sys
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ROOM = ROOT / 'public/art/room'
master = cv2.imread(sys.argv[1], cv2.IMREAD_COLOR)
layers = json.loads((ROOM / 'layers.json').read_text())

# The first cut, in master px (layers.json is rewritten with the trimmed box, so keep the source box here).
BOX = {'armchair-left': (0, 1815, 913, 345), 'armchair-right': (3115, 1891, 725, 269)}
# Each arm's outline, traced by hand in cut px (the leather and the floor beside it are too close in
# colour for GrabCut alone). GrabCut only decides a narrow band either side of the line.
OUTLINE = {
    'armchair-left': [(96, 345), (133, 293), (200, 240), (267, 200), (280, 193), (333, 147), (400, 120), (433, 100),
                      (500, 80), (567, 79), (633, 87), (700, 107), (767, 133), (813, 173), (840, 213), (867, 240),
                      (893, 280), (907, 313), (913, 345)],
    'armchair-right': [(10, 269), (30, 215), (67, 160), (100, 128), (150, 98), (200, 80), (267, 72), (333, 79),
                       (400, 92), (467, 126), (520, 160), (567, 200), (600, 240), (618, 269)],
}
BAND = 8

for name, (x, y, w, h) in BOX.items():
    c = layers['cutouts'][name]
    img = master[y:y + h, x:x + w].copy()
    inside = np.zeros((h, w), np.uint8)
    cv2.fillPoly(inside, [np.array(OUTLINE[name] + [(OUTLINE[name][-1][0], h + 5), (OUTLINE[name][0][0], h + 5)], np.int32)], 255)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * BAND + 1, 2 * BAND + 1))
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    mask[cv2.dilate(inside, k) > 0] = cv2.GC_PR_BGD
    mask[inside > 0] = cv2.GC_PR_FGD
    mask[cv2.erode(inside, k) > 0] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(fg)
    if n > 1:
        big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        fg = np.where(lab == big, 255, 0).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    alpha = cv2.GaussianBlur(fg, (5, 5), 0)
    ys, xs = np.nonzero(alpha)
    x0, x1, y0 = int(xs.min()), int(xs.max()) + 1, int(ys.min())
    rgba = np.dstack([img, alpha])[y0:h, x0:x1]
    cv2.imwrite(str(ROOM / f'{name}.png'), rgba)
    cv2.imwrite(str(ROOM / f'{name}.webp'), rgba, [cv2.IMWRITE_WEBP_QUALITY, 90])
    c.update({'x': x + x0, 'y': y + y0, 'w': x1 - x0, 'h': h - y0, 'cut': 'traced outline + GrabCut band, scripts/clean-armchairs.py (2026-12-12)'})
    c['in_room_shell'] = {'x': round(1.015873 * (x + x0) + 609.5), 'y': y + y0, 'w': round(1.015873 * (x1 - x0)), 'h': h - y0}
    print(name, 'trimmed to', x1 - x0, 'x', h - y0, 'from', w, 'x', h)

(ROOM / 'layers.json').write_text(json.dumps(layers, indent=2))
