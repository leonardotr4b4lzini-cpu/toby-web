// =============================================================================
//  GIORNATA: orario delle lezioni, zaino e liste
// =============================================================================
//  Solo funzioni "pure", come in scuola.js. Prove in prove/giornata.test.mjs.
//    orario  = { 1: ["matematica", "matematica", "storia"], ... 6: [...] }   (1 = lunedì)
//    materiale = { "arte": "album e matite" }
//    liste   = [{ id, lista: "spesa", testo: "latte", fatta: false }]
// =============================================================================
import { GIORNI, MESI, giorniTra, nomeFile, pasqua, strumentoDiretto, trovaData } from "./cervello.js";
import { richiestaFoco } from "./concentrazione.js";
import { richiestaAbiti } from "./abiti.js";
import { richiestaAmici } from "./amici.js";
import { richiestaMappa } from "./mappe.js";
import { richiestaAvventura } from "./avventura.js";
import { richiestaProgramma } from "./tartaruga.js";
import { richiestaGesto } from "./vivo.js";
import { richiestaVoce } from "./voce.js";
import { richiestaGioco } from "./giochi.js";
import { richiestaFoto } from "./testofoto.js";
import { richiestaTema } from "./temi.js";
import { richiestaWeb } from "./web.js";
import { CAPO, CHIAMA, FINE, giornoChiave, materia, pulisci, re, richiestaScuola, senzaArticolo } from "./scuola.js";

