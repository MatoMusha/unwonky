#!/usr/bin/env node
/* Draws the seven example screens, each right and with faults: the words and pieces are the same, only distances differ. */
import fs from "node:fs";
import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname);
const base = `:root{color-scheme:light dark;--bg:#fff;--pane:#f4f4f6;--ink:#17171a;--quiet:#5f5f68;--edge:#8b8b95;--main:#1d5fd1;--on:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#151517;--pane:#232327;--ink:#f3f3f5;--quiet:#a9a9b3;--edge:#7b7b86;--main:#8db8ff;--on:#0d1a30}}
*{box-sizing:border-box;margin:0;padding:0}body{font:14px/20px Helvetica,Arial,sans-serif;background:var(--bg);color:var(--ink)}
h1{font-size:24px;line-height:30px}h2{font-size:16px;line-height:22px}small{font-size:12px;line-height:16px;color:var(--quiet);display:block}
button{font:inherit;border:0;border-radius:8px;height:36px;padding:0 16px;background:var(--pane);color:inherit}button.main{background:var(--main);color:var(--on)}
input[type=text],input[type=email]{font:inherit;height:36px;width:100%;border:1px solid var(--edge);border-radius:8px;padding:0 12px;background:transparent;color:inherit}
svg{display:block;flex:none;fill:none;stroke:currentColor;stroke-width:1.5}`;
const icon = { bell: "M4 12h8l-1-2V7a3 3 0 0 0-6 0v3zM7 14h2", lock: "M4 7h8v7H4zM6 7V5a2 2 0 0 1 4 0v2", sun: "M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M8 1v2M8 13v2M1 8h2M13 8h2" };
const pic = (k) => `<svg width="16" height="16" viewBox="0 0 16 16"><path d="${icon[k]}"/></svg>`;

