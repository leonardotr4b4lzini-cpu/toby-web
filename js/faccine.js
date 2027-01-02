// =============================================================================
//  LE DUE FACCE DELLA CHAT: Toby (con i suoi vestiti) e il suo amico
// =============================================================================
import { copreAntenna, vesti } from "./sartoria.js";

const TAU = Math.PI * 2, scatola = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const VIOLA = "#a78bfa", LUCE = "#ffd166";
// s = { parla, umore: "" | "ride" | "festa", guarda: -1..1 }, p = colori del tema, S = larghezza della testa
export function faccina(c, chi, x, y, S, t, s, p, abiti = {}) {
  const io = chi === "toby", ride = s.umore === "ride", festa = s.umore === "festa", bocca = s.parla ? .35 + .65 * Math.abs(Math.sin(t / 95) * Math.sin(t / 237)) : ride ? .8 : 0, chiuso = (t + (io ? 0 : 1700)) % 4300 < 130, g = s.guarda || 0, luce = io ? p.occhi || p.acc3 : LUCE, su = festa ? Math.abs(Math.sin(t / 170)) * S * .1 : 0, hh = S * (io ? .7 : .82);
  c.save(); c.translate(x, y - su + Math.sin(t / 900 + (io ? 0 : 2)) * S * .012); c.rotate(ride ? Math.sin(t / 45) * .03 : festa ? Math.sin(t / 170) * .08 : g * .03); c.lineCap = "round";
  if (!(io && copreAntenna(abiti.testa))) for (const a of io ? [0] : [-1, 1]) { c.strokeStyle = "#7f8ca3"; c.lineWidth = S * .022; c.beginPath(); c.moveTo(a * S * .16, -hh * .45); c.quadraticCurveTo(a * S * .18, -hh * .58, a * S * .26, -hh * .66); c.stroke(); c.fillStyle = io ? p.acc : LUCE; c.beginPath(); c.arc(a * S * .26, -hh * .68, S * .036, 0, TAU); c.fill(); }
  const q = c.createLinearGradient(0, -hh / 2, 0, hh / 2); q.addColorStop(0, io ? "#f2f5fa" : "#c9b8ff"); q.addColorStop(1, io ? "#bcc6d6" : "#7c5ce0"); c.fillStyle = q; if (io) { scatola(c, -S / 2, -hh / 2, S, hh, S * .19); } else { c.beginPath(); c.ellipse(0, 0, S * .47, hh / 2, 0, 0, TAU); } c.fill(); c.fillStyle = "#121826"; if (io) scatola(c, -S * .43, -hh * .39, S * .86, hh * .78, S * .14); else scatola(c, -S * .36, -hh * .3, S * .72, hh * .6, S * .24); c.fill();
  c.save(); c.translate(g * S * .045, 0); c.fillStyle = c.strokeStyle = luce; c.lineWidth = S * .032; const ey = -hh * .07;
  if (io) [-1, 1].forEach((l) => { const ex = l * S * .15; c.beginPath(); if (ride || festa) { c.arc(ex, ey + S * .03, S * .05, Math.PI + .25, -.25); c.stroke(); } else { scatola(c, ex - S * .047, ey - (chiuso ? S * .012 : S * .075), S * .095, chiuso ? S * .024 : S * .15, chiuso ? S * .01 : S * .046); c.fill(); } });
  else if (ride || festa || chiuso) { c.beginPath(); c.arc(0, ey + (chiuso && !ride && !festa ? -S * .05 : S * .05), S * .1, chiuso && !ride && !festa ? .4 : Math.PI + .3, chiuso && !ride && !festa ? Math.PI - .4 : -.3); c.stroke(); }
  else { c.beginPath(); c.arc(0, ey, S * .125, 0, TAU); c.fill(); c.fillStyle = "#121826"; c.beginPath(); c.arc(g * S * .04, ey, S * .058, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(g * S * .04 + S * .03, ey - S * .035, S * .02, 0, TAU); c.fill(); }
  c.fillStyle = luce; const by = hh * (io ? .185 : .17), mw = S * (io ? .085 : .07); if (bocca > .12) { scatola(c, -mw, by - S * .015, mw * 2, S * (.035 + .08 * bocca), S * .017 + S * .03 * bocca); c.fill(); } else { c.lineWidth = S * .024; c.beginPath(); c.moveTo(-mw, by); c.quadraticCurveTo(0, by + S * .05, mw, by); c.stroke(); }
  if (io) vesti(c, abiti, "viso", S, p, t); c.restore(); if (io) vesti(c, abiti, "testa", S, p, t); c.restore();
}
export const TINTA_BIT = VIOLA;
