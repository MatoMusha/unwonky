#!/usr/bin/env python3
"""Measure the shapes in a screenshot, in points, and draw the guides on an enlarged picture.

  geometry.py ruler   PICTURE [--scale 2] [--box X,Y,W,H] [--zoom 8] -o OUT.png     enlarged, with a ruler in points
  geometry.py measure SPEC.json [-o CLOSEUP.png] [--zoom 8] [--json OUT.json]       the table, and the picture with guides
  geometry.py pair    BEFORE.png AFTER.png -o OUT.png                               two pictures, one over the other
  geometry.py lines   PICTURE [--scale 2] [--box X,Y,W,H] [-o OUT.png]              finds the pieces, counts the left edges, near misses
  geometry.py states  A.png B.png [--scale 2] [--box X,Y,W,H] [--shift X,Y] [-o OUT.png]   what stays, moves or changes from A to B

Needs Python 3.9 and Pillow. All positions in a spec are points from the picture's top left. See SKILL.md for the spec.
"""
import argparse, json, math, os, sys
from collections import deque
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageStat

BLUE, GREEN, RED, YELLOW = (47, 143, 255), (16, 176, 106), (255, 51, 102), (255, 178, 36)
PEN = ImageDraw.Draw  # what measure draws its guides with; report.py puts a pen here that writes them down as vectors


def font(size):
    for p in ("/System/Library/Fonts/SFNS.ttf", "/System/Library/Fonts/Helvetica.ttc",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf"):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


def far(a, b):
    return max(abs(x - y) for x, y in zip(a, b))


def light(c):
    f = [v / 255 / 12.92 if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4 for v in c]
    return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]


def ratio(a, b):
    """Contrast as WCAG counts it: 1 (none) to 21 (black on white)."""
    a, b = light(a), light(b)
    return (max(a, b) + .05) / (min(a, b) + .05)


def hexa(c):
    return "#%02x%02x%02x" % tuple(c)