const screens = {
  settings: {
    css: `main{width:640px;padding:40px 32px}section{margin-top:40px}h1+section{margin-top:32px}.row{display:flex;align-items:center;gap:8px;margin-top:16px}.row div{flex:1}.row input{width:16px;height:16px}`,
    html: `<main><h1>Settings</h1>${[["Notices", [["bell", "Messages", "When somebody writes to you"], ["sun", "Morning summary", "Once a day, at eight"]]], ["Privacy", [["lock", "Lock after ten minutes", "Asks for your password again"], ["lock", "Hide names in notices", "On the lock screen only"]]], ["Look", [["sun", "Follow the system", "Light by day, dark by night"], ["sun", "Larger words", "One step up everywhere"]]]].map(([t, rows]) => `<section><h2>${t}</h2>${rows.map(([i, a, b]) => `<div class="row">${pic(i)}<div><p>${a}</p><small>${b}</small></div><input type="checkbox" aria-label="${a}"></div>`).join("")}</section>`).join("")}</main>`,
    off: `section:nth-of-type(2){margin-top:12px}section:nth-of-type(2) h2{margin-bottom:24px}section:nth-of-type(3) .row{gap:2px}`,
  },
  card: {
    css: `main{padding:32px;display:flex}.card{width:320px;background:var(--pane);border-radius:16px;padding:20px}.card p{margin-top:8px}.card ul{list-style:none;margin-top:20px}.card li{display:flex;justify-content:space-between}.card li+li{margin-top:12px}.do{display:flex;gap:8px;margin-top:24px}.do button{background:var(--bg)}.do button.main{background:var(--main)}`,
    html: `<main><div class="card"><h2>Two nights in Porto</h2><p>A small house near the river, with breakfast.</p><ul><li><span>Room</span><span>€180</span></li><li><span>Breakfast</span><span>€24</span></li><li><span>City tax</span><span>€8</span></li></ul><div class="do"><button class="main">Book</button><button>Save for later</button></div></div></main>`,
    off: `.card{padding:7px}.card li:nth-child(3){margin-top:16px}.do{gap:3px}.do button{padding:0 5px}`,
  },
  form: {
    css: `main{width:480px;padding:32px}form{margin-top:32px}.f+.f{margin-top:24px}label{display:block;margin-bottom:8px}.f small{margin-top:4px}.do{display:flex;gap:8px;margin-top:32px}`,
    html: `<main><h1>Create an account</h1><form>${[["name", "Name", "text", ""], ["mail", "Email", "email", "We only write when something needs you."], ["team", "Team", "text", "You can change it later."], ["city", "City", "text", ""]].map(([id, l, t, h]) => `<div class="f"><label for="${id}">${l}</label><input id="${id}" type="${t}"${h ? ` aria-describedby="${id}-h"` : ""}>${h ? `<small id="${id}-h">${h}</small>` : ""}</div>`).join("")}<div class="do"><button class="main">Create account</button><button>Cancel</button></div></form></main>`,
    off: `.f+.f{margin-top:4px}label{margin-bottom:12px}.f:nth-child(4) label{margin-bottom:30px}`,
  },
  list: {
    css: `main{width:520px;padding:32px 24px}h1{margin-bottom:24px}.p{display:flex;gap:12px;align-items:center}.p+.p{margin-top:20px}.a{width:36px;height:36px;border-radius:18px;background:var(--pane)}.p div{flex:1}time{font-size:12px;color:var(--quiet)}.p small{margin-top:0}`,
    html: `<main><h1>People</h1>${[["Lena Ortiz", "Sent the drawings", "09:12"], ["Tom Berger", "Will be late on Friday", "08:40"], ["Ida Holm", "Asked for the invoice", "Mon"], ["Sam Reed", "Shared a folder", "Sun"]].map(([a, b, c]) => `<div class="p"><i class="a"></i><div><p>${a}</p><small>${b}</small></div><time>${c}</time></div>`).join("")}</main>`,
    off: `main{padding-left:6px}.p{display:block}.a,time{display:none}.p small{margin-top:12px}.p+.p{margin-top:8px}`,
  },
  chat: {
    css: `main{width:560px;padding:24px}.m{max-width:360px;background:var(--pane);border-radius:16px;padding:8px 12px}.m+.m{margin-top:4px}.me{margin-left:auto;background:var(--main);color:var(--on);width:fit-content}.t{margin-top:24px}h2{margin-bottom:16px}.w{display:flex;gap:8px;margin-top:32px}.w input{flex:1}`,
    html: `<main><h2>Ida Holm</h2><div class="t"><p class="m">Is the hall free on Saturday?</p><p class="m">We need it from ten until four, with forty chairs.</p></div><div class="t"><p class="m me">Yes, all day.</p><p class="m me">I can put the chairs out on Friday.</p></div><div class="t"><p class="m">Perfect, thank you.</p><p class="m">See you then!</p></div><div class="w"><input type="text" aria-label="Message" placeholder="Message"><button class="main">Send</button></div></main>`,
    off: `.m{padding:10px 4px}.t{margin-top:14px}.m+.m{margin-top:14px}`,
  },
  order: { // margins of a card: one number at the sides, the same air above and below, a filled button nearer than words
    css: `main{padding:32px}.card{width:340px;background:var(--pane);border-radius:20px;padding:16px 0 8px}.card>*{margin:0 20px}.card p{margin-top:4px;color:var(--quiet)}.card dl{margin-top:12px;display:grid;gap:8px}.card dl div{display:flex;justify-content:space-between}.card .do{margin:16px 8px 0;display:grid;gap:8px}.do button{border-radius:12px;background:var(--bg)}.do .main{background:var(--main)}.note{width:340px;margin-top:24px;background:var(--pane);border-radius:16px;padding:16px 20px}.note p{margin-top:4px}`,
    html: `<main><div class="card"><h2>Pay for the bicycle?</h2><p>The repair is done, you can fetch it today.</p><dl><div><dt>Brakes</dt><dd>€48</dd></div><div><dt>Chain</dt><dd>€16</dd></div></dl><div class="do"><button class="main">Pay €64</button><button>Not now</button></div></div><div class="note"><h2>Open until six</h2><p>Ring the bell at the side door if nobody is there.</p></div></main>`,
    off: `.card h2,.card p,.card dl{margin-right:8px}.note{padding:16px 12px 16px 28px}`,
  },
  account: { // margins of a page: every part begins on one line, and cards of one kind hold their words alike
    css: `main{width:640px;padding:32px 24px}h1{margin-bottom:24px}section+section{margin-top:32px}section p{margin-top:8px}.two{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:32px}.box{background:var(--pane);border-radius:16px;padding:16px}`,
    html: `<main><h1>Your account</h1><section><h2>Name</h2><p>Lena Ortiz, shown to everybody in the choir.</p></section><section><h2>Letters</h2><p>One a month, with the dates of the next evenings.</p></section><section><h2>Voice</h2><p>Alto, since the spring concert.</p></section><div class="two"><div class="box"><h2>Leave the choir</h2><p>Your notes stay with the others.</p></div><div class="box"><h2>Take a break</h2><p>We keep your place until summer.</p></div></div></main>`,
    off: `section:nth-of-type(2){padding-left:12px}.box+.box{padding:16px 8px}`,
  },
};
for (const [name, s] of Object.entries(screens)) for (const kind of ["right", "off"])
  fs.writeFileSync(path.join(here, `${name}-${kind}.html`), `<!doctype html><html lang="en"><meta charset="utf-8"><title>${name}, ${kind}</title><style>${base}\n${s.css}${kind === "off" ? `\n/* the faults */\n${s.off}` : ""}</style><body>${s.html}</body></html>\n`);
