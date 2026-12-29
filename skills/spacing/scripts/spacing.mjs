#!/usr/bin/env node
/* Reads the distances of an interface, says what each one means, and lists those that don't fit their meaning.

     node spacing.mjs URL-or-FILE [--in ".card"] [--nth 1] [--size 1280x900] [--dark] [--draw OUT.png] [--shot OUT.png] [--json OUT.json]

   URL-or-FILE is a page, an .html, an .svg, or the .json that `geometry.py lines picture.png --json` writes for a
   picture. It judges by what is seen: from the line words stand on to the top of the next capitals, from an icon's ink, from a
   filled shape's edge. It shows the gap in the code first, box to box, where there is one. Needs Node 22 and Chrome. */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Runs in the page. Gives the tree of what one sees: words, icons, pictures, controls, surfaces, and the groups they lie in. */
export const READ = (selector, nth = 1) => {
  const root = selector ? document.querySelectorAll(selector)[nth - 1] : document.body || document.documentElement;
  if (!root) return { error: `nothing on the page matches ${selector}` };
  const pen = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas").getContext("2d", { willReadFrequently: true });
  pen.canvas.width = pen.canvas.height = 1;
  const seenColours = new Map();
  const rgba = (c) => { if (!seenColours.has(c)) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = "#000"; pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; seenColours.set(c, [d[0], d[1], d[2], d[3] / 255]); } return seenColours.get(c); };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])), far = (a, b) => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])));
  const zoom = (el) => { let k = 1; for (let up = el; up; up = up.parentElement) { const st = getComputedStyle(up), m = st.transform === "none" ? null : new DOMMatrix(st.transform); k *= (m ? Math.hypot(m.a, m.b) : 1) * (parseFloat(st.scale) || 1) * (parseFloat(st.zoom) || 1); } return k; };
  const zero = root.getBoundingClientRect(), unit = zoom(root), X = (v) => (v - zero.x) / unit, Y = (v) => (v - zero.y) / unit;
  const box = (r) => ({ l: X(r.left), t: Y(r.top), r: X(r.right), b: Y(r.bottom) });
  const short = (t) => { t = t.trim().replace(/\s+/g, " "); return t.length > 28 ? t.slice(0, 27) + "…" : t; };
  const type = new Map();
  const metrics = (st) => { const f = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; if (!type.has(f)) { pen.font = f; const h = pen.measureText("H"); type.set(f, { up: h.fontBoundingBoxAscent, cap: h.actualBoundingBoxAscent }); } return type.get(f); };
  const skip = /^(script|style|template|noscript|head|meta|link|br|wbr|defs|title|desc|datalist|option|iframe|object|param|source|track)$/i;
  /** Words of one text node or one element, as seen: top of the first capitals, the line the last row stands on. */
  const words = (node, el, st, clip) => {
    const range = document.createRange(); range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((q) => q.width > 0.5 && q.height > 0.5); if (!rects.length) return null;
    const text = (node.innerText ?? node.data ?? node.textContent).trim(); if (!text) return null;
    const own = node.nodeType === 1 ? [...node.childNodes].find((k) => k.nodeType === 3 && k.data.trim()) : node, face = own ? getComputedStyle(own.parentElement) : st;
    const k = zoom(el) / unit, f = metrics(face), size = parseFloat(face.fontSize) * k, tall = rects.filter((q) => q.height >= (parseFloat(face.fontSize) * k * unit) * 0.7), use = tall.length ? tall : rects;
    const rows = []; for (const q of [...use].sort((a, b) => a.top - b.top)) { const at = rows.find((o) => Math.min(o.bottom, q.bottom) - Math.max(o.top, q.top) > Math.min(o.height, q.height) / 2); if (!at) rows.push(q); }
    const base = (q) => Y(q.top) + f.up * k;
    const s = { l: X(Math.min(...use.map((q) => q.left))), r: X(Math.max(...use.map((q) => q.right))), t: base(rows[0]) - f.cap * k, b: base(rows[rows.length - 1]) };
    const line = parseFloat(face.lineHeight) * k || size * 1.2, air = Math.max(0, line - rects[0].height / unit) / 2;
    if (clip) { s.l = Math.max(s.l, clip.l); s.r = Math.min(s.r, clip.r); if (s.r - s.l < 1 || s.t > clip.b || s.b < clip.t) return null; if (s.b > clip.b) s.b = Math.max(s.t, clip.b); }
    const block = node.nodeType === 1 && getComputedStyle(node).display !== "inline" ? box(node.getBoundingClientRect()) : { l: s.l, r: s.r, t: Y(rows[0].top) - air, b: Y(rows[rows.length - 1].bottom) + air };
    // Where the words may stand: across, the room the code gives them; down, their own lines with the air of the line in them.
    const cs = node.nodeType === 1 && getComputedStyle(node).display !== "inline" ? getComputedStyle(node) : null, p = (side) => (parseFloat(cs[`padding${side}`]) + parseFloat(cs[`border${side}Width`])) * k;
    const lines = { t: Y(rows[0].top) - air, b: Y(rows[rows.length - 1].bottom) + air }, core = cs ? { ...lines, l: block.l + p("Left"), r: block.r - p("Right") } : { ...lines, l: s.l, r: s.r };
    return { kind: "words", core, fills: !!cs, name: `“${short(text)}”`, seen: s, box: block, size, weight: +face.fontWeight || 400, ink: face.color, lines: rows.length, chars: text.length, caps: face.textTransform === "uppercase", centred: face.textAlign === "center" };
  };
  const cells = [];
  const inset = (st, k) => Object.fromEntries([["l", "Left"], ["t", "Top"], ["r", "Right"], ["b", "Bottom"]].map(([q, side]) => [q, (parseFloat(st[`padding${side}`]) + (parseFloat(st[`border${side}Width`]) || 0)) * k]));
  const line = (st, k) => { const w = (parseFloat(st.borderLeftWidth) || 0) * k; return w <= 1.5 ? w : 0; }; // a hairline round it isn't margin
  const walk = (el, ground, clip) => {
    if (skip.test(el.tagName)) return null;
    const st = getComputedStyle(el), tag = el.tagName.toLowerCase();
    if (st.display === "none" || st.visibility === "hidden" || st.visibility === "collapse" || +st.opacity === 0) return null;
    if (el !== root && el.closest?.("[data-spacing-overlay]")) return null;
    const r = el.getBoundingClientRect(), b = box(r), role = el.getAttribute("role");
    if (st.clip !== "auto" && r.width <= 2 || /inset\((50|100)%/.test(st.clipPath) || r.width <= 1.5 && r.height <= 1.5 && st.overflow !== "visible") return null;
    if (st.display !== "contents" && el !== root && (r.right + scrollX < 0 || r.bottom + scrollY < 0)) return null;
    const note = { tag, role, at: el.id || undefined, out: el !== root && (/absolute|fixed/.test(st.position) || st.position === "sticky" && r.height < 120) || undefined, float: st.float !== "none" || undefined };
    if (/^h[1-6]$/.test(tag) || role === "heading") note.heading = +(tag[1] ?? el.getAttribute("aria-level") ?? 2) || 2;
    if (tag === "label" || tag === "legend" || tag === "dt") note.label = el.htmlFor || true;
    if (el.getAttribute("aria-describedby")) note.helped = el.getAttribute("aria-describedby");
    note.sign = `${tag}.${typeof el.className === "string" ? el.className.trim().split(/\s+/)[0] : ""}`;
    const inside = { l: Math.max(clip?.l ?? -1e9, b.l), t: Math.max(clip?.t ?? -1e9, b.t), r: Math.min(clip?.r ?? 1e9, b.r), b: Math.min(clip?.b ?? 1e9, b.b) };
    if (clip && r.width && r.height && (b.r <= clip.l + 1 || b.l >= clip.r - 1 || b.b <= clip.t + 1 || b.t >= clip.b - 1)) return null;
    const cut = st.overflowX !== "visible" && st.display !== "inline" && el !== document.body && el !== document.documentElement ? inside : /absolute|fixed/.test(st.position) ? (st.position === "fixed" ? null : clip) : clip;
    if ((tag === "td" || tag === "th") && r.width && el.innerText?.trim()) cells.push({ kind: "cell", name: `“${short(el.innerText)}”`, pad: inset(st, zoom(el) / unit), line: line(st, zoom(el) / unit) });
    if (tag === "svg") {
      const shapes = [...el.querySelectorAll("path,rect,circle,ellipse,line,polyline,polygon,use,text")].filter((k) => !k.closest("defs,clipPath,mask,symbol") && getComputedStyle(k).display !== "none"), ink = shapes.map((k) => { const q = k.getBoundingClientRect(), s = getComputedStyle(k), w = s.stroke !== "none" ? (parseFloat(s.strokeWidth) || 0) * (k.getScreenCTM ? Math.hypot(k.getScreenCTM()?.a ?? 1, k.getScreenCTM()?.b ?? 0) : 1) / 2 : 0; return (q.width || q.height) && !(s.fill === "none" && s.stroke === "none") ? { l: X(q.left - w), t: Y(q.top - w), r: X(q.right + w), b: Y(q.bottom + w) } : null; }).filter(Boolean);
      if (!ink.length || !r.width) return null;
      const s = ink.reduce((a, q) => ({ l: Math.min(a.l, q.l), t: Math.min(a.t, q.t), r: Math.max(a.r, q.r), b: Math.max(a.b, q.b) })), small = b.b - b.t <= 48 && b.r - b.l <= 48;
      const c = { l: Math.max(s.l, b.l), t: Math.max(s.t, b.t), r: Math.min(s.r, b.r), b: Math.min(s.b, b.b) };
      return { ...note, kind: small ? "icon" : "picture", name: el.getAttribute("aria-label") ? `icon “${short(el.getAttribute("aria-label"))}”` : small ? "icon" : "drawing", seen: c.r > c.l && c.b > c.t ? c : b, box: b };
    }
    if (/^(img|video|canvas|picture|embed)$/.test(tag) && tag !== "picture") return r.width > 1 && r.height > 1 ? { ...note, kind: r.width / unit <= 48 && r.height / unit <= 48 ? "icon" : "picture", name: el.alt ? `picture “${short(el.alt)}”` : "picture", seen: b, box: b, avatar: parseFloat(st.borderTopLeftRadius) > 4 || undefined } : null;
    if (/^(input|select|textarea|progress|meter)$/.test(tag) || /^(switch|checkbox|radio|slider)$/.test(role ?? "") && !el.innerText?.trim()) {
      if (el.type === "hidden" || !r.width) return null;
      const small = r.height / unit <= 26 && r.width / unit <= 60 || /^(checkbox|radio)$/.test(el.type ?? "") || /^(switch|checkbox|radio)$/.test(role ?? "");
      if (!small && tag !== "progress" && tag !== "meter") { const pad = inset(st, zoom(el) / unit); if (tag !== "textarea") pad.t = pad.b = Math.max(0, (b.b - b.t - (parseFloat(st.lineHeight) || parseFloat(st.fontSize) * 1.2) * zoom(el) / unit) / 2); cells.push({ kind: "field", name: `“${short(el.getAttribute("aria-label") || el.placeholder || el.name || el.id || tag)}”`, pad, line: line(st, zoom(el) / unit) }); }
      const press = /^(submit|button|reset)$/.test(el.type ?? "");
      return { ...note, kind: press ? "surface" : small ? "check" : "field", button: press || undefined, name: `${small ? "switch" : press ? "button" : "field"} “${short(el.getAttribute("aria-label") || el.placeholder || el.name || el.value || el.type || tag)}”`, seen: b, box: b, size: parseFloat(st.fontSize) * zoom(el) / unit, kids: press ? [] : undefined };
    }
    // Is it painted: a fill that differs from what is behind it, an edge on at least three sides, or a shadow?
    const bg = rgba(st.backgroundColor), here = bg[3] > 0 ? over(bg, ground) : ground, sides = ["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(st[`border${k}Width`]) > 0 && st[`border${k}Style`] !== "none" && rgba(st[`border${k}Color`])[3] > 0.03 && far(over(rgba(st[`border${k}Color`]), here), here) > 5);
    const edged = sides.filter(Boolean).length >= 3, drawn = st.backgroundImage !== "none" && r.width > 0, shadow = st.boxShadow !== "none" && !/inset/.test(st.boxShadow) && /\d/.test(st.boxShadow) && !/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(st.boxShadow);
    const inline = st.display === "inline", painted = r.width > 0 && r.height > 0 && !inline && (bg[3] > 0 && far(here, ground) > 4 || edged || drawn || shadow) && el !== document.body && el !== document.documentElement;
    if (sides[0] || el.previousElementSibling?.tagName === "HR") note.ruleAbove = !edged || undefined; if (sides[2]) note.ruleBelow = !edged || undefined;
    const button = tag === "button" || role === "button" || role === "tab" || tag === "summary" || tag === "a" && painted && r.height / unit <= 64 || undefined;
    if (tag === "hr" || painted && Math.min(b.r - b.l, b.b - b.t) <= 2 && !el.textContent.trim()) return { ...note, kind: "rule", name: "line", seen: b, box: b };
    if (drawn && !painted) return null;
    const kids = [], nodes = el.shadowRoot && !el.childNodes.length ? el.shadowRoot.childNodes : tag === "slot" && el.assignedNodes?.().length ? el.assignedNodes() : el.shadowRoot ? el.shadowRoot.childNodes : el.childNodes;
    const flat = [...nodes].some((k) => k.nodeType === 3 && k.data.trim()) || [...nodes].filter((k) => k.nodeType === 1).length > 1 && !/flex|grid/.test(st.display);
    // Running words with links, code and emphasis in them are one piece.
    const running = flat && el.textContent.trim() && !el.shadowRoot && [...el.querySelectorAll("*")].every((k) => { const s = getComputedStyle(k); return s.display === "none" || skip.test(k.tagName) || s.display === "inline" && !/^(img|svg|button|input|select|textarea|canvas|video)$/i.test(k.tagName); });
    if (running) { const w = words(el, el, st, cut); if (w) kids.push(w); }
    else for (const kid of nodes) {
      if (kid.nodeType === 1) { const got = walk(kid, here, cut); if (got) kids.push(got); }
      else if (kid.nodeType === 3 && kid.data.trim()) { const w = words(kid, el, st, cut); if (w) kids.push(w); }
    }
    if (!kids.length) { if (!painted) return null; const small = b.b - b.t <= 48 && b.r - b.l <= 48; return { ...note, kind: drawn ? (small ? "icon" : "picture") : small ? "icon" : "surface", name: button ? `button “${short(el.getAttribute("aria-label") ?? "")}”` : small ? (b.r - b.l <= 14 ? "dot" : "badge") : "surface", button, seen: b, box: b, kids: [] }; }
    if (painted) return { ...note, kind: "surface", name: `${button ? "button" : tag} ${short(el.getAttribute("aria-label") || el.innerText || "") ? `“${short(el.getAttribute("aria-label") || el.innerText)}”` : note.sign}`, seen: inside.r > inside.l && inside.b > inside.t ? inside : b, box: b, button, kids, line: edged ? line(st, zoom(el) / unit) : 0, tone: edged || shadow ? 99 : far(here, ground), radius: parseFloat(st.borderTopLeftRadius) || 0, hugs: Math.abs(b.b - Math.max(...kids.map((k) => (k.box ?? k.seen)?.b ?? -1e9)) - (parseFloat(st.paddingBottom) + parseFloat(st.borderBottomWidth)) * zoom(el) / unit) < 1.5 || undefined, scrolls: /auto|scroll/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 2 || undefined };
    if (kids.length === 1 && el !== root) {
      const k = kids[0], keep = { heading: note.heading ?? k.heading, label: note.label ?? k.label, at: note.at ?? k.at, out: note.out ?? k.out, ruleAbove: note.ruleAbove ?? k.ruleAbove, ruleBelow: note.ruleBelow ?? k.ruleBelow, sign: k.kind === "words" || k.kind === "group" ? note.sign : k.sign ?? note.sign, button: button ?? k.button, tag: k.tag && k.kind !== "words" ? k.tag : tag };
      // Words in a block of their own may take the block's whole room.
      if (k.kind === "words" && !k.fills && st.display === "block") { const q = inset(st, zoom(el) / unit); k.core = { ...k.core, l: b.l + q.l, r: b.r - q.r }; k.fills = true; }
      return { ...k, ...keep, box: k.kind === "words" || k.kind === "group" ? b : k.box };
    }
    return { ...note, kind: "group", name: short(kids.find((k) => k.name?.startsWith("“"))?.name ?? note.sign), box: st.display === "contents" ? null : b, button, kids, spread: /between|around|evenly/.test(st.justifyContent) || undefined, inline: inline || undefined };
  };
  let ground = null; const behind = [];
  for (let up = root.parentElement; up && !ground; up = up.parentElement) { const c = rgba(getComputedStyle(up).backgroundColor); if (c[3] > 0.99) ground = c.slice(0, 3); else if (c[3] > 0) behind.push(c); }
  const dark = getComputedStyle(document.documentElement).colorScheme.includes("dark") && matchMedia("(prefers-color-scheme: dark)").matches;
  if (root === document.body) { const c = [document.documentElement, document.body].map((k) => rgba(getComputedStyle(k).backgroundColor)).reverse().find((k) => k[3] > 0.9); if (c) ground = c.slice(0, 3); }
  ground ??= dark ? [18, 18, 18] : [255, 255, 255]; for (const c of behind.reverse()) ground = over(c, ground);
  const tree = walk(root, ground, null);
  if (!tree) return { error: "nothing to see in that part" };
  return { tree, cells, width: zero.width / unit, height: Math.max(zero.height, root === document.body ? document.documentElement.scrollHeight : 0) / unit, unit, page: root === document.body || undefined, view: innerWidth / unit, origin: [(zero.x + scrollX), (zero.y + scrollY)] };
};

/** Runs in a page that shows one SVG. Its pieces lie side by side, so what holds what is told by place alone. */
export const FLAT = () => {
  const svg = document.querySelector("svg"), zero = svg.getBoundingClientRect(), out = [];
  for (const el of svg.querySelectorAll("rect,circle,ellipse,path,polygon,polyline,line,image,text")) {
    if (el.closest("defs,clipPath,mask,symbol,marker")) continue; const st = getComputedStyle(el), r = el.getBoundingClientRect(); if (st.display === "none" || !r.width && !r.height || st.fill === "none" && st.stroke === "none") continue;
    const p = { n: out.length, x: r.x - zero.x, y: r.y - zero.y, w: r.width, h: r.height };
    if (el.tagName === "text") {
      if (!el.textContent.trim()) continue; const m = el.getScreenCTM(), at = el.getStartPositionOfChar(0), k = Math.hypot(m.a, m.b), pen = document.createElement("canvas").getContext("2d"); pen.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const base = m.b * at.x + m.d * at.y + m.f - zero.y, words = el.textContent.trim(); Object.assign(p, { kind: "words", name: `“${words.length > 28 ? words.slice(0, 27) + "…" : words}”`, base, top: base - pen.measureText("H").actualBoundingBoxAscent * k, size: parseFloat(st.fontSize) * k, weight: +st.fontWeight || 400, chars: words.length });
    } else Object.assign(p, { kind: /^(rect|circle|ellipse)$/.test(el.tagName) || r.width > 48 || r.height > 48 ? "shape" : "icon", name: el.id || el.getAttribute("aria-label") || el.tagName, r: +el.getAttribute("rx") || 0 });
    const round = out.filter((o) => o.kind === "shape" && o.x <= p.x + .5 && o.y <= p.y + .5 && o.x + o.w >= p.x + p.w - .5 && o.y + o.h >= (p.base ?? p.y + p.h) - .5 && o.w * o.h > p.w * (p.base ? 1 : p.h)); if (round.length) p.in = round.reduce((a, o) => (o.w * o.h <= a.w * a.h ? o : a)).n;
    out.push(p);
  }
  return { pieces: out, width: zero.width, height: zero.height };
};

/* ── What a distance means, and whether it fits ───────────────────────────── */

const num = (v) => String(+(Math.round(v * 10) / 10).toFixed(1));
const median = (q) => { const s = [...q].sort((a, b) => a - b); return s[s.length >> 1]; };
const join = (q) => ({ l: Math.min(...q.map((k) => k.l)), t: Math.min(...q.map((k) => k.t)), r: Math.max(...q.map((k) => k.r)), b: Math.max(...q.map((k) => k.b)) });
const wide = (k) => k.seen.r - k.seen.l, tall = (k) => k.seen.b - k.seen.t;
const isGroup = (k) => k.kind === "group";

/** The meaning of each distance: its colour in the drawing, and what it is called. */
export const MEANING = {
  inside: ["#2f7bff", "inside one thing: icon and word, word and number"],
  pair: ["#12a594", "a pair: title and its line, label and field"],
  alike: ["#e5a000", "between things of one kind: rows, buttons, cards"],
  blocks: ["#e8590c", "between blocks"],
  sections: ["#9333ea", "between sections"],
  margin: ["#d6409f", "margin: from content to the edge of what holds it"],
};

/** Puts the tree in order: what is seen of every group, its rows from top to bottom, each from left to right. */
const settle = (n, up = null) => {
  n.up = up; if (!n.kids) return n;
  n.kids.forEach((k) => settle(k, n)); n.kids = n.kids.filter((k) => k.seen);
  n.flow = n.kids.filter((k) => !k.out && k.kind !== "rule"); if (!n.flow.length) n.flow = n.kids.filter((k) => k.kind !== "rule"); n.rules = n.kids.filter((k) => k.kind === "rule");
  if (isGroup(n)) { const from = n.flow.length ? n.flow : n.kids; n.seen = from.length ? join(from.map((k) => k.seen)) : null; if (!n.seen) return n; }
  const rows = [];
  for (const k of [...n.flow].sort((a, b) => a.seen.t - b.seen.t || a.seen.l - b.seen.l)) {
    const q = rows.find((q) => q.some((o) => Math.min(o.seen.b, k.seen.b) - Math.max(o.seen.t, k.seen.t) > Math.min(tall(o), tall(k)) * 0.4 && (Math.min(o.seen.r, k.seen.r) - Math.max(o.seen.l, k.seen.l) < Math.min(wide(o), wide(k)) * 0.3)));
    q ? q.push(k) : rows.push([k]);
  }
  rows.forEach((q) => { q.sort((a, b) => a.seen.l - b.seen.l); q.seen = join(q.map((k) => k.seen)); });
  n.rows = rows.sort((a, b) => a.seen.t - b.seen.t);
  return n;
};
/** The gap in the code between two boxes, when both have one. */
const coded = (a, b, way) => (a.box && b.box ? (way === "down" ? b.box.t - a.box.b : b.box.l - a.box.r) : null);
const like = (a, b) => a.kind === b.kind && a.sign === b.sign && !!a.button === !!b.button && (a.kind !== "words" || Math.abs(a.size - b.size) < 0.6 && a.weight === b.weight) && (a.kind !== "group" || a.rows.length === b.rows.length || /\.\S/.test(a.sign) || a.tag === "li" || a.tag === "section");
const mostly = (n) => { let best = 0, size = 0; const go = (k) => { if (k.kind === "words" && k.chars * 1 > best && !k.heading) { best = k.chars; size = k.size; } k.kids?.forEach(go); }; go(n); return size || 14; };

export const judge = ({ tree, cells = [], width, page, view, flat }) => {
  settle(tree);
  const margins = [];
  const faults = [], notes = [], gaps = [];
  const LEVEL = { 3: "reads wrong", 2: "cramped or lost", 1: "uneven" };
  const say = (level, weight, text, at, rule) => faults.push({ level, matters: LEVEL[level], weight, text, at, rule });
  const alike = (f) => f.rule + "|" + f.text.replace(/“[^”]*”|[a-z]+\.[\w-]+/g, "“”");
  const between = (a, b) => ({ l: Math.max(Math.min(a.l, b.l), Math.min(Math.max(a.l, b.l), a.r, b.r)), r: Math.min(Math.max(a.r, b.r), Math.max(Math.min(a.r, b.r), a.l, b.l)), t: a.b, b: b.t });
  const put = (meaning, relation, value, a, b, way, code) => { const g = { meaning, relation, value, code, a, b, way, at: way === "down" ? between(a.seen, b.seen) : { l: a.seen.r, r: b.seen.l, t: Math.max(a.seen.t, b.seen.t), b: Math.min(a.seen.b, b.seen.b) } }; gaps.push(g); return g; };
  const ruled = (n, a, b) => a.ruleBelow || b.ruleAbove || n.rules?.some((k) => k.seen.t >= a.seen.b - 1 && k.seen.b <= b.seen.t + 1);
  const told = (v, code) => (code !== null && code !== undefined && Math.abs(code - v) > 1 && code >= 0 ? `${num(code)} (${num(v)} as seen)` : num(v));
  const inner = (n, pick) => { // gaps down inside a group that nothing painted holds together
    const all = []; const go = (k) => { if (!isGroup(k) || !k.rows) return; k.rows.forEach((q, i) => { if (i) all.push(q.seen.t - k.rows[i - 1].seen.b); }); k.rows.forEach((q) => q.length < 3 && q.forEach(go)); }; go(n);
    const real = all.filter((v) => v > 0); return real.length ? pick(...real) : null;
  };
  const isHead = (k, next) => k.kind === "words" && k.lines <= 3 && k.chars <= 120 && !k.button && (k.heading || next?.kind === "words" && k.lines === 1 && k.chars <= 60 && (k.size >= next.size * (flat ? 1.1 : 1.2) || k.weight >= 600 && next.weight < 600 && k.size >= next.size));
  const first = (k) => { while (isGroup(k) && k.rows?.length) k = k.rows[0][0]; return k; }, last = (k) => { while (isGroup(k) && k.rows?.length) k = k.rows.at(-1)[0]; return k; };
  const near = (k, way) => { // what stands above or below it in the same column, without leaving the surface it lies in
    let x = k; for (let up = k.up; up; x = up, up = up.up) {
      const i = up.rows?.findIndex((q) => q.includes(x)) ?? -1; if (i < 0) return null;
      const q = up.rows[i + way]; if (q) { const o = q.filter((p) => Math.min(p.seen.r, k.seen.r) - Math.max(p.seen.l, k.seen.l) > -8); const said = flat && q.some((p) => p.kind === "words") ? q.filter((p) => p.kind === "words") : null, use = said ?? (o.length ? o : q); const at = join(use.map((p) => p.seen)); return { gap: way < 0 ? Math.min(k.seen.t, up.rows[i].seen.t) - at.b : at.t - Math.max(k.seen.b, up.rows[i].seen.b > k.seen.b + 80 ? k.seen.b : up.rows[i].seen.b), piece: way < 0 ? last(use[0]) : first(use[0]), whole: use[0], ruled: way < 0 ? ruled(up, use[0], x) : ruled(up, x, use[0]), row: up.rows[i].length > 1 }; }
      if (up.kind === "surface") return null;
    }
    return null;
  };

  const visit = (n) => {
    if (!n.rows) return;
    const T = mostly(n);
    // Down: from one row to the next.
    n.rows.forEach((q, i) => {
      if (!i) return; const p = n.rows[i - 1], a = p[0], b = q[0], v = q.seen.t - p.seen.b; if (v < -1) return;
      const A = last(a), B = first(b), code = p.length === 1 && q.length === 1 ? coded(a, b, "down") : null;
      let meaning = "blocks", relation = "block to block";
      if (p.length > 1 && q.length > 1 && like(a, b) || like(a, b)) { meaning = "alike"; relation = a.button ? "button to button" : a.kind === "surface" ? "card to card" : isGroup(a) ? "row to row" : "line to line"; if (a.tag === "section" || a.tag === "article" && n.kids.length < 9 && v >= T * 2.5) { meaning = "sections"; relation = "section to section"; } }
      else if (A.label && (B.kind === "field" || B.button)) { meaning = "pair"; relation = "label to field"; }
      else if (a.kind === "field" && B.kind === "words" && !B.label && B.lines <= 3 && !isGroup(b)) { meaning = "pair"; relation = "field to help"; }
      else if (isHead(A, B) && !isGroup(a)) { meaning = "pair"; relation = `title of ${num(A.size)} to what follows`; }
      else if (a.kind === "words" && b.kind === "words" && v < Math.max(a.size, b.size) * 1.5) { meaning = "pair"; relation = "words to words"; }
      else if (b.button || isGroup(b) && b.flow.length && b.flow.every((k) => k.button)) relation = "words to buttons";
      if (meaning === "blocks" && (a.kind === "group" || b.kind === "group") && v >= T * 2.5) { meaning = "sections"; relation = "section to section"; }
      put(meaning, relation, v, { ...a, seen: p.seen }, { ...b, seen: q.seen }, "down", code);
    });
    // Across: from one piece to the next in the same row.
    for (const q of n.rows) for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], v = b.seen.l - a.seen.r; if (v < -1) continue;
      const small = (k) => k.kind === "icon" || k.kind === "check" || k.kind === "words" && k.lines === 1 || k.kind === "surface" && tall(k) <= 24;
      const pushed = n.spread || v > T * 4;
      if (small(a) && small(b) && !a.button && !b.button) put("inside", a.kind === "icon" && b.kind === "words" ? "icon to word" : a.kind === "words" && b.kind === "icon" ? "word to icon" : a.kind === "check" || b.kind === "check" ? "switch to word" : a.kind === "words" && b.kind === "words" ? "word to word" : "badge to word", v, a, b, "across", coded(a, b, "across")).pushed = pushed;
      else if (a.kind === "icon" && isGroup(b) && first(b).kind === "words" && v < T * 2) put("inside", wide(a) >= 28 ? "round picture to words" : "icon to words", v, a, b, "across", coded(a, b, "across"));
      else { const g = put(like(a, b) ? "alike" : "blocks", a.button && b.button ? "button to button, across" : like(a, b) && a.kind === "surface" ? "card to card, across" : like(a, b) ? "alike, across" : a.kind === "picture" || b.kind === "picture" ? "picture to words" : "block to block, across", v, a, b, "across", coded(a, b, "across")); g.pushed = pushed; }
    }
    // Groups that merge: the space between two groups is no larger than the space inside them.
    n.rows.forEach((q, i) => {
      if (!i || flat) return; const p = n.rows[i - 1]; if (p.length > 1 || q.length > 1) return; const a = p[0], b = q[0];
      if (!isGroup(a) || ruled(n, a, b) || /^t[rhd]$|^tbody$|^thead$/.test(a.tag)) return;
      const B = first(b); if (B.kind === "words" && isHead(B, near(B, 1)?.piece)) return; // a title parts them: it has a rule of its own
      const nested = a.tag === "li" && b.tag === "li" && [a, b].some((k) => k.rows.length > 1 && isGroup(k.rows.at(-1)[0]) && /^[uo]l$/.test(k.rows.at(-1)[0].tag));
      const v = b.seen.t - a.seen.b; if (v < 0 || v < 1 && b.kind !== "group") return; const both = like(a, b);
      const most = both ? Math.max(inner(a, Math.max) ?? 0, inner(b, Math.max) ?? 0) : Math.max(inner(a, Math.min) ?? 0, inner(b, Math.min) ?? 0);
      if (!most || most > T * 6) return;
      if (both && v < most * (nested ? 0.8 : 1.2) || !both && v < most * 0.7 )
        say(3, most / Math.max(v, 1), `${a.name} and ${b.name}: ${told(v, coded(a, b, "down"))} between the two groups, ${num(most)} inside them; they merge. Between should be ${num(most * 1.5)} or more`, between(a.seen, b.seen), "groups");
    });
    // The same across: pairs like "icon word   icon word".
    for (const q of n.rows) for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i]; if (!isGroup(a) || !isGroup(b) || !like(a, b) || a.rows.length !== 1 || a.rows[0].length !== 2 || b.rows.length !== 1 || flat) continue;
      const v = b.seen.l - a.seen.r, most = Math.max(...[a, b].map((k) => k.rows[0][1].seen.l - k.rows[0][0].seen.r));
      if (v > 0 && most > 1 && v < most * 1.2 && most < T * 4) say(3, most / v, `${a.name} and ${b.name}: ${num(v)} between the two pairs, ${num(most)} inside them; one can't tell what belongs to what. Between should be ${num(most * 1.5)} or more`, { l: a.seen.r, r: b.seen.l, t: a.seen.t, b: a.seen.b }, "groups");
    }
    // Things of one kind in a column: one distance, or clearly two.
    let run = []; const flush = () => {
      if (run.length >= 2) { const vs = run.map((g) => g.v), lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo > 1.5 && hi < Math.max(lo * 1.5, lo + 4) + 0.01 && (hi - lo) / hi > (run[0].a.kind === "words" ? 0.18 : 0.08)) { const usual = median(vs), g = run.reduce((x, y) => (Math.abs(y.v - usual) > Math.abs(x.v - usual) ? y : x)); say(1, (hi - lo) / Math.max(lo, 1), `${g.a.name} to ${g.b.name}: ${num(g.v)}, but ${num(usual)} between the others of its kind; should be one distance, or 1.5 times as far where a new group begins`, between(g.a.seen, g.b.seen), "uneven"); } } run = [];
    };
    n.rows.forEach((q, i) => { if (!i) return; const p = n.rows[i - 1]; if (p.length === 1 && q.length === 1 && like(p[0], q[0]) && !ruled(n, p[0], q[0])) { const code = coded(p[0], q[0], "down"), v = p[0].kind !== "words" && code !== null && !flat ? code : q[0].seen.t - p[0].seen.b; run.push({ v, a: p[0], b: q[0] }); } else flush(); }); flush();
    // Two buttons that touch almost.
    for (const q of n.rows) for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], v = b.seen.l - a.seen.r; if (a.button && b.button && a.kind === "surface" && b.kind === "surface" && v > 1.5 && v < 4 && wide(a) > 30) say(2, 4 / v, `${a.name} and ${b.name}: only ${num(v)} apart, should be 8, or joined`, { l: a.seen.r, r: b.seen.l, t: a.seen.t, b: a.seen.b }, "cramped"); }
    // An icon or a mark and its word.
    for (const q of n.rows) for (let i = 1; i < q.length; i++) {
      const a = q[i - 1], b = q[i], v = b.seen.l - a.seen.r, k = b.kind === "icon" && a.kind !== "icon" ? b : a, o = k === a ? b : a, w = isGroup(o) ? first(o) : o; if (w.kind !== "words" || k.kind !== "icon" || v < 0 || w === o && w.lines > 1) continue;
      if (v < w.size * (k === a ? 0.2 : 0.1)) say(2, w.size * 0.4 / Math.max(v, 0.5), `${a.name} and ${b.name}: ${num(v)} apart, should be ${num(Math.round(w.size * 0.5))} to ${num(Math.round(w.size * 0.75))} beside words of ${num(w.size)}`, { l: a.seen.r, r: b.seen.l, t: Math.max(a.seen.t, b.seen.t), b: Math.min(a.seen.b, b.seen.b) }, "cramped");
      else if (a === k && v > w.size * 1.75 && v < w.size * 6 && !n.spread && q.length === 2) say(2, v / w.size, `${a.name} and ${b.name}: ${num(v)} apart, the icon loses its word; should be ${num(Math.round(w.size * 0.5))} to ${num(Math.round(w.size))}`, { l: a.seen.r, r: b.seen.l, t: Math.max(a.seen.t, b.seen.t), b: Math.min(a.seen.b, b.seen.b) }, "lost");
    }
    if (n.kind === "surface" && n.flow.length) edges(n, T);
    n.kids.forEach(visit);
  };

  /** What kind of container it is: one kind has one margin. */
  const sort = (n) => {
    const W = wide(n), H = tall(n);
    if (n.button) return "button"; if (/dialog$/.test(n.role ?? "") || n.tag === "dialog") return "dialog"; if (/^(alert|status)$/.test(n.role ?? "")) return "notice"; if (/^(menu|listbox|tooltip)$/.test(n.role ?? "")) return "popover";
    if (n.tag === "aside" || n.tag === "nav" && H > W) return "sidebar"; if (n.role === "toolbar" || /^(header|nav)$/.test(n.tag ?? "")) return "toolbar";
    if (H <= 28) return "badge"; if (n.tag === "li" || n.role === "option" || H <= 64) return "row"; return "card";
  };
  const leaves = (n) => (isGroup(n) ? n.flow.flatMap(leaves) : [n]);
  /** The margins of a container on all four sides, as the code has them and as they are seen. A side its content doesn't reach is open. */
  const around = (n) => {
    const all = n.flow.flatMap(leaves).filter((k) => k.seen && k.kind !== "rule"); if (!all.length || /^t[dh]$/.test(n.tag ?? "")) return null; // a cell is read from its own padding
    const s = n.seen, edge = n.line ?? 0, core = (k) => (k.kind === "words" && k.core) || k.seen, end = (side, sign, of) => {
      const by = (get) => of.reduce((a, k) => ((get(k)[side] - get(a)[side]) * sign < 0 ? k : a)), c = by(core), v = by((k) => k.seen);
      return { code: (core(c)[side] - s[side]) * sign - edge, seen: (v.seen[side] - s[side]) * sign, piece: c };
    }, ends = Object.fromEntries([["l", 1], ["t", 1], ["r", -1], ["b", -1]].map(([side, sign]) => [side, end(side, sign, all)]));
    // Filled pieces stand nearer to the edge than words: two margins, each with its own meaning.
    const filled = all.filter((k) => k.kind === "surface" || k.kind === "field"), said = all.filter((k) => !filled.includes(k));
    if (filled.length && said.length) { const w = { l: end("l", 1, said), r: end("r", -1, said) }, f = { l: end("l", 1, filled), r: end("r", -1, filled) }; if (w.l.code - f.l.code > 2) { ends.fill = { ...f, at: join(filled.map((k) => k.seen)) }; ends.l = w.l; ends.r = w.r; ends.said = join(said.map((k) => k.seen)); } }
    // Centred in the whole room, with no margin of its own in the code: nothing to print, the middle is what holds it.
    for (const [side, other] of [["l", "r"], ["t", "b"]]) if (Math.abs(ends[side].code) < 1 && Math.abs(ends[other].code) < 1 && ends[side].seen > 4 && ends[other].seen > 4) ends[side].open = ends[other].open = true;
    const fills = all.some((k) => (k.kind === "words" ? k.fills : wide(k) > wide(n) * 0.5));
    ends.r.open ||= !fills && ends.r.code > ends.l.code * 1.15 + 1; ends.b.open ||= !n.hugs && !flat && ends.b.code > ends.t.code * 1.15 + 1;
    return { kind: sort(n), n, name: n.name, sign: n.sign, ...ends };
  };
  const shown = (e) => (flat ? e.seen : Math.abs(e.code - Math.round(e.code)) < 0.6 ? Math.round(e.code) : e.code);
  const bars = (m, n) => {
    const s = n.seen, c = { l: s.l + m.l.seen, t: s.t + m.t.seen, r: s.r - m.r.seen, b: s.b - m.b.seen }, at = { l: { l: s.l, r: c.l, t: c.t, b: c.b }, r: { l: c.r, r: s.r, t: c.t, b: c.b }, t: { l: c.l, r: c.r, t: s.t, b: c.t }, b: { l: c.l, r: c.r, t: c.b, b: s.b } };
    if (m.fill) { const f = m.fill, w = m.said; for (const side of ["l", "r"]) { at[side].t = w.t; at[side].b = w.b; } c.l = s.l + f.l.seen; c.r = s.r - f.r.seen;
      gaps.push({ meaning: "margin", relation: m.kind, value: f.l.seen, code: f.l.code, side: "l", a: n, b: n, way: "across", at: { l: s.l, r: s.l + f.l.seen, t: f.at.t, b: f.at.b } }, { meaning: "margin", relation: m.kind, value: f.r.seen, code: f.r.code, side: "r", a: n, b: n, way: "across", at: { l: s.r - f.r.seen, r: s.r, t: f.at.t, b: f.at.b } }); }
    for (const side of ["l", "r", "t", "b"]) if (!m[side].open && m[side].seen >= 0) gaps.push({ meaning: "margin", relation: m.kind, value: m[side].seen, code: flat ? null : m[side].code, side, a: n, b: n, way: side === "l" || side === "r" ? "across" : "down", at: at[side] });
  };
  /** Left and right are one number. */
  const sides = (m, n) => {
    const { l, r } = m, end = (e) => (e.piece.kind === "words" ? "words" : e.piece.button || e.piece.kind === "check" || e.piece.kind === "icon" ? "sign" : "shape");
    if (l.open || r.open || l.code < 0 || r.code < 0 || end(l) !== end(r) || flat && r.seen > l.seen) return; // an icon or a ✕ at one end brings air of its own
    if (r.code < l.code && r.piece.kind === "words" && r.seen >= l.code - 3) return; // words that never come near the right edge
    if (n.button && n.up?.rows?.some((q) => q.includes(n) && q.some((k) => k !== n && (Math.abs(k.seen.l - n.seen.r) < 2 || Math.abs(n.seen.l - k.seen.r) < 2)))) return; // one half of a joined button
    const a = shown(l), b = shown(r), lo = Math.min(a, b), hi = Math.max(a, b); if (hi - lo <= 3 || hi < lo * 1.2 || hi > 80) return;
    const s = n.seen; say(2, hi / Math.max(lo, 1), `${n.name}: margin ${num(a)} on the left and ${num(b)} on the right; should be one number`, a < b ? { l: s.l, r: s.l + Math.max(l.seen, 1), t: s.t + 1, b: s.b - 1 } : { l: s.r - Math.max(r.seen, 1), r: s.r, t: s.t + 1, b: s.b - 1 }, "sides");
  };
  /** From the content of a painted surface to its edges. */
  const edges = (n, T) => {
    const s = n.seen, c = join(n.flow.map((k) => k.seen)), pad = { l: c.l - s.l, t: c.t - s.t, r: s.r - c.r, b: s.b - c.b }, W = wide(n), H = tall(n);
    if (Object.values(pad).some((v) => v < -1) || n.scrolls) return;
    const m = around(n); if (m) { margins.push(m); bars(m, n); }
    const words = n.flow.filter((k) => k.kind === "words" || isGroup(k)), one = n.flow.length === 1 && n.flow[0].kind === "words" ? n.flow[0] : null;
    if (one && (n.button || H <= 64) && W < 400) { // a button, a badge: the sides need more air than top and bottom
      const side = Math.min(pad.l, pad.r), up = Math.min(pad.t, pad.b), round = n.radius >= H / 2 - 1;
      if (one.chars > 2 && side < one.size * (H <= 24 ? 0.3 : 0.5) && side < up * 0.95) say(2, one.size * 0.75 / Math.max(side, 0.5), `${n.name}: its words are ${num(side)} from the side and ${num(up)} from top and bottom; the sides need more, ${num(Math.max(Math.round(up * 1.4), Math.round(one.size * (H <= 24 ? 0.5 : 0.85))))}`, { l: s.l, r: c.l, t: c.t, b: c.b }, "cramped");
      if (m && one.chars > 2) sides(m, n);
      return;
    }
    if (m && !n.button && n.tag !== "tr" && !(n.tone < 12 && pad.l < 1) && W >= 120 && H >= 56) { sides(m, n); if (m.fill) sides({ ...m, ...m.fill, r: { ...m.fill.r, open: false } }, n); }
    if (n.button || n.tag === "tr" || n.tone < 12 && pad.l < 1 || W < 120 || H < 56 || W > 1000 && H > 800) return;
    // Margin against gap: what is outside is never smaller than what is inside.
    const down = []; n.rows.forEach((q, i) => { if (!i) return; const p = n.rows[i - 1], v = p.length === 1 && q.length === 1 ? coded(p[0], q[0], "down") : null; down.push(v !== null && v > 0 ? v : Math.max(0, q.seen.t - p.seen.b - T * 0.5)); });
    const text = []; const go = (k) => { if (k.kind === "words") text.push(k); else if (isGroup(k)) k.flow.forEach(go); }; n.flow.forEach(go);
    const lead = text.length ? Math.min(...text.filter((k) => !k.centred).map((k) => k.seen.l - s.l), 1e9) : 1e9;
    if (lead < 1e9 && lead >= 0 && lead < T * 0.45 && W < (view ?? 1e9) * 0.9) say(2, T / Math.max(lead, 0.5), `${n.name}: words ${num(lead)} from its left edge, should be ${num(Math.round(T * (H > 100 ? 1.15 : 0.85)))} or more`, { l: s.l, r: s.l + Math.max(lead, 1), t: c.t, b: c.b }, "cramped");
    else if (down.length && lead < 1e9 && W < (view ?? 1e9) * 0.9) { const usual = median(down); if (lead < usual * 0.8 && usual < T * 4 && usual - lead > 3) say(2, usual / Math.max(lead, 1), `${n.name}: ${num(lead)} from its edge to the words, but ${num(usual)} between the things in it; the edge should be at least ${num(usual)}`, { l: s.l, r: s.l + lead, t: c.t, b: c.b }, "margin"); }
    // The title and its own line are a pair: nothing in the card may be nearer together than they are, but for the lines of one text.
    const q0 = n.rows[0], q1 = n.rows[1], A = q0[0], B1 = q1?.[0];
    if (n.rows.length >= 3 && W <= 720 && q0.length < 3 && A.kind === "words" && A.lines <= 2 && B1.kind === "words" && A.chars <= 80 && (A.heading || A.size > B1.size + 0.5 || A.weight > B1.weight && A.size >= B1.size || A.size === B1.size && A.ink !== B1.ink && B1.lines > 1)) {
      const own = q1.seen.t - q0.seen.b, after = []; n.rows.forEach((q, i) => { if (i < 2) return; const p = n.rows[i - 1], v = q.seen.t - p.seen.b; if (q.some((k) => k.button || k.kind === "surface" || k.kind === "group" && k.flow.some((o) => o.button)) || p[0].size !== q[0].size) after.push([v, p[0], q[0]]); });
      const least = after.length ? after.reduce((x, y) => (y[0] < x[0] ? y : x)) : null;
      if (least && least[0] > 0 && own > least[0] * 1.2 && own - least[0] > 3) say(2, own / least[0], `title ${A.name}: ${num(own)} to its own line, but only ${num(least[0])} from ${least[1].name} to ${least[2].name}; the title drifts off and the parts below stick together. Its line should be nearer than any part is to the next, ${num(Math.round(least[0] / 1.5))} to ${num(least[0])}`, between(q0.seen, q1.seen), "order");
    }
    // Equal air above and below, as seen: only where words are at both ends and the surface takes the height of its content.
    const top = first(n.rows[0][0]), end = last(n.rows.at(-1)[0]), mates = n.up?.flow?.filter((k) => k !== n && k.kind === "surface" && Math.abs(tall(k) - H) < 1 && Math.abs(k.seen.t - s.t) < 1) ?? [];
    if (n.hugs !== undefined && !mates.length && top.kind === "words" && end.kind === "words" && n.rows[0].length < 3 && pad.b < pad.t * 2) { const d = pad.t - pad.b; if (Math.abs(d) > Math.max(5, 0.35 * Math.max(pad.t, pad.b))) say(1, Math.abs(d) / Math.min(pad.t, pad.b), `${n.name}: ${num(pad.t)} above its first words and ${num(pad.b)} below its last, as seen; should be one number`, d > 0 ? { l: c.l, r: c.r, t: c.b, b: s.b } : { l: c.l, r: c.r, t: s.t, b: c.t }, "uneven"); }
  };
  visit(tree);

  // Titles and labels stand nearer to what follows them, help nearer to its field.
  const all = []; const list = (n) => { all.push(n); n.kids?.forEach(list); }; list(tree);
  const heads = new Map();
  for (const k of all) {
    if (k.kind !== "words" || k.out) continue;
    let gone = false; for (let up = k; up; up = up.up) if (up.out && !up.kids) gone = true; if (gone) continue;
    const under = near(k, 1), above = near(k, -1); if (!under) continue;
    const beside = k.up?.rows?.some((q) => q.length > 1 && q.includes(k)), label = k.label && !beside && (under.piece.kind === "field" || under.piece.button), head = !label && isHead(k, under.piece) && (k.heading || k.size > under.piece.size * 1.05 || k.weight > (under.piece.weight ?? 400));
    if (!label && !head || under.gap <= 0) continue;
    if (label || k.heading) { const key = label ? "label to field" : `title ${k.sign} of ${num(k.size)} to ${under.piece.kind === "words" ? `words of ${num(under.piece.size)}` : under.piece.kind === "surface" || isGroup(under.whole) ? `${under.piece.sign}` : `a ${under.piece.kind}`}`; heads.set(key, [...(heads.get(key) ?? []), { v: under.gap, k, u: under.piece, whole: under.whole }]); }
    if (label && under.gap > k.size * 1.75) say(2, under.gap / k.size, `label ${k.name}: ${num(under.gap)} from its field, should be ${num(Math.round(k.size * 0.6))} to ${num(Math.round(k.size))}`, between(k.seen, under.whole.seen), "lost");
    if (!above || above.ruled || above.gap < 0 || k.heading === 1 || under.ruled) continue;
    const bar = above.whole; if (flat && bar.kind === "surface" && bar.kids?.some((o) => o.kind === "words") ||/^(nav|header)$/.test(bar.tag) || bar.role === "navigation" || bar.out || bar.kind === "surface" && tall(bar) <= 140 && wide(bar) > (view ?? 1e9) * 0.6) continue;
    const eyebrow = above.piece.kind === "words" && above.piece.lines === 1 && above.piece.chars <= 60 && above.piece.size <= k.size && !above.piece.label && !above.whole.kids && (() => { const over = near(above.piece, -1); return !over || over.gap > above.gap * 1.2; })();
    const joined = !above.whole.kids && /icon|picture/.test(above.whole.kind) || eyebrow || isHead(above.piece, k) || above.piece.heading;
    if (!joined && above.gap < under.gap * (label ? 0.95 : 0.8) && under.gap - above.gap > 1.5) say(3, under.gap / Math.max(above.gap, 1), `${label ? "label " : "title "}${k.name}: ${num(above.gap)} to ${above.piece.name} above it, ${num(under.gap)} to what it names; it reads as the end of the part above. Above should be ${num(under.gap * 1.5)} or more`, between(above.whole.seen, k.seen), "heading");
    else if (!joined && label && above.gap < under.gap * 1.3) say(3, under.gap / Math.max(above.gap, 1), `label ${k.name}: ${num(above.gap)} to the field above, ${num(under.gap)} to its own; above should be ${num(under.gap * 1.5)} or more`, between(above.whole.seen, k.seen), "heading");
  }
  for (const k of all) { // words of help under a field
    if (k.kind !== "field" || !k.up) continue; const under = near(k, 1); if (!under || under.piece.kind !== "words" || under.piece.label || under.piece.heading || under.piece.size > (k.size ?? 14)) continue;
    if (!(k.helped && under.piece.at && k.helped.includes(under.piece.at)) && under.piece.size > (k.size ?? 14) - 0.5) continue;
    const next = near(under.piece, 1); if (next && next.gap > 0 && next.gap < under.gap * 1.2) say(3, under.gap / next.gap, `help ${under.piece.name}: ${num(under.gap)} below its field, ${num(next.gap)} above ${next.piece.name}; it reads as part of the next one`, between(k.seen, under.whole.seen), "heading");
  }
  // One relation, one distance, wherever it is on the page.
  const same = (name, list, slack) => {
    if (list.length < 3) return; const count = new Map(); for (const g of list) { const key = [...count.keys()].find((v) => Math.abs(v - g.v) <= slack) ?? g.v; count.set(key, (count.get(key) ?? 0) + 1); }
    const [usual, times] = [...count].sort((a, b) => b[1] - a[1])[0]; if (times < list.length * 0.65 || times < 2) return;
    for (const g of list) if (Math.abs(g.v - usual) > slack && Math.abs(g.v - usual) > usual * 0.15) say(1, Math.abs(g.v - usual) / Math.max(usual, 1), `${name}, ${g.k.name}: ${num(g.v)}, but ${num(usual)} in ${times} other places`, g.at ?? between(g.k.seen, g.whole.seen), "uneven");
  };
  // The small word over a group ("Today", "Earlier"): the space above it is one number too.
  const caps = new Map(); for (const k of all) { if (k.kind !== "words" || k.out || k.lines !== 1 || k.chars > 40 || k.heading && k.heading < 7 || !/\.\S/.test(k.sign ?? "") || k.button) continue; if (k.tag === "a") continue; const above = near(k, -1), under = near(k, 1); if (!above || !under || above.ruled || above.row || above.gap <= under.gap * 1.1 || above.piece.sign === k.sign || !under.whole.kids && under.piece.kind === "words" && under.piece.size === k.size) continue; const key = `${k.sign} ${num(k.size)}`; caps.set(key, [...(caps.get(key) ?? []), { v: above.gap, k, above }]); }
  for (const q of caps.values()) { if (q.length < 2) continue; const lo = q.reduce((a, b) => (b.v < a.v ? b : a)), hi = q.reduce((a, b) => (b.v > a.v ? b : a)); if (hi.v - lo.v > 4 && hi.v / lo.v > 1.2 && hi.v < lo.v * 3) say(1, hi.v / lo.v, `above ${hi.k.name}: ${num(hi.v)}, above ${lo.k.name}: ${num(lo.v)}; both begin a group of the same rank, should be one distance`, between(lo.above.whole.seen, lo.k.seen), "uneven"); }
  for (const [name, q] of heads) same(name.replace(/ h\d\./, " ").replace(/title .*? of/, "title of"), q, 1.5);
  const slot = gaps.filter((g) => g.relation === "icon to word" && g.code !== null && !g.pushed), sizes = new Set(slot.map((g) => `${g.a.up?.sign} ${num(g.b.size)}`));
  for (const z of sizes) same("icon to word", slot.filter((g) => `${g.a.up?.sign} ${num(g.b.size)}` === z).map((g) => ({ v: g.code, k: g.b, at: g.at })), 1);
  // One kind of container, one margin: containers beside each other, and those that share a class, wherever they are.
  const kinds = new Map(); for (const m of margins) { if (m.kind === "badge" || m.l.code < 1 || m.l.piece.centred || !/words|surface|field/.test(m.l.piece.kind)) continue; const key = `${m.kind} ${/card|dialog/.test(m.kind) ? "" : Math.round(tall(m.n) / 3)} ${/\.\S/.test(m.sign ?? "") ? m.sign : `${m.n.up?.name} ${m.sign}`} ${m.l.piece.kind}`; kinds.set(key, [...(kinds.get(key) ?? []), m]); }
  if (!flat) for (const q of kinds.values()) {
    const count = new Map(); for (const m of q) count.set(shown(m.l), (count.get(shown(m.l)) ?? 0) + 1); if (count.size < 2) continue;
    const [usual, times] = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]; if (q.length > 2 && times < q.length * 0.6) continue;
    for (const m of q) { const v = shown(m.l); if (Math.abs(v - usual) > 2) say(1, Math.max(v, usual) / Math.max(Math.min(v, usual), 1), `${m.name}: margin ${num(v)}, but ${num(usual)} in ${times === 1 ? `the other ${m.kind}` : `${times} other ${m.kind}s`} like it; one kind, one margin`, { l: m.n.seen.l, r: m.n.seen.l + Math.max(m.l.seen, 1), t: m.n.seen.t, b: m.n.seen.b }, "kind"); }
  }
  // The parts of a page, one under the other, begin on one margin.
  if (page) {
    const parts = [], said = (k) => leaves(k).filter((o) => o.kind === "words" && !o.centred && !o.out);
    const look = (n) => { for (const q of n.rows ?? []) { if (q.length > 1) continue; const k = q[0]; if (isGroup(k) && !/^(section|article|header|footer)$/.test(k.tag ?? "") && k.rows.length > 1 && k.flow.some((o) => isGroup(o) && (o.rows.length > 1 || o.tag === "section"))) look(k); else if (k.kind !== "surface" && wide(k) > 60) { const w = said(k); if (w.length) parts.push({ k, l: Math.min(...w.map((o) => o.seen.l)) }); } } }; look(tree);
    const count = new Map(); for (const q of parts) { const key = [...count.keys()].find((v) => Math.abs(v - q.l) <= 1.5) ?? q.l; count.set(key, (count.get(key) ?? 0) + 1); }
    const best = [...count].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 2 && best[1] >= parts.length * 0.6) for (const q of parts) { const d = Math.abs(q.l - best[0]); if (d > 1.5 && d <= 24) say(1, 1 + d / 16, `${q.k.name}: this part begins ${num(q.l)} from the page's edge, ${best[1]} others ${num(best[0])}; one page, one margin`, { l: 0, r: Math.max(q.l, 1), t: q.k.seen.t, b: q.k.seen.b }, "page"); }
    const w = said(tree).filter((k) => k.seen.l >= 0); if (w.length) { const l = Math.min(...w.map((k) => k.seen.l)), right = Math.min(...w.filter((k) => k.fills).map((k) => view - k.core.r), 1e9), top = Math.min(...w.map((k) => (k.core ?? k.seen).t)); margins.push({ kind: "page", name: "the page", l: { code: l, seen: l }, r: { code: right, seen: right, open: right > l * 2 || right < 0 }, t: { code: top, seen: top }, b: { code: 0, seen: 0, open: true } }); }
  }
  for (const c of cells) margins.push({ kind: c.kind, name: c.name, ...Object.fromEntries(Object.entries(c.pad).map(([k, v]) => [k, { code: v - (/[lr]/.test(k) || c.kind === "cell" ? c.line : 0), seen: v }])) });
  // The page's own margin, and lines that are too long to read.
  if (page) { const w = all.filter((k) => k.kind === "words" && !k.out && wide(k) > 8 && k.seen.l >= 0 && k.chars > 2), least = w.length ? w.reduce((a, k) => (k.seen.l < a.seen.l ? k : a)) : null, want = 16; let held = false; for (let up = least?.up; up; up = up.up) if (up.kind === "surface" && wide(up) < view * 0.9 || up.out) held = true; if (least && !held && least.seen.l < 10) say(2, want / Math.max(least.seen.l, 1), `${least.name}: ${num(least.seen.l)} from the window's edge, should be ${want} or more`, { l: 0, r: Math.max(least.seen.l, 1), t: least.seen.t, b: least.seen.b }, "margin"); }
  for (const k of all) if (k.kind === "words" && k.lines >= 3) { const c = k.chars / (k.lines - 0.4); if (c > 95) notes.push(`${k.name}: about ${Math.round(c)} letters a line; 45 to 75 read well, 80 is the most WCAG allows at AAA`); }

  faults.sort((a, b) => b.level - a.level || b.weight - a.weight);
  // Told once: a label that is too far down and the two groups that merge there are one fault, and so are ten bubbles alike.
  const overlap = (a, b) => Math.abs(a.t - b.t) < 3 && Math.abs(a.b - b.b) < 3 && a.l < b.r + 1 && b.l < a.r + 1, kept = [];
  for (const f of faults) {
    if (f.rule === "heading" && kept.some((k) => k.rule === "groups" && overlap(k.at, f.at)) || f.rule === "uneven" && kept.some((k) => k.rule === "lost" && overlap(k.at, f.at))) continue;
    const twin = kept.find((k) => alike(k) === alike(f)); if (twin) { if (!twin.also.some((q) => overlap(q, f.at)) && !overlap(twin.at, f.at)) twin.also.push(f.at); } else kept.push({ ...f, also: [] });
  }
  for (const f of kept) if (f.also.length) f.text += ` (and ${f.also.length} more like it)`;
  const scale = new Map(); for (const g of gaps) { if (g.pushed || g.value < 0 || g.meaning === "margin") continue; const key = `${g.meaning}|${g.relation}`, v = Math.round(g.code > 0 ? g.code : g.value); const m = scale.get(key) ?? new Map(); m.set(v, (m.get(v) ?? 0) + 1); scale.set(key, m); }
  const table = new Map(); for (const m of margins) { const v = ["l", "r", "t", "b"].map((k) => (m[k].open ? "–" : num(shown(m[k])))), fill = m.fill ? `${num(shown(m.fill.l))} / ${num(shown(m.fill.r))}` : undefined, key = `${m.kind}|${v}|${fill}`, e = table.get(key) ?? { kind: m.kind, left: v[0], right: v[1], top: v[2], bottom: v[3], filled: fill, times: 0, first: m.name }; e.times++; table.set(key, e); }
  return { faults: kept, margins: [...table.values()], notes: [...new Set(notes)], gaps, scale: [...scale].map(([k, m]) => ({ meaning: k.split("|")[0], relation: k.split("|")[1], values: [...m].sort((a, b) => b[1] - a[1]) })) };
};

