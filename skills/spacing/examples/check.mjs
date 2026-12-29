#!/usr/bin/env node
/* Does spacing.mjs still judge right? Screens and small pieces with a known answer: what has to be found, in light and
   dark, and that nothing is said about the right ones. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { browser, judge, plant } from "../scripts/spacing.mjs";
const here = path.dirname(new URL(import.meta.url).pathname), dir = fs.mkdtempSync(path.join(os.tmpdir(), "check-"));
const screens = {
  settings: [/title “Privacy”: 20.*reads as the end of the part above/, /icon and .*2\.3 apart/, /title of 16.*“Privacy”: 35, but 27/],
  card: [/sides need more.*1 more like it/, /7 from its edge to the words, but 20/, /only 3 apart/, /“Room” to “Breakfast”|“Breakfast” to “City tax”/],
  form: [/“Team” and “City”.*they merge/, /“Name” and “Email”: 4 \(9 as seen\).*they merge/, /“Email” and “Team”.*they merge/, /label “City”: 35 from its field/],
  list: [/“Lena Ortiz” and “Tom Berger”.*they merge.*2 more/, /“People”: 6 from the window/],
  chat: [/they merge/, /words are 4 from the side/],
  order: [/margin 20 on the left and 8 on the right/, /margin 28 on the left and 12 on the right/],
  account: [/“Letters”.*begins 36 from the page's edge, \d others 24/, /margin 8, but 16 in the other card like it/],
};
const css = `<!doctype html><meta charset=utf-8><style>*{margin:0;padding:0;box-sizing:border-box}body{padding:32px;width:600px;font:14px/20px Helvetica,Arial;background:#fff;color:#111}h2{font-size:18px;line-height:24px}h3{font-size:14px}.c{background:#eee;border-radius:12px;width:300px}</style>`;
const small = [
  ["a heading in the middle between two parts", `<h2>One</h2><p style="margin-top:12px">Words of the first part.</p><h2 style="margin-top:12px">Two</h2><p style="margin-top:20px">Words of the second part.</p>`, [/title “Two”: 2\d.*reads as the end of the part above/]],
  ["the same, nearer to what follows", `<h2>One</h2><p style="margin-top:8px">Words of the first part.</p><h2 style="margin-top:28px">Two</h2><p style="margin-top:8px">Words of the second part.</p>`, []],
  ["a small line above a title belongs to it", `<h2>One</h2><p style="margin-top:8px">Words of the first part.</p><p style="margin-top:32px;font-size:12px">Chapter</p><h2>Two</h2><p style="margin-top:12px">Words of the second part.</p>`, []],
  ["edge smaller than the space inside", `<div class=c style="padding:12px"><p>Name of it</p><p style="margin-top:24px">First words of it</p><p style="margin-top:24px">Other words of it</p></div>`, [/12 from its edge to the words, but 24 between/]],
  ["a title that drifts off its own line", `<div class=c style="padding:16px"><p style="font-size:16px">Send it now?</p><p style="margin-top:20px">To three people</p><p style="margin-top:8px;font-size:12px">It can't be called back.</p><button style="margin-top:8px;height:32px;width:100%;border:0;background:#111;color:#fff">Send</button></div>`, [/title “Send it now\?”: 30.*drifts off/]],
  ["the word over a group, with two distances", `<style>.k{font-size:12px;margin-bottom:6px}</style><p class=k>Now</p><div><p>One</p><small>Its line</small></div><p class=k style="margin-top:32px">Today</p><div><p>Two</p><small>Its line</small></div><p class=k style="margin-top:20px">Earlier</p><div><p>Three</p><small>Its line</small></div>`, [/above “Today”: 4\d.*above “Earlier”: 3\d/]],
  ["a card whose words don't reach the right edge", `<div class=c style="padding:16px;display:flex;flex-direction:column;align-items:flex-start"><p>Short</p><p style="margin-top:8px">Also short</p></div>`, []],
  ["a sign at the right edge brings its own air", `<div class=c style="padding:8px 8px 8px 16px;height:64px;display:flex;justify-content:space-between;align-items:center"><p>Saved for later</p><button aria-label="Close" style="width:28px;height:28px;border:0;border-radius:14px;background:#ccc"></button></div>`, []],
  ["a button with its word off the middle", `<button style="border:0;background:#111;color:#fff;height:36px;padding:0 12px 0 24px">Send it</button>`, [/margin 24 on the left and 12 on the right/]],
  ["a full-width button with its word in the middle", `<div class=c style="padding:8px"><button style="display:block;width:100%;height:36px;line-height:36px;padding:0;border:0;background:#111;color:#fff">Send it</button></div>`, []],
  ["one kind of card with two margins", ["16px", "16px", "16px 24px"].map((p, i) => `<div class=c style="padding:${p};margin-top:16px"><p>Card number ${i + 1} of its kind</p><p style="margin-top:8px">And its line</p></div>`).join(""), [/margin 24, but 16 in 2 other cards like it/]],
  ["words low in their card", `<div class=c style="padding:28px 16px 6px"><p>Some words that lie in a card and run over two lines of it.</p><p style="margin-top:8px">And the last ones.</p></div>`, [/above its first words and .* below its last/]],
  ["a list whose rows are one distance", `<div class=c style="padding:16px">${["Apple", "Pear", "Plum"].map((w) => `<p style="margin-bottom:8px">${w}</p>`).join("")}</div>`.replace(/margin-bottom:8px">Plum/, `">Plum`), []],
  ["a line between two parts does the parting", `<div><h2>One</h2><p style="margin-top:12px">Words.</p></div><hr style="margin:6px 0"><div><h2>Two</h2><p style="margin-top:12px">Words.</p></div>`, []],
  ["words drawn 2 times larger", `<div style="zoom:2;width:260px"><div class=c style="width:240px;padding:14px"><h3>Title of it</h3><p style="margin-top:4px">Its words</p></div></div>`, []],
  ["pairs in a row that merge", `<div style="display:flex;gap:8px">${["Files", "People"].map((w) => `<span style="display:flex;gap:9px"><i style="width:14px;height:14px;background:#777"></i><span>${w}</span></span>`).join("")}</div>`, [/one can't tell what belongs to what/]],
];
const b = await browser(); let bad = 0;
const tell = (name, { faults }, want) => { const ok = faults.length === want.length && want.every((w) => faults.some((f) => w.test(f.text))); if (!ok) bad++; console.log(`${ok ? "right" : "WRONG"}  ${name}${ok ? "" : `\n       found: ${faults.map((f) => f.text).join("\n              ") || "nothing"}`}`); };
for (const [name, want] of Object.entries(screens)) for (const dark of [false, true]) for (const kind of ["right", "off"]) tell(`${name}, ${kind}, ${dark ? "dark" : "light"}`, await b.look(path.join(here, `${name}-${kind}.html`), { size: [700, 700], dark }), kind === "off" ? want : []);
for (const [i, [name, body, want]] of small.entries()) { const f = path.join(dir, `${i}.html`); fs.writeFileSync(f, css + body); tell(name, await b.look(f, { size: [700, 700] }), want); }
// The same form read from a picture of it (geometry.py lines): fewer kinds are known, the labels are still told.
for (const kind of ["right", "off"]) { const { pieces } = JSON.parse(fs.readFileSync(path.join(here, `form-${kind}-picture.json`), "utf8")); tell(`form, ${kind}, from a picture`, judge(plant(pieces, 480, 520)), kind === "off" ? [/label.*35 to what it names/, /label.*8\.5 to/, /label.*12\.5 to/, /35 from its field/] : []); }
await b.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `\n${bad} wrong` : "\nall right"); process.exit(bad ? 1 : 0);