class Picture:
    def __init__(self, path, scale):
        img = Image.open(path).convert("RGBA")
        ground = Image.new("RGBA", img.size, (128, 128, 132, 255))  # a see-through picture on a neutral grey
        ground.alpha_composite(img)
        self.img, self.scale = ground.convert("RGB"), scale
        self.px, (self.w, self.h) = self.img.load(), self.img.size

    def shape(self, at, tol):
        """The filled shape round a point that lies on its fill (not on a letter)."""
        sx, sy = int(at[0] * self.scale), int(at[1] * self.scale)
        if not (0 <= sx < self.w and 0 <= sy < self.h):
            sys.exit(f"the point {at} is outside the picture ({self.w / self.scale} x {self.h / self.scale} points)")
        fill, seen, todo = self.px[sx, sy], {(sx, sy)}, deque([(sx, sy)])
        while todo:
            x, y = todo.popleft()
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in seen and 0 <= q[0] < self.w and 0 <= q[1] < self.h and far(self.px[q], fill) <= tol:
                    seen.add(q)
                    todo.append(q)
        rows, cols = {}, {}
        for x, y in seen:
            a = rows.setdefault(y, [x, x]); a[0] = min(a[0], x); a[1] = max(a[1], x)
            b = cols.setdefault(x, [y, y]); b[0] = min(b[0], y); b[1] = max(b[1], y)
        x0, x1, y0, y1 = min(cols), max(cols) + 1, min(rows), max(rows) + 1
        touches = x0 == 0 or y0 == 0 or x1 == self.w or y1 == self.h
        # Each side to a part of a pixel: how much of the edge pixel is fill, against the colour two pixels further out.
        def part(edge, out):
            if not (0 <= out[0] < self.w and 0 <= out[1] < self.h):
                return 0
            e, o = self.px[edge], self.px[out]
            k = max(range(3), key=lambda c: abs(fill[c] - o[c]))
            return min(1, max(0, (e[k] - o[k]) / (fill[k] - o[k]))) if fill[k] != o[k] else 0
        my = max(rows, key=lambda y: rows[y][1] - rows[y][0] - abs(y - (y0 + y1) / 2) * 1e-3)
        mx = max(cols, key=lambda x: cols[x][1] - cols[x][0] - abs(x - (x0 + x1) / 2) * 1e-3)
        L = x0 - part((max(0, x0 - 1), my), (x0 - 3, my)); R = x1 + part((min(self.w - 1, x1), my), (x1 + 2, my))
        T = y0 - part((mx, max(0, y0 - 1)), (mx, y0 - 3)); B = y1 + part((mx, min(self.h - 1, y1)), (mx, y1 + 2))
        s = self.scale
        return dict(x=L / s, y=T / s, w=(R - L) / s, h=(B - T) / s, r=self.radius(rows, L, T, R, B) / s, cut=touches, fill=fill)

    @staticmethod
    def radius(rows, L, T, R, B):
        """The corner radius whose quarter circle fits the left edge of the top rows best."""
        most, best = min(R - L, B - T) / 2, (1e9, 0)
        edge = {y: rows[y][0] for y in rows if y < T + most}
        for i in range(0, int(most * 4) + 1):
            r, off = i / 4, 0
            for y, x in edge.items():
                dy = T + r - (y + .5)
                want = L + (r - math.sqrt(max(0, r * r - dy * dy)) if dy > 0 else 0)
                off += (x + .0 - want) ** 2
            best = min(best, (off / max(1, len(edge)), r))
        return best[1]

    def ink(self, box, tol):
        """The letters or the icon inside a box: everything that differs from the box's most common colour."""
        x0, y0, x1, y1 = (int(round(v * self.scale)) for v in (box[0], box[1], box[0] + box[2], box[1] + box[3]))
        cells = [(x, y) for x in range(max(0, x0), min(self.w, x1)) for y in range(max(0, y0), min(self.h, y1))]
        count = {}
        for c in cells:
            count[self.px[c]] = count.get(self.px[c], 0) + 1
        ground = max(count, key=count.get)
        on = [c for c in cells if far(self.px[c], ground) > tol]
        if not on:
            sys.exit(f"no letters or icon found in the box {box}")
        xs, ys, s = [c[0] for c in on], [c[1] for c in on], self.scale
        out = dict(x=min(xs) / s, y=min(ys) / s, w=(max(xs) + 1 - min(xs)) / s, h=(max(ys) + 1 - min(ys)) / s, r=0, cut=False)
        top, base, signs = self.letters(on)
        # The colour itself, not its soft edge: among the strongest pixels, past the few that a sharpened edge adds.
        by = sorted((ratio(self.px[c], ground) for c in on), reverse=True)
        k = by[min(len(by) - 1, max(2, len(by) // 50))]
        ink = min((self.px[c] for c in on), key=lambda c: abs(ratio(c, ground) - k))
        out.update(cap=top / s, base=base / s, ground=ground, ink=ink, contrast=ratio(ink, ground), signs=signs)
        return out

    @staticmethod
    def letters(on):
        """The top of the tall letters and the line the letters stand on, in pixels. Tails (g, p, y) are outvoted."""
        cols = {}
        for x, y in on:
            c = cols.setdefault(x, [y, y]); c[0] = min(c[0], y); c[1] = max(c[1], y)
        signs, last = [], None
        for x in sorted(cols):
            if last is None or x > last + 1:
                signs.append(list(cols[x]))
            else:
                signs[-1] = [min(signs[-1][0], cols[x][0]), max(signs[-1][1], cols[x][1])]
            last = x
        tallest = max(b - a for a, b in signs)
        feet = sorted(b for a, b in signs if b - a >= tallest * .4)  # not commas, dots and dashes
        base = max(feet, key=lambda v: (sum(abs(v - q) <= 1 for q in feet), sum(v == q for q in feet), -v)) + 1
        return min(a for a, b in signs), base, len(signs)


def num(v):
    v = round(v * 4) / 4
    return ("%.2f" % v).rstrip("0").rstrip(".") or "0"


def ruler(a):
    p = Picture(a.picture, a.scale)
    x, y, w, h = [float(v) for v in a.box.split(",")] if a.box else (0, 0, p.w / a.scale, p.h / a.scale)
    z, m = a.zoom, 34
    s = a.scale
    part = p.img.crop((int(x * s), int(y * s), int((x + w) * s), int((y + h) * s))).resize((int(w * z), int(h * z)), Image.NEAREST)
    out = Image.new("RGB", (part.width + m, part.height + m), "white")
    out.paste(part, (m, m))
    d, f, step = ImageDraw.Draw(out), font(13), 10 if z >= 4 else 50
    for k in range(math.ceil(x / step) * step, int(x + w) + 1, step):
        d.line([(m + (k - x) * z, m - 8), (m + (k - x) * z, m)], fill="black"); d.text((m + (k - x) * z, 4), str(k), fill="black", font=f, anchor="ma")
    for k in range(math.ceil(y / step) * step, int(y + h) + 1, step):
        d.line([(m - 8, m + (k - y) * z), (m, m + (k - y) * z)], fill="black"); d.text((m - 10, m + (k - y) * z), str(k), fill="black", font=f, anchor="rm")
    out.save(a.o)
    print(a.o, out.size)


def measure(a):
    spec = json.load(open(a.spec))
    here = os.path.dirname(os.path.abspath(a.spec))
    p = Picture(os.path.join(here, spec["picture"]), spec.get("scale", 2))
    others = {None: p}  # a piece may come from another picture of the same product, to compare the two
    limit, tol = spec.get("limit", 0.25), spec.get("tolerance", 6)
    got, faults, lines = {}, [], []
    for q in spec["shapes"]:
        if q.get("picture") not in others:
            others[q["picture"]] = Picture(os.path.join(here, q["picture"]), q.get("scale", spec.get("scale", 2)))
        pic = others[q.get("picture")]
        got[q["name"]] = pic.shape(q["at"], q.get("tolerance", tol)) if "at" in q else pic.ink(q["ink"], q.get("tolerance", 40))
        if q.get("rim"):  # a thin edge round the fill belongs to the shape
            g, e = got[q["name"]], q["rim"]
            g.update(x=g["x"] - e, y=g["y"] - e, w=g["w"] + 2 * e, h=g["h"] + 2 * e, r=g["r"] + e)
        got[q["name"]].update(elsewhere=bool(q.get("picture")), curves=q.get("curves", True), kind="shape" if "at" in q else "ink", icon=q.get("icon", False), **{"in": q.get("in"), "ends": q.get("ends", "")})
    for name, g in got.items():
        line = f"{name:<14} x {num(g['x'])}  y {num(g['y'])}  w {num(g['w'])}  h {num(g['h'])}" + (f"  r {num(g['r'])}" if g["kind"] == "shape" else "")
        if g["cut"]:
            line += "  (runs to the picture's edge: sizes not to be trusted)"
        o = got.get(g["in"])
        if o:
            l, t, r, b = g["x"] - o["x"], g["y"] - o["y"], o["x"] + o["w"] - g["x"] - g["w"], o["y"] + o["h"] - g["y"] - g["h"]
            g["air"] = dict(left=l, top=t, right=r, bottom=b)
            line += f"  | in {g['in']}: left {num(l)} top {num(t)} right {num(r)} bottom {num(b)}"
            say = lambda text, off: faults.append((abs(off), f"{name} in {g['in']}: {text}"))
            # In a row it should sit in the middle, down. In something tall (a card) only what says so does.
            if abs(t - b) / 2 > limit and g["ends"] != "corner" and (g["ends"] or o["h"] <= 60):
                say(f"sits {num(abs(t - b) / 2)} too {'low' if t > b else 'high'}", (t - b) / 2)
            if g["kind"] == "shape" and g["ends"] in ("left", "right"):  # it nests in that end: the insets match and the curves share a centre
                side = l if g["ends"] == "left" else r
                if abs(side - (t + b) / 2) > limit:
                    say(f"{num(side)} from the {g['ends']} end, {num(t)} and {num(b)} above and below: not the same", side - (t + b) / 2)
                want = max(0, o["r"] - side)
                if abs(side - (t + b) / 2) <= limit and abs(want - g["r"]) > max(limit, .5):
                    say(f"radius {num(g['r'])}, should be {num(want)} (outer {num(o['r'])} minus {num(side)})", want - g["r"])
            if g["kind"] == "shape" and g["ends"] == "corner":  # a wide piece along the edges of a bigger one
                if abs(l - r) > limit:
                    say(f"{num(l)} from the left, {num(r)} from the right", l - r)
                want = min(max(0, o["r"] - min(l, r)), min(g["w"], g["h"]) / 2)  # never rounder than a capsule
                if abs(want - g["r"]) > max(1, .08 * o["r"]):
                    say(f"radius {num(g['r'])}, should be about {num(want)} (outer {num(o['r'])} minus {num(min(l, r))})", want - g["r"])
            if g["ends"] == "both" and abs(l - r) / 2 > limit:
                say(f"{num(abs(l - r) / 2)} off the middle, across", (l - r) / 2)
        for v, what in ((g["w"], "wide"), (g["h"], "high")):
            if g["kind"] == "shape" and not g["cut"] and spec.get("whole", True) and abs(v - round(v)) > limit and what == "high":
                faults.append((abs(v - round(v)), f"{name} is {num(v)} {what}: not a whole point"))
        lines.append(line)
    gaps, shared = [], []
    for q in spec.get("gaps", []):
        m, n = got[q["from"]], got[q["to"]]
        v = n["x"] - m["x"] - m["w"] if q["way"] == "across" else n["y"] - m["y"] - m["h"]
        gaps.append((q, m, n, v))
        lines.append(f"gap {q['from']} to {q['to']}, {q['way']}: {num(v)}" + (f" (should be {q['want']})" if "want" in q else ""))
        if "want" in q and abs(v - q["want"]) > limit:
            faults.append((abs(v - q["want"]), f"gap {q['from']} to {q['to']} is {num(v)}, should be {num(q['want'])}"))
    for q in spec.get("lines", []):  # edges or centres that should be one line
        pick = {"left": lambda g: g["x"], "right": lambda g: g["x"] + g["w"], "middle": lambda g: g["x"] + g["w"] / 2, "centre": lambda g: g["y"] + g["h"] / 2,
                "top": lambda g: g["y"], "bottom": lambda g: g["y"] + g["h"], "end": lambda g: g["x"] + g["h"] / 2,
                "base": lambda g: g.get("base", g["y"] + g["h"]), "seen": seen}[q["on"]]
        v = {k: pick(got[k]) for k in q["names"]}
        off = max(v.values()) - min(v.values())
        least = q.get("limit", max(limit, .5) if q["on"] in ("base", "seen") else limit)  # a letter's edge is only known to a pixel
        shared.append((q["on"], v))
        lines.append(f"line {q['on']}: " + ", ".join(f"{k} {num(x)}" for k, x in v.items()))
        if off > least:
            faults.append((off, f"{q['on']} of {', '.join(v)}: {num(off)} apart, should be one line"))
    arrange(spec, got, lines, faults, limit)
    faults.sort(reverse=True)
    print("\n".join(lines))
    print("\nOff by more than", limit, "points:" if faults else "points: nothing")
    for off, text in faults:
        print(f"  {num(off):>5}  {text}")
    if a.json:
        json.dump(dict(shapes=got, faults=[dict(off=o, text=t) for o, t in faults]), open(a.json, "w"), indent=1)
    if a.o:
        draw(p, spec, got, gaps, shared, faults, a)


def seen(g):
    """The middle the eye takes: capitals and digits without their tails, a shape or an icon by its box."""
    return (g["cap"] + g["base"]) / 2 if "base" in g and not g.get("icon") else g["y"] + g["h"] / 2


def arrange(spec, got, lines, faults, limit):
    """Groups, contrast, sameness and click areas: only what the spec names."""
    def span(names, way):
        if way == "across":
            return min(got[n]["x"] for n in names), max(got[n]["x"] + got[n]["w"] for n in names)
        return min(got[n].get("cap", got[n]["y"]) for n in names), max(got[n].get("base", got[n]["y"] + got[n]["h"]) for n in names)
    for q in spec.get("groups", []):  # [[a, b], [c, d]]: the space round a group against the space inside it
        way, need = q.get("way", "down"), q.get("times", 1.5)
        inner = []
        for g in q["of"]:
            g = sorted(g, key=lambda n: span([n], way)[0])
            inner.append([span([b], way)[0] - span([a], way)[1] for a, b in zip(g, g[1:])])
        for i, (m, n) in enumerate(zip(q["of"], q["of"][1:])):
            around, most = span(n, way)[0] - span(m, way)[1], max(inner[i] + inner[i + 1] + [0])
            t = f"{', '.join(m)} / {', '.join(n)}"
            lines.append(f"groups {t}: inside at most {num(most)}, between {num(around)}" + (f", {around / most:.1f} times" if most > 0 else ""))
            if most > 0 and around < most * need - limit:
                faults.append((most * need - around, f"groups {t}: {num(around)} between them, {num(most)} inside: should be at least {num(most * need)}"))
    tones = []
    for q in spec.get("contrast", []):
        g = got[q["name"]]
        if "ink" not in g:  # a filled shape: against the picture just outside it, or against "on"
            if "on" not in q: sys.exit(f"contrast of the shape {q['name']} needs \"on\": the name of what it lies on")
        grounds = [got[n]["fill"] for n in ([q["on"]] if isinstance(q.get("on"), str) else q.get("on", []))] or [g["ground"]]
        colour, need = g.get("ink", g.get("fill")), q.get("want", 4.5)
        v = min(ratio(colour, c) for c in grounds)
        lines.append(f"contrast {q['name']}: {v:.1f} to 1 ({hexa(colour)} on {', '.join(hexa(c) for c in grounds)})")
        if need >= 4.5 and not any(far(colour, c) <= 24 for c in tones): tones.append(colour)
        if v < need * .97:  # thin letters read a little low
            faults.append((need - v, f"contrast of {q['name']} is {v:.1f} to 1, should be {need}"))
    if len(tones) > 1:
        lines.append(f"text tones named: {len(tones)} ({', '.join(hexa(c) for c in tones)})")
    for q in spec.get("same", []):  # one component, the same in every place
        for what in q.get("of", ["h", "r"]):
            pick = (lambda g: max(g["w"], g["h"])) if what == "size" else (lambda g: g["air"][what]) if what in ("left", "top", "right", "bottom") else (lambda g: g[what])
            v = {n: pick(got[n]) for n in q["names"]}
            off = max(v.values()) - min(v.values())
            lines.append(f"same {what}: " + ", ".join(f"{k} {num(x)}" for k, x in v.items()))
            if off > q.get("limit", max(limit, .5) if what == "r" else limit):
                faults.append((off, f"{what} differs by {num(off)}: " + ", ".join(f"{k} {num(x)}" for k, x in v.items())))
    q = spec.get("click")
    if q:  # click areas can't be seen: give them as [x, y, w, h], from the accessibility tree or the code
        areas, least = list(q["areas"].items()), q.get("least", 28)
        for i, (n, r) in enumerate(areas):
            if min(r[2], r[3]) < least:
                faults.append((least - min(r[2], r[3]), f"click area of {n} is {num(r[2])} by {num(r[3])}, should be at least {num(least)} both ways"))
            for m, k in areas[i + 1:]:
                w, h = min(r[0] + r[2], k[0] + k[2]) - max(r[0], k[0]), min(r[1] + r[3], k[1] + k[3]) - max(r[1], k[1])
                if w > limit and h > limit:
                    faults.append((min(w, h), f"click areas of {n} and {m} overlap by {num(w)} by {num(h)}"))


def pieces(p, box, tol):
    """Every filled shape, icon and line of words in a box, found by their edges. For looking, not for exact numbers."""
    s = p.scale
    x0, y0 = int(box[0] * s), int(box[1] * s)
    im = p.img.crop((x0, y0, min(p.w, int((box[0] + box[2]) * s)), min(p.h, int((box[1] + box[3]) * s))))
    W, H = im.size
    d = ImageChops.difference(im.filter(ImageFilter.MaxFilter(3)), im.filter(ImageFilter.MinFilter(3))).split()
    m = ImageChops.lighter(ImageChops.lighter(d[0], d[1]), d[2]).point(lambda v: 255 if v > tol else 0).tobytes()
    up, prev, parts = [], [], {}
    def root(i):
        while up[i] != i:
            up[i] = up[up[i]]; i = up[i]
        return i
    for y in range(H):  # runs of edge pixels, joined to the runs of the row above
        row, now, x = m[y * W:(y + 1) * W], [], 0
        while True:
            a = row.find(b"\xff", x)
            if a < 0: break
            b = row.find(b"\x00", a); b = W if b < 0 else b
            i = len(up); up.append(i); parts[i] = [a, y, b, y + 1, b - a]
            for c, e, j in prev:
                if c <= b and e >= a: up[root(j)] = root(i)
            now.append((a, b, i)); x = b
        prev = now
    whole = {}
    for i, q in parts.items():
        w = whole.setdefault(root(i), list(q[:4]) + [0])
        w[0] = min(w[0], q[0]); w[1] = min(w[1], q[1]); w[2] = max(w[2], q[2]); w[3] = max(w[3], q[3]); w[4] += q[4]
    px, shapes, signs = im.load(), [], []
    for a, b, c, e, n in whole.values():
        a, b, c, e = a + 1, b + 1, c - 1, e - 1  # the edge filter is one pixel wider than what it finds
        w, h = c - a, e - b
        if w < 1 or h < 1 or (w <= s and h > 12 * s) or (h <= s and w > 12 * s): continue  # specks and thin rules
        at = lambda x, y: px[min(W - 1, max(0, x)), min(H - 1, max(0, y))]
        out, k = at(a + w // 2, b - 3), min(3, h // 2)
        sides = [at(a + w // 2, b + k), at(a + w // 2, e - 1 - k), at(a + k, b + h // 2), at(c - 1 - k, b + h // 2)]
        filled = sum(far(v, out) > tol / 2 for v in sides) >= 3 and (h > 40 * s or far(at(a + w // 2, b + h // 2), out) > tol / 2)  # not a big O
        if min(w, h) >= 12 * s and n < w * h * .5 and (filled or w > 60 * s and h > 20 * s and n < w * h * .2 or h > 40 * s):
            shapes.append([a, b, c, e])
        elif h <= 40 * s: signs.append([a, b, c, e, 1])
    signs.sort()
    joined = True
    while joined:  # signs to words, words to a line of words: neighbours on one line, no further apart than a wide space
        joined, out = False, []
        for q in signs:
            for o in out:
                tall = max(q[3] - q[1], o[3] - o[1], 5 * s)
                same = min(q[3], o[3]) - max(q[1], o[1]) >= min(q[3] - q[1], o[3] - o[1]) * .5 or q[3] - q[1] < tall * .4 and o[1] - s <= q[1] <= o[3] + s
                if same and max(q[0], o[0]) - min(q[2], o[2]) <= .5 * tall and max(q[3], o[3]) - min(q[1], o[1]) <= 1.5 * tall:
                    o[0], o[1], o[2], o[3] = min(o[0], q[0]), min(o[1], q[1]), max(o[2], q[2]), max(o[3], q[3]); o[4] += q[4]; joined = True
                    break
            else: out.append(q)
        signs = out
    put = lambda q, kind: dict(kind=kind, x=(q[0] + x0) / s, y=(q[1] + y0) / s, w=(q[2] - q[0]) / s, h=(q[3] - q[1]) / s, signs=(q + [0])[4])
    out = [put(q, "shape") for q in shapes] + [put(q, "words") for q in signs if (q[2] - q[0]) >= 3 * s or q[3] - q[1] >= 4 * s]
    for g in out:  # what each lies in: the smallest shape round it
        r = [o for o in out if o is not g and o["kind"] == "shape" and o["x"] <= g["x"] and o["y"] <= g["y"] and o["x"] + o["w"] >= g["x"] + g["w"] and o["y"] + o["h"] >= g["y"] + g["h"] and o["w"] * o["h"] > g["w"] * g["h"]]
        g["in"] = min(r, key=lambda o: o["w"] * o["h"]) if r else None
        if g["kind"] == "words":
            try:
                k = p.ink([g["x"] - .5, g["y"] - .5, g["w"] + 1, g["h"] + 1], 40)
            except SystemExit: k = None  # too pale for the letters' own lines
            if (not k or k["signs"] < 3 or g["w"] <= 1.6 * g["h"]) and (g["signs"] == 1 and g["w"] <= 32 or 6 <= g["w"] <= 1.2 * g["h"] or g["h"] > 18 and g["w"] < 40) or g["h"] < 4: g["kind"] = "icon"
            elif k: g.update(cap=k["cap"], base=k["base"])
    out.sort(key=lambda g: (round(g["y"] / 4), g["x"]))
    for i, g in enumerate(out, 1): g["n"] = i
    return out


def lines(a):
    p = Picture(a.picture, a.scale)
    box = [float(v) for v in a.box.split(",")] if a.box else [0, 0, p.w / a.scale, p.h / a.scale]
    found = pieces(p, box, a.tolerance)
    say = lambda g: f"{g['kind']} {g['n']}"
    print(f"{len(found)} pieces")
    for g in found:
        print(f"  {say(g):<9} x {num(g['x'])}  y {num(g['y'])}  w {num(g['w'])}  h {num(g['h'])}" + (f"  base {num(g['base'])}" if "base" in g else "") + (f"  in shape {g['in']['n']}" if g["in"] else ""))
    def row(g): return [o for o in found if o is not g and o["in"] is g["in"] and min(o["y"] + o["h"], g["y"] + g["h"]) - max(o["y"], g["y"]) > .5 * min(o["h"], g["h"])]
    # A left edge is a line for the eye when a piece begins its row, or follows only an icon. What is centred begins nowhere.
    starts, ends = [], []
    for g in found:
        before = [o for o in row(g) if o["x"] < g["x"]]
        o = g["in"]
        out = g["in"] or dict(x=box[0], w=box[2])
        if [k for k in before if k["h"] <= 60] and g["kind"] != "icon" and g["x"] + g["w"] > out["x"] + out["w"] * .7 and not [k for k in row(g) if k["x"] > g["x"]] and all(g["x"] - k["x"] - k["w"] >= 16 for k in before): ends.append(g)
        centred = o and abs((g["x"] - o["x"]) - (o["x"] + o["w"] - g["x"] - g["w"])) <= 3 and (g["kind"] != "shape" or g["w"] < o["w"] / 2)
        if not centred and (not before or len(before) == 1 and before[0]["w"] <= 32): starts.append(g)
    def columns(those, where, air):
        out = []
        for g in sorted(those, key=where):
            if out and where(g) - where(out[-1][0]) <= air(g): out[-1].append(g)
            else: out.append([g])
        return [(sorted(where(g) for g in e)[len(e) // 2], e) for e in out]
    # Icons float in a slot, so their column is their middle; words and shapes line up by their left edge, and a
    # letter brings its own air: H begins about 1 later than T.
    edges = columns([g for g in starts if g["kind"] != "icon"], lambda g: g["x"], lambda g: 1.25 if g["kind"] == "words" else .75)
    icons = columns([g for g in starts if g["kind"] == "icon"], lambda g: g["x"] + g["w"] / 2, lambda g: 1.5)
    print(f"\nLeft edges of words and shapes: {len(edges)}")
    for v, e in edges: print(f"  {num(v):>6}  {', '.join(say(g) for g in e)}")
    print(f"Columns of icons, by their middle: {len(icons)}")
    for v, e in icons: print(f"  {num(v):>6}  {', '.join(say(g) for g in e)}")
    finish = columns(ends, lambda g: g["x"] + g["w"], lambda g: .75)  # what stands apart at a row's end: numbers, badges, buttons
    if finish: print(f"Right edges of what ends a row: {len(finish)}")
    for v, e in finish: print(f"  {num(v):>6}  {', '.join(say(g) for g in e)}")
    beside = lambda m, n: m is n or m and n and abs(m["x"] - n["x"]) <= .75  # in one thing, or in two that start on one line
    look, near = [], set()
    for what, rows in (("left edges", edges), ("middles of icons", icons), ("right edges", finish)):
        for (v, e), (u, f) in zip(rows, rows[1:]):
            if 1 <= u - v <= 7 and any(beside(g["in"], h["in"]) for g in e for h in f):
                look.append((u - v, f"{what} {num(u - v)} apart: {', '.join(say(g) for g in e)} at {num(v)}; {', '.join(say(g) for g in f)} at {num(u)}"))
                near |= {v, u}
    done = set()
    for g in found:  # neighbours in one row: words by the line they stand on, the rest by the middle that is seen
        for o in row(g):
            if (o["n"], g["n"]) in done or g["h"] > 60 or o["h"] > 60: continue
            done.add((g["n"], o["n"]))
            words = "base" in g and "base" in o
            if words and any(abs(k["x"] - m["x"]) < 4 and k["y"] != m["y"] for m, q in ((g, o), (o, g)) for k in row(q)): continue  # one word beside two lines
            if not words and max(g["x"], o["x"]) - min(g["x"] + g["w"], o["x"] + o["w"]) > 40: continue
            if words: d, what = abs(g["base"] - o["base"]), "stand on lines"
            else:
                d, what = abs(seen(g) - seen(o)), "middles are"
                big, small = (g, o) if g["h"] >= o["h"] else (o, g)
                stack = [k for k in row(big) if abs(k["x"] - small["x"]) < 4]  # two lines beside one icon: their common middle
                if len(stack) > 1: d = min(d, abs(seen(big) - (min(k.get("cap", k["y"]) for k in stack) + max(k.get("base", k["y"] + k["h"]) for k in stack)) / 2), 0 if small is not stack[0] else 1e9)
            if 1 <= d <= 6: look.append((d, f"{say(g)} and {say(o)}, side by side: {what} {num(d)} apart"))
    look.sort(key=lambda q: -q[0])
    print("\nNear misses, to look at and then measure:" if look else "\nNear misses: none")
    for d, t in look: print(f"  {num(d):>5}  {t}")
    if a.json: json.dump(dict(left=[dict(at=v, pieces=[g["n"] for g in e]) for v, e in edges], right=[dict(at=v, pieces=[g["n"] for g in e]) for v, e in finish], icons=[dict(at=v, pieces=[g["n"] for g in e]) for v, e in icons], look=[dict(off=d, text=t) for d, t in look],
                              pieces=[{k: (v["n"] if k == "in" and v else v) for k, v in g.items()} for g in found]), open(a.json, "w"), indent=1)
    if a.o:
        z, X, Y = a.zoom, (lambda v: (v - box[0]) * a.zoom), (lambda v: (v - box[1]) * a.zoom)
        im = p.img.crop(tuple(int(v * a.scale) for v in (box[0], box[1], box[0] + box[2], box[1] + box[3]))).resize((int(box[2] * z), int(box[3] * z)), Image.LANCZOS)
        d, f = ImageDraw.Draw(im), font(max(12, int(z * 3)))
        for g in found:
            d.rectangle([X(g["x"]), Y(g["y"]), X(g["x"] + g["w"]), Y(g["y"] + g["h"])], outline=BLUE if g["kind"] == "shape" else YELLOW, width=1)
            d.text((X(g["x"] + g["w"]), Y(g["y"])), str(g["n"]), font=f, fill=YELLOW, anchor="rb", stroke_width=2, stroke_fill=(30, 30, 32))
        for v, e in edges + icons + finish:
            d.line([(X(v), 0), (X(v), im.height)], fill=RED if v in near else GREEN, width=2)
        im.save(a.o); print("\n" + a.o, im.size)


def states(a):
    """For each piece of A: is it in B at the same place, somewhere near, or not at all?"""
    p, q = Picture(a.before, a.scale), Picture(a.after, a.scale)
    s, (sx, sy) = a.scale, [float(v) for v in a.shift.split(",")]
    box = [float(v) for v in a.box.split(",")] if a.box else [0, 0, p.w / s, p.h / s]
    reach, moved, same, gone = int(a.reach * s), [], [], []
    def off(piece, dx, dy):  # how different B is there, against how different the piece is from its own ground
        x, y = int(round((piece["x"] + sx) * s)) + dx, int(round((piece["y"] + sy) * s)) + dy
        if x < 1 or y < 1 or x + tile.width > q.w or y + tile.height > q.h: return 1e9
        return sum(ImageStat.Stat(ImageChops.difference(tile, q.img.crop((x - 1, y - 1, x - 1 + tile.width, y - 1 + tile.height)))).mean)
    for g in pieces(p, box, a.tolerance):
        x, y = int(round(g["x"] * s)), int(round(g["y"] * s))
        w, h = int(round(g["w"] * s)), int(round(g["h"] * s))
        if g["kind"] == "shape" and (g["w"] > 120 or g["h"] > 80): continue  # a surface: its pieces speak for it
        if x < 1 or y < 1 or x + w + 1 > p.w or y + h + 1 > p.h: continue
        w = min(w, int(160 * s))  # the start of a long line is enough to know it by
        tile = p.img.crop((x - 1, y - 1, x + w + 1, y + h + 1))
        flat = Image.new("RGB", tile.size, tile.getpixel((0, 0)))
        body = sum(ImageStat.Stat(ImageChops.difference(tile, flat)).mean) or 1
        here = off(g, 0, 0)
        if here <= body * .06: same.append(g); continue
        try_ = lambda xs, ys: min((off(g, dx, dy), abs(dx) + abs(dy), dx, dy) for dx in xs for dy in ys)
        _, _, u, v = min(try_(range(-reach, reach + 1), (0,)), try_((0,), range(-reach, reach + 1)), try_(range(-reach, reach + 1, 2), range(-reach, reach + 1, 2)))
        best = try_(range(u - 1, u + 2), range(v - 1, v + 2))
        if best[0] <= body * .12 and best[0] < here * .5 and best[1]: moved.append((max(abs(best[2]), abs(best[3])) / s, g, best[2] / s, best[3] / s))
        else: gone.append(g)
    where = lambda g: f"{g['kind']} {g['n']} at {num(g['x'])}, {num(g['y'])} ({num(g['w'])} by {num(g['h'])})"
    moved.sort(key=lambda m: -m[0])
    print(f"{len(same)} stay, {len(moved)} move, {len(gone)} change or go")
    for d, g, dx, dy in moved: print(f"  moves {num(abs(dx))} {'right' if dx > 0 else 'left'}, {num(abs(dy))} {'down' if dy > 0 else 'up'}: {where(g)}")
    for g in gone[:15]: print(f"  changes or goes: {where(g)}")
    if len(gone) > 15: print(f"  and {len(gone) - 15} more: --box the part that should stay")
    if a.json: json.dump(dict(same=[where(g) for g in same], moved=[dict(right=dx, down=dy, piece=where(g)) for _, g, dx, dy in moved], gone=[where(g) for g in gone]), open(a.json, "w"), indent=1)
    if a.o:
        z = a.zoom
        cut = lambda pic, ox, oy: pic.img.crop(tuple(int(v * s) for v in (box[0] + ox, box[1] + oy, box[0] + box[2] + ox, box[1] + box[3] + oy))).resize((int(box[2] * z), int(box[3] * z)), Image.LANCZOS)
        one, two = cut(p, 0, 0), cut(q, sx, sy)
        d, e, f = ImageDraw.Draw(one), ImageDraw.Draw(two), font(max(12, int(z * 3)))
        rect = lambda g, dx=0, dy=0: [(g["x"] + dx - box[0]) * z - 2, (g["y"] + dy - box[1]) * z - 2, (g["x"] + g["w"] + dx - box[0]) * z + 2, (g["y"] + g["h"] + dy - box[1]) * z + 2]
        for g in same: d.rectangle(rect(g), outline=GREEN, width=2); e.rectangle(rect(g), outline=GREEN, width=2)
        for g in gone: d.rectangle(rect(g), outline=BLUE, width=2)
        for _, g, dx, dy in moved:
            d.rectangle(rect(g), outline=RED, width=2); e.rectangle(rect(g, dx, dy), outline=RED, width=2)
            r = rect(g, dx, dy); e.text((r[2], r[1]), f"{num(dx)}, {num(dy)}", font=f, fill=YELLOW, anchor="rb", stroke_width=2, stroke_fill=(30, 30, 32))
        out = Image.new("RGB", (one.width, one.height * 2 + 12), "white"); out.paste(one, (0, 0)); out.paste(two, (0, one.height + 12)); out.save(a.o); print("\n" + a.o, out.size)


def draw(p, spec, got, gaps, shared, faults, a):
    z, s = a.zoom, p.scale
    x0, y0, w, h = spec.get("box") or (0, 0, p.w / s, p.h / s)
    im = p.img.crop((int(x0 * s), int(y0 * s), int((x0 + w) * s), int((y0 + h) * s))).resize((int(w * z), int(h * z)), Image.LANCZOS)
    d, f = PEN(im), font(max(14, int(z * 2.9)))
    X, Y = (lambda v: (v - x0) * z), (lambda v: (v - y0) * z)
    bad = " ".join(t for _, t in faults)
    def text(x, y, t, anchor="mm"):
        d.text((x, y), t, font=f, fill=YELLOW, anchor=anchor, stroke_width=3, stroke_fill=(30, 30, 32))
    def across(a0, a1, y, t, under=True):
        if abs(a1 - a0) < .1: return
        d.line([(X(a0), Y(y)), (X(a1), Y(y))], fill=YELLOW, width=3)
        for v in (a0, a1): d.line([(X(v), Y(y) - 5), (X(v), Y(y) + 5)], fill=YELLOW, width=3)
        text((X(a0) + X(a1)) / 2, Y(y) + (z * 2.4 if under else -z * 2.4), t)
    def down(a0, a1, x, t):
        if abs(a1 - a0) < .1: return
        d.line([(X(x), Y(a0)), (X(x), Y(a1))], fill=YELLOW, width=3)
        for v in (a0, a1): d.line([(X(x) - 5, Y(v)), (X(x) + 5, Y(v))], fill=YELLOW, width=3)
        text(X(x) + 8, (Y(a0) + Y(a1)) / 2, t, "lm")
    got = {n: g for n, g in got.items() if not g["elsewhere"]}
    for name, g in got.items():
        if g["kind"] != "shape" or not g["curves"]: continue
        colour = BLUE if not g["in"] else RED if f"{name} in" in bad else GREEN
        r = g["r"]
        for cx, cy in {(g["x"] + r, g["y"] + r), (g["x"] + g["w"] - r, g["y"] + r), (g["x"] + r, g["y"] + g["h"] - r), (g["x"] + g["w"] - r, g["y"] + g["h"] - r)}:
            if r < 1: continue
            d.ellipse([X(cx - r), Y(cy - r), X(cx + r), Y(cy + r)], outline=colour, width=2)
            d.line([(X(cx) - 7, Y(cy)), (X(cx) + 7, Y(cy))], fill=colour, width=2); d.line([(X(cx), Y(cy) - 7), (X(cx), Y(cy) + 7)], fill=colour, width=2)
    for name, g in got.items():
        o = got.get(g["in"])
        if not o: continue
        q, y = g["air"], min(o["y"] + o["h"] + 1.6, y0 + h - 5)
        if o["h"] > 60: y = g["y"] + g["h"] / 2
        # To the nearest neighbour in the same shape, or to the shape's own edge.
        others = [n for m, n in got.items() if m != name and n["in"] == g["in"] and n["y"] < g["y"] + g["h"] and n["y"] + n["h"] > g["y"]]
        right = [n["x"] for n in others if n["x"] >= g["x"] + g["w"]]
        if not [n for n in others if n["x"] + n["w"] <= g["x"]] and q["left"] < 60: across(o["x"], g["x"], y, num(q["left"]))
        end = min(right) if right else o["x"] + o["w"]
        if end - g["x"] - g["w"] < 60: across(g["x"] + g["w"], end, y, num(end - g["x"] - g["w"]))
        if g["kind"] == "shape":
            x = g["x"] + g["w"] * .72
            if q["top"] < 60: down(o["y"], g["y"], x, num(q["top"]))
            if q["bottom"] < 60: down(g["y"] + g["h"], o["y"] + o["h"], x, num(q["bottom"]))
    for q, m, n, v in gaps:
        if q["way"] == "across": across(m["x"] + m["w"], n["x"], (max(m["y"], n["y"]) + min(m["y"] + m["h"], n["y"] + n["h"])) / 2, num(v), False)
        else: down(m["y"] + m["h"], n["y"], min(max((max(m["x"], n["x"]) + min(m["x"] + m["w"], n["x"] + n["w"])) / 2, x0 + w * .1), x0 + w * .9), num(v))
    for on, v in shared:  # each edge that should be one line, through the whole picture, and how far apart they are
        lo, hi = min(v.values()), max(v.values())
        for c in {lo, hi}:
            d.line([(0, Y(c)), (im.width, Y(c))] if on in ("top", "bottom", "centre", "base", "seen") else [(X(c), 0), (X(c), im.height)], fill=GREEN if hi - lo <= spec.get("limit", 0.25) else RED, width=2)
        if hi - lo > spec.get("limit", 0.25):
            if on in ("top", "bottom", "centre", "base", "seen"): down(lo, hi, x0 + w / 2, num(hi - lo))
            else: across(lo, hi, y0 + h / 2, num(hi - lo))
    im.save(a.o)
    print("\n" + a.o, im.size)


def pair(a):
    ims = [Image.open(x).convert("RGB") for x in (a.before, a.after)]
    f, m = font(26), 44
    out = Image.new("RGB", (max(i.width for i in ims), sum(i.height + m for i in ims)), "white")
    y = 0
    for i, t in zip(ims, ("Today", "New")):
        ImageDraw.Draw(out).text((8, y + 8), t, font=f, fill="black"); out.paste(i, (0, y + m)); y += i.height + m
    out.save(a.o)
    print(a.o, out.size)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    r = s.add_parser("ruler"); r.add_argument("picture"); r.add_argument("--scale", type=float, default=2); r.add_argument("--box"); r.add_argument("--zoom", type=float, default=8); r.add_argument("-o", required=True); r.set_defaults(go=ruler)
    m = s.add_parser("measure"); m.add_argument("spec"); m.add_argument("-o"); m.add_argument("--zoom", type=float, default=8); m.add_argument("--json"); m.set_defaults(go=measure)
    c = s.add_parser("pair"); c.add_argument("before"); c.add_argument("after"); c.add_argument("-o", required=True); c.set_defaults(go=pair)
    n = s.add_parser("lines"); n.add_argument("picture"); n.add_argument("--scale", type=float, default=2); n.add_argument("--box"); n.add_argument("--zoom", type=float, default=4); n.add_argument("--tolerance", type=float, default=8); n.add_argument("--json"); n.add_argument("-o"); n.set_defaults(go=lines)
    t = s.add_parser("states"); t.add_argument("before"); t.add_argument("after"); t.add_argument("--scale", type=float, default=2); t.add_argument("--box"); t.add_argument("--shift", default="0,0"); t.add_argument("--reach", type=float, default=8); t.add_argument("--zoom", type=float, default=4); t.add_argument("--tolerance", type=float, default=8); t.add_argument("--json"); t.add_argument("-o"); t.set_defaults(go=states)
    a = p.parse_args(); a.go(a)


if __name__ == "__main__":
    main()