/** A flat list of pieces with the shape each lies in (a picture's, or a lone SVG's) as the same tree. */
export const plant = (pieces, width, height) => {
  const made = new Map(), root = { kind: "surface", name: "the picture", seen: { l: 0, t: 0, r: width, b: height }, kids: [], scrolls: true };
  for (const p of pieces) {
    const box = { l: p.x, t: p.y, r: p.x + p.w, b: p.y + p.h }, words = p.kind === "words" && p.base !== undefined, top = words && p.cap > p.h ? p.cap : words ? (p.cap <= p.h && p.base - p.cap < p.y - 2 ? p.cap : p.base - p.cap) : p.y;
    const capTop = p.top ?? top, cap = words ? p.base - capTop : 0;
    made.set(p.n, { kind: p.kind === "shape" ? (p.w <= 24 && p.h <= 24 ? "icon" : "surface") : words ? "words" : "icon", name: p.name ?? `${p.kind} ${p.n}`, sign: p.kind, seen: words ? { l: p.x, r: p.x + p.w, t: capTop, b: p.base } : box, box: null, size: words ? p.size ?? Math.round(cap / 0.72) : undefined, weight: p.weight ?? 400, radius: p.r, lines: 1, chars: p.chars ?? (words ? Math.round(p.w / (cap * 0.72)) : 0), kids: p.kind === "shape" && (p.w > 24 || p.h > 24) ? [] : undefined, hugs: undefined });
  }
  for (const p of pieces) { const up = made.get(p.in) ?? root; (up.kids ?? root.kids).push(made.get(p.n)); }
  // Rows of running words: one size, one left edge, a line apart. In a picture they are separate pieces; they are one.
  const fold = (n) => { if (!n.kids) return; const out = []; for (const k of n.kids.sort((a, b) => a.seen.t - b.seen.t)) { const o = out.findLast?.((q) => q.kind === "words" && k.kind === "words" && Math.abs(q.seen.l - k.seen.l) < 1.5 && Math.abs(q.size - k.size) < 1.1 && k.seen.b - q.seen.b < k.size * 1.65 && k.seen.b - q.seen.b > k.size && (q.seen.r - q.seen.l) > (n.seen.r - n.seen.l) * 0.6); if (o) { o.seen.b = k.seen.b; o.seen.r = Math.max(o.seen.r, k.seen.r); o.lines++; o.chars += k.chars; } else out.push(k); } n.kids = out; out.forEach(fold); };
  fold(root);
  // An empty shape as high as a control is a field, and the words right above it, on its left edge, are its label.
  const name = (n) => { if (!n.kids) return; for (const f of n.kids) if (f.kind === "surface" && !f.kids.length && wide(f) >= 120 && tall(f) >= 24 && tall(f) <= 56) { f.kind = "field"; delete f.kids; f.size = 14; const l = n.kids.filter((k) => k.kind === "words" && k.seen.b < f.seen.t && f.seen.t - k.seen.b < 60 && Math.abs(k.seen.l - f.seen.l) < 4).sort((a, b) => b.seen.b - a.seen.b)[0]; if (l && !l.label) l.label = true; } n.kids.forEach(name); };
  name(root); return { tree: root, width, height, flat: true };
};

