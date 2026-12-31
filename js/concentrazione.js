// =============================================================================
//  CONCENTRAZIONE: timer di studio e minuti per materia
// =============================================================================
//  Funzioni "pure" (prove in prove/svago.test.mjs). La pagina e' in timer.js.
//    timer    = { tipo: "studio" | "pausa" | "timer", materia, minuti, fine: ms, resta: ms (solo se fermo) }
//    sessioni = [{ id, materia: "storia", minuti: 25, data: "2027-01-12" }]
//  Conta l'ora vera, non i secondi passati: se il telefono si blocca il conto resta giusto.
// =============================================================================
import { giorniTra, nomeFile } from "./cervello.js";
import { CAPO, CHIAMA, FINE, daChiave, materia, pulisci, re, senzaArticolo } from "./scuola.js";

export const MASSIMO_MINUTI = 180, MINUTI_PUNTI = 10;   // sotto i 10 minuti la sessione si conta ma non da' punti
const MIN = 60000;
export const nuovo = (tipo, minuti, nome, ora) => ({ tipo, materia: nome || "", minuti, fine: ora + minuti * MIN });
export const mancano = (t, ora) => Math.max(0, t.resta ?? t.fine - ora);
export const ferma = (t, ora) => (t.resta == null ? { ...t, resta: mancano(t, ora) } : t);
export const riprendi = (t, ora) => { if (t.resta == null) return t; const { resta, ...r } = t; return { ...r, fine: ora + resta }; };
export const parte = (t, ora) => Math.min(1, Math.max(0, 1 - mancano(t, ora) / (t.minuti * MIN)));   // da 0 a 1
export const fatti = (t, ora) => Math.floor((t.minuti * MIN - mancano(t, ora)) / MIN);
export const orologio = (ms) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), d = (n) => String(n).padStart(2, "0"); return (h ? h + ":" + d(Math.floor(s / 60) % 60) : String(Math.floor(s / 60))) + ":" + d(s % 60); };
export const sano = (t) => (t && ["studio", "pausa", "timer"].includes(t.tipo) && typeof t.materia === "string" && Number.isFinite(t.fine) && t.minuti >= 1 && t.minuti <= MASSIMO_MINUTI && (t.resta == null || Number.isFinite(t.resta)) ? t : null);
export function scriviMinuti(n) { const h = Math.floor(n / 60), m = n % 60, a = h === 1 ? "1 ora" : h + " ore", b = m === 1 ? "1 minuto" : m + " minuti"; return !h ? b : m ? `${a} e ${b}` : a; }
export const nomeTimer = (t) => (t.tipo === "pausa" ? "Pausa" : t.materia ? t.materia.charAt(0).toUpperCase() + t.materia.slice(1) : t.tipo === "studio" ? "Studio" : "Timer");

// Minuti di oggi e della settimana (da lunedì), e quanto per materia. "solo" = una materia.
export function riepilogo(sessioni, oggi, solo) {
  const r = { oggi: 0, settimana: 0, tutto: 0, materie: [] }, m = new Map(), dalLunedi = (oggi.getDay() + 6) % 7;
  for (const s of sessioni) { const d = daChiave(s.data); if (!d || (solo && s.materia !== solo)) continue; const n = giorniTra(d, oggi); r.tutto += s.minuti; if (n < 0 || n > dalLunedi) continue; r.settimana += s.minuti; if (!n) r.oggi += s.minuti; m.set(s.materia, (m.get(s.materia) || 0) + s.minuti); }
  r.materie = [...m].sort((a, b) => b[1] - a[1]); return r;
}

