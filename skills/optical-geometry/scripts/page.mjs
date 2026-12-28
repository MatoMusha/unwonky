#!/usr/bin/env node
/* Reads the exact numbers of an interface from its code: the boxes, corners, words and colours of a web page, and the
   shapes of an SVG. Then says what is off. No picture, no rounding, nothing to point at.

     node page.mjs URL-or-FILE [--in ".card"] [--size 1280x900] [--limit 0.5] [--json OUT.json]

   URL-or-FILE is a page (http://localhost:3000/cart), an .html or an .svg. Needs Node 22 and Chrome, Chromium or Edge
   (or set CHROME to its path). READ below is one function: any browser tool can run it inside a page instead. */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Runs in the page. Gives every piece that is painted, in CSS pixels, with the piece it lies in. */
export const READ = (selector) => {
  const root = selector ? document.querySelector(selector) : document.body || document.documentElement;
  if (!root) return { error: `nothing on the page matches ${selector}` };
  const zero = root.getBoundingClientRect(), pieces = [], owner = new Map();
  const pen = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas").getContext("2d", { willReadFrequently: true });
  pen.canvas.width = pen.canvas.height = 1;
  const rgba = (c) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = "#000"; pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const box = (r) => ({ x: r.x - zero.x, y: r.y - zero.y, w: r.width, h: r.height });
  const short = (t) => (t.length > 24 ? t.slice(0, 23) + "…" : t);
  const label = (el) => {
    const say = el.getAttribute?.("aria-label") || el.id || (el.tagName.match(/^(button|a)$/i) && el.textContent.trim());
    return `${el.tagName.toLowerCase()}${say ? ` “${short(say.replace(/\s+/g, " "))}”` : typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/)[0] : ""}`;
  };
  const metrics = (st) => { pen.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; const h = pen.measureText("H"); return { up: h.fontBoundingBoxAscent, cap: h.actualBoundingBoxAscent }; };
  // A page can be drawn larger than its numbers say (transform: scale).
  const zoom = (el) => { let k = 1; for (let up = el; up; up = up.parentElement) { const st = getComputedStyle(up), m = st.transform === "none" ? null : new DOMMatrix(st.transform); k *= (m ? Math.hypot(m.a, m.b) : 1) * (parseFloat(st.scale) || 1) * (parseFloat(st.zoom) || 1); } return k; };
  /** Where a drawing has its weight: the middle of all its ink, found by asking the drawing itself, point by point. */
  const weight = (shapes, q) => {
    let n = 0, sx = 0, sy = 0; const step = Math.max(q.w, q.h) / 40;
    const asks = shapes.filter((k) => k.isPointInFill).map((k) => { const st = getComputedStyle(k); return [k, k.getScreenCTM().inverse(), st.fill !== "none", st.stroke !== "none"]; });
    for (let y = q.y + step / 2; y < q.y + q.h; y += step) for (let x = q.x + step / 2; x < q.x + q.w; x += step)
      if (asks.some(([k, m, fill, stroke]) => { const at = new DOMPoint(x, y).matrixTransform(m); return (fill && k.isPointInFill(at)) || (stroke && k.isPointInStroke(at)); })) { n++; sx += x; sy += y; }
    return n ? { wx: sx / n - zero.x, wy: sy / n - zero.y } : {};
  };
  const add = (el, p) => {
    let up = el; const from = p.kind === "words" ? el : el.parentElement;
    for (up = from; up && !owner.has(up); up = up.parentElement);
    p.in = up && root.contains(up) ? owner.get(up) : null; p.n = pieces.length; pieces.push(p); return p.n;
  };
  const walk = (el, seen = 1) => {
    const st = getComputedStyle(el); seen *= +st.opacity;
    if (st.display === "none" || st.visibility === "hidden" || +st.opacity === 0) return;
    if (/^(defs|clippath|mask|lineargradient|radialgradient|filter|style|script|title|desc|symbol|noscript)$/i.test(el.tagName)) return;
    const svg = el instanceof SVGElement && el.ownerSVGElement;
    if (svg) {
      const shape = /^(rect|circle|ellipse|path|polygon|polyline|line|image)$/.test(el.tagName);
      const m = shape && el.getScreenCTM();
      if (m) {
        const b = el.getBBox(), q = new DOMRect(b.x, b.y, b.width, b.height), k = Math.hypot(m.a, m.b);
        const corners = [[q.left, q.top], [q.right, q.top], [q.left, q.bottom], [q.right, q.bottom]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
        const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]), r = new DOMRect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
        const radius = el.tagName === "rect" ? Math.min(el.rx.baseVal.value || el.ry.baseVal.value, b.width / 2, b.height / 2) * k : /circle|ellipse/.test(el.tagName) ? Math.min(r.width, r.height) / 2 : null;
        const solid = /^(rect|circle|ellipse)$/.test(el.tagName) && st.fill !== "none";
        const fill = st.fill.startsWith("url") ? null : rgba(st.fill); if (fill) fill[3] *= +st.fillOpacity * seen;
        const n = add(el, { name: label(el), kind: solid ? "shape" : "icon", ...box(r), r: radius, fill: solid ? fill : undefined, ...(solid || r.width > 48 || r.height > 48 ? {} : weight([el], { x: r.x, y: r.y, w: r.width, h: r.height })) });
        // An SVG has no boxes in boxes: a shape lies in the smallest painted shape before it that goes all round it.
        const p = pieces[n], round = pieces.slice(0, n).filter((o) => o.kind === "shape" && o.x <= p.x + .01 && o.y <= p.y + .01 && o.x + o.w >= p.x + p.w - .01 && o.y + o.h >= p.y + p.h - .01 && o.w * o.h > p.w * p.h);
        if (round.length) p.in = round.reduce((a, o) => (o.w * o.h <= a.w * a.h ? o : a)).n;
      }
      if (el.tagName === "text" && el.textContent.trim()) {
        const k = el.getScreenCTM(), size = Math.hypot(k.a, k.b), f = metrics(st), at = el.getStartPositionOfChar(0), base = k.b * at.x + k.d * at.y + k.f - zero.y, r = box(el.getBoundingClientRect());
        const ink = rgba(st.fill.startsWith("url") ? "#000" : st.fill); ink[3] *= +st.fillOpacity * seen;
        const p = pieces[add(el, { name: `“${short(el.textContent.trim())}”`, kind: "words", ...r, base, cap: f.cap * size, size: parseFloat(st.fontSize) * size, ink })];
        const round = pieces.filter((o) => o.kind === "shape" && o.x <= p.x && o.x + o.w >= p.x + p.w && o.y <= p.base - p.cap && o.y + o.h >= p.base);
        p.in = round.length ? round.reduce((a, o) => (o.w * o.h <= a.w * a.h ? o : a)).n : p.in;
        return;
      }
    } else {
      const r = el.getBoundingClientRect(), bg = rgba(st.backgroundColor), drawnAt = zoom(el), edge = parseFloat(st.borderTopWidth) > 0 && rgba(st.borderTopColor)[3] > 0;
      const picture = /^(img|video|canvas)$/i.test(el.tagName), drawn = st.backgroundImage !== "none", isSvg = el.tagName.toLowerCase() === "svg";
      if (r.width && r.height && (bg[3] > 0 || edge || picture || drawn)) {
        const c = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((k) => { const v = st[`border${k}Radius`].split(" ")[0]; return Math.min(v.endsWith("%") ? (parseFloat(v) / 100) * r.width : (parseFloat(v) || 0) * drawnAt, r.width / 2, r.height / 2); });
        bg[3] *= seen;
        owner.set(el, add(el, { name: label(el), kind: "shape", ...box(r), r: c[0], corners: c, fill: drawn || picture ? null : bg, clips: st.overflowX !== "visible" }));
      } else if (isSvg && r.width <= 48 && r.height <= 48) {
        // A small drawing is an icon: its place is that of its ink, not of its box.
        const shapes = [...el.querySelectorAll("path,rect,circle,ellipse,line,polyline,polygon")], ink = shapes.map((k) => k.getBoundingClientRect()).filter((k) => k.width || k.height);
        if (ink.length) { const x = Math.min(...ink.map((k) => k.left)), y = Math.min(...ink.map((k) => k.top)); add(el, { name: label(el), kind: "icon", ...box(new DOMRect(x, y, Math.max(...ink.map((k) => k.right)) - x, Math.max(...ink.map((k) => k.bottom)) - y)), ...weight(shapes, { x, y, w: Math.max(...ink.map((k) => k.right)) - x, h: Math.max(...ink.map((k) => k.bottom)) - y }) }); }
        return;
      }
    }
    for (const kid of el.childNodes) {
      if (kid.nodeType === 1) walk(kid, seen);
      else if (kid.nodeType === 3 && kid.data.trim() && !svg) {
        const range = document.createRange(); range.selectNodeContents(kid);
        const rows = [...range.getClientRects()].filter((q) => q.width > 0); if (!rows.length) continue;
        const f = metrics(st), r = rows[0], ink = rgba(st.color), k = zoom(el); ink[3] *= seen;
        add(el, { name: `“${short(kid.data.trim().replace(/\s+/g, " "))}”`, kind: "words", ...box(r), base: r.top + f.up * k - zero.y, cap: f.cap * k, size: parseFloat(st.fontSize) * k, ink, rows: rows.length });
      }
    }
  };
  walk(root);
  // What lies behind the part that was asked for: the first solid ground further out, or the browser's own.
  const behind = []; let solid = null, drawn = false;
  for (let up = root.parentElement; up && !solid; up = up.parentElement) {
    const st = getComputedStyle(up); if (st.backgroundImage !== "none") { drawn = true; break; }
    const c = rgba(st.backgroundColor); if (c[3] > 0.999) solid = c; else if (c[3] > 0) behind.push(c);
  }
  const dark = getComputedStyle(document.documentElement).colorScheme.includes("dark") && matchMedia("(prefers-color-scheme: dark)").matches;
  let ground = (solid ?? (dark ? [18, 18, 18, 1] : [255, 255, 255, 1])).slice(0, 3);
  for (const c of behind.reverse()) ground = ground.map((v, i) => c[i] * c[3] + v * (1 - c[3]));
  return { pieces, width: zero.width, height: zero.height, ground: drawn ? null : ground };
};

