// =============================================================================
//  MAPPE PER STUDIARE: dal testo allo schema a rami
// =============================================================================
//  Una mappa e' un titolo e un testo: una riga per ramo, con "- " davanti ai
//  rami piu' piccoli. Il modello non c'entra: dentro c'e' solo quello che scrivi.
//  Solo regole (prove in prove/mappe.test.mjs), la pagina e' in mappeui.js.
// =============================================================================
import { CHIAMA, re } from "./scuola.js";

export const MASSIMO_RAMI = 80, FONDO = 3;
const pulito = (s, n = 120) => String(s).replace(/\s+/g, " ").trim().slice(0, n), grande = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// "cause (fame, tasse), fasi" -> righe. Le virgole dentro le parentesi sono rami piu' piccoli.
export function daFrase(s, fondo = 0) {
  const out = []; let pezzo = "", dentro = 0; const chiudi = () => { const m = /^([^()]*)\((.*)\)\s*$/.exec(pezzo.trim()) || [null, pezzo.replace(/[()]/g, " ").trim()], t = pulito(m[1]).replace(/^(?:e|ed)\s+(?=\S)/i, ""); if (t) { out.push("- ".repeat(Math.min(fondo, FONDO - 1)) + grande(t)); if (m[2]) out.push(...daFrase(m[2], fondo + 1)); } pezzo = ""; };
  for (const c of String(s)) { if (c === "(") dentro++; else if (c === ")") dentro = Math.max(0, dentro - 1); if (!dentro && (c === "," || c === ";")) chiudi(); else pezzo += c; } chiudi(); return out.slice(0, MASSIMO_RAMI);
}
// Testo a righe -> rami: [{ t, figli }]. Vanno bene i trattini ("- ", "-- ") e anche gli spazi davanti.
export function rami(testo) {
  const radice = { figli: [] }, pila = [radice], passi = [0]; let n = 0, base = -1;
  for (const riga of String(testo).split("\n")) {
    const m = /^(\s*)((?:[-–•*]\s*)*)(.*)$/.exec(riga), t = pulito(m[3]); if (!t || n >= MASSIMO_RAMI) continue; const segni = (m[2].match(/[-–•*]/g) || []).length, spazi = m[1].replace(/\t/g, "  ").length; let f; if (base < 0) base = segni;   // se gia' la prima riga ha il trattino, quello e' il primo livello
    if (segni) f = Math.max(0, segni - base) + Math.floor(spazi / 2); else { while (passi.length > 1 && spazi < passi[passi.length - 1]) passi.pop(); if (spazi > passi[passi.length - 1]) passi.push(spazi); f = passi.length - 1; }
    f = Math.min(f, pila.length - 1, FONDO - 1); pila.length = f + 1; const x = { t, figli: [] }; pila[f].figli.push(x); pila.push(x); n++;
  }
  return radice.figli;
}
export const conta = (v) => v.reduce((n, x) => n + 1 + conta(x.figli), 0);
// Le carte: una per ogni ramo che ha qualcosa sotto.
export function carteDaMappa(titolo, v, sopra = "") { return v.flatMap((x) => (x.figli.length ? [{ domanda: `${titolo}${sopra ? " · " + sopra : ""}: ${x.t}?`.slice(0, 300), risposta: x.figli.map((y) => y.t).join(", ").slice(0, 600) }, ...carteDaMappa(titolo, x.figli, x.t)] : [])); }