/** Runs in the page. Lays every distance over it as a bar in the colour of its meaning, and rings what is off. */
export const DRAW = (bars, rings, unit, origin, legend) => {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), make = (t, a, up = svg) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); up.append(e); return e; };
  const W = Math.max(document.documentElement.scrollWidth, innerWidth), H = Math.max(document.documentElement.scrollHeight, innerHeight);
  const host = document.createElement("div"); host.setAttribute("data-spacing-overlay", ""); host.style.cssText = "all:initial;position:absolute;left:0;top:0;z-index:2147483647;pointer-events:none"; host.attachShadow({ mode: "open" }).append(svg); svg.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:2147483647;pointer-events:none;max-width:none`; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const put = (q) => ({ x: q.l * unit + origin[0], y: q.t * unit + origin[1], width: Math.max(1, (q.r - q.l) * unit), height: Math.max(1, (q.b - q.t) * unit) });
  const taken = [];
  for (const [at, colour, say, way] of bars) {
    const r = put(at); if (way === "across") { const h = Math.min(r.height, 10 * unit); r.y += (r.height - h) / 2; r.height = h; } else { const w = Math.min(r.width, 22 * unit); r.width = w; }
    make("rect", { ...r, fill: colour, "fill-opacity": .55 });
    const small = 8 * Math.max(1, unit * .8), w = say.length * small * .62 + 3, tx = way === "across" ? r.x + r.width / 2 - w / 2 : r.x + r.width + 1, ty = way === "across" ? r.y - small - 1 : r.y + r.height / 2 - small / 2 - .5;
    if (taken.some((q) => q[0] < tx + w && tx < q[0] + q[2] && q[1] < ty + small + 1 && ty < q[1] + q[3])) continue; taken.push([tx, ty, w, small + 1]);
    make("rect", { x: tx, y: ty, width: w, height: small + 1, rx: 2, fill: colour }); const t = make("text", { x: tx + w / 2, y: ty + small - .8, "text-anchor": "middle", style: `font:500 ${small}px Helvetica,Arial,sans-serif;letter-spacing:0;fill:#fff` }); t.textContent = say;
  }
  rings.forEach(([at, n]) => { const r = put(at); make("rect", { x: r.x - 2, y: r.y - 2, width: r.width + 4, height: r.height + 4, rx: 3, fill: "none", stroke: "#e5002b", "stroke-width": 1.5 }); make("circle", { cx: r.x + r.width + 3, cy: r.y - 3, r: 7, fill: "#e5002b" }); const t = make("text", { x: r.x + r.width + 3, y: r.y, "text-anchor": "middle", style: "font:700 9px Helvetica,Arial,sans-serif;letter-spacing:0;fill:#fff" }); t.textContent = n; });
  if (legend) { const y = H, w = Math.max(...legend.map((l) => l[1].length)) * 6 + 40; svg.style.height = `${H + legend.length * 18 + 16}px`; svg.setAttribute("viewBox", `0 0 ${W} ${H + legend.length * 18 + 16}`); make("rect", { x: 0, y, width: W, height: legend.length * 18 + 16, fill: "#fff" }); legend.forEach(([c, s], i) => { make("rect", { x: 16, y: y + 11 + i * 18, width: 12, height: 10, rx: 2, fill: c }); const t = make("text", { x: 36, y: y + 20 + i * 18, style: "font:12px Helvetica,Arial,sans-serif;letter-spacing:0;fill:#222" }); t.textContent = s; }); }
  document.documentElement.append(host); return [W, H + (legend ? legend.length * 18 + 16 : 0)];
};

