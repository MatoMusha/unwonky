#!/usr/bin/env python3
"""Draws the example's two pictures: before.png (a key badge that floats in its button) and after.png."""
import os
from PIL import Image, ImageDraw, ImageFont
here, S, Z = os.path.dirname(os.path.abspath(__file__)), 16, 4  # 16 pixels a point, so it stays sharp enlarged; drawn 4 times finer


def picture(name, h, w, key, left, top, word, low=0):
    im = Image.new("RGB", (140 * S * Z, 56 * S * Z), (233, 234, 239))
    d, k = ImageDraw.Draw(im), S * Z
    box = lambda x, y, a, b, f: d.rounded_rectangle([x * k, y * k, (x + a) * k - 1, (y + b) * k - 1], radius=b / 2 * k, fill=f)
    box(20, 14, w, h, (27, 27, 31))
    box(20 + left, 14 + top, key, key, (66, 66, 74))
    def text(t, size, x, y, fill, middle=False):  # by its ink, so it is centred by what is seen
        try: f = ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", int(size * k))
        except OSError: f = ImageFont.load_default(int(size * k))
        x0, y0, x1, y1 = d.textbbox((0, 0), t, font=f)
        d.text((x * k - ((x0 + x1) / 2 if middle else x0), y * k - (y0 + y1) / 2), t, font=f, fill=fill)
    text("S", 9.5, 20 + left + key / 2, 14 + top + key / 2, (214, 214, 222), True)
    text("Save", 13, 20 + word, 14 + h / 2 + low, (255, 255, 255))
    im.resize((140 * S, 56 * S), Image.LANCZOS).save(os.path.join(here, name))


picture("before.png", 25, 92, 15, 16, 6, 38, -1)
picture("after.png", 24, 63, 16, 4, 4, 26)
