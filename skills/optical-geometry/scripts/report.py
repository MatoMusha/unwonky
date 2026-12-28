#!/usr/bin/env python3
"""One HTML page that compares today with new: drag between the two, guides on or off, and what was off before and after.

  report.py BEFORE.json AFTER.json [BEFORE2.json AFTER2.json ...] [--title "Save button" ...] [--zoom 8] -o report.html

The specs are the ones geometry.py measures. The page is one file with its pictures inside: open it, or send it.
"""
import argparse, base64, concurrent.futures, contextlib, html, io, json, os, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geometry
from PIL import Image

CSS = """*{box-sizing:border-box;margin:0;padding:0}
:root{color-scheme:light dark;--ground:#fff;--text:#111113;--quiet:#66666c;--off:#c8004b;--right:#007a43;--fill:#f0f0f2;--on:#dcdce0}
@media(prefers-color-scheme:dark){:root{--ground:#161618;--text:#f4f4f6;--quiet:#a2a2a8;--off:#ff6f9b;--right:#2fdc8c;--fill:#242428;--on:#3a3a40}}
body{background:var(--ground);color:var(--text);font:400 17px/26px -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
main{max-width:1120px;margin:0 auto;padding:56px 32px 96px}
h1,h2,h3{font:inherit}.quiet{color:var(--quiet)}.off{color:var(--off)}.right{color:var(--right)}
section{margin-top:72px}.bar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px 24px;margin-bottom:16px}
.pick{display:flex;gap:6px}button{font:inherit;color:var(--quiet);background:var(--fill);border:0;border-radius:18px;height:36px;padding:0 16px;cursor:pointer}
button[aria-pressed=true]{color:var(--text);background:var(--on)}
:focus-visible{outline:2px solid #19a0eb;outline-offset:2px}
.stage{position:relative;overflow:hidden;border-radius:16px;--at:50%}
.pic{position:absolute;left:0;top:0}.pic img,.pic svg{display:block;position:absolute;inset:0;width:100%;height:100%}.guides{position:absolute;inset:0;transition:opacity .2s}
.pic svg *{fill:none;stroke-width:1.5px;vector-effect:non-scaling-stroke;stroke-linecap:round}
.curve{stroke:#2f8fff}.good{stroke:#10b06a}.bad{stroke:#ff3366}.gap{stroke:#f59a00}
.pic b{position:absolute;font:400 13px/20px -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#241600;background:#ffb224;border-radius:10px;min-width:20px;padding:0 6px;text-align:center}.pic .under{transform:translate(-50%,9px)}.pic .over{transform:translate(-50%,calc(-100% - 9px))}.pic .beside{transform:translate(calc(9px + var(--n)*28px),-50%)}
.new{position:absolute;inset:0;background:inherit;clip-path:inset(0 0 0 var(--at))}
.line{position:absolute;top:0;bottom:0;left:var(--at);width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px rgb(0 0 0/.25);pointer-events:none}
.line:after{content:"";position:absolute;left:-17px;top:calc(50% - 18px);width:36px;height:36px;border-radius:50%;background:#fff;box-shadow:0 1px 6px rgb(0 0 0/.35)}
.line:before{content:"";position:absolute;z-index:1;left:-7px;top:calc(50% - 5px);width:16px;height:10px;background:#111;clip-path:polygon(0 50%,37% 0,37% 100%,0 50%,100% 50%,63% 0,63% 100%,100% 50%)}
.stage input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;touch-action:pan-y}
.stage:has(input:focus-visible){outline:2px solid #19a0eb;outline-offset:2px}
.beside .stage{display:grid;grid-template-columns:1fr 1fr;gap:12px;aspect-ratio:auto!important;background:none!important}
.beside .pic{position:relative;width:100%!important;border-radius:16px;overflow:hidden}.beside .new{position:static;clip-path:none}.beside .line,.beside input{display:none}
.plain .guides{opacity:0}@media(prefers-reduced-motion:reduce){.guides{transition:none}}
.names{display:flex;justify-content:space-between;margin-top:8px}.beside .names{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.lists{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:24px}.lists li{list-style:none;display:grid;grid-template-columns:56px 1fr}
@media(max-width:700px){.pic b{font-size:11px;line-height:16px;min-width:16px;padding:0 4px;border-radius:8px}main{padding:32px 16px 64px}.lists{grid-template-columns:1fr;gap:24px}}"""

JS = """document.querySelectorAll('section').forEach(s=>{const g=s.querySelector('.stage'),r=g.querySelector('input');
r.addEventListener('input',()=>g.style.setProperty('--at',r.value+'%'));
s.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const on=b.dataset.set;
if(on==='guides'){const v=s.classList.toggle('guided');s.classList.toggle('plain',!v);b.setAttribute('aria-pressed',v);return}
s.classList.toggle('beside',on==='beside');s.querySelectorAll('[data-set=drag],[data-set=beside]').forEach(q=>q.setAttribute('aria-pressed',q===b))}))})"""


KIND = {geometry.BLUE: "curve", geometry.GREEN: "good", geometry.RED: "bad", geometry.YELLOW: "gap"}


