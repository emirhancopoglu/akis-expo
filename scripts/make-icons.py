"""Draw the app icon, Android adaptive icon layers, splash image and favicon as pixel art.

Everything is drawn on a 32x32 grid and scaled up with nearest-neighbour, so the
icon matches the game's look. Re-run after tweaking: python scripts/make-icons.py
"""
import os
import random

from PIL import Image, ImageDraw

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(APP, "assets")

NIGHT = (13, 15, 22)
BG = (20, 24, 36)
LINE = (43, 49, 72)
PAPER = (236, 232, 220)
INK = (20, 24, 36)
MUTED = (154, 161, 184)
WARM = (240, 160, 64)
RAIN = (74, 82, 112)
DANGER = (224, 82, 74)
OK = (95, 191, 106)


def rain(d, size, seed, color=RAIN, drops=26):
    rnd = random.Random(seed)
    for _ in range(drops):
        x, y = rnd.randrange(size), rnd.randrange(size)
        d.line([(x, y), (x - 1, y + 2)], fill=color)


def phone(d, ox, oy, mono=None):
    """A 16x22 phone showing one post card, a red and a green swipe mark and a warm bird."""
    c = (lambda col: mono) if mono else (lambda col: col)
    d.rectangle([ox, oy, ox + 15, oy + 21], fill=c(NIGHT), outline=c(PAPER))
    d.rectangle([ox + 2, oy + 3, ox + 13, oy + 17], fill=c(BG))
    if mono:
        # Monochrome layer: the card is a hole so the silhouette still reads.
        d.rectangle([ox + 3, oy + 5, ox + 12, oy + 14], fill=(0, 0, 0, 0))
        return
    d.rectangle([ox + 3, oy + 5, ox + 12, oy + 14], fill=PAPER)
    d.rectangle([ox + 4, oy + 6, ox + 5, oy + 7], fill=WARM)  # avatar
    d.line([(ox + 7, oy + 6), (ox + 11, oy + 6)], fill=MUTED)
    d.rectangle([ox + 4, oy + 9, ox + 11, oy + 12], fill=LINE)  # photo
    # Yankı's bird in the photo: the only warm thing in the city.
    d.point([(ox + 6, oy + 10), (ox + 8, oy + 10), (ox + 7, oy + 11)], fill=WARM)
    d.rectangle([ox + 3, oy + 15, ox + 6, oy + 16], fill=DANGER)
    d.rectangle([ox + 9, oy + 15, ox + 12, oy + 16], fill=OK)
    d.line([(ox + 6, oy + 19), (ox + 9, oy + 19)], fill=c(MUTED))


def grid(transparent=False):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0) if transparent else BG + (255,))
    return im, ImageDraw.Draw(im)


def up(im, px):
    return im.resize((px, px), Image.NEAREST)


# App icon (iOS needs no transparency).
im, d = grid()
rain(d, 32, 1)
phone(d, 8, 5)
up(im, 1024).convert("RGB").save(os.path.join(OUT, "icon.png"))
up(im, 48).save(os.path.join(OUT, "favicon.png"))

# Android adaptive: the phone sits inside the central safe zone of the foreground.
bg, d = grid()
rain(d, 32, 2)
up(bg, 512).save(os.path.join(OUT, "android-icon-background.png"))
fg, d = grid(transparent=True)
phone(d, 8, 5)
up(fg, 512).save(os.path.join(OUT, "android-icon-foreground.png"))
mono, d = grid(transparent=True)
phone(d, 8, 5, mono=(255, 255, 255, 255))
up(mono, 432).save(os.path.join(OUT, "android-icon-monochrome.png"))

# Splash: just the phone on transparent; app.json sets the night background.
sp, d = grid(transparent=True)
phone(d, 8, 5)
up(sp, 1024).save(os.path.join(OUT, "splash-icon.png"))
print("icons written")
