# Cuts every shop photo to the same upright 4:5 frame, as set in photo-crops.json.
#   python scripts/photos.py <folder with the original photos> <output folder> [names ...]
# Needs Pillow and opencv-contrib-python-headless. The originals are only read, never changed.
# Writes <name>-480.webp and <name>-800.webp, and src/content/photos.js with the list.
import hashlib, json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter, ImageOps

HERE = Path(__file__).resolve().parent
CROPS = {k: v for k, v in json.loads((HERE / "photo-crops.json").read_text(encoding="utf-8")).items() if not k.startswith("_")}


def find(folder, name):
    return next((f for ext in (".jpg", ".jpeg", ".png", ".webp") if (f := folder / (name + ext)).exists()), None)


def erase(im, boxes, ink):
    """Paints over caption letters with what is around them."""
    a = np.array(im)[:, :, ::-1].copy()
    h, w = a.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    for x0, y0, x1, y1 in boxes:
        s = np.s_[int(y0 * h / 100):int(y1 * h / 100), int(x0 * w / 100):int(x1 * w / 100)]
        part = a[s].astype(int)
        lo, hi = part.min(2), part.max(2)
        if ink == "white":
            letters = lo > 215
        else:  # dark or red letters on a plain light ground
            letters = (cv2.medianBlur(a, 61)[s].astype(int).min(2) - lo) > 9
        mask[s] = cv2.dilate(letters.astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
    if ink == "white":  # busy ground: continue its pattern
        out = a.copy()
        cv2.xphoto.inpaint(a, cv2.bitwise_not(mask), out, cv2.xphoto.INPAINT_FSR_BEST)
    else:
        out = cv2.inpaint(a, mask, 7, cv2.INPAINT_TELEA)
    return Image.fromarray(out[:, :, ::-1])


def widen(strip):
    """A strip that is too wide: continues its top and bottom edge, out of focus."""
    a = np.array(strip).astype(np.float32)
    h, w = a.shape[:2]
    H = round(w * 1.25)
    up = (H - h) // 2
    down = H - h - up
    soft = lambda rows: cv2.GaussianBlur(np.pad(rows.mean(0, keepdims=True), ((0, 0), (w, w), (0, 0)), "reflect"), (0, 0), w / 9, sigmaY=0.1)[:, w:2 * w]
    top, low = soft(a[:14]), soft(a[-14:])
    out = np.concatenate([np.repeat(top, up, 0), a, np.repeat(low, down, 0)])
    out[:up] *= np.linspace(0.86, 1, up)[:, None, None]
    out[-down:] *= np.linspace(1, 0.86, down)[:, None, None]
    n = 34  # melt the strip into the soft part
    for i in range(n):
        k = (i + 1) / (n + 1)
        out[up + i] = out[up + i] * k + top[0] * (1 - k)
        out[up + h - 1 - i] = out[up + h - 1 - i] * k + low[0] * (1 - k)
    out += np.random.default_rng(1).normal(0, 1.2, out.shape)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def cut(path, c):
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    if c.get("erase"):
        im = erase(im, c["erase"], c["ink"])
    w, h = im.size
    trim = 3 if w < 1300 else 0  # some originals have a thin white line around them
    keep = [v * s / 100 for v, s in zip(c.get("keep", (0, 0, 100, 100)), (w, h, w, h))]
    x0, y0 = round(max(keep[0], trim)), round(max(keep[1], trim))
    im = im.crop((x0, y0, round(min(keep[2], w - trim)), round(min(keep[3], h - trim))))
    if c.get("fill"):
        return widen(im), 0
    cx, cy, cw = c["at"]
    W = cw * w / 100
    if 0 < W - im.width <= 2 * trim + 1:
        W = im.width
    H = W * 1.25
    if 0 < H - im.height <= 2 * trim + 1:
        H = im.height; W = H / 1.25
    left, top = cx * w / 100 - x0 - W / 2, cy * h / 100 - y0 - H / 2
    if W <= im.width: left = min(max(left, 0), im.width - W)
    if H <= im.height: top = min(max(top, 0), im.height - H)
    box = [round(left), round(top), round(left) + round(W), round(top) + round(H)]
    pad = [max(0, -box[0]), max(0, -box[1]), max(0, box[2] - im.width), max(0, box[3] - im.height)]
    if max(pad):  # a few missing pixels at the edge: mirror the background
        im = Image.fromarray(cv2.copyMakeBorder(np.array(im), pad[1], pad[3], pad[0], pad[2], cv2.BORDER_REFLECT_101))
        box = [box[0] + pad[0], box[1] + pad[1], box[2] + pad[0], box[3] + pad[1]]
    return im.crop(box), max(pad)


def make(job):
    name, folder, out = job
    c = CROPS[name]
    src = find(folder, c.get("from", name))
    if not src:
        return name, None, 0, 0, 0
    im, pad = cut(src, c)
    if c.get("light"):
        im = im.point([round(255 * (i / 255) ** c["light"]) for i in range(256)] * 3)
    big = im.resize((800, 1000), Image.LANCZOS)
    if im.width < 800:  # enlarged: give the stitches their edge back
        big = big.filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
    small = im.resize((480, 600), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=0.8, percent=45, threshold=2))
    big.save(out / f"{name}-800.webp", quality=76, method=6)
    small.save(out / f"{name}-480.webp", quality=80, method=6)
    return name, hashlib.md5(small.tobytes()).hexdigest(), im.width, pad, (out / f"{name}-800.webp").stat().st_size


if __name__ == "__main__":
    folder, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    names = sys.argv[3:] or list(CROPS)
    with ProcessPoolExecutor(6) as ex:
        done = list(ex.map(make, [(n, folder, out) for n in names]))
    missing = [d[0] for d in done if d[1] is None]
    first, use = {}, {}
    for name, digest, *_ in done:
        if digest:
            use[name] = first.setdefault(digest, name)
    for name, target in use.items():  # the same picture under two names is stored once
        if name != target:
            for size in (480, 800):
                (out / f"{name}-{size}.webp").unlink()
    if not sys.argv[3:]:
        lines = [f'  "{n}": "{t}",' for n, t in use.items()]
        (HERE.parent / "src/content/photos.js").write_text(
            "// Made by scripts/photos.py: shop photos that exist as an upright 4:5 picture in /photos/.\n"
            "// Original photo name -> name of its picture (photos that show the same share one).\n"
            "export const PHOTOS = {\n" + "\n".join(lines) + "\n};\n", encoding="utf-8", newline="\n")
    files = list(out.glob("*.webp"))
    print(f"{len(done) - len(missing)} photos, {len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.1f} MB; no original: {missing}")
    print("crop under 400 px wide:", [(d[0], d[2]) for d in done if d[1] and d[2] < 400])
    print("edges mirrored:", [(d[0], d[3]) for d in done if d[1] and d[3]])
