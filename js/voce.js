// =============================================================================
//  AD ALTA VOCE: cosa leggere, in che lingua e a pezzi di che lunghezza
// =============================================================================
//  Solo regole (prove in prove/voce.test.mjs). Chi parla davvero e' ascolta.js,
//  con le voci che sono gia' nell'iPhone: il testo non esce dal telefono.
// =============================================================================
import { CHIAMA, materia, re } from "./scuola.js";

export const LINGUE = { inglese: "en", francese: "fr", spagnolo: "es", tedesco: "de" };
export const LATI = { domanda: "nella domanda", risposta: "nella risposta", tutte: "in tutte e due", nessuna: "da nessuna parte" };

// Via segni e indirizzi che letti ad alta voce danno fastidio.
export const perVoce = (t) => String(t).replace(/```[\s\S]*?```/g, " (codice) ").replace(/^\[[^\]\n]+\]\(http[^)]*\)$/gm, "").replace(/\[([^\]\n]+)\]\(http[^)]*\)/g, "$1").replace(/[*_`#>|]/g, "").replace(/https?:\S+/g, "link");
// A frasi, mai troppo lunghe: le voci dell'iPhone si bloccano sui testi lunghi.
export function spezza(testo, max = 180) {
  const out = []; for (const f of String(testo).replace(/[ \t]+/g, " ").match(/(?:[^.!?…\n]|[.](?=[\p{L}\d]))+[.!?…»")]*|[.!?…]+/gu) || []) {
    let r = f.trim(); while (r.length > max) { const q = r.slice(0, max), i = Math.max(q.lastIndexOf(", "), q.lastIndexOf("; "), q.lastIndexOf(": ")), j = i > max * .4 ? i + 1 : q.lastIndexOf(" ") > 0 ? q.lastIndexOf(" ") : max; out.push(r.slice(0, j).trim()); r = r.slice(j).trim(); }
    if (r) out.push(r);
  }
  return out.filter((x) => /[\p{L}\d]/u.test(x));
}
// Quanto sembra italiano, da 0 a 1: in italiano le parole finiscono quasi sempre per vocale.
const COMUNI = /^(?:il|lo|la|i|gli|le|un|uno|una|di|del|della|e|è|che|chi|come|per|con|non|si|dice|cosa|in)$/;
export function italiano(t) { const p = String(t).toLowerCase().match(/\p{L}+/gu) || []; return p.length ? p.reduce((n, x) => n + (COMUNI.test(x) ? 1 : /[kwyjxñäöüßçêâîû]|th|sh|oo|ee|ou|gh$|ck|¿/.test(x) ? 0 : /[aeiouàèéìòù]$/.test(x) ? .9 : 0), 0) / p.length : 1; }
// Da che parte sta la lingua straniera in queste carte. E' un'ipotesi: nella finestra si puo' cambiare.
export function lato(carte, mazzo) {
  const l = LINGUE[mazzo]; if (!l || !carte.length) return "nessuna"; const m = (k) => carte.reduce((n, c) => n + italiano(c[k]), 0) / carte.length, d = m("domanda"), r = m("risposta");
  return d < .5 && r < .5 ? "tutte" : d - r > .15 ? "risposta" : r - d > .15 ? "domanda" : l === "es" ? "domanda" : "nessuna";
}
export const lingua = (mazzo, lat, parte) => (LINGUE[mazzo] && (lat === parte || lat === "tutte") ? LINGUE[mazzo] : "it");
// La voce migliore tra quelle nel telefono; se per una lingua non c'e', meglio nessuna che una a caso.
export function scegliVoce(voci, l) { const v = voci.filter((x) => String(x.lang).toLowerCase().replace("_", "-").split("-")[0] === l && x.localService !== false); return v.find((x) => /enhanced|premium|migliorat/i.test(x.name)) || v.find((x) => x.default) || v[0] || null; }

// «ripasso ad alta voce in storia», «leggimi le carte di latino», «leggimi riassunto.txt ad alta voce»
export function richiestaVoce(testo, file = [], mazzi = []) {
  let t = String(testo).trim().replace(/[’]/g, "'").replace(/[ ?!.]+$/, ""); if (!t || t.length > 120 || t.startsWith("/")) return null; const AV = /\s*\b(?:ad\s+alta\s+voce|a\s+voce(?:\s+alta)?)(?=\s|$)/i, voce = AV.test(t), q = (x) => (x ? materia(x, mazzi) || x.toLowerCase().trim() : ""); if (voce) t = t.replace(AV, "").trim();
  let m; const IN = "(?:\\s+(?:in|di|su|del|della|sulle|sulla)\\s+(.{2,40}?))?$";
  if ((m = re(CHIAMA + "(?:leggi(?:mi)?|ascolta|fammi\\s+(?:ascoltare|sentire)|voglio\\s+(?:ascoltare|sentire))\\s+(?:le\\s+)?(?:mie\\s+)?carte" + IN).exec(t))) return { tipo: "voce", mazzo: q(m[1]) };
  if (!voce) return null;
  if ((m = re(CHIAMA + "(?:interrogami|ripasso|ripassiamo|voglio\\s+ripassare|ripassa|fammi\\s+ripassare)" + IN).exec(t))) return { tipo: "voce", mazzo: q(m[1]) };
  if ((m = re(CHIAMA + "(?:leggi(?:mi)?|fammi\\s+(?:ascoltare|sentire))(?:\\s+(?:il\\s+)?file)?\\s+(?:il\\s+|la\\s+|gli\\s+|l')?(.{1,80})$").exec(t))) { const x = m[1].toLowerCase().trim(), nudo = (n) => n.toLowerCase().replace(/^.*\//, "").replace(/\.[a-z0-9]{1,5}$/, ""); const f = file.find((n) => n.toLowerCase() === x) || file.find((n) => !n.startsWith("Archivio/") && (nudo(n) === x || nudo(n) + "." + n.split(".").pop().toLowerCase() === x)); return f ? { tipo: "voce", file: f } : /\.[a-z0-9]{1,5}$/.test(x) ? { tipo: "voce", file: "", manca: m[1].trim() } : null; }
  return null;
}
