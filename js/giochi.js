// =============================================================================
//  GIOCHI: impiccato, indovina il numero, calcolo veloce
// =============================================================================
//  Regole e parole, senza modello e senza internet (prove in prove/svago.test.mjs).
//  La pagina e' in partite.js. Le parole non hanno accenti ne' j, k, w, x, y.
// =============================================================================
import { nomeFile } from "./cervello.js";
import { richiestaSfida } from "./lampo.js";
import { CHIAMA, re } from "./scuola.js";

const caso = (n) => Math.floor(Math.random() * n), tra = (a, b, r = Math.random) => a + Math.floor(r() * (b - a + 1));
export const ALFABETO = "ABCDEFGHILMNOPQRSTUVZ".split("");
const P = {
  Animali: "elefante giraffa coccodrillo pinguino farfalla tartaruga scoiattolo delfino pipistrello canguro leopardo formica struzzo gorilla criceto fenicottero rinoceronte balena lucertola polpo",
  Scuola: "quaderno professore interrogazione matematica geografia astuccio lavagna compasso ricreazione biblioteca pagella evidenziatore laboratorio dizionario righello supplente equazione cartina",
  Cibo: "lasagne cioccolato melanzana spaghetti parmigiano fragola tiramisu zucchina pistacchio risotto marmellata focaccia albicocca gelato biscotto prosciutto mozzarella peperoncino castagna carciofo",
  Sport: "pallavolo ginnastica maratona canottaggio scherma equitazione ciclismo pattinaggio arrampicata allenatore portiere racchetta pallacanestro atletica nuotatore fuorigioco rigore staffetta",
  Scienza: "molecola elettrone vulcano telescopio gravita scheletro atmosfera batterio cellula fotosintesi terremoto pianeta magnete dinosauro galassia calamita termometro ossigeno satellite microscopio",
  Tecnologia: "computer tastiera stampante batteria programma videogioco astronave schermo antenna processore microfono telecamera caricatore robot ingranaggio motore circuito sensore elicottero sottomarino",
  Luoghi: "castello montagna aeroporto spiaggia cattedrale deserto isola ospedale stadio teatro foresta cascata grattacielo stazione museo laguna labirinto piramide faro mercato",
  Casa: "ombrello cuscino lampadario forchetta lavatrice specchio frigorifero ascensore termosifone aspirapolvere finestra poltrona rubinetto cassetto tovaglia scala balcone chiave orologio candela",
};
export const PAROLE = Object.entries(P).flatMap(([tema, v]) => v.split(" ").map((x) => ({ tema, parola: x.toUpperCase() })));

// ---------------------------------------------------------------- impiccato (con la batteria di Toby: ogni errore ne spegne un pezzo)
export const ENERGIA = 7;
export function nuovaParola(evita = [], scelta = caso) { const v = PAROLE.filter((x) => !evita.includes(x.parola)), x = v[scelta(v.length)]; return { ...x, lettere: [], errori: 0 }; }
export const vista = (s) => [...s.parola].map((l) => (s.lettere.includes(l) ? l : ""));
export const vinta = (s) => vista(s).every(Boolean);
export const persa = (s) => s.errori >= ENERGIA;
export function provaLettera(s, l) { l = String(l).normalize("NFD").charAt(0).toUpperCase(); if (!ALFABETO.includes(l) || s.lettere.includes(l) || vinta(s) || persa(s)) return s; return { ...s, lettere: [...s.lettere, l], errori: s.errori + (s.parola.includes(l) ? 0 : 1) }; }

