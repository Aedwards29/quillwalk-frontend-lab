"""Finds the book spines on the painted bookcase of the illustrated nook (refined master art).

Each shelf row is given by hand as a band (x0, x1, y0, y1) in pixels of the 1672 x 941 master.
Inside a band, spine edges are where the average colour changes sharply from one column to the
next. Segments 7 to 34 px wide are kept as spines. Writes src/features/sanctuary/painted/spines.json.
Usage: python3 scripts/find-nook-spines.py <master.png> [preview.png]
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw

BANDS = [
    # left bay
    (0, 58, 108, 204), (95, 148, 140, 204), (0, 112, 255, 344), (158, 214, 262, 344),
    (0, 88, 378, 470), (160, 214, 385, 470), (0, 88, 505, 606), (165, 214, 505, 590),
    # middle bay
    (230, 312, 2, 62), (230, 384, 96, 150), (230, 262, 192, 264), (292, 326, 200, 264),
    (230, 280, 285, 364), (303, 326, 288, 364), (230, 268, 385, 460), (230, 322, 485, 572),
    # right bay, receding behind the ladder
    (396, 470, 104, 160), (396, 470, 268, 356), (396, 450, 382, 444), (396, 450, 456, 506),
]

def main():
    src = sys.argv[1]
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    spines = []
    for x0, x1, y0, y1 in BANDS:
        band = im[y0:y1, x0:x1]
        prof = band.mean(axis=0)                      # mean colour per column
        diff = np.abs(np.diff(prof, axis=0)).sum(axis=1)
        diff = np.convolve(diff, [0.25, 0.5, 0.25], mode='same')
        cuts = [0]
        thr = max(18.0, np.percentile(diff, 70))
        for i in range(1, len(diff) - 1):
            if diff[i] > thr and diff[i] >= diff[i - 1] and diff[i] >= diff[i + 1] and i - cuts[-1] >= 6:
                cuts.append(i + 1)
        cuts.append(x1 - x0)
        for a, b in zip(cuts, cuts[1:]):
            w = b - a
            if 7 <= w <= 34:
                spines.append([x0 + a, y0, x0 + b, y1])
    out = 'src/features/sanctuary/painted/spines.json'
    json.dump(spines, open(out, 'w'))
    print(len(spines), 'spines ->', out)
    if len(sys.argv) > 2:
        pv = Image.open(src).convert('RGB').crop((0, 0, 500, 620))
        d = ImageDraw.Draw(pv)
        for x0, y0, x1, y1 in spines: d.rectangle([x0, y0, x1 - 1, y1], outline=(0, 255, 255))
        pv.resize((750, 930)).save(sys.argv[2])

main()
