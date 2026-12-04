"""Downscale the source art in ../görseller into app assets and write src/data/images.ts.

The source images are pixel art upscaled to ~1024 px. Averaging each block (BOX)
back down removes JPEG noise and keeps the pixels crisp. Re-run after adding art:
    python scripts/import-images.py

Image keys the game data uses but ../görseller does not have yet (e.g. G-14) get a
generated placeholder marked GEÇİCİ. Drop the real G-14.jpg into ../görseller and
re-run: the placeholder is replaced, no code change needed.

Art already imported into assets/img stays in the game even if its source .jpg is
later removed from ../görseller; only placeholders are ever regenerated.
"""
import glob
import json
import os
import random
import re

from PIL import Image, ImageDraw, ImageFont
from PIL.PngImagePlugin import PngInfo

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(APP), "görseller")
OUT = os.path.join(APP, "assets", "img")

AVATAR_PX = 128
POST_W = 316
# Scenes by key prefix: S (intro pages, rooms) and E (title screen, endings, game over).
SCENE_W = {"S": 448, "E": 378}
SCENE_SQUARE = 256
# Wide scenes whose subject is a small icon in the middle: keep only the centre
# (1/ZOOM of each side) so the icon is big enough to read on a phone.
ZOOM = {"S-05": 3, "S-08": 3}

entries = []
for path in sorted(glob.glob(os.path.join(SRC, "*.jpg"))):
    key = os.path.splitext(os.path.basename(path))[0]
    im = Image.open(path).convert("RGB")
    if key in ZOOM:
        cw, ch = round(im.width / ZOOM[key]), round(im.height / ZOOM[key])
        left, top = (im.width - cw) // 2, (im.height - ch) // 2
        im = im.crop((left, top, left + cw, top + ch))
    if key[0] in SCENE_W:
        # Full-width scenes (S: intro and room views, E: title and endings) stay sharper.
        w = SCENE_W[key[0]] if im.width != im.height else SCENE_SQUARE
        size = (w, round(im.height * w / im.width))
    elif im.width == im.height:
        size = (AVATAR_PX, AVATAR_PX)
    else:
        size = (POST_W, round(im.height * POST_W / im.width))
    small = im.resize(size, Image.BOX).quantize(colors=64, dither=Image.Dither.NONE)
    os.makedirs(OUT, exist_ok=True)
    small.save(os.path.join(OUT, f"{key}.png"), optimize=True)
    entries.append(key)


def used_keys():
    """Every image key referenced by posts, filler templates and author avatars."""
    data = os.path.join(APP, "src", "data")
    load = lambda n: json.load(open(os.path.join(data, n), encoding="utf8"))
    keys = {p.get("img") for p in load("posts.json")}
    keys |= {t.get("img") for c in load("filler.json")["categories"] for t in c["templates"]}
    keys |= {a.get("avatar") for a in load("authors.json").values()}
    # Scene keys written straight into the screens, e.g. <Scene name="S-04" />.
    for path in glob.glob(os.path.join(APP, "src", "screens", "*.tsx")):
        keys |= set(re.findall(r"['\"]([SE]-\d\d\w?)['\"]", open(path, encoding="utf8").read()))
    keys.discard(None)
    return keys


def placeholder(key, caption):
    """A rainy low-res scene with the key on it, upscaled 4x so it stays pixel art."""
    w, h = POST_W // 4, 212 // 4
    rnd = random.Random(key)
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=(int(30 + 40 * t), int(36 + 34 * t), int(52 + 10 * t)))
    # Muddy water line and rain streaks.
    d.rectangle([0, int(h * 0.68), w, h], fill=(92, 74, 52))
    for _ in range(40):
        x, y = rnd.randrange(w), rnd.randrange(h)
        d.line([(x, y), (x - 1, y + 3)], fill=(120, 140, 170))
    im = im.resize((w * 4, h * 4), Image.NEAREST)
    d = ImageDraw.Draw(im)
    # The game's own font, so Turkish letters render.
    ttf = os.path.join(APP, "node_modules", "@expo-google-fonts", "pixelify-sans", "600SemiBold", "PixelifySans_600SemiBold.ttf")
    font = ImageFont.truetype(ttf, 18)
    small = ImageFont.truetype(ttf, 12)
    d.rectangle([8, 8, 150, 34], fill=(20, 24, 36))
    d.text((14, 11), f"GEÇİCİ · {key}", font=font, fill=(240, 160, 64))
    if caption:
        d.rectangle([0, im.height - 26, im.width, im.height], fill=(20, 24, 36))
        short = caption if len(caption) <= 46 else caption[:45].rsplit(" ", 1)[0] + "…"
        d.text((10, im.height - 21), short, font=small, fill=(236, 232, 220))
    return im.quantize(colors=64, dither=Image.Dither.NONE)


captions = {}
for p in json.load(open(os.path.join(APP, "src", "data", "posts.json"), encoding="utf8")):
    if p.get("img"):
        captions.setdefault(p["img"], p.get("image", ""))


def is_placeholder(path):
    return Image.open(path).info.get("akis") == "placeholder"


# Earlier imports whose source .jpg is gone: keep the real art, drop old placeholders.
for path in glob.glob(os.path.join(OUT, "*.png")):
    key = os.path.splitext(os.path.basename(path))[0]
    if key not in entries and not is_placeholder(path):
        entries.append(key)

mark = PngInfo()
mark.add_text("akis", "placeholder")
placeholders = sorted(used_keys() - set(entries))
for key in placeholders:
    placeholder(key, captions.get(key, "")).save(os.path.join(OUT, f"{key}.png"), optimize=True, pnginfo=mark)
    entries.append(key)
entries.sort()

lines = [
    "// Generated by scripts/import-images.py. Do not edit by hand.",
    "import type { ImageSourcePropType } from 'react-native';",
    "",
    "export const images: Record<string, ImageSourcePropType> = {",
]
lines += [f"  '{k}': require('../../assets/img/{k}.png')," for k in entries]
lines += ["};", ""]
with open(os.path.join(APP, "src", "data", "images.ts"), "w", encoding="utf8", newline="\n") as f:
    f.write("\n".join(lines))
print(len(entries) - len(placeholders), "images,", len(placeholders), "placeholders:", ", ".join(placeholders))
