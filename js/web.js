// =============================================================================
//  RICERCA SUL WEB: solo quando la chiedi tu
// =============================================================================
//  Una pagina senza server puo' leggere solo i siti che lo permettono: Wikipedia
//  si', Google no. Quindi cerco su Wikipedia e per il resto preparo il link.
//  Parte solo la frase da cercare: mai ricordi, file, voti o conversazione.
// =============================================================================
import { nomeFile } from "./cervello.js";
import { CHIAMA, pulisci, re } from "./scuola.js";

const SITO = "https://it.wikipedia.org/", LUNGO = 750;
const RETE = "(?:sul\\s+web|nel\\s+web|su\\s+internet|in\\s+internet|online|in\\s+rete|su\\s+wikipedia)", CERCA = "(?:cerca(?:mi|re)?|ricerca|controlla|verifica|guarda|trova(?:mi)?)";
const FIN = "[ ?!.]*$";
// Restituisce null, { tipo: "web", cerca } oppure { tipo: "google", cerca }.
export function richiestaWeb(testo) {
  const t = String(testo).trim().replace(/[’]/g, "'").replace(/\s+/g, " "); let m; if (!t || t.length > 300 || t.startsWith("/")) return null;
  const si = (tipo, x) => { const c = pulisci(x).replace(/^(?:informazioni|notizie|qualcosa|info)\s+(?:su(?:l|ll[aoe']|i|gli)?|di|del(?:l[aoe'])?)\s*/i, "").replace(/^(?:su(?:l|lla|llo|lle|i|gli)?\s+|sull')(?=\p{L})/iu, "").replace(/[?!.\s]+$/, "").slice(0, 200); return c.length > 1 ? { tipo, cerca: c } : null; };
  if ((m = re(CHIAMA + CERCA + "\\s+(?:su|con)\\s+google\\s*:?\\s+(.+?)" + FIN).exec(t)) || (m = re(CHIAMA + CERCA + "\\s+(.+?)\\s+(?:su|con)\\s+google" + FIN).exec(t))) return si("google", m[1]);
  if ((m = re(CHIAMA + CERCA + "\\s+" + RETE + "\\s*:?\\s+(.+?)" + FIN).exec(t)) || (m = re(CHIAMA + CERCA + "\\s+(.+?)\\s+" + RETE + FIN).exec(t)) || (m = re(CHIAMA + "(?:fai|fammi)\\s+una\\s+ricerca\\s+(?:" + RETE + "\\s+)?(?:su|di|per)\\s+(.+?)" + FIN).exec(t)) || (m = re(CHIAMA + CERCA + "\\s+((?:informazioni|notizie|info)\\s+.+?)" + FIN).exec(t))) return nomeFile(m[1]) ? null : si("web", m[1]);
  if ((m = re(CHIAMA + "cerca(?:mi)?\\s+(?!di\\s|che\\s|nel|nei|tra\\s|fra\\s|dentro|in\\s)(.{2,60}?)" + FIN).exec(t)) && !nomeFile(t) && m[1].split(" ").length <= 6 && !/\b(?:file|cartella|nota|note|ricord\w+|chat|conversazione|lista|liste|scadenz\w+|vot[oi]|cart[ae]|error[ei]|sinonim\w+|rim[ae]|parol[ae]|tu|dentro|testo)\b/i.test(m[1])) return si("web", m[1]);
  return null;
}
// "Quando è nato Giuseppe Garibaldi?" -> "Giuseppe Garibaldi": Wikipedia vuole l'argomento, non la domanda. Le ricerche normali restano come le scrivi.
const DOMANDA = re("^(?:mi\\s+(?:dici|spieghi)\\s+|dimmi\\s+|sai\\s+)?(?:chi|che|cosa|quando|dove|come|perché|perche|quant[oaie]|qual[ei]?|in\\s+(?:che|quale)|a\\s+(?:cosa|che)|di\\s+(?:cosa|che))(?![\\p{L}])|^(?:cos|dov|com|quand|qual|quant)'|\\?\\s*$");
const VUOTE = new Set("chi cosa che cos è e era erano sono fu furono quando dove come perché perche quanto quanti quante quanta quale quali qual mi dici spieghi dimmi sai il lo la i gli le un uno una di del dello della dei degli delle a al allo alla ai agli alle da dal dalla in nel nello nella nei su sul sulla sui con per tra fra ed o ha hanno ho si ci ti significa vuol dire viene venne serve servono fa nato nata nati nacque nasce morto morta morì muore inventato inventata inventò inventa scoperto scoperta scoprì scritto scritta scrisse dipinto dipinse costruito costruì fondato fondò vinto vinse alto alta lungo lunga largo larga profondo profonda grande pesa misura dista trova trovano vive vivono vivono successo avvenne accadde stato stata stati state chiama chiamava funziona funzionano anno giorno secolo".split(" "));
export function parole(domanda) {
  const pulita = String(domanda).replace(/[’]/g, "'").replace(/[?!,;:«»"()]/g, " ").replace(/\.(?=\s|$)/g, " ").trim(); if (!DOMANDA.test(String(domanda).replace(/[’]/g, "'").trim())) return pulita.split(/\s+/).slice(0, 10).join(" ") || String(domanda).trim();
  const p = pulita.replace(/(^|\s)(?:cos|dell|nell|sull|all|dall|un|l|d|c|com|dov|quand|quant|qual)'/gi, "$1").split(/\s+/).filter((x) => x && !VUOTE.has(x.toLowerCase())); return (p.length ? p : [pulita]).slice(0, 8).join(" ");
}
const percento = (s) => encodeURIComponent(s).replace(/[()*']/g, (c) => "%" + c.charCodeAt(0).toString(16));   // le parentesi romperebbero il link nella chat
export const google = (q) => "https://www.google.com/search?q=" + percento(String(q).slice(0, 200));
// Taglia alla fine di una frase, cosi' non resta a meta'.
export function accorcia(t, n = LUNGO) { t = String(t || "").replace(/[*`#]/g, "").replace(/\(\s*[,;]?\s*\)/g, "").replace(/[ \t]+/g, " ").replace(/ ([,.;:])/g, "$1").replace(/\n{2,}/g, "\n").trim(); if (t.length <= n) return t; const x = t.slice(0, n), i = Math.max(x.lastIndexOf(". "), x.lastIndexOf(".\n")); return i > n * .4 ? x.slice(0, i + 1) : x.slice(0, x.lastIndexOf(" ")) + "…"; }
export function leggi(j) {
  const p = (j && j.query && Array.isArray(j.query.pages) ? j.query.pages : []).filter((x) => x && typeof x.title === "string").sort((a, b) => (a.index || 0) - (b.index || 0)).map((x) => ({ titolo: x.title.slice(0, 120), testo: accorcia(x.extract), ambigua: !!(x.pageprops && "disambiguation" in x.pageprops), url: SITO + "wiki/" + percento(x.title.replace(/ /g, "_")) }));
  const v = p.filter((x) => x.testo && !x.ambigua); return v.length ? v : p.filter((x) => x.testo);
}
const indirizzo = (q) => SITO + "w/api.php?" + new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", redirects: "1", generator: "search", gsrsearch: q, gsrlimit: "4", prop: "extracts|pageprops", ppprop: "disambiguation", exintro: "1", explaintext: "1", exlimit: "4" });
export async function cercaWeb(domanda, { segnale, prendi = fetch } = {}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("adesso non c'è internet");
  const p = parole(domanda), prove = [...new Set([p, p.split(" ").length > 2 ? p.split(" ").join(" OR ") : p])];
  for (const q of prove) {
    const stop = AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined, unito = segnale && stop && AbortSignal.any ? AbortSignal.any([segnale, stop]) : segnale || stop; let r;
    try { r = await prendi(indirizzo(q), { signal: unito, credentials: "omit", referrerPolicy: "no-referrer" }); } catch (e) { if (segnale && segnale.aborted) throw new Error("ricerca fermata"); throw new Error(e && e.name === "TimeoutError" ? "Wikipedia non risponde" : "non riesco a raggiungere Wikipedia"); }
    if (r.status === 429) throw new Error("Wikipedia riceve troppe richieste, riprova tra un minuto"); if (!r.ok) throw new Error("Wikipedia ha risposto con un errore (" + r.status + ")"); let j; try { j = await r.json(); } catch { throw new Error("la risposta di Wikipedia non si capisce"); }
    if (j && j.error) throw new Error(/busy|ratelimit|readonly/i.test(j.error.code) ? "Wikipedia adesso è troppo occupata, riprova tra poco" : "Wikipedia ha risposto con un errore"); const v = leggi(j); if (v.length) return v;
  }
  return [];
}