/* ── What is off ─────────────────────────────────────────────────────────── */

const num = (v) => String(+(Math.round(v * 100) / 100).toFixed(2));
const middle = (p) => (p.kind === "words" ? p.base - p.cap / 2 : p.y + p.h / 2);
const light = (c) => { const f = c.slice(0, 3).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));

export const judge = ({ pieces, ground: behind }, limit = 0.5) => {
  const faults = [], see = [], say = (off, text) => faults.push({ off: Math.abs(off), text });
  const NEAR = 6.01; // closer than this and not the same: the eye takes it for a mistake
  for (const p of pieces) {
    const o = pieces[p.in];
    if (p.kind === "shape" && Math.abs(p.h - Math.round(p.h)) > Math.min(limit, 0.49) && p.h > 4) say(Math.abs(p.h - Math.round(p.h)), `${p.name} is ${num(p.h)} high: not a whole point`);
    if (p.kind === "words" && p.ink) {
      let up = o, layers = [];
      while (up && up.fill && up.fill[3] < 0.999) { layers.push(up.fill); up = pieces[up.in]; }
      if (up ? !up.fill : !behind) see.push(`${p.name}: contrast, it lies on a gradient or a picture`);
      else {
        const ground = layers.reverse().reduce((b, a) => over(a, b), up ? up.fill.slice(0, 3) : behind), a = light(over(p.ink, ground)), b = light(ground), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), want = p.size >= 24 ? 3 : 4.5;
        if (k < want) say(want - k, `${p.name}: contrast ${num(k)} to 1, should be ${want}`);
      }
    }
    if (!o || o.kind !== "shape") continue;
    const l = p.x - o.x, t = p.y - o.y, r = o.x + o.w - p.x - p.w, b = o.y + o.h - p.y - p.h;
    const cut = o.clips && Math.min(l, t, r, b) <= 0.5; // the shape round it cuts its corners
    if (p.kind === "shape" && p.r !== null && Math.max(...(o.corners ?? [o.r])) > 0 && !cut) {
      const capsule = Math.abs(o.r - o.h / 2) < 0.6 && o.w > o.h * 1.2 && p.h < o.h - 1;
      const side = Math.min(l, r), end = l <= r ? "left" : "right";
      if (capsule && p.w < o.w / 2 && side < o.r) { // nests in the end of a capsule: one inset all round
        const want = (t + b) / 2;
        if (Math.abs(side - want) > limit) say(side - want, `${p.name} in ${o.name}: ${num(side)} from the ${end} end, ${num(t)} above and ${num(b)} below, should be one number`);
        if (Math.abs(t - b) / 2 > limit) say((t - b) / 2, `${p.name} in ${o.name}: sits ${num(Math.abs(t - b) / 2)} too ${t > b ? "low" : "high"}`);
      } else {
        const v = Math.min(t, b), reach = Math.max(...(o.corners ?? [o.r]));
        if (side < reach && v < reach && side >= 0 && v >= 0) { // in the reach of a corner
          if (Math.abs(side - v) > limit && Math.abs(side - v) < NEAR) say(side - v, `${p.name} in ${o.name}: ${num(side)} from the side, ${num(v)} from the ${t < b ? "top" : "bottom"}, should be one number`);
          const mine = p.corners ?? Array(4).fill(p.r), outer = o.corners ?? Array(4).fill(o.r), half = Math.min(p.w, p.h) / 2, told = new Set();
          [[l, t, "top left"], [r, t, "top right"], [r, b, "bottom right"], [l, b, "bottom left"]].forEach(([dx, dy, where], i) => {
            if (dx >= outer[i] || dy >= outer[i] || dx < 0 || dy < 0) return;
            const step = Math.min(dx, dy), ideal = Math.max(0, outer[i] - step), want = Math.min(ideal, half), off = Math.abs(want - mine[i]), capped = ideal - half > limit;
            // As round as it can get and still not on the outer curve's centre: then the outer curve has to come to it.
            const both = capped ? `, and ${o.name} should be ${num(half + step)} instead of ${num(outer[i])}: ${num(half)} plus ${num(step)}, or the centres don't meet` : "";
            const text = off > limit ? `corner ${num(mine[i])}, should be ${num(want)}${capped ? ` (half its height)${both}` : ` (${num(outer[i])} minus ${num(step)})`}` : capped ? `is as round as it can be${both}` : "";
            if (!text || told.has(text)) return; told.add(text);
            const all = new Set(mine).size === 1 && new Set(outer).size === 1;
            say(Math.max(off, capped ? ideal - half : 0), `${p.name} in ${o.name}${all ? "" : `, ${where}`}: ${text}`);
          });
        }
      }
    }
    // An icon alone in its shape. One that points somewhere (play, send) has its weight off the middle of its box; the eye
    // takes a place between the two, from half of the way to all of it.
    const alone = p.kind === "icon" && p.wx !== undefined && o.w <= 64 && o.h <= 64 && !pieces.some((k) => k !== p && k.in === p.in);
    if (alone) for (const [way, at, size, w, from, whole] of [["across", p.x, p.w, p.wx, o.x, o.w], ["down", p.y, p.h, p.wy, o.y, o.h]]) {
      const boxed = at + size / 2 - from - whole / 2, lean = w - at - size / 2, points = Math.abs(lean) > size * 0.08;
      const off = points ? boxed + lean * 0.75 : boxed, slack = points ? Math.max(limit, Math.abs(lean) / 4 + 0.1) : limit;
      if (Math.abs(off) > slack) say(off, `${p.name} in ${o.name}: ${num(Math.abs(off))} too far ${way === "across" ? (off > 0 ? "right" : "left") : off > 0 ? "down" : "up"}${points ? ", by its weight and not its box" : ""}`);
    }
    else if (p.kind !== "shape" && o.h <= 64) { const off = middle(p) - middle(o); if (Math.abs(off) > limit && Math.abs(off) < NEAR) say(off, `${p.name} in ${o.name}: sits ${num(Math.abs(off))} too ${off > 0 ? "low" : "high"}`); }
    if (p.kind === "icon" && p.w > 4 && !alone) see.push(`${p.name} in ${o.name}: whether it looks centred`);
  }
  // Lines: what lies in one surface shares its edges, or keeps clear of them.
  for (const o of [undefined, ...pieces.filter((p) => p.kind === "shape")]) {
    const kids = pieces.filter((p) => (o ? p.in === o.n : p.in === null || p.in === undefined)).filter((p) => p.w > 0);
    if (kids.length < 2) continue;
    const words = kids.filter((p) => p.kind === "words"), centred = (p) => o && Math.abs(p.x - o.x - (o.x + o.w - p.x - p.w)) < 2;
    const edges = (list, at, what) => {
      const s = list.map((p) => [at(p), p]).sort((a, b) => a[0] - b[0]); let i = 0;
      while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1][0] - s[i][0] < NEAR) j++; const d = s[j][0] - s[i][0], tops = s.slice(i, j + 1).map((q) => q[1].y).sort((a, b) => a - b), far = tops.some((y, n) => n && y - tops[n - 1] > 200); if (j > i && d > limit && !far) say(d, `${what} of ${s.slice(i, j + 1).map((q) => `${q[1].name} ${num(q[0])}`).join(", ")}: ${num(d)} apart, should be one line`); i = j + 1; }
    };
    // A word inside a line begins nowhere: something stands right before it.
    const begins = (p) => !kids.some((k) => k !== p && k.w < 400 && k.x < p.x && p.x - k.x - k.w < 12 && k.y < p.base && k.y + k.h > p.base - p.cap);
    const free = words.filter((p) => !centred(p) && begins(p)), rightmost = free.filter((p) => o && p.x > o.x + o.w / 2);
    edges(free.filter((p) => !rightmost.includes(p)), (p) => p.x, "left edge");
    edges(rightmost, (p) => p.x + p.w, "right edge");
    const icons = kids.filter((p) => p.kind === "icon" && p.w <= 48 && p.h <= 48 && p.w > 4);
    if (icons.length > 2) edges(icons, (p) => p.x + p.w / 2, "middle");
    // Rows: words on one line stand on it, icons sit on its middle, and the steps between the rows are one number.
    const rows = [];
    for (const p of words.sort((a, b) => a.base - b.base)) { const q = rows.find((q) => Math.abs(q[0].base - p.base) < NEAR && !q.some((k) => k.x < p.x + p.w && p.x < k.x + k.w)); if (q) q.push(p); else rows.push([p]); }
    for (const q of rows) {
      const d = Math.max(...q.map((p) => p.base)) - Math.min(...q.map((p) => p.base));
      if (d > limit) say(d, `${q.map((p) => p.name).join(", ")}: stand ${num(d)} apart, should be on one line`);
      for (const k of icons) { const off = middle(k) - middle(q[0]); if (Math.abs(off) > limit && Math.abs(off) < NEAR && Math.min(...q.map((p) => Math.abs(p.x - k.x - k.w))) < 40) say(off, `${k.name} beside ${q[0].name}: ${num(Math.abs(off))} too ${off > 0 ? "low" : "high"}`); }
    }
    const steps = rows.map((q) => q[0]).filter((p) => Math.abs(p.x - rows[0][0].x) < 400);
    for (let i = 0; i + 2 < steps.length; i++) { const a = steps[i + 1].base - steps[i].base, b = steps[i + 2].base - steps[i + 1].base; if (Math.abs(a - b) > limit && Math.abs(a - b) < NEAR) say(a - b, `rows ${steps.slice(i, i + 3).map((p) => p.name).join(", ")}: ${num(a)} then ${num(b)} apart, should be one distance${Math.max(a, b) > Math.min(a, b) * 1.15 ? ", or at least 1.5 times as far if a new group begins" : ""}`); }
  }
  faults.sort((a, b) => b.off - a.off);
  return { faults, see: [...new Set(see)] };
};

