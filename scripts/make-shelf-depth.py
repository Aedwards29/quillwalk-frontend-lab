#!/usr/bin/env python3
"""Offline: a depth map for the front-on shelf plate (public/art/shelf/shelf-plate.webp).

Same idea as Open Scenes (github.com/egeozin/open-scenes, MIT): read depth from the one picture, then build
geometry to match. We borrow only the idea, no code or engine. The plate is a flat front view, so the camera
is treated as orthographic-ish and only a relief is needed, not a metric reconstruction.

Model: Depth Anything V2 Small (Apache-2.0), ONNX export from github.com/fabio-sim/Depth-Anything-ONNX
(release v2.0.0, depth_anything_v2_vits.onnx, fixed 518 x 518 input). Weights are not in this repository.

  python3 scripts/make-shelf-depth.py path/to/depth_anything_v2_vits.onnx

Runs the whole plate once (squashed to the model's square), then three overlapping square windows for
detail; each window is fitted (scale and shift) to the whole-plate pass and they are feathered together.
Writes public/art/shelf/shelf-depth.png: 8-bit, white = nearest the viewer, 1200 px wide.
"""
import sys
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PLATE = ROOT / 'public/art/shelf/shelf-plate.webp'
OUT = ROOT / 'public/art/shelf/shelf-depth.png'
S = 518
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)


def infer(sess, im: Image.Image) -> np.ndarray:
    a = (np.asarray(im.convert('RGB').resize((S, S), Image.BICUBIC), np.float32) / 255 - MEAN) / STD
    d = sess.run(None, {sess.get_inputs()[0].name: a.transpose(2, 0, 1)[None]})[0][0]
    return d.astype(np.float32)


def resize(d: np.ndarray, w: int, h: int) -> np.ndarray:
    return np.asarray(Image.fromarray(d).resize((w, h), Image.BICUBIC), np.float32)


def main(model: str) -> None:
    sess = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
    im = Image.open(PLATE).convert('RGB')
    W, H = im.size
    ow, oh = 1200, round(1200 * H / W)
    big = im.resize((ow, oh), Image.LANCZOS)
    glob = resize(infer(sess, big), ow, oh)
    acc = np.zeros((oh, ow), np.float32); wsum = np.zeros((oh, ow), np.float32)
    n = 3
    for i in range(n):
        x0 = round(i * (ow - oh) / (n - 1))
        d = resize(infer(sess, big.crop((x0, 0, x0 + oh, oh))), oh, oh)
        g = glob[:, x0:x0 + oh]
        A = np.stack([d.ravel(), np.ones(d.size, np.float32)], 1)
        (s, t), *_ = np.linalg.lstsq(A[::7], g.ravel()[::7], rcond=None)
        win = np.hanning(oh + 2)[1:-1].astype(np.float32)
        wt = np.tile(win, (oh, 1))
        acc[:, x0:x0 + oh] += (d * s + t) * wt; wsum[:, x0:x0 + oh] += wt
    d = acc / np.maximum(wsum, 1e-3)
    lo, hi = np.percentile(d, [1, 99])
    d = np.clip((d - lo) / (hi - lo), 0, 1)
    k = np.exp(-0.5 * (np.arange(-4, 5) / 1.2) ** 2).astype(np.float32); k /= k.sum()
    for ax in (0, 1):
        d = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 4, mode='edge'), k, 'valid'), ax, d)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((d * 255 + 0.5).astype(np.uint8), 'L').save(OUT)
    print('wrote', OUT, ow, oh)


if __name__ == '__main__':
    main(sys.argv[1])
