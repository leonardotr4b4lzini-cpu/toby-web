// =============================================================================
//  TESTO DALLE FOTO: mettere in ordine quello che legge il lettore
// =============================================================================
//  Funzioni "pure" (prove in prove/novita.test.mjs). La pagina e' in foto.js.
// =============================================================================
import { CHIAMA, re } from "./scuola.js";

// Riunisce le righe spezzate dal margine della pagina, ma tiene paragrafi, titoli ed elenchi.
export function riordina(grezzo) {
  const righe = String(grezzo || "").replace(/\r/g, "").replace(/[ \t\u00a0]+/g, " ").replace(/[|¦]{1}(?=\s|$)/gm, "").split("\n").map((r) => r.trim()), uscita = []; let p = "";
  const larga = [...righe].map((r) => r.length).sort((a, b) => b - a)[Math.floor(righe.length * .15)] || 0, chiudi = () => { if (p) uscita.push(p); p = ""; };
  for (const r of righe) {
    if (!r) { chiudi(); continue; } if (!/[\p{L}\d]/u.test(r)) continue;   // righe di soli segni: sporco della foto
    const elenco = /^(?:[-•*–]|\d{1,2}[.)])\s/.test(r);
    if (!p || elenco) { chiudi(); p = r; } else if (/\p{Ll}-$/u.test(p) && /^\p{Ll}/u.test(r)) p = p.slice(0, -1) + r; else p += " " + r;
    if (r.length < larga * .6 && /[.!?:»"]$/.test(r)) chiudi();   // riga corta che finisce con un punto: fine del paragrafo
  }
  chiudi(); return uscita.join("\n\n").replace(/ ([,.;:!?])/g, "$1").trim();
}
export const giudizio = (sicurezza, testo) => (!testo || testo.replace(/\s/g, "").length < 8 ? "niente" : sicurezza < 60 ? "male" : sicurezza < 80 ? "cosi" : "bene");
export const richiestaFoto = (testo) => (re(CHIAMA + "(?:(?:leggi(?:mi)?|scansiona|trascrivi|fotografa|estrai\\s+il\\s+testo\\s+da)\\s+(?:il\\s+testo\\s+(?:di|da|dalla)\\s+)?(?:una|la|questa|dalla|da\\s+una|le)?\\s*(?:mia\\s+)?(?:foto|immagine|pagina|scansione)|scatta\\s+una\\s+foto|(?:fai|faccio|posso\\s+fare)\\s+una\\s+foto)[ ?!.]*$").test(String(testo).trim()) ? { tipo: "foto" } : null);
// Le carte scritte dal modello. Accetto "domanda = risposta" su una riga e anche le due righe "Domanda: …" e "Risposta: …".
export function carteDelModello(testo) {
  const carte = []; let attesa = ""; const metti = (d, r) => { d = d.trim(); r = r.trim(); if (d.length > 3 && r && !/^(?:domanda|risposta|question|answer)$/i.test(d) && !/^risposta$/i.test(r)) carte.push(`${d.replace(/\s*=\s*/g, " ")} = ${r.replace(/\s*=\s*/g, " ")}`); };
  for (const grezza of String(testo).split("\n")) {
    const r = grezza.replace(/\*\*/g, "").replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s*/, "").trim(); if (!r) continue;
    const risp = /^(?:risposta|r)(?:\s*\d{1,2})?\s*[:=]\s*(.+)$/i.exec(r); if (risp) { if (attesa) metti(attesa, risp[1]); attesa = ""; continue; }
    const c = r.replace(/^(?:domanda|d)(?:\s*\d{1,2})?\s*[:=]\s*/i, ""), k = /\?\s*=?\s*(?=\S)/.exec(c), i = c.indexOf("=");
    if (i > 0) { metti(c.slice(0, i), c.slice(i + 1).trim().replace(/^risposta\s*[:=]\s*/i, "")); attesa = ""; }
    else if (k && k.index + k[0].length < c.length) { metti(c.slice(0, k.index + 1), c.slice(k.index + k[0].length).replace(/^(?:risposta\s*)?[:=-]\s*/i, "")); attesa = ""; }
    else if (/\?$/.test(c)) attesa = c; else if (attesa) { metti(attesa, c); attesa = ""; }
  }
  return carte.slice(0, 12);
}
// Toglie ombre e luce storta: ogni punto viene confrontato con quanto e' chiara la carta li' attorno. Cambia i punti sul posto.
export function pulisciPagina(px, w, h) {
  const B = Math.max(8, Math.round(Math.max(w, h) / 60)), cw = Math.ceil(w / B), ch = Math.ceil(h / B), carta = new Float32Array(cw * ch), g = new Uint8Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8;
  const conta = new Uint32Array(256);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { conta.fill(0); let n = 0; for (let b = y * B; b < Math.min(h, y * B + B); b += 2) for (let a = x * B; a < Math.min(w, x * B + B); a += 2) { conta[g[b * w + a]]++; n++; } let v = 255, s = 0; for (; v > 0; v--) { s += conta[v]; if (s >= n * .2) break; } carta[y * cw + x] = v; }   // la carta e' il 20% piu' chiaro del riquadro
  const liscia = new Float32Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { let s = 0, n = 0; for (let b = Math.max(0, y - 1); b <= Math.min(ch - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(cw - 1, x + 1); a++) { s += carta[b * cw + a]; n++; } liscia[y * cw + x] = Math.max(40, s / n); }
  for (let y = 0; y < h; y++) { const fy = Math.min(ch - 1, Math.max(0, y / B - .5)), y0 = Math.floor(fy), y1 = Math.min(ch - 1, y0 + 1), ky = fy - y0; for (let x = 0; x < w; x++) { const fx = Math.min(cw - 1, Math.max(0, x / B - .5)), x0 = Math.floor(fx), x1 = Math.min(cw - 1, x0 + 1), kx = fx - x0, p = (liscia[y0 * cw + x0] * (1 - kx) + liscia[y0 * cw + x1] * kx) * (1 - ky) + (liscia[y1 * cw + x0] * (1 - kx) + liscia[y1 * cw + x1] * kx) * ky, i = y * w + x, v = Math.min(255, g[i] / p * 250), j = i * 4; px[j] = px[j + 1] = px[j + 2] = v; px[j + 3] = 255; } }
}
// Anti-bugia per le carte: tengo solo quelle con la risposta che si ritrova nel testo della pagina.
export function fondate(righe, testo) {
  const piana = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""), t = new Set(piana(testo).match(/[\p{L}\d]+/gu) || []), visti = new Set();
  return righe.filter((r) => { const [d, s] = r.split(" = "), p = (piana(s || "").match(/[\p{L}\d]+/gu) || []).filter((x) => x.length > 3 || /\d/.test(x)), k = piana(d); if (visti.has(k)) return false; visti.add(k); return p.length ? p.filter((x) => t.has(x)).length / p.length >= .6 && p.every((x) => !/\d/.test(x) || t.has(x)) : (piana(s || "").match(/[\p{L}\d]+/gu) || []).some((x) => t.has(x)); });
}
