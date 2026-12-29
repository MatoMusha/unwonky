#!/usr/bin/env node
/* Checks the whole repo in one go: node check.mjs
   The files that install it, each skill's head, every link between files, the example screens, and both scripts on
   examples with known answers. Needs Node 22 and Chrome; with Python and Pillow the picture part too. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.dirname(new URL(import.meta.url).pathname), at = (...p) => path.join(root, ...p), read = (...p) => fs.readFileSync(at(...p), "utf8");
let bad = 0; const tell = (ok, what, more = "") => { if (!ok) bad++; console.log(`${ok ? "right" : "WRONG"}  ${what}${ok || !more ? "" : `\n       ${more}`}`); };

const plugin = JSON.parse(read(".claude-plugin", "plugin.json")), market = JSON.parse(read(".claude-plugin", "marketplace.json"));
tell(/^\d+\.\d+\.\d+$/.test(plugin.version) && market.plugins[0].name === plugin.name && plugin.license === "MIT", `plugin ${plugin.name} ${plugin.version}`);
const skills = fs.readdirSync(at("skills")).filter((s) => fs.existsSync(at("skills", s, "SKILL.md")));
for (const s of skills) {
  const [, head] = read("skills", s, "SKILL.md").split(/^---$/m), name = head.match(/^name: (.*)$/m)?.[1], says = head.match(/^description: (.*)$/m)?.[1] ?? "";
  tell(name === s && says.length > 60 && says.length <= 1024, `skill ${s}: name and description`, `${name}, ${says.length} letters`);
  tell(read("README.md").includes(`## ${s}`) && plugin.description.includes(s) && market.plugins[0].description.includes(s), `skill ${s}: in the README and in both plugin files`);
}
const texts = ["README.md", ...skills.flatMap((s) => fs.readdirSync(at("skills", s)).filter((f) => f.endsWith(".md")).map((f) => path.join("skills", s, f)))], lost = [];
for (const f of texts) for (const m of read(f).matchAll(/\]\((?!https?:)([^)#]+)[^)]*\)|src="([^"]+)"/g)) if (!fs.existsSync(at(path.dirname(f), m[1] ?? m[2]))) lost.push(`${f}: ${m[1] ?? m[2]}`);
tell(!lost.length, `links between ${texts.length} texts`, lost.join(", "));

const run = (what, cmd, args, cwd) => { const got = spawnSync(cmd, args, { cwd: at(cwd), encoding: "utf8" }), lines = got.stdout.split("\n"), n = lines.filter((l) => l.startsWith("right")).length; tell(got.status === 0, `${what}${n ? `: ${n} examples` : ""}`, lines.filter((l) => l && !l.startsWith("right")).join("\n       ") + got.stderr); };
const before = fs.readdirSync(at("skills/spacing/examples")).filter((f) => f.endsWith(".html")).map((f) => read("skills/spacing/examples", f)).join();
run("spacing: the example screens are drawn", "node", ["make.mjs"], "skills/spacing/examples");
tell(before === fs.readdirSync(at("skills/spacing/examples")).filter((f) => f.endsWith(".html")).map((f) => read("skills/spacing/examples", f)).join(), "spacing: the screens in the repo are the ones make.mjs draws");
run("spacing: margins and distances", "node", ["check.mjs"], "skills/spacing/examples");
run("optical-geometry: curves, insets, alignment", "node", ["check.mjs"], "skills/optical-geometry/examples");
if (spawnSync("python3", ["-c", "import PIL"]).status === 0) run("optical-geometry: a picture is measured", "python3", ["scripts/geometry.py", "measure", "examples/panel-good.json"], "skills/optical-geometry");
else console.log("left out  the picture part: python3 with Pillow isn't here");
console.log(bad ? `\n${bad} wrong` : "\nall right"); process.exit(bad ? 1 : 0);