/* ── The command ─────────────────────────────────────────────────────────── */

const chrome = () => [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => p && fs.existsSync(p));

export const read = async (target, selector, [width, height] = [1280, 900]) => {
  const bin = chrome(); if (!bin) throw Error("no Chrome found: set CHROME to its path, or run READ with your own browser tool");
  const url = /^[a-z]+:\/\//i.test(target) ? target : pathToFileURL(path.resolve(target)).href;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "page-")), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const run = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--hide-scrollbars", "--no-first-run", "about:blank"], { stdio: "ignore" });
  try {
    let port; for (let i = 0; i < 100 && !port; i++) { try { port = fs.readFileSync(path.join(dir, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { await wait(100); } }
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"), ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r)); let id = 0, loaded; const open = new Map(), load = new Promise((r) => (loaded = r));
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)(d); open.delete(d.id); } else if (d.method === "Page.loadEventFired") loaded(); };
    const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    await send("Page.enable"); await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    const went = await send("Page.navigate", { url }); if (went.result?.errorText) throw Error(`${url}: ${went.result.errorText}`);
    await Promise.race([load, wait(15000)]);
    const eva = (expression) => send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    await eva("document.fonts?.ready.then(()=>new Promise(r=>setTimeout(r,400)))");
    // Content that is fetched or fades in: read until two readings in a row are the same.
    let got, before; for (let i = 0; i < 20; i++) { got = await eva(`(${READ})(${JSON.stringify(selector ?? null)})`); const now = JSON.stringify(got.result.result.value); if (now === before && got.result.result.value.pieces?.length) break; before = now; await wait(400); }
    ws.close();
    if (got.result.exceptionDetails) throw Error(got.result.exceptionDetails.exception?.description);
    if (got.result.result.value.error) throw Error(got.result.result.value.error);
    return got.result.result.value;
  } finally { const gone = new Promise((r) => run.on("exit", r)); run.kill(); await Promise.race([gone, wait(2000)]); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
};

if (import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), take = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
  const inside = take("--in"), size = (take("--size") ?? "1280x900").split("x").map(Number), limit = +(take("--limit") ?? 0.5), out = take("--json");
  if (!args[0]) { console.error('node page.mjs URL-or-FILE [--in ".card"] [--size 1280x900] [--limit 0.5] [--json OUT.json]'); process.exit(2); }
  try {
    const page = await read(args[0], inside, size), { faults, see } = judge(page, limit);
    for (const p of page.pieces) console.log(`${p.name.padEnd(28)} x ${num(p.x)}  y ${num(p.y)}  w ${num(p.w)}  h ${num(p.h)}${p.r != null && p.kind === "shape" ? `  corner ${num(p.r)}` : ""}${p.base !== undefined ? `  stands on ${num(p.base)}` : ""}${page.pieces[p.in] ? `  | in ${page.pieces[p.in].name}` : ""}`);
    console.log(faults.length ? `\nOff by more than ${limit}:` : `\nOff by more than ${limit}: nothing`);
    for (const f of faults) console.log(`  ${num(f.off).padStart(6)}  ${f.text}`);
    if (see.length) console.log(`\nOnly a picture can tell:\n${see.map((s) => `  ${s}`).join("\n")}`);
    if (out) fs.writeFileSync(out, JSON.stringify({ ...page, faults, see }, null, 1));
  } catch (e) { console.error(e.message); process.exit(1); }
}
