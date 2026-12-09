"""Window scenes: web images, animation masks and cut-out sprites for the view outside the nook's window.

Inputs are the Meshy renders in meshy-jobs/window/ (not committed; see ASSET_PROVENANCE.md):
  <scene>.png                   afternoon (Earth scenes) or the only view (space scenes), 1024 x 1536
  <scene>-{morning,sunset,night}.png   the same view at other hours (Earth scenes)
  <name>-sprite.png             a subject on a plain grey or black ground, 1024 x 1024

Outputs in public/art/window/:
  <scene>-<time>.webp  768 x 1152    the view at each hour (space scenes: <scene>.webp)
  <scene>-mask.png     256 x 384     animation masks: R water, G small lights, B fire, A falling water
  <scene>-thumb.webp   120 x 180     for the scene picker
  <name>.webp          sprites with alpha, longest side 512

Regions are hand-drawn polygons (in 1024 x 1536 pixels) narrowed by colour and texture, so that only
real water ripples and only real flames flicker.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'meshy-jobs' / 'window'
OUT = ROOT / 'public' / 'art' / 'window'
OUT.mkdir(parents=True, exist_ok=True)

EARTH = ['countryside', 'siege', 'dragon', 'harbour', 'valley', 'snowpeak']
SPACE = ['moonbase', 'departure', 'spacebattle']
TIMES = ['morning', 'afternoon', 'sunset', 'night']

WATER = {
    'countryside': [[(0, 1040), (1024, 1030), (1024, 1385), (0, 1385)]],
    'dragon': [[(0, 975), (560, 955), (650, 995), (400, 1090), (270, 1160), (520, 1235), (900, 1285), (900, 1400), (330, 1345), (0, 1245)]],
    'harbour': [[(240, 765), (1024, 755), (1024, 1330), (240, 1330)]],
    'valley': [[(560, 820), (900, 800), (960, 1100), (620, 1260), (560, 1440), (380, 1440), (250, 1240), (200, 1150), (560, 1100)]],
    'snowpeak': [[(120, 1005), (1024, 1000), (1024, 1180), (560, 1215), (250, 1160)]],
}
FALL = {'valley': [[(112, 775), (170, 775), (215, 990), (262, 1140), (230, 1175), (120, 1170), (100, 1000)]]}
# Fires: anywhere orange and bright inside these areas (the castle and its town, not the sunset).
FIRE = {
    'siege': [[(250, 720), (1024, 700), (1024, 1010), (250, 1010)]],
    'dragon': [[(330, 880), (1024, 870), (1024, 1110), (330, 1110)]],
}
# Small lights to blink: the moon base's pad and beacon lamps.
LIGHTS = {'moonbase': [[(560, 935), (1024, 935), (1024, 1000), (560, 1000)]]}


def poly_mask(polys, shape):
    m = np.zeros(shape[:2], np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.array(p, np.int32)], 255)
    return m.astype(np.float32) / 255


def texture(img):
    g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY).astype(np.float32)
    return cv2.GaussianBlur(np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3)), (0, 0), 3)


def hsv(img):
    return cv2.cvtColor(img, cv2.COLOR_RGB2HSV).astype(np.float32)


def masks(scene, img):
    h, w = img.shape[:2]
    out = np.zeros((h, w, 4), np.float32)
    tex, H = texture(img), hsv(img)
    if scene in WATER:
        area = poly_mask(WATER[scene], img.shape)
        smooth = 1.0 if scene == 'harbour' else 1 - np.clip((tex - 45) / 50, 0, 1)
        blueish = np.clip((H[..., 1] - 25) / 60, 0, 1) * ((H[..., 0] > 80) & (H[..., 0] < 135)) if scene == 'harbour' else 1.0
        light = 1.0 if scene == 'harbour' else np.clip((H[..., 2] / 255 - 0.28) / 0.15, 0, 1)
        out[..., 0] = area * smooth * blueish * light
    if scene in FALL:
        area = poly_mask(FALL[scene], img.shape)
        out[..., 3] = area * np.clip((H[..., 2] - 150) / 60, 0, 1)
    if scene in FIRE:
        area = poly_mask(FIRE[scene], img.shape)
        hue, sat, val = H[..., 0] * 2, H[..., 1] / 255, H[..., 2] / 255
        orange = ((hue > 4) & (hue < 46)).astype(np.float32)
        out[..., 2] = area * orange * np.clip((sat - 0.32) / 0.25, 0, 1) * np.clip((val - 0.6) / 0.25, 0, 1)
        out[..., 2] = np.maximum(out[..., 2], cv2.dilate(out[..., 2], np.ones((5, 5), np.uint8)) * 0.6)
    if scene in LIGHTS:
        area = poly_mask(LIGHTS[scene], img.shape)
        val = H[..., 2] / 255
        hot = (val > 0.8) & (H[..., 1] > 30)
        out[..., 1] = area * cv2.dilate(hot.astype(np.float32), np.ones((9, 9), np.uint8))
    for c in range(4):
        out[..., c] = cv2.GaussianBlur(out[..., c], (0, 0), 1.5)
    return (np.clip(out, 0, 1) * 255).astype(np.uint8)


def save_view(img, name):
    Image.fromarray(img).resize((768, 1152), Image.LANCZOS).save(OUT / f'{name}.webp', quality=82, method=6)


def cutout(name, ground):
    img = np.asarray(Image.open(SRC / f'{name}-sprite.png').convert('RGB'))
    h, w = img.shape[:2]
    f = img.astype(np.float32)
    if ground == 'grey':
        d = np.linalg.norm(f - np.median(np.concatenate([f[0], f[-1], f[:, 0], f[:, -1]]), axis=0), axis=-1)
        near = (d < 22).astype(np.uint8)
    else:
        near = (f.max(-1) < 26).astype(np.uint8)
    # The ground is what is connected to the border; holes inside the subject stay solid.
    ff = near.copy(); m = np.zeros((h + 2, w + 2), np.uint8)
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if ff[y, x] == 1:
            cv2.floodFill(ff, m, (x, y), 2)
    bg = (ff == 2).astype(np.float32)
    if name == 'earth':
        # A planet's night side fades into the black ground, so fit its disc as a circle instead: open away
        # the thin rings, take the body's enclosing circle, and keep the rings as they were cut.
        body = cv2.morphologyEx((1 - bg).astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
        n_, lab, st, _ = cv2.connectedComponentsWithStats(body)
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        (cx, cy), r = cv2.minEnclosingCircle(np.argwhere(lab == big)[:, ::-1].astype(np.float32))
        disc = np.zeros_like(bg); cv2.circle(disc, (int(cx), int(cy)), int(r - 1), 1.0, -1, cv2.LINE_AA)
        bg = np.minimum(bg, 1 - disc)
    a = 1 - cv2.GaussianBlur(bg, (0, 0), 1.2)
    if name == 'gasgiant':
        # Its rings defeat a fitted disc and its night side is a dark grey, not the black ground: let it fade
        # out with its brightness, so the dark limb melts into space as it would.
        a = cv2.GaussianBlur(np.clip((f.max(-1) - 24) / 50, 0, 1), (0, 0), 1.0)
    if ground == 'black':
        # Glows (an atmosphere, an engine flame) fade out with their brightness rather than stop at an edge.
        a = np.maximum(a, np.clip(f.max(-1) / 255 * 2.2, 0, 1) * bg)
        rgb = f / np.maximum(a[..., None], 1e-3)
    else:
        # Take the grey out of half-covered edge pixels.
        g = np.median(np.concatenate([f[0], f[-1]]), axis=0)
        rgb = (f - (1 - a[..., None]) * g) / np.maximum(a[..., None], 1e-3)
    rgba = np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8)
    ys, xs = np.where(a > 0.02)
    pad = 6
    crop = rgba[max(0, ys.min() - pad):ys.max() + pad, max(0, xs.min() - pad):xs.max() + pad]
    im = Image.fromarray(crop, 'RGBA')
    k = 512 / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', quality=88, method=6)
    return im.size


def main():
    sizes = {}
    for s in EARTH + SPACE:
        base = np.asarray(Image.open(SRC / f'{s}.png').convert('RGB'))
        if s in EARTH:
            for t in TIMES:
                p = SRC / (f'{s}.png' if t == 'afternoon' else f'{s}-{t}.png')
                if p.exists():
                    save_view(np.asarray(Image.open(p).convert('RGB')), f'{s}-{t}')
        else:
            save_view(base, s)
        # Resized as four plain channels (Pillow would premultiply RGB by the waterfall channel in A).
        Image.fromarray(cv2.resize(masks(s, base), (256, 384), interpolation=cv2.INTER_AREA), 'RGBA').save(OUT / f'{s}-mask.png')
        Image.fromarray(base).resize((120, 180), Image.LANCZOS).save(OUT / f'{s}-thumb.webp', quality=80)
    for n, g in [('dragon', 'grey'), ('ship', 'grey'), ('fighter', 'black'), ('shuttle', 'black'), ('earth', 'black'), ('gasgiant', 'black')]:
        sizes[n] = cutout(n, g)
    print(sizes)


if __name__ == '__main__':
    main()
