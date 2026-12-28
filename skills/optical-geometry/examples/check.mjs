#!/usr/bin/env node
/* Does page.mjs still judge right? Small cards with a known answer: what has to be found, and what must not be. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { judge, read } from "../scripts/page.mjs";

const here = path.dirname(new URL(import.meta.url).pathname), dir = fs.mkdtempSync(path.join(os.tmpdir(), "check-"));
const css = `<!doctype html><meta charset=utf-8><style>body{margin:0;font:13px/16px Helvetica,Arial}.c{position:relative;width:320px;height:200px;background:#242428;color:#fff;border-radius:28px}.c>*{position:absolute}.b{left:8px;bottom:8px;width:304px;height:40px;border-radius:20px;background:#fff}.p{left:136px;top:60px;width:48px;height:48px;border-radius:24px;background:#fff}svg{position:absolute;top:12px}</style>`;
const words = (...q) => `<div class=c>${q.map(([x, y, t]) => `<span style="left:${x}px;top:${y}px">${t}</span>`).join("")}</div>`;
const play = (x) => `<div class=c><div class=p><svg width=24 height=24 viewBox="0 0 24 24" style="left:${x}px"><path d="M4 3v18l16-9z" fill="#111"/></svg></div></div>`;
const cases = [
  ["card 30, button 12: both have to move", `<div class=c style="border-radius:30px"><div class=b style="border-radius:12px"></div></div>`, [/corner 12, should be 20.*should be 28 instead of 30/]],
  ["card 30, button already 20: the card has to move", `<div class=c style="border-radius:30px"><div class=b></div></div>`, [/should be 28 instead of 30/]],
  ["only the bottom corners are wrong", `<div class=c><div class=b style="border-radius:20px 20px 12px 12px"></div></div>`, [/corner 12, should be 20/]],
  ["the right card, drawn 1.5 times larger", `<div class=c style="transform:scale(1.5);transform-origin:0 0"><div class=b></div></div>`, []],
  ["words made pale by what is round them", `<div class=c><div style="left:20px;top:20px;opacity:.3">Pale words</div></div>`, [/contrast/]],
  ["play triangle centred by its box", play(12), [/too far left, by its weight/]],
  ["play triangle centred by its weight", play(14.67), []],
  ["play triangle halfway between the two", play(13.33), []],
  ["an indented list", words([20, 20, "Fruit"], [36, 44, "Apple"], [36, 68, "Pear"]), []],
  ["a title with its line, then rows", words([20, 20, "Title"], [20, 38, "Line"], [20, 74, "Row one"], [20, 102, "Row two"]), []],
  ["rows neither one distance nor two groups", words([20, 20, "Title"], [20, 38, "Line"], [20, 60, "Row one"], [20, 82, "Row two"]), [/18 then 22 apart/]],
];
const five = [/corner 12, should be 20/, /31 then 25 apart/, /left edge of/, /right edge of/, /contrast 3\.47/];
const jobs = [
  ...cases.map(([name, body, want], n) => { const f = path.join(dir, `${n}.html`); fs.writeFileSync(f, css + body); return [name, f, ".c", want]; }),
  ...["html", "svg"].flatMap((k) => [[`card-off.${k}`, path.join(here, `card-off.${k}`), k === "html" ? ".card" : undefined, five], [`card-right.${k}`, path.join(here, `card-right.${k}`), k === "html" ? ".card" : undefined, []]]),
];
let bad = 0;
const work = async () => { for (let j; (j = jobs.shift()); ) { const [name, file, inside, want] = j, { faults } = judge(await read(file, inside)), ok = faults.length === want.length && want.every((w) => faults.some((f) => w.test(f.text))); if (!ok) bad++; console.log(`${ok ? "right" : "WRONG"}  ${name}${ok ? "" : `\n       found: ${faults.map((f) => f.text).join(" | ") || "nothing"}`}`); } };
await Promise.all([work(), work(), work(), work()]);
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `\n${bad} wrong` : "\nall right"); process.exit(bad ? 1 : 0);
