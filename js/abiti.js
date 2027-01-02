// =============================================================================
//  GUARDAROBA: cosa puo' mettersi la faccia dell'Amico, e a che livello
// =============================================================================
//  Regole e frasi (prove in prove/lampo.test.mjs). I disegni sono in sartoria.js.
// =============================================================================
import { CHIAMA, re } from "./scuola.js";

export const POSTI = { testa: "In testa", occhi: "Occhiali", altro: "Altro" };
// liv = livello del Nucleo che serve; dire = come si chiede in chat
export const ABITI = {
  berretto: { posto: "testa", nome: "Berretto", liv: 1, dire: "berretto|cappellino" }, festa: { posto: "testa", nome: "Cappellino da festa", liv: 1, dire: "capp(?:ello|ellino)\\s+(?:da|di)\\s+(?:festa|compleanno)" }, cuffie: { posto: "testa", nome: "Cuffie", liv: 2, dire: "cuffie" }, cilindro: { posto: "testa", nome: "Cilindro", liv: 3, dire: "cilindro|cappello\\s+(?:a\\s+cilindro|elegante)" }, laurea: { posto: "testa", nome: "Tocco da laurea", liv: 5, dire: "tocco(?:\\s+da\\s+laurea)?|cappello\\s+(?:da|di)\\s+laurea" }, mago: { posto: "testa", nome: "Cappello da mago", liv: 7, dire: "cappello\\s+(?:da|di)\\s+(?:mago|strega)" }, corona: { posto: "testa", nome: "Corona", liv: 9, dire: "corona" }, casco: { posto: "testa", nome: "Casco spaziale", liv: 10, dire: "casco(?:\\s+(?:spaziale|da\\s+astronauta))?" },
  esploratore: { posto: "testa", nome: "Cappello da esploratore", liv: 99, premio: "avventura", dire: "cappello\\s+(?:da|dell['o]?)\\s*esploratore" },
  tondi: { posto: "occhi", nome: "Tondi", liv: 1, dire: "occhiali(?:\\s+(?:tondi|da\\s+vista))?" }, sole: { posto: "occhi", nome: "Da sole", liv: 2, dire: "occhiali\\s+(?:da|di)\\s+sole" }, stelle: { posto: "occhi", nome: "A stella", liv: 4, dire: "occhiali\\s+a\\s+stell[ae]" }, pixel: { posto: "occhi", nome: "Pixel", liv: 6, dire: "occhiali\\s+(?:a\\s+)?pixel" }, monocolo: { posto: "occhi", nome: "Monocolo", liv: 8, dire: "monocolo" },
  papillon: { posto: "altro", nome: "Papillon", liv: 1, dire: "papillon|farfallino" }, fiore: { posto: "altro", nome: "Fiore", liv: 2, dire: "fiore" }, baffi: { posto: "altro", nome: "Baffi", liv: 3, dire: "baffi" }, sciarpa: { posto: "altro", nome: "Sciarpa", liv: 5, dire: "sciarpa" }, medaglia: { posto: "altro", nome: "Medaglia", liv: 8, dire: "medaglia" },
};
export const NUDO = { testa: "", occhi: "", altro: "" };
export const delPosto = (p) => Object.keys(ABITI).filter((k) => ABITI[k].posto === p);
export const nuoviAl = (liv) => Object.keys(ABITI).filter((k) => ABITI[k].liv === liv);
// Quello salvato, ripulito: solo cose che esistono, al posto giusto e gia' sbloccate.
export const preso = (k, livello, premi = []) => (ABITI[k].premio ? premi.includes(ABITI[k].premio) : ABITI[k].liv <= livello);
export function sano(x, livello, premi = []) { if (typeof x === "string") try { x = JSON.parse(x); } catch { x = null; } const o = { ...NUDO }; for (const p in o) { const k = x && typeof x === "object" ? x[p] : ""; if (typeof k === "string" && Object.hasOwn(ABITI, k) && ABITI[k].posto === p && preso(k, livello, premi)) o[p] = k; } return o; }
export function richiestaAbiti(testo) {
  const t = String(testo).trim().replace(/[’]/g, "'"), FIN = "[ ?!.]*$", ART = "(?:(?:il|lo|la|i|gli|le|un|uno|una|dei|degli|delle|tuo|tua|tuoi)\\s+|un')*"; if (!t || t.length > 60 || t.startsWith("/")) return null;
  if (re(CHIAMA + "(?:(?:apri|mostrami|fammi\\s+vedere)\\s+)?(?:il\\s+)?(?:tuo\\s+)?guardaroba" + FIN).test(t) || re(CHIAMA + "(?:vestiti|cambiati(?:\\s+(?:d'abito|i?\\s*vestiti))?|ti\\s+vesto|voglio\\s+vestirti)" + FIN).test(t)) return { tipo: "abiti_apri" };
  if (re(CHIAMA + "(?:togliti\\s+(?:tutto|i\\s+vestiti)|spogliati)" + FIN).test(t)) return { tipo: "abiti_togli", posto: "" };
  let m = re(CHIAMA + "togliti\\s+" + ART + "(.{3,30}?)" + FIN).exec(t); if (m) { const x = m[1]; if (/^cappello$/i.test(x)) return { tipo: "abiti_togli", posto: "testa" }; const k = Object.keys(ABITI).find((i) => re("^(?:" + ABITI[i].dire + ")$").test(x)); return k ? { tipo: "abiti_togli", posto: ABITI[k].posto } : null; }
  m = re(CHIAMA + "(?:mettiti|indossa|infilati)\\s+" + ART + "(.{3,30}?)" + FIN).exec(t); if (m) { const k = Object.keys(ABITI).find((i) => re("^(?:" + ABITI[i].dire + ")$").test(m[1])); return k ? { tipo: "abito", abito: k } : /^cappell/i.test(m[1]) ? { tipo: "abiti_apri" } : null; }
  return null;
}
