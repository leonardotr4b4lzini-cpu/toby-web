// =============================================================================
//  SFIDA LAMPO: un quiz a tempo fatto con le tue carte
// =============================================================================
//  Le risposte sbagliate vengono dalle altre carte (o da numeri vicini, se la
//  risposta e' un numero o un anno): niente modello, quindi niente di inventato.
//  Le regole si provano in prove/lampo.test.mjs, la pagina e' in partite.js.
// =============================================================================
import { CHIAMA, materia, re } from "./scuola.js";

export const SCELTE = 4, ERRORE = 2;   // ogni errore costa 2 secondi
const piana = (s) => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\d]+/gu, " ").trim().replace(/^(?:il|lo|la|l|i|gli|le|un|uno|una|nel|nello|nella|in|da|di|a) (?=\S)/, "");
export const uguali = (a, b) => (piana(a) || String(a).trim()) === (piana(b) || String(b).trim());
const mescola = (v, r) => { v = [...v]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
const senzaDoppi = (v) => v.filter((x, i) => v.findIndex((y) => uguali(x, y)) === i);

// "nel 1789" -> altri anni vicini, scritti allo stesso modo. Vale solo se c'e' un numero solo.
export function vicini(risposta, r = Math.random) {
  const n = String(risposta).match(/\d+/g); if (!n || n.length !== 1 || n[0].length > 6 || /\d[.,]\d/.test(risposta) || (n[0].length > 1 && n[0][0] === "0")) return []; const v = +n[0], anno = v >= 1000 && v <= 2100, passo = anno ? [1, 2, 3, 5, 8, 10, 12, 20] : v < 12 ? [1, 2, 3, 4] : v < 100 ? [1, 2, 3, 5, 10] : [1, 10, 20, 50, 100].map((x) => x * Math.max(1, 10 ** (n[0].length - 3)));
  return mescola(passo.flatMap((p) => [v - p, v + p]).filter((x) => x > 0), r).map((x) => String(risposta).replace(n[0], String(x)));
}
// Le risposte tra cui scegliere, o null se non si arriva a 4. Mai un'altra risposta giusta alla stessa domanda.
export function opzioni(carta, carte, r = Math.random) {
  const giuste = carte.filter((c) => uguali(c.domanda, carta.domanda)).map((c) => c.risposta), numero = /\d/.test(carta.risposta), lunga = carta.risposta.length, buone = (v) => senzaDoppi(v).filter((x) => !giuste.some((g) => uguali(g, x)));
  const voto = (c) => (c.mazzo === carta.mazzo ? 0 : 4) + (/\d/.test(c.risposta) === numero ? 0 : 2) + Math.min(1.5, Math.abs(c.risposta.length - lunga) / (lunga + 8)) + r() * .8;   // simili alla risposta giusta: stessa materia, stesso tipo, stessa lunghezza
  const altre = carte.map((c) => ({ c, k: voto(c) })).sort((a, b) => a.k - b.k).map((x) => x.c.risposta), v = buone([...vicini(carta.risposta, r), ...altre]).slice(0, SCELTE - 1);
  return v.length < SCELTE - 1 ? null : mescola([carta.risposta, ...v], r);
}
// Le carte con cui si puo' giocare. Conta soltanto, senza preparare le risposte: cosi' e' svelta anche con duemila carte.
export function giocabili(carte, mazzo) {
  const chiave = (s) => piana(s) || String(s).trim(), tutte = new Set(), perDomanda = new Map(); for (const c of carte) { const r = chiave(c.risposta), d = chiave(c.domanda); tutte.add(r); if (!perDomanda.has(d)) perDomanda.set(d, new Set()); perDomanda.get(d).add(r); }
  return carte.filter((c) => (!mazzo || c.mazzo === mazzo) && (tutte.size - perDomanda.get(chiave(c.domanda)).size >= SCELTE - 1 || opzioni(c, carte, () => .5)));
}
// La fila delle domande: finite le carte si ricomincia, mai due volte di seguito la stessa.
export function prossima(fila, carte, ultima, r = Math.random) { if (fila.length) return fila; const v = mescola(carte, r); if (v.length > 1 && v[0] === ultima) v.push(v.shift()); return v; }

// «sfida lampo», «sfidami in storia», «fammi un quiz di latino» (il quiz solo se ho le carte: se no risponde il modello)
export function richiestaSfida(testo, mazzi = []) {
  const t = String(testo).trim().replace(/[’]/g, "'"), FIN = "[ ?!.]*$"; if (!t || t.length > 80 || t.startsWith("/")) return null; let m; const quale = (x) => materia(x, mazzi) || x.toLowerCase().trim();
  if ((m = re(CHIAMA + "(?:(?:facciamo|apri|giochiamo\\s+(?:a|alla)|voglio|inizia|comincia)\\s+)?(?:(?:una|la)\\s+)?sfida\\s+lampo(?:\\s+(?:in|di|su|con)\\s+(.{2,40}?))?" + FIN).exec(t))) return { tipo: "gioco", gioco: "lampo", mazzo: m[1] ? quale(m[1]) : "" };
  if ((m = re(CHIAMA + "(?:sfidami|(?:facciamo\\s+una\\s+|fammi\\s+una\\s+)?sfida)\\s+(?:in|di|su)\\s+(.{2,40}?)" + FIN).exec(t)) || (m = re(CHIAMA + "(?:fammi|facciamo|voglio|apri|inizia|comincia)\\s+(?:un|il)\\s+quiz\\s+(?:in|di|su|con)\\s+(.{2,40}?)" + FIN).exec(t))) { const q = /^(?:le\s+)?mie\s+carte$/i.test(m[1]) ? "" : quale(m[1]); return !q || mazzi.includes(q) ? { tipo: "gioco", gioco: "lampo", mazzo: q } : null; }
  return null;
}