// ---------------------------------------------------------------- orario
export const ORE_MASSIME = 10;
const UNITA = { un: 1, una: 1, due: 2, tre: 3, quattro: 4 };
// "mate, 2 ore di storia, arte e musica" -> ["matematica","storia","storia","arte","musica"]. Con libere=false basta una materia mai vista per dire null.
export function leggiMaterie(testo, libere = false, usate = []) {
  const uscita = [];
  const uno = (p) => {
    let s = pulisci(p).replace(/^(?:e|poi|infine)\s+|\s+e$/gi, ""), ore = 1; if (!s) return true;
    let m = /^(\d|una?|due|tre|quattro)\s*(?:or[ae]|h)\s*(?:di\s+|d')?(.+)$/i.exec(s); if (m) { ore = UNITA[m[1].toLowerCase()] || +m[1]; s = m[2]; }
    else if ((m = /^(.+?)\s*(?:[x×]\s*(\d)|\((\d)(?:\s*(?:or[ae]|h))?\))$/i.exec(s))) { ore = +(m[2] || m[3]); s = m[1]; }
    const x = materia(s, usate) || (libere && !/\se\s/.test(s) && /^\p{L}[\p{L}\d'. ]{1,29}$/u.test(s) ? senzaArticolo(s) : null); if (!x || ore < 1) return false;
    for (let i = 0; i < ore; i++) uscita.push(x); return true;
  };
  for (const p of String(testo).split(/[,;\n]+|\s+poi\s+/i)) { const n = uscita.length; if (!uno(p)) { uscita.length = n; if (!/\se\s/i.test(p) || !p.split(/\s+e\s+/i).every(uno)) return null; } }
  return uscita.length && uscita.length <= ORE_MASSIME ? uscita : null;
}
// ["mate","mate","storia"] -> [{ materia: "mate", ore: 2 }, { materia: "storia", ore: 1 }]
export function raggruppa(ore) { const r = []; (ore || []).forEach((m) => { const u = r[r.length - 1]; if (u && u.materia === m) u.ore++; else r.push({ materia: m, ore: 1 }); }); return r; }
export const scriviOre = (ore) => raggruppa(ore).map((x) => x.materia + (x.ore > 1 ? ` (${x.ore} ore)` : "")).join(", ");

// Scuola chiusa? { nome, certa } oppure null. Le vacanze cambiano da regione a regione: per quelle "certa" e' false.
export function festa(d) {
  const g = d.getDate(), m = d.getMonth() + 1, k = m * 100 + g, p = giorniTra(pasqua(d.getFullYear()), d);
  const fisse = { 101: "Capodanno", 106: "l'Epifania", 425: "la Festa della Liberazione", 501: "la Festa dei lavoratori", 602: "la Festa della Repubblica", 1004: "San Francesco", 1101: "Ognissanti", 1208: "l'Immacolata", 1225: "Natale", 1226: "Santo Stefano" };
  if (fisse[k]) return { nome: fisse[k], certa: true }; if (p === 0) return { nome: "Pasqua", certa: true }; if (p === 1) return { nome: "Pasquetta", certa: true };
  if (k >= 1224 || k <= 105) return { nome: "le vacanze di Natale", certa: false }; if (p >= -3 && p <= 2) return { nome: "le vacanze di Pasqua", certa: false }; if (k >= 615 && k <= 905) return { nome: "le vacanze estive", certa: false };
  return null;
}
// Il prossimo giorno con lezioni dopo "da" (salta feste e vacanze). Null se l'orario e' vuoto.
export function prossimaScuola(orario, da) { for (let i = 1; i <= 130; i++) { const d = new Date(da.getFullYear(), da.getMonth(), da.getDate() + i); if ((orario[d.getDay()] || []).length && !festa(d)) return d; } return null; }
// Cosa mettere nello zaino: [{ materia, serve }], una voce per materia.
export const zaino = (orario, materiale, giorno) => [...new Set(orario[giorno.getDay()] || [])].map((m) => ({ materia: m, serve: materiale[m] || "" }));
// Le voci gia' spuntate valgono solo per quel giorno.
export const spuntate = (fatto, giorno) => (fatto && fatto.data === giornoChiave(giorno) && Array.isArray(fatto.fatte) ? fatto.fatte : []);

// ---------------------------------------------------------------- liste
export const LISTE_FISSE = ["spesa", "cose da fare"];
export function nomeLista(s) { const t = pulisci(s).toLowerCase().replace(/^(?:mia\s+|mie\s+)?(?:lista\s+)?(?:(?:della|delle|dei|degli|del|di|per\s+la|per\s+il|per\s+le|per)\s+|dell')?/i, "").trim().slice(0, 30); return /^(?:to ?do|cose|faccende|compiti di casa)$/.test(t) ? "cose da fare" : t; }
export const nomiListe = (voci) => [...new Set([...LISTE_FISSE, ...voci.map((v) => v.lista)])];
export const vociDi = (voci, lista) => voci.filter((v) => v.lista === lista).sort((a, b) => !!a.fatta - !!b.fatta);
// "latte, pane e due uova" -> tre voci. Nelle cose da fare la "e" resta ("chiamare Marco e Luca").
export function dividi(testo, lista) { return String(testo).split(lista === "spesa" ? /\s*[,;\n]+\s*|\s+e\s+(?:anche\s+)?/i : /\s*[,;\n]+\s*/).map((x) => pulisci(x).replace(/^(?:e|anche|il|lo|la|i|gli|le|del|dello|della|dei|degli|delle)\s+|^(?:l|dell)['’]/i, "").slice(0, 100)).filter(Boolean); }
const norma = (s) => senzaArticolo(s).replace(/^(?:del|dello|della|dei|degli|delle)\s+|^dell'/, "");
export function cercaVoci(voci, testo) { const q = norma(testo); return q.length < 2 ? [] : (voci.filter((v) => norma(v.testo) === q).length ? voci.filter((v) => norma(v.testo) === q) : voci.filter((v) => re(CAPO + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + FINE).test(v.testo))); }

// ---------------------------------------------------------------- capire le frasi
const GIORNO = "(?:lunedì|lunedi|martedì|martedi|mercoledì|mercoledi|giovedì|giovedi|venerdì|venerdi|sabato|domenica)", QUANDO = `(?:(?:per|di|il)\\s+)?(oggi|domani|dopodomani|(?:${GIORNO}\\s+)?\\d{1,2}\\s+(?:${MESI.join("|")})|${GIORNO})`, FIN = "[ ?!.]*$";
const LISTA = "(?:(?:alla|nella|sulla|dalla|della|la)\\s+(?:mia\\s+)?(?:lista\\s+(?:della\\s+)?)?(spesa)|(?:alle|nelle|tra le|fra le|dalle|delle|le)\\s+(?:mie\\s+)?(cose da fare)|(?:alla|nella|sulla|dalla|la)\\s+(?:mia\\s+)?lista\\s+((?:della|delle|dei|degli|del|di|per)?\\s*[\\p{L}\\d' ]{2,30}?))";
const quale = (m, i) => (m[i] || m[i + 1] ? (m[i] || m[i + 1]).toLowerCase() : nomeLista(m[i + 2]));
const indice = (nome) => GIORNI.findIndex((g) => g.replace("ì", "i") === nome.toLowerCase().replace("ì", "i"));
// Riceve la frase, adesso e cio' che c'e' gia' ({ liste, orario, materie }). Restituisce null o { tipo, ... }.
export function richiestaGiornata(testo, adesso = new Date(), { liste = [], orario = {}, materie = [] } = {}) {
  const t = String(testo).trim().replace(/[’]/g, "'").replace(/\s*\n+\s*/g, ", "); let m; if (!t || t.length > 500 || t.startsWith("/") || nomeFile(t)) return null;
  const usate = [...new Set([...materie, ...Object.values(orario).flat()])], domanda = t.includes("?"), nomi = nomiListe(liste);
  // --- liste
  if (!domanda && (m = re(CHIAMA + "(?:aggiungi(?:mi)?|metti(?:mi)?|segna(?:mi)?|scrivi(?:mi)?|inserisci)\\s*:?\\s+(.{1,300}?)\\s+" + LISTA + "[ .!]*$").exec(t))) { const l = quale(m, 2), v = dividi(m[1], l); if (l && v.length) return { tipo: "lista_piu", lista: l, voci: v }; }
  if (!domanda && (m = re(CHIAMA + "(?:aggiungi|metti|segna|scrivi)\\s+" + LISTA + "\\s*:\\s*(.{1,300})$").exec(t))) { const l = quale(m, 1), v = dividi(m[4], l); if (l && v.length) return { tipo: "lista_piu", lista: l, voci: v }; }
  if (!domanda && (m = re(CHIAMA + "(?:(?:devo|dobbiamo|bisogna)\\s+comprare|compra)\\s+(.{2,120}?)[ .!]*$").exec(t)) && !/\b(?:perché|quale|consigli|aiut|come|ma|però|domani|oggi|online)\b/i.test(m[1])) { const v = dividi(m[1], "spesa"); if (v.every((x) => x.split(" ").length <= 4)) return { tipo: "lista_piu", lista: "spesa", voci: v }; }
  if ((m = re(CHIAMA + "(?:togli|cancella|elimina|rimuovi)\\s+(?:(?:le|quelle|tutte le)\\s+)?(?:(?:voci|cose)\\s+)?(?:spuntate|fatte|già\\s+(?:fatte|prese|comprate))\\s+(?:" + LISTA + ")" + FIN).exec(t))) return { tipo: "lista_pulisci", lista: quale(m, 1) };
  if ((m = re(CHIAMA + "(?:togli|cancella|elimina|rimuovi)\\s+(.{1,100}?)\\s+" + LISTA + FIN).exec(t))) return { tipo: "lista_meno", lista: quale(m, 2), cerca: m[1] };
  if (!domanda && (m = re(CHIAMA + "(?:spunta|(?:ho|abbiamo)\\s+(?:già\\s+)?(?:preso|comprato|fatto|finito(?:\\s+di)?))\\s+(.{2,100}?)[ .!]*$").exec(t))) { const v = cercaVoci(liste.filter((x) => !x.fatta), m[1]); if (v.length) return { tipo: "lista_fatta", id: v[0].id, testo: v[0].testo }; if (/^(?:toby[ ,]+)?spunta/i.test(t)) return { tipo: "lista_fatta", id: null, testo: pulisci(m[1]) }; }
  if (re(CHIAMA + "(?:(?:mostrami|dimmi|fammi vedere|vedi|leggi)\\s+)?(?:le\\s+)?(?:mie\\s+)?liste" + FIN).test(t)) return { tipo: "liste" };
  if (re(CHIAMA + "(?:che\\s+)?cosa\\s+(?:devo|dobbiamo|c'è da|bisogna)\\s+comprare" + FIN).test(t)) return { tipo: "lista", lista: "spesa" };
  if ((m = re(CHIAMA + "(?:(?:mostrami|dimmi|fammi vedere|vedi|leggi(?:mi)?|(?:che\\s+)?cosa c'è (?:nella|sulla|nelle))\\s+)?(?:la\\s+|le\\s+)?(?:mia\\s+|mie\\s+)?(?:(?:lista\\s+(?:della\\s+)?)?(spesa)|(cose da fare)|lista\\s+((?:della|delle|dei|degli|del|di|per)?\\s*[\\p{L}\\d' ]{2,30}?))" + FIN).exec(t))) { const l = quale(m, 1); if (nomi.includes(l)) return { tipo: "lista", lista: l }; }
  // --- orario: scrivere ("lunedì ho mate, storia e arte", "orario di martedì: ...")
  if (!domanda && (m = re(CHIAMA + `(?:(?:il\\s+)?(?:mio\\s+)?(orario)\\s+(?:di\\s+|del\\s+|della\\s+|per\\s+)?)?(?:il\\s+|al\\s+)?(${GIORNO})\\s*(?::|\\s(?:ho|faccio|abbiamo|ci\\s+sono|c'è)(?=\\s))\\s*(.{2,400}?)[ .!]*$`).exec(t))) {
    const g = indice(m[2]); if (m[1] && /^(?:niente|libero|nessuna|vuoto|casa|a casa|non ho lezione)$/i.test(m[3])) return { tipo: "orario", giorno: g, ore: [] };
    const ore = g ? leggiMaterie(m[3], !!m[1], usate) : null; if (ore && (m[1] || ore.length >= 2)) return { tipo: "orario", giorno: g, ore };
  }
  const giornoDi = (q) => { if (!q) return null; if (/^oggi$/i.test(q)) return new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate()); return trovaData(q, adesso); };
  // --- zaino e materiale
  if ((m = re(CHIAMA + "(?:(?:che\\s+)?cosa\\s+(?:metto|devo\\s+mettere|ci\\s+va|va|serve|ci\\s+metto)\\s+(?:nello|dentro\\s+lo)\\s+zaino|(?:(?:prepara(?:mi)?|preparo|preparare|facciamo|fammi|mostrami)\\s+)?(?:lo\\s+|il\\s+)?(?:mio\\s+)?zaino|(?:che|quali)\\s+(?:libri|quaderni|materie)\\s+(?:devo\\s+)?(?:portare|porto|mettere|metto|prendere|prendo)(?:\\s+a\\s+scuola)?|(?:che\\s+)?cosa\\s+(?:devo\\s+)?(?:portare|porto)\\s+a\\s+scuola)(?:\\s+" + QUANDO + ")?(?:\\s+a\\s+scuola)?" + FIN).exec(t))) return { tipo: "zaino", giorno: giornoDi(m[1]) };
  if (!domanda && (m = re(CHIAMA + "per\\s+(.{2,30}?)\\s+(?:mi\\s+)?(?:serve|servono|devo\\s+portare|porto|ci\\s+vuole|ci\\s+vogliono)\\s+(.{2,80}?)[ .!]*$").exec(t)) && !/\d|\b(?:aiuto|una mano|capire|studiare|sapere|tempo|un voto)\b/i.test(m[2])) { const x = materia(m[1], usate); if (x) return { tipo: "materiale", materia: x, serve: pulisci(m[2]) }; }
  // --- orario: chiedere
  if ((m = re(CHIAMA + "(?:dimmi\\s+)?(?:(?:che|quali|quante)\\s+(?:ore|materie|lezioni)\\s+(?:ho|abbiamo|faccio|ci\\s+sono)|(?:che\\s+)?(?:cosa|cos')\\s*(?:ho|abbiamo|c'è)(?:\\s+da\\s+fare)?)(?:\\s+a\\s+scuola)?\\s+" + QUANDO + "(?:\\s+a\\s+scuola)?" + FIN).exec(t))) return { tipo: "giornata", giorno: giornoDi(m[1]) };
  if ((m = re(CHIAMA + "(?:(?:dimmi|mostrami|fammi\\s+vedere|vedi)\\s+)?(?:(?:il|l'|qual\\s+è\\s+il)\\s*)?(?:mio\\s+)?orario(?:\\s+(?:scolastico|delle\\s+lezioni|di\\s+scuola|della\\s+settimana|settimanale))?(?:\\s+" + QUANDO + ")?" + FIN).exec(t))) return m[1] ? { tipo: "giornata", giorno: giornoDi(m[1]) } : { tipo: "settimana" };
  // --- livelli del Nucleo
  if (re(CHIAMA + "(?:(?:(?:a\\s+)?che\\s+livello\\s+(?:sei|siamo|sono|ho|è)|(?:il\\s+)?(?:tuo|mio)\\s+livello|livello)(?:\\s+(?:adesso|ora|arrivat[oi]))?|quanti\\s+punti\\s+(?:ho|hai|abbiamo)|quanti\\s+giorni\\s+di\\s+fila(?:\\s+(?:ho|hai|abbiamo|siamo))?)" + FIN).test(t)) return { tipo: "livello" };
  return null;
}
// Tutto quello che Toby capisce senza modello: timer e giochi, liste e orario, poi scuola, poi conti, date, file e ricordi.
export const riconosci = (testo, adesso, file, contesto) => richiestaFoto(testo) || richiestaAvventura(testo) || richiestaProgramma(testo, (contesto || {}).amico) || richiestaMappa(testo, (contesto || {}).mappe) || richiestaAmici(testo, (contesto || {}).amico) || richiestaVoce(testo, (file || []).map((f) => f.nome || f), (contesto || {}).mazzi) || richiestaGesto(testo) || richiestaTema(testo, (contesto || {}).temi) || richiestaWeb(testo) || richiestaFoco(testo, contesto) || richiestaAbiti(testo) || richiestaGioco(testo, contesto) || richiestaGiornata(testo, adesso, contesto) || richiestaScuola(testo, adesso, contesto) || strumentoDiretto(testo, adesso, file);
export const nomeGiorno = (d) => `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}`;