// Dove va ogni riquadro nell'immagine: titolo al centro, rami meta' a destra e meta' a sinistra.
// misura(testo, livello) -> { righe, w, h }. Restituisce { W, H, nodi, linee }.
export function disponi(titolo, v, misura) {
  const SU = 26, LARGO = 64, nodi = [], linee = [], c = { ...misura(titolo, 0), x: 0, y: 0, l: 0, ramo: -1, lato: 0 }; const alto = (x, l) => { x.m = misura(x.t, l); const f = x.figli.reduce((n, y) => n + alto(y, l + 1) + SU, -SU); return (x.a = Math.max(x.m.h, f)); };
  const copia = (x) => ({ t: x.t, figli: x.figli.map(copia) }), R = v.map((x, i) => ({ ...copia(x), i })); R.forEach((x) => alto(x, 1)); const tot = R.reduce((n, x) => n + x.a + SU, 0), destra = [], sinistra = []; let q = 0; R.forEach((x) => { if (q < tot / 2 || !destra.length) { destra.push(x); q += x.a + SU; } else sinistra.push(x); }); if (R.length > 1 && !sinistra.length) sinistra.push(destra.pop());
  const metti = (x, l, lato, px, cy, padre, ramo) => { const n = { ...x.m, l, ramo, lato, x: lato > 0 ? px : px - x.m.w, y: cy - x.m.h / 2 }; nodi.push(n); linee.push({ da: [lato > 0 ? padre.x + padre.w : padre.x, padre.y + padre.h / 2], a: [lato > 0 ? n.x : n.x + n.w, cy], ramo, l }); let y = cy - (x.figli.reduce((s, f) => s + f.a + SU, -SU)) / 2; for (const f of x.figli) { metti(f, l + 1, lato, lato > 0 ? n.x + n.w + LARGO : n.x - LARGO, y + f.a / 2, n, ramo); y += f.a + SU; } };
  c.x = -c.w / 2; c.y = -c.h / 2; nodi.push(c); for (const [lista, lato] of [[destra, 1], [sinistra, -1]]) { let y = -lista.reduce((s, x) => s + x.a + SU, -SU) / 2; for (const x of lista) { metti(x, 1, lato, lato > 0 ? c.w / 2 + LARGO * 1.4 : -c.w / 2 - LARGO * 1.4, y + x.a / 2, c, x.i); y += x.a + SU; } }
  const M = 56, x0 = Math.min(...nodi.map((n) => n.x)) - M, y0 = Math.min(...nodi.map((n) => n.y)) - M; nodi.forEach((n) => { n.x -= x0; n.y -= y0; }); linee.forEach((l) => { l.da = [l.da[0] - x0, l.da[1] - y0]; l.a = [l.a[0] - x0, l.a[1] - y0]; });
  return { W: Math.max(...nodi.map((n) => n.x + n.w)) + M, H: Math.max(...nodi.map((n) => n.y + n.h)) + M, nodi, linee };
}

// «mappa: Rivoluzione francese: cause (fame, tasse), fasi», «apri la mappa Rivoluzione francese», «le mie mappe»
export function richiestaMappa(testo, titoli = []) {
  const t = String(testo).trim().replace(/[’]/g, "'"); if (!t || t.length > 2500 || t.startsWith("/") || !/mapp[ae]/i.test(t)) return null; const FIN = "[ ?!.]*$", trova = (x) => titoli.find((y) => y.toLowerCase() === x.toLowerCase().trim()) || ""; let m;
  const DI = "(?:(?:su(?:l(?:la|lo|le|l')?|i|gli)?|di|del(?:la|lo|le|l')?|per)\\s*)?", TIT = "([^:\\n]{2,60}?)";
  if (re(CHIAMA + "(?:(?:mostrami|fammi\\s+vedere|apri|vedi|quali\\s+sono)\\s+)?(?:le\\s+)?(?:mie\\s+)?mappe" + FIN).test(t)) return { tipo: "mappe" };
  if ((m = re(CHIAMA + "aggiungi\\s+alla\\s+mappa\\s+" + DI + TIT + "\\s*:\\s*([\\s\\S]+)$").exec(t))) return { tipo: "mappa_piu", titolo: trova(m[1]), cerca: m[1].trim(), righe: daFrase(m[2].replace(/[.!]+$/, "")) };
  if ((m = re(CHIAMA + "(?:elimina|cancella|togli)\\s+la\\s+mappa\\s+" + DI + TIT + FIN).exec(t))) return { tipo: "mappa_togli", titolo: trova(m[1]), cerca: m[1].trim() };
  if ((m = re(CHIAMA + "(?:apri|mostrami|fammi\\s+vedere)\\s+la\\s+mappa\\s+" + DI + TIT + FIN).exec(t))) return { tipo: "mappa_apri", titolo: trova(m[1]), cerca: m[1].trim() };
  if ((m = re(CHIAMA + "(?:(?:fammi|fai|crea|creami|nuova|prepara|facciamo|disegna)\\s+)?(?:una\\s+|la\\s+)?mappa(?:\\s+concettuale)?\\s*:?\\s*" + DI + TIT + "\\s*[:\\n]\\s*([\\s\\S]+)$").exec(t))) { const r = m[2].replace(/[.!]+$/, ""), righe = /\n/.test(r.trim()) ? r.split("\n").filter((x) => x.trim()) : daFrase(r); return { tipo: "mappa", titolo: grande(pulito(m[1], 60)), testo: righe.join("\n") }; }
  if ((m = re(CHIAMA + "(?:(?:fammi|fai|crea|creami|nuova|prepara|facciamo|disegna)\\s+(?:una\\s+|la\\s+)?mappa(?:\\s+concettuale)?|mappa\\s*:)(?:\\s*" + DI + TIT + ")?" + FIN).exec(t))) return { tipo: "mappa", titolo: m[1] ? grande(pulito(m[1], 60)) : "", testo: "" };
  return null;
}