// ---------------------------------------------------------------- indovina il numero (1-100)
export const nuovoNumero = (scelta = caso) => ({ segreto: 1 + scelta(100), da: 1, a: 100, prove: [], esito: "" });
export function provaNumero(s, n) {
  if (s.esito === "giusto") return s; if (!Number.isInteger(n) || n < 1 || n > 100) return { ...s, esito: "fuori" }; if (s.prove.includes(n)) return { ...s, esito: "gia" };
  const prove = [...s.prove, n]; if (n === s.segreto) return { ...s, prove, esito: "giusto" };
  return n < s.segreto ? { ...s, prove, da: Math.max(s.da, n + 1), esito: "alto" } : { ...s, prove, a: Math.min(s.a, n - 1), esito: "basso" };   // "alto" = il mio e' piu' alto
}

// ---------------------------------------------------------------- calcolo veloce: 60 secondi, sempre piu' difficile
export const SECONDI = 60;
export function conto(giuste, r = Math.random) {
  const somma = (m) => { const a = tra(2, m, r), b = tra(2, m, r); return { testo: `${a} + ${b}`, vale: a + b }; }, meno = (m) => { const b = tra(2, m, r), c = tra(1, m, r); return { testo: `${b + c} − ${b}`, vale: c }; };
  const per = (m, n) => { const a = tra(2, m, r), b = tra(2, n, r); return { testo: `${a} × ${b}`, vale: a * b }; }, diviso = (m) => { const a = tra(2, m, r), b = tra(2, m, r); return { testo: `${a * b} : ${a}`, vale: b }; };
  const g = giuste < 5 ? [() => somma(10), () => meno(10)] : giuste < 12 ? [() => somma(40), () => meno(30), () => per(5, 10)] : giuste < 20 ? [() => somma(80), () => meno(60), () => per(10, 10), () => diviso(9)] : [() => somma(200), () => meno(150), () => per(12, 12), () => diviso(12), () => per(9, 30)];
  return g[tra(0, g.length - 1, r)]();
}
// Mentre scrivi: "giusto", "sbagliato" (hai scritto abbastanza cifre ma non torna) o "" (continua).
export const controlla = (c, scritto) => (+scritto === c.vale && scritto !== "" ? "giusto" : scritto.length >= String(c.vale).length ? "sbagliato" : "");

// ---------------------------------------------------------------- record: { parole: piu' di fila, fila: quelle di adesso, numero: meno tentativi, calcolo: piu' giuste, lampo: { storia: piu' giuste, "": con tutte le carte } }
const intero = (x, m) => (Number.isInteger(x) && x > 0 && x <= m ? x : 0);
const saniLampo = (x) => Object.fromEntries(Object.entries(x && typeof x === "object" && !Array.isArray(x) ? x : {}).filter(([m, v]) => m.length <= 40 && m !== "__proto__" && intero(v, 999)).slice(0, 80)), conLampo = (r, l) => (Object.keys(l).length ? { ...r, lampo: l } : r);
export const sani = (r) => { r = r && typeof r === "object" ? r : {}; const fila = intero(r.fila, 9999); return conLampo({ parole: Math.max(fila, intero(r.parole, 9999)), fila, numero: intero(r.numero, 100), calcolo: intero(r.calcolo, 999) }, saniLampo(r.lampo)); };
export function segna(record, gioco, valore, mazzo = "") {   // valore: impiccato = vinta (true/false), numero = tentativi, calcolo = giuste
  const r = sani(record); let nuovo = false;
  if (gioco === "impiccato") { r.fila = valore ? r.fila + 1 : 0; nuovo = r.fila > r.parole; if (nuovo) r.parole = r.fila; } else if (gioco === "numero") { nuovo = !r.numero || valore < r.numero; if (nuovo) r.numero = valore; } else if (gioco === "lampo") { nuovo = valore > ((r.lampo || {})[mazzo] || 0); if (nuovo) r.lampo = { ...r.lampo, [mazzo]: valore }; } else if (valore > r.calcolo) { nuovo = true; r.calcolo = valore; }
  return { record: r, nuovo };
}
export const unisciRecord = (a, b) => { a = sani(a); b = sani(b); const l = { ...a.lampo }; Object.entries(b.lampo || {}).forEach(([m, v]) => (l[m] = Math.max(v, l[m] || 0))); return conLampo({ parole: Math.max(a.parole, b.parole), fila: a.fila || b.fila, numero: Math.min(a.numero || 100, b.numero || 100) === 100 && !(a.numero || b.numero) ? 0 : Math.min(a.numero || 100, b.numero || 100), calcolo: Math.max(a.calcolo, b.calcolo) }, l); };
export const NOMI = { impiccato: "Impiccato", numero: "Indovina il numero", calcolo: "Calcolo veloce", lampo: "Sfida lampo" };
export const scriviRecord = (r, g, mazzo) => { r = sani(r); if (g === "lampo") { const l = Object.entries(r.lampo || {}).filter(([m]) => mazzo === undefined || m === mazzo).sort((a, b) => b[1] - a[1])[0]; return l ? `${l[1]} ${l[1] === 1 ? "giusta" : "giuste"}${mazzo === undefined ? (l[0] ? " in " + l[0] : " con tutte le carte") : ""}` : ""; } return g === "impiccato" ? (r.parole ? `${r.parole} ${r.parole === 1 ? "parola" : "parole di fila"}` : "") : g === "numero" ? (r.numero ? `${r.numero} ${r.numero === 1 ? "tentativo" : "tentativi"}` : "") : r.calcolo ? `${r.calcolo} ${r.calcolo === 1 ? "giusta" : "giuste"} in un minuto` : ""; };

