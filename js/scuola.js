// =============================================================================
//  SCUOLA: scadenze, voti e interrogazioni
// =============================================================================
//  Solo funzioni "pure", come in cervello.js: capiscono le frasi e fanno i conti.
//  Medie, voti che servono e ripasso li calcola il codice, mai il modello.
//  Prove in prove/scuola.test.mjs.
// =============================================================================
import { trovaData, giorniTra, nomeFile, strumentoDiretto, numeroItaliano } from "./cervello.js";

// ---------------------------------------------------------------- piccoli aiuti
const due = (n) => String(n).padStart(2, "0");
export const giornoChiave = (d) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;          // Date -> "2027-01-15"
export function daChiave(k) {                                                                                     // "2027-01-15" -> Date, o null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k)); if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
const pulisci = (s) => String(s).replace(/\s+/g, " ").replace(/^[\s,;:.\-]+|[\s,;:.!\-]+$/g, "").trim();
export const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const FINE = "(?![\\p{L}\\d])", CAPO = "(?<![\\p{L}\\d])";     // confini di parola che capiscono anche le lettere accentate
const re = (s, f = "iu") => new RegExp(s, f);

// ---------------------------------------------------------------- materie
const MATERIE = {
  "matematica": "mate|mat|matematica", "geometria": "geometria", "italiano": "italiano|ita", "grammatica": "grammatica", "antologia": "antologia", "epica": "epica", "inglese": "inglese|ing|english",
  "storia dell'arte": "storia dell'arte|storia dell’arte|storia arte", "storia": "storia", "geografia": "geografia|geo", "scienze": "scienze", "scienze motorie": "scienze motorie|educazione fisica|ed\\.? fisica|motoria|ginnastica",
  "fisica": "fisica", "chimica": "chimica", "biologia": "biologia|bio", "scienze della terra": "scienze della terra", "latino": "latino", "greco": "greco", "filosofia": "filosofia|filo", "arte": "arte", "disegno": "disegno",
  "musica": "musica", "tecnologia": "tecnologia|tecno|tecnica", "informatica": "informatica|info", "religione": "religione", "francese": "francese", "spagnolo": "spagnolo|spa", "tedesco": "tedesco", "diritto": "diritto",
  "economia": "economia|economia aziendale", "educazione civica": "educazione civica|ed\\.? civica|civica", "elettronica": "elettronica", "elettrotecnica": "elettrotecnica", "sistemi": "sistemi|sistemi e reti", "meccanica": "meccanica",
  "telecomunicazioni": "telecomunicazioni|tlc", "psicologia": "psicologia", "condotta": "condotta|comportamento",
};
const ALIAS = Object.entries(MATERIE).flatMap(([nome, v]) => v.split("|").map((a) => [a, nome])).sort((a, b) => b[0].length - a[0].length);
const senzaArticolo = (s) => pulisci(s).toLowerCase().replace(/^(?:l['’]|(?:il|lo|la|le|i|gli)\s+)/i, "");
// Nome della materia: "mate" -> "matematica". Se non la conosco cerca tra quelle gia' usate, altrimenti null.
export function materia(s, usate = []) {
  const t = senzaArticolo(s); if (!t) return null;
  const a = ALIAS.find(([x]) => re("^(?:" + x + ")$").test(t)); if (a) return a[1];
  return usate.find((u) => u.toLowerCase() === t) || null;
}
// Cerca una materia dentro una frase intera.
export function materiaDentro(s, usate = []) {
  const u = usate.find((x) => re(CAPO + x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + FINE).test(s)), a = ALIAS.find(([x]) => re(CAPO + "(?:" + x + ")" + FINE).test(s));
  return a && (!u || a[0].length >= u.length) ? a[1] : u || null;
}

// ---------------------------------------------------------------- voti
const IN_LETTERE = { uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
const CIFRE = "(?:10|[1-9])(?:\\s*(?:e\\s+(?:mezzo|mezza|lode|un quarto|tre quarti)|½|\\+|[-–−](?!\\d)|più|meno|[.,]\\d{1,2}|[/\\\\]\\s*(?:10|[1-9])))?(?![\\d,.]*\\d)";
const LETTERE = "(?:uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)(?:\\s+(?:e\\s+(?:mezzo|lode|un quarto|tre quarti)|più|meno))?";
// "7+" = 7,25 · "7-" = 6,75 · "7½" e "7 e mezzo" = 7,5 · "6/7" = 6,5 · "7/10" = 7. Restituisce il numero o null.
export function leggiVoto(testo) {
  let s = pulisci(String(testo) + " ").toLowerCase(); const segno = /[-–−]\s*$/.test(String(testo));   // pulisci() toglie il meno finale: lo guardo prima
  const w = /^([a-z]+)(?=\s|$)/.exec(s); if (w && IN_LETTERE[w[1]]) s = IN_LETTERE[w[1]] + s.slice(w[1].length);
  const m = /^(10|[1-9])(?:([.,]\d{1,2})|\s*[/\\]\s*(10|[1-9])|\s*(e mezz[oa]|½|\+|più|meno|e un quarto|e tre quarti|e lode))?$/.exec(s); if (!m) return null;
  let v = +m[1];
  if (m[2]) v = parseFloat(m[1] + m[2].replace(",", "."));
  else if (m[3]) { if (+m[3] === v + 1) v += .5; else if (m[3] !== "10") return null; }
  else if (m[4]) v += { "e lode": 0, "+": .25, "più": .25, "e un quarto": .25, "meno": -.25, "e tre quarti": .75 }[m[4]] ?? .5;
  else if (segno) v -= .25;
  if (v > 10 && m[4]) v = 10;
  return v >= .75 && v <= 10 ? v : null;
}
export const media = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
export const scriviVoto = (v) => numeroItaliano(Math.round(v * 100) / 100);
// Obiettivo proposto quando non lo dici tu: la sufficienza, poi il numero intero successivo, fino al 9.
export const obiettivoNaturale = (m) => (m < 6 ? 6 : Math.min(9, Math.floor(m + 1e-9) + 1));
// Che voto serve per portare la media a "ob"? Tutti i voti pesano uguale.
// { tipo: "gia", minimo } | { tipo: "uno", voto } | { tipo: "tanti", quanti } | { tipo: "impossibile" }
export function votoCheServe(voti, ob) {
  const n = voti.length, s = voti.reduce((a, b) => a + b, 0), quarto = (x) => Math.ceil((x - 1e-9) * 4) / 4, x = quarto(ob * (n + 1) - s);
  if (n && s / n >= ob - 1e-9) return { tipo: "gia", minimo: Math.max(1, x) };
  if (x <= 10) return { tipo: "uno", voto: Math.max(1, x) };
  return ob >= 10 ? { tipo: "impossibile" } : { tipo: "tanti", quanti: Math.ceil((ob * n - s) / (10 - ob) - 1e-9) };
}
export function fraseServe(voti, ob, breve = false) {
  const r = votoCheServe(voti, ob), O = scriviVoto(ob);
  if (r.tipo === "gia") return r.minimo <= 1 ? `Sei già a ${O} o più, e un voto solo non ti fa scendere sotto.` : `Sei già a ${O} o più. Per restarci ti serve almeno ${scriviVoto(r.minimo)} al prossimo voto.`;
  if (r.tipo === "uno") return `Per arrivare a ${O} ti serve almeno ${breve ? scriviVoto(r.voto) : `**${scriviVoto(r.voto)}**`} al prossimo voto.`;
  if (r.tipo === "tanti") return `Per arrivare a ${O} un voto solo non basta: servono ${breve ? r.quanti : `**${r.quanti}**`} voti da 10 di fila.`;
  return "Alla media del 10 non si arriva più: servirebbero solo dieci fin dall'inizio.";
}
// Raggruppa i voti per materia: [{ materia, voti, media }], in ordine alfabetico.
export function perMateria(voti) {
  const g = new Map(); voti.forEach((v) => { if (!g.has(v.materia)) g.set(v.materia, []); g.get(v.materia).push(v); });
  return [...g].map(([m, v]) => ({ materia: m, voti: v, media: media(v.map((x) => x.voto)) })).sort((a, b) => a.materia.localeCompare(b.materia, "it"));
}

// ---------------------------------------------------------------- date dentro le frasi
const MESE = "(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)", GIORNO = "(?:lunedì|lunedi|martedì|martedi|mercoledì|mercoledi|giovedì|giovedi|venerdì|venerdi|sabato|domenica)";
const PRIMA = "(?:(?:per|entro|da|di|a|fino\\s+a)\\s+)?(?:(?:il|la|lo|al|dal|del|nel|a|l['’])\\s*)?(?:giorno\\s+)?";
const DATE = [
  `${PRIMA}(?:${GIORNO}\\s+)?(?:\\d{1,2}|primo|1°)\\s+${MESE}(?:\\s+\\d{4})?`, `${PRIMA}(?:${GIORNO}\\s+)?\\d{1,2}[/.\\-]\\d{1,2}(?:[/.\\-]\\d{2,4})?`,
  `(?:tra|fra)\\s+(?:\\d{1,3}|una?|due|tre|quattro|cinque|sei|sette|dieci)\\s+(?:giorn[oi]|settiman[ae]|mes[ei])`,
  `${PRIMA}(?:oggi|dopodomani|domani)(?:\\s+(?:mattina|pomeriggio|sera))?`, `${PRIMA}(?:prossim[oa]\\s+)?${GIORNO}(?:\\s+prossim[oa])?`,
  `(?:per|entro|a|il giorno di|la)?\\s*(?:vigilia(?:\\s+di\\s+natale)?|natale|capodanno|ferragosto|halloween|san valentino|pasqua)`,
].map((s) => re(CAPO + s + FINE));
const SOLO_GIORNO = re(CAPO + `(?:(?:per|entro)\\s+)?(?:${GIORNO}\\s+|il\\s+|l['’])(\\d{1,2})` + "(?![\\p{L}\\d°]|\\s*(?:[:/%]|[.,]\\d|e\\s+mezzo|esercizi|pagin|person))");
// Stacca la data da una frase: { giorno, resto } oppure null.
export function staccaData(testo, oggi) {
  for (const r of DATE) { const m = r.exec(testo); if (m) { const g = trovaData(m[0], oggi); if (g) return { giorno: g, resto: pulisci(testo.slice(0, m.index) + " " + testo.slice(m.index + m[0].length)) }; } }
  const m = SOLO_GIORNO.exec(testo);   // "il 15": il prossimo 15
  if (m && +m[1] >= 1 && +m[1] <= 31) for (let i = 0; i < 12; i++) {
    const g = new Date(oggi.getFullYear(), oggi.getMonth() + i, +m[1]); if (g.getDate() === +m[1] && giorniTra(oggi, g) >= 0) return { giorno: g, resto: pulisci(testo.slice(0, m.index) + " " + testo.slice(m.index + m[0].length)) };
  }
  return null;
}
export function quando(giorno, oggi) { const n = giorniTra(oggi, giorno); return n === 0 ? "oggi" : n === 1 ? "domani" : n === 2 ? "dopodomani" : n === -1 ? "ieri" : n < 0 ? `${-n} giorni fa` : `tra ${n} giorni`; }
export const inOrdine = (v) => [...v].sort((a, b) => a.data.localeCompare(b.data) || a.testo.localeCompare(b.testo, "it"));
// Le scadenze da oggi in poi, dalla piu' vicina.
export const prossime = (v, oggi) => inOrdine(v).filter((s) => s.data >= giornoChiave(oggi));
const VUOTE = new Set("il lo la i gli le l un una uno di del dello della dei degli delle d a al alla da in nel nella per con e che ho mia mio".split(" "));
const parole = (s) => String(s).toLowerCase().split(/[^\p{L}\d]+/u).filter((w) => w && !VUOTE.has(w)).map((w) => (ALIAS.find(([x]) => x === w) || [0, w])[1]);
// Le voci che contengono tutte le parole cercate ("verifica di mate" trova "Verifica di matematica").
export function trovaVoci(v, cerca, campo = "testo") { const q = parole(cerca); return q.length ? v.filter((x) => { const p = new Set(parole(x[campo])); return q.every((w) => p.has(w)); }) : []; }

// ---------------------------------------------------------------- carte domanda e risposta
export const ATTESE = [0, 1, 3, 7, 14, 30];   // giorni prima di rivedere una carta, secondo quante volte di fila l'hai saputa
export function dopoRisposta(carta, giusta, oggi) {
  const livello = giusta ? Math.min(ATTESE.length - 1, (carta.livello || 0) + 1) : 0;
  return { livello, giuste: (carta.giuste || 0) + (giusta ? 1 : 0), sbagliate: (carta.sbagliate || 0) + (giusta ? 0 : 1), prossima: giornoChiave(new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + ATTESE[livello])) };
}
export const daRipassare = (carte, oggi) => carte.filter((c) => !c.prossima || c.prossima <= giornoChiave(oggi));
// Ordine dell'interrogazione: prima quelle che sbagli di piu', le altre mescolate.
export function mescola(carte, caso = Math.random) {
  return carte.map((c) => ({ c, k: caso(), d: (c.livello || 0) === 0 && c.sbagliate ? 0 : 1 })).sort((a, b) => a.d - b.d || a.k - b.k).map((x) => x.c);
}
// Tante carte insieme, una per riga: "domanda = risposta". Restituisce { carte, scartate }.
export function carteDaTesto(testo) {
  const carte = [], scartate = [];
  String(testo).split("\n").forEach((r) => { if (!r.trim()) return; const m = /^\s*(?:[-*•]\s+)?(.+?)\s*(?:\s=\s|=(?!=)|\t|\s\|\s)\s*(.+?)\s*$/.exec(r); if (m) carte.push({ domanda: m[1].slice(0, 300), risposta: m[2].slice(0, 600) }); else scartate.push(r.trim()); });
  return { carte, scartate };
}

// ---------------------------------------------------------------- capire le frasi
const CHIAMA = "^(?:(?:ehi|hey|ciao|ok)[ ,]+)?(?:toby[ ,:!]+)?(?:per favore[ ,]+)?(?:puoi\\s+|potresti\\s+)?";
const IMPEGNO = "(?:verific(?:a|he)|interrogazion[ei]|compit[oi](?:\\s+in\\s+classe)?|esam[ei]|test|quiz|consegn[ae]|scadenz[ae]|appuntament[oi]|recuper[oi]|relazion[ei]|progett[oi]|ricerc(?:a|he)|presentazion[ei]|gita|gite|visit[ae]|partit[ae]|allenament[oi]|compleann[oi]|riunion[ei]|colloqui[oi]?|simulazion[ei]|olimpiadi|gar[ae]|impegn[oi]|promemoria|tesin[ae])";
const VERBO_SCAD = "(?:ricordami|ricordati|segnami|segnati|segna|aggiungi(?:mi)?|annota(?:ti|mi)?|metti(?:mi)?|imposta(?:mi)?|crea(?:mi)?|fissa(?:mi)?)";
const NO_SCAD = re(CAPO + "(?:perché|perche|come|aiut\\p{L}*|spieg\\p{L}*|consigli\\p{L}*|vorrei|potrei|dovrei|cosa|quando|sveglia|timer|andat[oa]|stat[oa]|fatt[oa])" + FINE);
// "7 in mate", "ho preso 7 e mezzo in storia", "in mate ho preso 9". Le materie mai viste valgono solo con "ho preso" o "voto".
const NON_MATERIE = /^(?:più|meno|tutto|totale|prestito|regalo|omaggio|offerta|mano|media|classe|palestra|casa|cucina|forno|anticipo|ritardo)$/i;
function voto(frase, materie) {
  let m = re(CHIAMA + "(?:(?:mi\\s+)?((?:ho\\s+)?(?:preso|ricevuto|avuto)|segna(?:mi)?|aggiungi|metti|registra)\\s+)?(?:un\\s+|il\\s+|uno\\s+)?((?:nuovo\\s+)?voto\\s*:?\\s+)?(?:di\\s+)?(" + CIFRE + "|" + LETTERE + ")\\s+(in|di|ad?|nella|nell'|all')\\s*(.{2,40}?)[ .!]*$").exec(frase), v, mat, sicuro;
  if (m) { v = m[3]; mat = m[5]; sicuro = m[4].toLowerCase() === "in" && (!!m[2] || /preso|ricevuto|registra/i.test(m[1] || "")); if (!m[1] && !m[2] && !/^\d/.test(v)) return null; }
  else if ((m = re(CHIAMA + "(?:in|a|di)\\s+(.{2,40}?)\\s+(?:ho\\s+)?(?:preso|ricevuto)\\s+(?:un\\s+|uno\\s+)?(" + CIFRE + "|" + LETTERE + ")[ .!]*$").exec(frase))) { mat = m[1]; v = m[2]; sicuro = true; } else return null;
  const n = leggiVoto(v), nota = materia(mat, materie), libera = senzaArticolo(mat); if (n === null) return null;
  if (nota) return { tipo: "voto", materia: nota, voto: n };
  return sicuro && /^\p{L}[\p{L}' ]{2,24}$/u.test(libera) && libera.split(" ").length <= 3 && !NON_MATERIE.test(libera) ? { tipo: "voto", materia: libera, voto: n } : null;
}
// Riceve la frase, la data di adesso e cio' che c'e' gia' ({ scadenze, materie, mazzi }). Restituisce null o { tipo, ... }.
export function richiestaScuola(testo, adesso = new Date(), { scadenze = [], materie = [], mazzi = [] } = {}) {
  const t = String(testo).trim().replace(/[’]/g, "'"); let m; if (!t || t.length > 1200 || t.startsWith("/")) return null;
  // --- carte (possono andare su piu' righe)
  if ((m = re(CHIAMA + "(?:(?:aggiungi|crea|nuova|segna|salva)\\s+)?(?:una\\s+|la\\s+)?(?:nuova\\s+)?(?:carta|domanda)(?:\\s+(?:di|in|su|per)\\s+([^:\\n]{2,40}?))?\\s*:\\s*([\\s\\S]{2,300}?)[\\s,;.]*\\brisposta\\s*:\\s*([\\s\\S]{1,600})$").exec(t)))
    return { tipo: "carta", mazzo: m[1] ? materia(m[1], mazzi) || senzaArticolo(m[1]) : "generale", domanda: m[2].trim(), risposta: m[3].trim() };
  const riga = t.replace(/\s*\n+\s*/g, " "); if (riga.length > 220) return null;
  if ((m = re(CHIAMA + "(?:interrogami|fammi(?: tu)? (?:un'interrogazione|le domande|ripassare)|ripassiamo|voglio ripassare|ripasso)(?:\\s+(?:in\\s|di\\s|sulla\\s|sulle\\s|sugli\\s|sull'|sul\\s|sui\\s|su\\s)\\s*(.{2,40}?))?(?:\\s+(?:oggi|adesso|ora|per favore))?[ ?!.]*$").exec(riga))) {
    const x = m[1] ? senzaArticolo(m[1].replace(/[ ?!.]+$/, "")) : ""; return { tipo: "interroga", mazzo: x ? materia(x, mazzi) || x : null };
  }
  if (nomeFile(riga)) return null;
  // --- voti: che voto mi serve?
  const domandaServe = re(CAPO + "(?:mi\\s+)?(?:serve|servono|servirebbe|devo\\s+prendere|dovrei\\s+prendere|bisogna\\s+prendere|(?:devo|dovrei)\\s+fare)" + FINE).test(riga) && re(CAPO + "(?:che\\s+voto|quale\\s+voto|quanto|cosa|voto|media)" + FINE).test(riga);
  if (domandaServe) {
    const mat = materiaDentro(riga, materie);
    m = re("(?:per|ad?|al|all'|del|dell'|di|avere|il|l'|la)\\s*(" + CIFRE + "|" + LETTERE + ")(?!\\s*(?:giorn|ore|mes|settiman))").exec(riga); const ob = m ? leggiVoto(m[1]) : null;
    if (mat || (ob && /\bmedia\b/i.test(riga))) return { tipo: "serve", materia: mat, obiettivo: ob };
  }
  // --- voti: togliere, medie, elenco
  if ((m = re(CHIAMA + "(?:togli|cancella|elimina|rimuovi)\\s+(?:(l'ultimo)\\s+voto|(?:il\\s+)?(?:voto\\s+)?(" + CIFRE + "))\\s+(?:di|in|da|a)\\s*(.{2,40}?)[ .!]*$").exec(riga))) { const x = materia(m[3], materie); if (x) return { tipo: "voto_via", materia: x, voto: m[1] ? null : leggiVoto(m[2]) }; }
  if ((m = re(CHIAMA + "(?:dimmi\\s+|mostrami\\s+|fammi\\s+vedere\\s+|vedi\\s+)?(?:(?:(?:che|qual è|quanto è|quant'è|quali sono|come sono|quanto fa)\\s+)?(?:la\\s+mia\\s+|la\\s+|le\\s+mie\\s+|le\\s+|mia\\s+|mie\\s+)?medi[ae](?:\\s+(?:ho|dei\\s+(?:miei\\s+)?voti|dei\\s+voti|generale|scolastica|attuale))*|(?:(?:che|quali(?:\\s+sono)?)\\s+)?(?:i\\s+)?(?:miei\\s+)?voti(?:\\s+(?:ho|miei))?)(?:\\s+(?:in|di|a)\\s+(.{2,40}?))?(?:\\s+(?:ho|adesso|ora))?[ ?!.]*$").exec(riga))) {
    if (!m[1]) return { tipo: "media", materia: null }; const x = materia(m[1], materie); if (x) return { tipo: "media", materia: x };
  }
  // --- voti: segnare (prima tolgo "ieri" o "lunedì", che per un voto e' quello passato)
  if (!riga.includes("?")) {
    const q = re(CAPO + `(?:l'altro\\s+ieri|ieri|oggi|stamattina|(?:di\\s+)?${GIORNO}(?:\\s+scors[oa])?)` + FINE).exec(riga); let giorno = adesso, frase = riga;
    if (q) { const g = trovaData(q[0], adesso), n = g ? giorniTra(adesso, g) : 0; giorno = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate() + (n > 0 ? n - (n === 7 && /scors/i.test(q[0]) ? 14 : 7) : n)); frase = pulisci(riga.slice(0, q.index) + " " + riga.slice(q.index + q[0].length)); }
    const v = voto(frase, materie); if (v) return { ...v, giorno };
  }
  // --- scadenze: togliere, vedere
  if ((m = re(CHIAMA + "(?:togli|cancella|elimina|rimuovi)\\s+(?:la\\s+|il\\s+|l'|lo\\s+)?(?:scadenza\\s+(?:numero\\s+|n\\.?\\s*)?(\\d{1,3})|(.{3,80}?))[ .!]*$").exec(riga))) {
    if (m[1]) return { tipo: "scadenza_via", numero: +m[1] };
    const d = staccaData(m[2], adesso), cerca = pulisci((d ? d.resto : m[2]).replace(/^(?:scadenza|promemoria)\s+(?:(?:di|del|della|per)\s+)?/i, "")); if (trovaVoci(scadenze, cerca).length || re("^" + IMPEGNO + FINE).test(m[2])) return { tipo: "scadenza_via", cerca };
  }
  if (re(CHIAMA + "(?:dimmi\\s+|mostrami\\s+|elenca(?:mi)?\\s+|fammi\\s+vedere\\s+|vedi\\s+)?(?:(?:(?:che|quali|quante)(?:\\s+sono)?|ho|ci sono)\\s+)?(?:delle\\s+|le\\s+|i\\s+|gli\\s+)?(?:mie\\s+|miei\\s+)?(?:prossim[ei]\\s+)?(?:scadenze|impegni|verifiche|interrogazioni|promemoria|compiti in classe)(?:\\s+(?:ho|ci sono|mi aspettano|segnat[ei]|in programma|da fare|questa settimana|nei prossimi giorni|prossim[ei]))*[ ?!.]*$").test(riga)
    || re(CHIAMA + "(?:che\\s+)?(?:cosa|cos')\\s*(?:ho|devo fare)\\s+(?:da fare\\s+|in programma\\s+)?(?:questa settimana|nei prossimi giorni|per i prossimi giorni|in programma)[ ?!.]*$").test(riga)) return { tipo: "scadenze" };
  if ((m = re(CHIAMA + "(?:dimmi\\s+)?(?:quando\\s+(?:è|ho|c'è|sarà|abbiamo)|quant[oi](?:\\s+giorni)?\\s+manca(?:no)?)\\s*(?:alla\\s+|allo\\s+|all'|al\\s+|a\\s+|per\\s+)?(?:la\\s+|il\\s+|lo\\s+|l')?(.{3,60}?)[ ?!.]*$").exec(riga)) && !trovaData(m[1], adesso)) {
    if (trovaVoci(scadenze, m[1]).length || re("^(?:prossim[ao]\\s+)?" + IMPEGNO + FINE).test(m[1])) return { tipo: "scadenze", cerca: m[1].replace(/^prossim[ao]\s+/i, "") };
  }
  // --- scadenze: segnare ("verifica di storia giovedì", "ricordami di portare il libro domani")
  if (!riga.includes("?")) {
    const verbo = re(CHIAMA + VERBO_SCAD + "(?:\\s+(?:che|di))?(?:\\s*:)?\\s+").exec(riga), ho = "(?:(?:ho|c'è|abbiamo|avrò|avremo|ci sarà)\\s+)?(?:(?:il|lo|la|le|i|gli|un|una|uno)\\s+|l'|un')?", inizio = re(CHIAMA).exec(riga)[0].length;
    const corpo = verbo ? riga.slice(verbo[0].length) : riga.slice(inizio), nudo = corpo.replace(re("^" + ho), ""), impegno = re("^(?:prossim[ao]\\s+)?" + IMPEGNO + FINE).test(nudo) || (d2(corpo, adesso) && re("^" + ho + IMPEGNO + FINE).test(d2(corpo, adesso)));
    const forte = verbo && /^(?:ricordami|metti|imposta|fissa)/i.test(verbo[0].slice(re(CHIAMA).exec(verbo[0])[0].length)) || verbo && /\bdi\s*$/i.test(verbo[0]) && !/\bche\s*$/i.test(verbo[0]);
    if ((impegno || forte) && !NO_SCAD.test(corpo)) {
      const d = staccaData(corpo, adesso), pro = (s) => pulisci(s.replace(re("^" + ho), "").replace(/^(?:un\s+)?promemoria(?:\s+(?:per|di|del|della|dell'|che))?(?:\s+(?:la|il|lo|l'))?\s*/i, "").replace(/\s+(?:per|entro|di|il|a|e)$/i, ""));
      if (d) { const x = pro(d.resto); if (x.length >= 3 && x.length <= 90 && (verbo || x.split(" ").length <= 9)) return { tipo: "scadenza", testo: maiuscola(x), giorno: d.giorno, passata: giorniTra(adesso, d.giorno) < 0 }; }
      else if (verbo && impegno && !/alle? \d|minut|\bora\b|\bore\b/i.test(corpo) && pro(corpo).length >= 3 && /^(?:segna|aggiungi|ricordami|fissa|metti|crea)/i.test(verbo[0].trim())) return { tipo: "scadenza_quando", testo: maiuscola(pro(corpo)) };
    }
  }
  return null;
}
const d2 = (s, oggi) => { const d = staccaData(s, oggi); return d ? d.resto : ""; };   // "domani ho la verifica": guarda la frase senza la data

// Tutto quello che Toby capisce senza modello: prima la scuola, poi conti, date, file e ricordi.
export const riconosci = (testo, adesso, file, scuola) => richiestaScuola(testo, adesso, scuola) || strumentoDiretto(testo, adesso, file);
// Le prossime scadenze in poche parole, per le istruzioni del modello.
export const perIlModello = (scadenze, oggi) => prossime(scadenze, oggi).slice(0, 5).map((s) => `${s.testo}: ${quando(daChiave(s.data), oggi)}`);
