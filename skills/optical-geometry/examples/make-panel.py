#!/usr/bin/env python3
"""Draws panel-bad.png, panel-good.png and panel-good-next.png: a small settings panel, arranged badly and well, and
the good one in its next state. The faults are put in on purpose; the comments say how large each one is."""
import os
from PIL import Image, ImageDraw, ImageFont
here, S, Z = os.path.dirname(os.path.abspath(__file__)), 8, 2  # 8 pixels a point, so it stays sharp enlarged; drawn 2 times finer
K = S * Z


def font(size):
    try:
        return ImageFont.truetype("/System/Library/Fonts/SFNS.ttf", int(size * K))
    except OSError:
        return ImageFont.load_default(int(size * K))


def panel(name, title_x, word_x, icon_y, quiet, number_right, base, title_gap, group_gap, percent="45 %"):
    im = Image.new("RGB", (300 * K, 220 * K), (225, 227, 231))
    d = ImageDraw.Draw(im)
    def box(x, y, w, h, r, f): d.rounded_rectangle([x * K, y * K, (x + w) * K - 1, (y + h) * K - 1], radius=r * K, fill=f)
    def text(x, y, t, size, f, anchor="ls"): d.text((x * K, y * K), t, font=font(size), fill=f, anchor=anchor)
    box(10, 10, 280, 200, 20, (255, 255, 255))
    y = 44
    text(title_x, y, "Storage", 17, (25, 25, 28))
    y += title_gap + 9
    text(30, y, "On this computer", 12, quiet)
    y += group_gap
    for i, (word, value) in enumerate((("Pictures", percent), ("Mail", "8 %"))):
        top = y + i * 30
        box(30, top + icon_y, 20, 20, 6, (70, 110, 220))
        text(word_x, top + 14.5, word, 13, (25, 25, 28))
        text(number_right[i], top + 14.5 + base * (1 - i), value, 13, (25, 25, 28), "rs")
    box(18, 170, 264, 32, 12, (30, 30, 32))
    text(150, 190.5, "Free some space", 13, (255, 255, 255), "ms")
    im.resize((300 * S, 220 * S), Image.BOX).save(os.path.join(here, name))


if __name__ == "__main__":
    # Title 3 further in than the line under it, icons 2 low, numbers 5 apart at their right, the first number 1 low,
    # hardly more space over the rows than between them, the quiet line too pale.
    panel("panel-bad.png", 33, 60, 2, (175, 175, 180), (270, 265), 1, 8, 10)
    panel("panel-good.png", 30, 58, 0, (105, 105, 110), (270, 270), 0, 8, 20)
    panel("panel-good-next.png", 30, 58, 0, (105, 105, 110), (270, 270), 0, 8, 20, "39 %")