/* ── A browser of its own ─────────────────────────────────────────────────── */

const chrome = () => [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => p && fs.existsSync(p));

/** Opens one hidden browser. `look` reads a page in it, one after the other; `close` ends it. */
export const browser = async () => {
  const bin = chrome(); if (!bin) throw Error("no Chrome found: set CHROME to its path, or run READ with your own browser tool");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spacing-")), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const run = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--hide-scrollbars", "--no-first-run", "--mute-audio", "about:blank"], { stdio: "ignore" });
  let port; for (let i = 0; i < 100 && !port; i++) { try { port = fs.readFileSync(path.join(dir, "DevToolsActivePort"), "utf8").split("\n")[0]; } catch { await wait(100); } }
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"), ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r)); let id = 0, loaded = () => {}; const open = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)(d); open.delete(d.id); } else if (d.method === "Page.loadEventFired") loaded(); };
  const send = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const eva = async (expression) => { const got = (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result; if (got.exceptionDetails) throw Error(got.exceptionDetails.exception?.description ?? "the page threw"); return got.result.value; };
  await send("Page.enable");
  const shot = async (file, [x, y, w, h], scale = 2) => { const got = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale } }); if (!got.result) throw Error(got.error?.message); fs.writeFileSync(file, Buffer.from(got.result.data, "base64")); };
  const look = async (target, { inside, nth = 1, size: [width, height] = [1280, 900], dark = false, draw, shot: plain, before, legend = true } = {}) => {
    let url = /^[a-z]+:\/\//i.test(target) ? target : pathToFileURL(path.resolve(target)).href; const lone = /\.svg$/i.test(target) && !/^https?:/i.test(target);
    if (lone) { const f = path.join(dir, "lone.html"); fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${fs.readFileSync(target.replace(/^file:\/\//, ""), "utf8").replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>/gi, "")}`); url = pathToFileURL(f).href; }
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
    const load = new Promise((r) => (loaded = r)), went = await send("Page.navigate", { url }); if (went.result?.errorText) throw Error(`${url}: ${went.result.errorText}`);
    await Promise.race([load, wait(15000)]); await eva("Promise.race([document.fonts?.ready,new Promise(r=>setTimeout(r,3000))]).then(()=>new Promise(r=>setTimeout(r,400)))");
    if (before) { await eva(before); await wait(200); }
    let got, last; for (let i = 0; i < 12; i++) { got = await eva(lone ? `(${FLAT})()` : `(${READ})(${JSON.stringify(inside ?? null)},${nth})`); const now = JSON.stringify(got); if (now === last) break; last = now; await wait(400); }
    if (got.error) throw Error(got.error);
    if (lone) got = { ...plant(got.pieces, got.width, got.height), unit: 1, origin: [0, 0] };
    const verdict = judge(got), [ox, oy] = got.origin, m = 8, part = inside ? [Math.max(0, ox - m), Math.max(0, oy - m), got.width * got.unit + 2 * m, got.height * got.unit + 2 * m] : null;
    if (plain) await shot(plain, part ?? [0, 0, width, Math.min(await eva("document.documentElement.scrollHeight"), 6000)]);
    if (draw) {
      const bars = verdict.gaps.filter((g) => !g.pushed && g.value >= 1).map((g) => [g.at, MEANING[g.meaning][0], num(g.code > 0 ? g.code : g.value), g.way]), rings = verdict.faults.flatMap((f, i) => [f.at, ...f.also].map((q) => [q, i + 1]));
      const full = await eva(`(${DRAW})(${JSON.stringify(bars)},${JSON.stringify(rings)},${got.unit},${JSON.stringify(got.origin)},${JSON.stringify(inside || !legend ? null : Object.values(MEANING))})`);
      await shot(draw, part ?? [0, 0, width, Math.min(full[1], 6000)]);
    }
    return { ...got, ...verdict };
  };
  const close = async () => { ws.close(); const gone = new Promise((r) => run.on("exit", r)); run.kill(); await Promise.race([gone, wait(2000)]); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); };
  return { look, close, eva, shot };
};

export const report = ({ faults, notes, scale, margins = [] }) => {
  const out = ["What each distance means here, and how often (the gap in the code; as seen where there is none):"]; const wide = Math.max(...scale.map((s) => s.relation.length), 10);
  for (const m of Object.keys(MEANING)) for (const s of scale.filter((q) => q.meaning === m)) out.push(`  ${m.padEnd(9)}${s.relation.padEnd(wide + 2)}${s.values.slice(0, 7).map(([v, n]) => `${v}${n > 1 ? ` ×${n}` : ""}`).join(", ")}${s.values.length > 7 ? `, and ${s.values.length - 7} more` : ""}`);
  const order = ["page", "dialog", "card", "notice", "popover", "sidebar", "toolbar", "row", "cell", "field", "button", "badge"];
  if (margins.length) {
    out.push("\nMargins, from content to edge (left / right, top / bottom; – where the content is centred or doesn't reach):");
    for (const kind of order) { const q = margins.filter((m) => m.kind === kind).sort((a, b) => b.times - a.times); for (const m of q.slice(0, 6)) out.push(`  ${kind.padEnd(9)}${`${m.left} / ${m.right}`.padEnd(13)}${`${m.top} / ${m.bottom}`.padEnd(13)}${m.times > 1 ? `×${m.times}  ` : ""}${m.first}${m.filled ? `, its filled pieces ${m.filled}` : ""}`); if (q.length > 6) out.push(`  ${kind.padEnd(9)}and ${q.length - 6} more`); }
  }
  out.push(faults.length ? "\nDoesn't fit its meaning, what matters most first:" : "\nDoesn't fit its meaning: nothing");
  faults.forEach((f, i) => out.push(`  ${String(i + 1).padStart(2)}  ${f.matters.padEnd(16)}${f.text}`));
  if (notes.length) out.push("\nTo look at:", ...notes.map((n) => `  ${n}`));
  return out.join("\n");
};

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), take = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf(k); return i >= 0 && !!args.splice(i, 1); };
  const o = { inside: take("--in"), nth: +(take("--nth") ?? 1), size: (take("--size") ?? "1280x900").split("x").map(Number), draw: take("--draw"), shot: take("--shot"), dark: flag("--dark") }, out = take("--json");
  if (!args[0]) { console.error('node spacing.mjs URL-or-FILE [--in ".card"] [--nth 1] [--size 1280x900] [--dark] [--draw OUT.png] [--shot OUT.png] [--json OUT.json]'); process.exit(2); }
  let b; try {
    let got;
    if (/\.json$/.test(args[0])) { const { pieces } = JSON.parse(fs.readFileSync(args[0], "utf8")); got = judge(plant(pieces, Math.max(...pieces.map((p) => p.x + p.w)), Math.max(...pieces.map((p) => p.y + p.h)))); }
    else { b = await browser(); got = await b.look(args[0], o); }
    console.log(report(got));
    if (out) fs.writeFileSync(out, JSON.stringify({ faults: got.faults, margins: got.margins, notes: got.notes, scale: got.scale, gaps: got.gaps.map(({ meaning, relation, value, code, way, at }) => ({ meaning, relation, value, code, way, at })) }, null, 1));
    process.exitCode = 0;
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { await b?.close(); }
}