class Pen:
    """Takes the guides as geometry.py draws them, and keeps them as vectors, so they are sharp at every size."""
    def __init__(self, im):
        self.w, self.h, self.marks, self.tags, self.lines, self.at = im.width, im.height, [], [], [], []
        Pen.last = self

    def ellipse(self, q, outline, width):
        self.marks.append(f'<ellipse class="{KIND[outline]}" cx="{(q[0] + q[2]) / 2:.2f}" cy="{(q[1] + q[3]) / 2:.2f}" rx="{(q[2] - q[0]) / 2:.2f}" ry="{(q[3] - q[1]) / 2:.2f}"/>')

    def line(self, q, fill, width):
        self.lines.append(q)
        self.marks.append(f'<path class="{KIND[fill]}" d="M{q[0][0]:.2f} {q[0][1]:.2f}L{q[1][0]:.2f} {q[1][1]:.2f}"/>')

    def text(self, at, t, anchor="mm", **_):
        # A distance is a line and its two ends, then its number: the number stands a fixed step off the line, at every size.
        (x0, y0), (x1, y1) = self.lines[-3]
        x, y = (x0, (y0 + y1) / 2) if anchor == "lm" else ((x0 + x1) / 2, y0)
        side = "beside" if anchor == "lm" else "under" if at[1] > y0 else "over"
        near = sum(abs(x - u) < 48 and abs(y - v) < 48 for u, v in self.at)  # two at one place stand next to each other
        self.at.append((x, y))
        self.tags.append(f'<b class="{side}" style="left:{x / self.w * 100:.3f}%;top:{y / self.h * 100:.3f}%;--n:{near}">{html.escape(t)}</b>')


def look(spec, zoom):
    """The picture as it was taken, the guides as vectors, and what is off."""
    geometry.PEN = Pen
    with tempfile.TemporaryDirectory() as tmp:
        numbers = os.path.join(tmp, "n.json")
        with contextlib.redirect_stdout(io.StringIO()):
            geometry.measure(argparse.Namespace(spec=spec, o=os.path.join(tmp, "g.png"), zoom=zoom, json=numbers))
        with open(numbers) as f: faults = json.load(f)["faults"]
    with open(spec) as f: q = json.load(f)
    p = geometry.Picture(os.path.join(os.path.dirname(os.path.abspath(spec)), q["picture"]), q.get("scale", 2))
    s = p.scale
    x, y, w, h = q.get("box") or (0, 0, p.w / s, p.h / s)
    if s < 4: print(f"{q['picture']}: {geometry.num(s)} pixels a point, so it will look soft enlarged. 8 is sharp.", file=sys.stderr)
    return Pen.last, p.img.crop((int(x * s), int(y * s), int((x + w) * s), int((y + h) * s))), faults


def data(im):
    b = io.BytesIO()
    im.save(b, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()


def section(title, one, two):
    W, H = max(one[0].w, two[0].w), max(one[0].h, two[0].h)
    pics = lambda q, name: f'<div class="pic" style="width:{q[0].w / W * 100:.3f}%;aspect-ratio:{q[0].w}/{q[0].h}"><img src="{data(q[1])}" alt="{name}"><div class="guides" aria-hidden="true"><svg viewBox="0 0 {q[0].w} {q[0].h}">{"".join(q[0].marks)}</svg>{"".join(q[0].tags)}</div></div>'
    def faults(q):
        if not q[2]: return '<p class="right">Nothing is off.</p>'
        return "<ul>" + "".join(f'<li><span class="off">{geometry.num(f["off"])}</span><span>{html.escape(f["text"])}</span></li>' for f in q[2]) + "</ul>"
    worst = lambda q: geometry.num(max((f["off"] for f in q[2]), default=0))
    ground = "#%02x%02x%02x" % two[1].getpixel((0, 0))[:3]
    a, b = worst(one), worst(two)
    return f"""<section class="guided"><div class="bar"><h2>{html.escape(title)} <span class="quiet">off by</span> <span class="{'off' if one[2] else 'right'}">{a}</span> <span class="quiet">today,</span> <span class="{'off' if two[2] else 'right'}">{b}</span> <span class="quiet">now</span></h2>
<div class="pick"><button data-set="drag" aria-pressed="true">Drag</button><button data-set="beside" aria-pressed="false">Side by side</button><button data-set="guides" aria-pressed="true">Guides</button></div></div>
<div class="stage" style="aspect-ratio:{W}/{H};background:{ground}"><div>{pics(one, "Today")}</div><div class="new">{pics(two, "New")}</div><div class="line"></div><input type="range" min="0" max="100" step="0.1" value="50" aria-label="Today to new, {html.escape(title, True)}"></div>
<div class="names quiet"><span>Today</span><span>New</span></div>
<div class="lists"><div><h3 class="quiet">Off today</h3>{faults(one)}</div><div><h3 class="quiet">Off now</h3>{faults(two)}</div></div></section>"""


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("specs", nargs="+"); p.add_argument("--title", action="append", default=[]); p.add_argument("--zoom", type=float, default=8); p.add_argument("-o", required=True)
    a = p.parse_args()
    if len(a.specs) % 2: p.error("give the specs in pairs: before, after")
    pairs = list(zip(a.specs[::2], a.specs[1::2]))
    names = a.title + [os.path.splitext(os.path.basename(s))[0] for s, _ in pairs][len(a.title):]
    with concurrent.futures.ProcessPoolExecutor(min(4, len(a.specs))) as pool:  # each picture on its own core
        looks = list(pool.map(look, a.specs, [a.zoom] * len(a.specs)))
    body = "\n".join(section(n, s, t) for n, s, t in zip(names, looks[::2], looks[1::2]))
    page = f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Today and new, measured</title><style>{CSS}</style>
<main><h1>Today and new, measured</h1><p class="quiet">Numbers are points. Blue is an outer curve, green is right, red is off, orange is a distance.</p>
{body}</main><script>{JS}</script></html>"""
    with open(a.o, "w", encoding="utf-8") as f: f.write(page)
    print(a.o, f"{len(page) // 1024} KB")


if __name__ == "__main__":
    main()
