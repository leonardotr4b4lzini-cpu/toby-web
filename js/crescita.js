// =============================================================================
//  CRESCITA DEL NUCLEO: punti, giorni di fila, livelli e premi
// =============================================================================
//  Funzioni "pure" (prove in prove/giornata.test.mjs). I punti hanno un massimo
//  al giorno: conta tornare e ripassare, non premere cento volte lo stesso tasto.
//  Se salti un giorno riparte solo il conto dei giorni: punti e livelli restano.
// =============================================================================
import { giorniTra } from "./cervello.js";
import { daChiave, giornoChiave } from "./scuola.js";

export const PUNTI = { uso: [2, 10], ripasso: [3, 60], voto: [5, 10], scadenza: [3, 9], lista: [1, 5], zaino: [10, 10], studio: [8, 40], gioco: [2, 6], sfida: [6, 24], mappa: [8, 16] };   // [ogni volta, massimo al giorno]
export const LIVELLI = [
  { da: 0, nome: "Scintilla" }, { da: 30, nome: "Cometa", effetto: "cometa" }, { da: 80, nome: "Aurora", colore: "aurora" }, { da: 160, nome: "Lucciole", effetto: "lucciole" }, { da: 280, nome: "Ghiaccio", colore: "ghiaccio" },
  { da: 440, nome: "Saturno", effetto: "saturno" }, { da: 650, nome: "Lava", colore: "lava" }, { da: 900, nome: "Costellazione", effetto: "costellazione" }, { da: 1200, nome: "Oro", colore: "oro" }, { da: 1600, nome: "Supernova", effetto: "supernova", colore: "arcobaleno" },
];
export const VUOTA = { punti: 0, fila: 0, record: 0, ultimo: "", oggi: {} };
const intero = (x) => (Number.isFinite(x) && x > 0 ? Math.min(1e6, Math.floor(x)) : 0);
export function sana(s) { s = s && typeof s === "object" ? s : {}; const u = daChiave(s.ultimo) ? s.ultimo : "", o = {}; if (u && s.oggi && typeof s.oggi === "object") Object.keys(PUNTI).forEach((k) => { if (s.oggi[k]) o[k] = intero(s.oggi[k]); }); const fila = u ? intero(s.fila) : 0; return { punti: intero(s.punti), fila, record: Math.max(fila, intero(s.record)), ultimo: u, oggi: o }; }
export const livello = (punti) => LIVELLI.reduce((n, l, i) => (punti >= l.da ? i + 1 : n), 1);
// Giorni di fila validi adesso: se ieri non hai fatto niente il conto e' fermo a zero.
export const filaOra = (s, oggi) => (s.ultimo && giorniTra(daChiave(s.ultimo), oggi) <= 1 ? s.fila : 0);
// Aggiunge i punti di un evento. Restituisce { stato, punti, salito } (salito = nuovo livello, o 0).
export function premia(stato, evento, oggi) {
  const s = sana(stato), k = giornoChiave(oggi), [ogni, massimo] = PUNTI[evento], dopo = !s.ultimo || k > s.ultimo; let p = 0;
  if (dopo) { s.fila = s.ultimo && giorniTra(daChiave(s.ultimo), oggi) === 1 ? s.fila + 1 : 1; s.record = Math.max(s.record, s.fila); s.ultimo = k; s.oggi = {}; p += 4 + Math.min(6, s.fila); }   // primo gesto del giorno: da 5 a 10 punti
  const ora = s.oggi[evento] || 0, x = Math.max(0, Math.min(ogni, massimo - ora)); s.oggi[evento] = ora + x; p += x;
  const prima = livello(s.punti); s.punti += p; const adesso = livello(s.punti); return { stato: s, punti: p, salito: adesso > prima ? adesso : 0 };
}
export const sbloccato = (tipo, nome, punti) => !nome || LIVELLI.some((l, i) => l[tipo] === nome && i < livello(punti));
// Due copie della crescita (telefono e copia di sicurezza): vince quella piu' avanti.
export const unisci = (a, b) => { a = sana(a); b = sana(b); const x = b.punti > a.punti ? b : a; return { ...x, record: Math.max(a.record, b.record) }; };