// ---------------------------------------------------------------- capire le frasi
const PAROLE = { un: 1, uno: 1, una: 1, due: 2, tre: 3, cinque: 5, dieci: 10, quindici: 15, venti: 20, venticinque: 25, trenta: 30, quaranta: 40, quarantacinque: 45, cinquanta: 50, sessanta: 60 };
const NUM = `(?:\\d{1,3}|${Object.keys(PAROLE).join("|")})`, DUR = `((?:un\\s+)?quarto\\s+d'ora|mezz'?\\s?ora|(?:un'|1\\s*|una\\s+|\\d\\s*|due\\s+|tre\\s+)or[ae](?:\\s+e\\s+(?:mezz[ao]|un\\s+quarto|${NUM}(?:\\s*min(?:ut[oi])?)?))?|${NUM}\\s*(?:minut[oi]|min\\.?|'))`;
const numero = (s) => PAROLE[s.trim().split(/\s/)[0]] || parseInt(s, 10);
export function durata(testo) {
  const s = String(testo).toLowerCase().trim(); if (/quarto\s+d'ora$/.test(s)) return 15; if (/^mezz/.test(s)) return 30;
  const m = /^(un'|\d+|una|due|tre)\s*or[ae](?:\s+e\s+(.+))?$/.exec(s); if (m) return (m[1] === "un'" ? 1 : numero(m[1])) * 60 + (!m[2] ? 0 : /^mezz/.test(m[2]) ? 30 : /quarto/.test(m[2]) ? 15 : numero(m[2]));
  return numero(s) || 0;
}
const FIN = "[ ?!.]*$", COSA = "([\\p{L}][\\p{L}' ]{1,40}?)", VIA = "(?:(?:avvia(?:mi)?|fai partire|metti(?:mi)?|imposta(?:mi)?|fammi|inizia(?:mo)?|comincia(?:mo)?|facciamo|parti con)\\s+)?";
const STUDIO = "(?:(?:adesso|ora)\\s+)?(?:(?:voglio|devo|mi\\s+metto\\s+a|comincio\\s+a|inizio\\s+a)\\s+)?(?:studio|studiare|studiamo|ripasso|ripassare)", NOMI = "(timer|pomodoro|concentrazione|sessione di studio)", NO = re(CAPO + "(?:non|come|perché|quanto|se|che|quando|dopo|poi|ieri|domani|alle|ogni|al giorno)" + FINE);
const etichetta = (s, usate) => { const t = pulisci(s || "").replace(/^(?:di|per|su|con)\s+/i, ""); return !t ? "" : materia(t, usate) || (t.split(" ").length <= 5 ? senzaArticolo(t).slice(0, 40) : null); };
// Restituisce null o { tipo: "foco_…" }. "timer" = c'e' un timer acceso.
export function richiestaFoco(testo, { timer = false, materie = [] } = {}) {
  const t = String(testo).trim().replace(/[’]/g, "'"); let m; if (!t || t.length > 120 || t.startsWith("/") || nomeFile(t)) return null;
  if ((m = re(CHIAMA + "quanto\\s+(?:tempo\\s+)?(?:ho|abbiamo)\\s+studiato(?:\\s+(?:di\\s+|a\\s+)?(?!oggi|questa)" + COSA + ")?(?:\\s+(?:oggi|questa\\s+settimana|in\\s+questa\\s+settimana))?" + FIN).exec(t))) return { tipo: "foco_quanto", materia: m[1] ? etichetta(m[1], materie) : "" };
  if (re(CHIAMA + "(?:ferma|stop|annulla|interrompi|spegni|basta|togli)\\s+(?:(?:il|al|la|con\\s+il|con\\s+la)\\s+)?(?:mio\\s+)?" + NOMI + FIN).test(t)) return { tipo: "foco_basta" };
  if (re(CHIAMA + "(?:metti\\s+in\\s+pausa|pausa\\s+al|blocca)\\s+(?:(?:il|la)\\s+)?" + NOMI + FIN).test(t) || (timer && re(CHIAMA + "(?:metti\\s+in\\s+)?pausa" + FIN).test(t))) return { tipo: "foco_ferma" };
  if (re(CHIAMA + "(?:riprendi|riparti\\s+con|continua)\\s+(?:(?:il|la)\\s+)?" + NOMI + FIN).test(t) || (timer && re(CHIAMA + "(?:riprendi|ripartiamo|riparti)" + FIN).test(t))) return { tipo: "foco_riprendi" };
  if (re(CHIAMA + "quanto\\s+(?:manca|resta|è\\s+rimasto)\\s+(?:(?:al|sul|del|alla|di)\\s+)" + NOMI + FIN).test(t) || (timer && re(CHIAMA + "quanto\\s+(?:manca|resta)(?:\\s+alla\\s+(?:fine|pausa))?" + FIN).test(t))) return { tipo: "foco_manca" };
  if (t.includes("?")) return null;
  const via = (tipo, d, cosa) => { const n = durata(d), x = etichetta(cosa, materie); if (x === null || (cosa && NO.test(cosa))) return null; return { tipo: "foco_via", foco: tipo, minuti: n, materia: x }; };
  if ((m = re(CHIAMA + VIA + "(?:una\\s+)?pausa\\s+(?:di\\s+|da\\s+)?" + DUR + FIN).exec(t))) return via("pausa", m[1]);
  if ((m = re(CHIAMA + STUDIO + "(?:\\s+(?!per\\s)" + COSA + ")?\\s+(?:per\\s+)?" + DUR + FIN).exec(t))) return via("studio", m[2], m[1]);
  if ((m = re(CHIAMA + STUDIO + "\\s+(?:per\\s+)?" + DUR + "\\s+(?:di\\s+)?" + COSA + FIN).exec(t))) return via("studio", m[1], m[2]);
  if ((m = re(CHIAMA + VIA + "(?:un\\s+|una\\s+|il\\s+|la\\s+)?" + NOMI + "(?:\\s+(?:(?:di|da|per)\\s+)?" + DUR + ")?(?:\\s+(?:di|per|su)\\s+" + COSA + ")?" + FIN).exec(t))) {
    const nome = m[1].toLowerCase(); if (nome === "timer" && !m[2]) return /^(?:toby[ ,]+)?timer/i.test(t) || !m[3] ? { tipo: "foco_apri" } : null; if (nome === "concentrazione" && !m[2] && !m[3]) return { tipo: "foco_apri" };
    const r = via("studio", m[2] || "25 min", m[3]); if (r && nome === "timer" && !materia(r.materia, materie)) r.foco = "timer"; return r;
  }
  return null;
}