// ---------------------------------------------------------------- capire le frasi
const FIN = "[ ?!.]*$", IMP = "(?:(?:al)?l')?impiccato", NUM = "indovina(?:re)?\\s+(?:il|un)\\s+numero", CAL = "(?:(?:il\\s+|al\\s+|la\\s+|alla\\s+)?(?:calcolo\\s+veloce|sfida\\s+di\\s+calcol[oi]|sfida\\s+di\\s+matematica|gara\\s+di\\s+calcol[oi]))";
const APRI = "(?:(?:dai\\s+)?(?:giochiamo|facciamo|gioca(?:re)?|voglio\\s+giocare|vorrei\\s+giocare|apri|fammi\\s+giocare)\\s+(?:una\\s+partita\\s+)?(?:a\\s+|al\\s+gioco\\s+(?:del|dell')?\\s*|con\\s+)?)?";
export function richiestaGioco(testo, contesto) {
  const t = String(testo).trim().replace(/[’]/g, "'"); if (!t || t.length > 90 || t.startsWith("/") || nomeFile(t)) return null; const si = (x) => re(CHIAMA + APRI + x + "(?:\\s+con\\s+(?:me|te))?" + FIN).test(t);
  if (si(IMP)) return { tipo: "gioco", gioco: "impiccato" }; if (si(NUM)) return { tipo: "gioco", gioco: "numero" }; if (si(CAL)) return { tipo: "gioco", gioco: "calcolo" }; const sfida = richiestaSfida(t, (contesto || {}).mazzi); if (sfida) return sfida;
  if (re(CHIAMA + "(?:dai\\s+)?(?:giochiamo|giochi|(?:facciamo|fammi\\s+fare|apri)\\s+(?:un|i)\\s+gioc(?:o|hi)|(?:voglio|vorrei|fammi)\\s+giocare|gioca\\s+con\\s+me|(?:che|quali)\\s+giochi\\s+(?:hai|ci\\s+sono|conosci|sai\\s+fare)|a\\s+(?:che\\s+)?cosa\\s+(?:possiamo\\s+giocare|giochiamo))(?:\\s+(?:insieme|un\\s+po'|con\\s+(?:me|te)))?" + FIN).test(t)) return { tipo: "gioco", gioco: "" };
  if (re(CHIAMA + "(?:(?:dimmi|mostrami)\\s+)?(?:(?:i\\s+)?miei\\s+|i\\s+)?record(?:\\s+(?:dei|nei)\\s+giochi)?" + FIN).test(t)) return { tipo: "record" };
  return null;
}
