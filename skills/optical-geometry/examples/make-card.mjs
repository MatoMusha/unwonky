#!/usr/bin/env node
/* Writes one booking card four times: off and right, as HTML and as SVG. The numbers are the same in both, and what is off
   is off on purpose: the buttons' corners, one name, one price, one row and the pale line. */
import fs from "node:fs";
const at = (f) => new URL(f, import.meta.url);
for (const [name, v] of Object.entries({ off: { corner: 30, button: 12, hotel: 57, price: 295, row: 123, pale: "#77777c" }, right: { corner: 28, button: 20, hotel: 52, price: 300, row: 120, pale: "#b4b4ba" } })) {
  const words = [[20, 32, "Weekend in Lisbon", "#ffffff"], [20, 52, "14 to 16 March", v.pale], [52, 92, "Flight", "#ffffff"], [v.hotel, v.row, "Hotel", "#ffffff"], [52, 148, "Dinner", "#ffffff"]];
  const prices = [[300, 92, "€128"], [v.price, v.row, "€210"], [300, 148, "€64"]];
  const css = "font:13px/16px Helvetica,Arial,sans-serif";
  fs.writeFileSync(at(`card-${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="226" viewBox="0 0 320 226" font-family="Helvetica,Arial,sans-serif" font-size="13" fill="#fff">
<rect id="card" width="320" height="226" rx="${v.corner}" fill="#242428"/>
${words.map(([x, y, t, c]) => `<text x="${x}" y="${y}" fill="${c}">${t}</text>`).join("\n")}
${prices.map(([x, y, t]) => `<text x="${x}" y="${y}" text-anchor="end">${t}</text>`).join("\n")}
<rect id="book" x="8" y="178" width="304" height="40" rx="${v.button}" fill="#fff"/>
<text x="160" y="202.7" text-anchor="middle" fill="#111113">Book trip</text>
</svg>
`);
  fs.writeFileSync(at(`card-${name}.html`), `<!doctype html><meta charset="utf-8"><title>Booking card, ${name}</title>
<style>body{margin:40px;${css}}.card{position:relative;width:320px;height:226px;border-radius:${v.corner}px;background:#242428;color:#fff}.card span{position:absolute;white-space:nowrap}
button{position:absolute;left:8px;bottom:8px;width:304px;height:40px;border:0;border-radius:${v.button}px;background:#fff;color:#111113;font:inherit;padding:1px 0 0}</style>
<div class="card">
${words.map(([x, y, t, c]) => `<span style="left:${x}px;top:${y - 12}px;color:${c}">${t}</span>`).join("\n")}
${prices.map(([x, y, t]) => `<span style="right:${320 - x}px;top:${y - 12}px">${t}</span>`).join("\n")}
<button>Book trip</button>
</div>
`);
}
