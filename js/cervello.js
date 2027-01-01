// =============================================================================
//  CERVELLO DI TOBY (versione telefono)
// =============================================================================
//  Qui ci sono solo funzioni "pure": ricevono un testo e restituiscono un
//  risultato, senza toccare pagina, file o modello. Cosi' si provano una per
//  una (vedi prove/cervello.test.mjs).
//
//  Come sul PC:
//    - chiacchiere e strumenti sono trattati in modo diverso;
//    - controllo anti-bugia: Toby non puo' dire "fatto" senza averlo fatto;
//    - controllo "pappagallo": niente risposte copiate.
//  In piu' sul telefono: conti, date, file e ricordi semplici li capisce il
//  codice (strumenti diretti), perche' i modelli piccoli li sbagliano spesso.
// =============================================================================

export const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
export const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];

// ---------------------------------------------------------------- calcolatrice sicura (nessun eval)
// Riceve un'espressione ("3,5 * (2+1)"). Restituisce il numero, oppure lancia un errore.
export function calcola(testo) {
  const s = normalizzaEspressione(testo);
  if (!s || s.length > 300) throw new Error("espressione non valida");
  let i = 0;
  const salta = () => { while (s[i] === " ") i++; };
  function numero() {
    salta();
    const m = /^(\d+(?:\.\d+)?|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
    if (!m) throw new Error("mi aspettavo un numero");
    i += m[0].length;
    return parseFloat(m[0]);
  }
  function base() {
    salta();
    if (s[i] === "(") { i++; const v = somma(); salta(); if (s[i] !== ")") throw new Error("parentesi non chiusa"); i++; return v; }
    if (s[i] === "√") { i++; const v = base(); if (v < 0) throw new Error("radice di un numero negativo"); return Math.sqrt(v); }
    if (s[i] === "π") { i++; return Math.PI; }
    return numero();
  }
  function dopo() {
    let v = base(); salta();
    while (s[i] === "%" ) { i++; v /= 100; salta(); }
    return v;
  }
  function segno() { salta(); if (s[i] === "-") { i++; return -segno(); } if (s[i] === "+") { i++; return segno(); } return potenza(); }
  function potenza() { const b = dopo(); salta(); if (s[i] === "^") { i++; return Math.pow(b, segno()); } return b; }
  function prodotto() {
    let v = segno();
    for (;;) {
      salta();
      if (s[i] === "*") { i++; v *= segno(); }
      else if (s[i] === "/") { i++; const d = segno(); if (d === 0) throw new Error("non si può dividere per zero"); v /= d; }
      else return v;
    }
  }
  function somma() {
    let v = prodotto();
    for (;;) { salta(); if (s[i] === "+") { i++; v += prodotto(); } else if (s[i] === "-") { i++; v -= prodotto(); } else return v; }
  }
  const v = somma(); salta();
  if (i < s.length) throw new Error("non capisco «" + s.slice(i, i + 12) + "»");
  if (!Number.isFinite(v)) throw new Error("il risultato è troppo grande");
  return Math.abs(v) < 1e15 ? parseFloat(v.toPrecision(14)) : v;
}
// Porta un conto scritto all'italiana ("3,5 per 2", "20% di 350", "1.200 : 4") in simboli semplici.
export function normalizzaEspressione(t) {
  let s = " " + String(t || "").toLowerCase() + " ";
  s = s.replace(/\bradice(?:\s+quadrata)?\s+(?:di|del)\b/g, " √ ").replace(/\bsqrt\b/g, " √ ").replace(/\bpi(?:\s+greco)?\b/g, " π ")
    .replace(/\bal\s+quadrato\b/g, " ^2 ").replace(/\bal\s+cubo\b/g, " ^3 ").replace(/\b(?:elevato\s+)?alla(?:\s+potenza(?:\s+di)?)?\b/g, " ^ ")
    .replace(/\bdiviso(?:\s+per)?\b/g, " / ").replace(/\b(?:moltiplicato\s+)?per\b/g, " * ")
    .replace(/\bpi[uù]\b|\bpiù(?=\s)/g, " + ").replace(/\bmeno\b/g, " - ").replace(/\bper\s*cento\b|\bpercento\b/g, " % ")
    .replace(/%\s*(?:di|del|dello|della|su)\s/g, " % * ").replace(/\*\*/g, "^").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-");
  s = s.replace(/(\d|\))\s*x\s*(?=[\d(√])/g, "$1 * ").replace(/(\d|\)|%)\s*:\s*(?=[\d(√])/g, "$1 / ");
  s = s.replace(/\d[\d.,]*/g, (n) => {
    const coda = /[.,]+$/.exec(n) ? /[.,]+$/.exec(n)[0] : ""; n = coda ? n.slice(0, -coda.length) : n;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n)) return n.replace(/\./g, "").replace(",", ".") + coda;     // 1.200,50
    if (/^\d{1,3}(,\d{3})+\.\d+$/.test(n)) return n.replace(/,/g, "") + coda;                              // 1,200.50
    return n.replace(",", ".") + coda;
  });
  return s.trim();
}
export function numeroItaliano(v) {
  if (Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-6)) return String(v).replace(".", ",");
  return v.toLocaleString("it-IT", { maximumFractionDigits: 8, useGrouping: Math.abs(v) >= 10000 });
}

// ---------------------------------------------------------------- date
export function dataLunga(d, anno = true) { return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]}${anno ? " " + d.getFullYear() : ""}`; }
const mezzanotte = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export function giorniTra(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000); }
export function pasqua(anno) {
  const a = anno % 19, b = Math.floor(anno / 100), c = anno % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114; return new Date(anno, Math.floor(n / 31) - 1, (n % 31) + 1);
}
// Trova una data dentro un testo ("15 marzo", "3/4/2027", "Natale", "venerdì"). Se manca l'anno sceglie la prossima.
export function trovaData(testo, oggi) {
  const t = String(testo).toLowerCase(), o = mezzanotte(oggi);
  const piu = (n) => new Date(o.getFullYear(), o.getMonth(), o.getDate() + n);
  const futura = (m, g) => { let d = new Date(o.getFullYear(), m, g); if (d < o) d = new Date(o.getFullYear() + 1, m, g); return d.getMonth() === m ? d : null; };
  const tra = /\b(?:tra|fra)\s+(\d{1,3}|una?|due|tre|quattro|cinque|sei|sette|dieci)\s+(giorn[oi]|settiman[ae]|mes[ei])\b/.exec(t);
  if (tra) {
    const n = /\d/.test(tra[1]) ? +tra[1] : { un: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, dieci: 10 }[tra[1]];
    if (tra[2][0] === "g") return piu(n); if (tra[2][0] === "s") return piu(7 * n);
    const fine = new Date(o.getFullYear(), o.getMonth() + n + 1, 0).getDate(); return new Date(o.getFullYear(), o.getMonth() + n, Math.min(o.getDate(), fine));
  }
  if (/\bdopodomani\b/.test(t)) return piu(2);
  if (/\bdomani\b/.test(t)) return piu(1);
  if (/\bl'altro ieri\b|\baltroieri\b/.test(t)) return piu(-2);
  if (/\bieri\b/.test(t)) return piu(-1);
  if (/\boggi\b/.test(t)) return o;
  if (/\bvigilia\b/.test(t)) return futura(11, 24);
  if (/\bnatale\b/.test(t)) return futura(11, 25);
  if (/\bcapodanno\b|\banno nuovo\b/.test(t)) return futura(0, 1);
  if (/\bferragosto\b/.test(t)) return futura(7, 15);
  if (/\bhalloween\b/.test(t)) return futura(9, 31);
  if (/\bsan valentino\b/.test(t)) return futura(1, 14);
  if (/\bpasqua\b/.test(t)) { const p = pasqua(o.getFullYear()); return p < o ? pasqua(o.getFullYear() + 1) : p; }
  let m = /\b(\d{1,2}|primo|1°)\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+(\d{4}))?/.exec(t);
  if (m) {
    const g = /\d/.test(m[1]) ? parseInt(m[1], 10) : 1, mese = MESI.indexOf(m[2]);
    if (!m[3]) return futura(mese, g);
    const d = new Date(+m[3], mese, g); return d.getMonth() === mese ? d : null;
  }
  m = /\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\b/.exec(t);
  if (m && +m[2] >= 1 && +m[2] <= 12) {
    if (!m[3]) return futura(+m[2] - 1, +m[1]);
    const a = m[3].length === 2 ? 2000 + +m[3] : +m[3], d = new Date(a, +m[2] - 1, +m[1]); return d.getMonth() === +m[2] - 1 ? d : null;
  }
  const g = GIORNI.findIndex((n) => new RegExp("\\b" + n.replace("ì", "[iì]") + "(?![a-zà-ù])").test(t));
  if (g >= 0) return piu(((g - o.getDay() + 7) % 7) || 7);
  return null;
}

// ---------------------------------------------------------------- nomi di file
const FILE_RE = /(?:[\p{L}\d_][\p{L}\d_\-]*\/)?[\p{L}\d_][\p{L}\d_\-]*(?:\.[\p{L}\d_\-]+)*\.[A-Za-z][A-Za-z0-9]{0,7}(?![\p{L}\d_])/u;
export function nomeFile(testo) {
  const t = String(testo).replace(/https?:\/\/\S+/g, " ");
  const v = /["'«“]([^"'»”\n]{1,80}\.[A-Za-z][A-Za-z0-9]{0,7})["'»”]/.exec(t);
  if (v) return v[1].trim();
  const m = FILE_RE.exec(t); return m ? m[0] : null;
}
// Percorso sicuro dentro i file di Toby: niente "..", niente percorsi assoluti, niente caratteri strani.
export function percorsoSicuro(p) {
  let s = String(p || "").trim().replace(/^["'«“]+|["'»”]+$/g, "").trim().replace(/\\/g, "/").replace(/^\.\//, "");
  if (!s) throw new Error("manca il nome del file");
  if (s.length > 120) throw new Error("il nome del file è troppo lungo");
  if (s.startsWith("/") || /^[a-z]:/i.test(s) || s.split("/").some((x) => x === ".." || x === "." || !x.trim())) throw new Error("percorso non permesso: " + s);
  if (/[\u0000-\u001f<>:"|?*]/.test(s)) throw new Error("il nome del file contiene caratteri non permessi");
  return s;
}

// ---------------------------------------------------------------- cosa vuole chi scrive?
const SALUTI_RE = /^(?:(?:hey|ehi|ei|ehy|oh|ciao|salve|buon\s?giorno|buona\s?sera|buon\s?pomeriggio|buona\s?notte|hola|hello|yo)\b|come\s+(?:stai|va|butta)|tutto\s+(?:bene|ok|a posto)|che\s+(?:fai|combini)|grazie|ok(?:ay)?\b|perfetto|bravo|chi\s+sei|come\s+ti\s+chiami)/i;
const AZIONE_FILE_RE = /\b(?:file|cartella|documento)\b/i;
export const STRUMENTI = ["list_files", "read_file", "write_file", "append_file", "delete_file", "search_files", "save_note", "list_notes", "delete_note", "calculate", "get_datetime", "run_code"];
const ALIAS = {
  calculate: /\bcalcol[aoi]\w*|\bquanto\s+f(?:a|anno)\b|\d\s*[+*×÷/^]\s*\d/i,
  get_datetime: /\bche\s+or[ae]\b|\bche\s+giorno\b|\bquanti\s+giorni\b/i,
  save_note: /\b(?:ricorda(?:ti)?|memorizza|annota|segnati|tieni\s+a\s+mente)\b/i,
  run_code: /\b(?:esegui|lancia|prova)\b[^.?!]{0,30}\b(?:codice|programma|script|javascript)\b|\bjavascript\b/i,
  search_files: /\bcerca\b[^.?!]{0,40}\bfile\b/i,
};
export function strumentiRichiesti(testo) {
  const low = String(testo).toLowerCase(), trovati = new Set();
  STRUMENTI.forEach((n) => { if (low.includes(n) || low.includes(n.replace("_", " "))) trovati.add(n); });
  Object.entries(ALIAS).forEach(([n, re]) => { if (re.test(testo)) trovati.add(n); });
  if (nomeFile(testo) || AZIONE_FILE_RE.test(testo)) ["list_files", "read_file", "write_file"].forEach((n) => trovati.add(n));
  return [...trovati];
}
export function chiacchiera(testo) { return testo.length <= 120 && SALUTI_RE.test(testo.trim()) && !strumentiRichiesti(testo).length; }
export function chatLibera(testo) { return !testo.startsWith("/") && !strumentiRichiesti(testo).length; }

const INIZIO = "^(?:(?:ehi|hey|ciao|ok)[ ,]+)?(?:toby[ ,:!]+)?(?:per favore[ ,]+|puoi |mi |potresti )?";
const rx = (s) => new RegExp(INIZIO + s, "iu");
const pulisci = (s) => s.trim().replace(/[?!.\s]+$/, "").trim();

// Riconosce le richieste semplici che Toby puo' eseguire da solo, senza modello.
// Riceve: il testo, la data di adesso, i nomi dei file esistenti.
// Restituisce null (ci pensa il modello) oppure { tipo, ... }.
export function strumentoDiretto(testo, adesso = new Date(), file = []) {
  const t = String(testo).trim(); let m;
  if (!t || t.length > 6000) return null;
  // --- cose che dal telefono non posso fare: meglio dirlo che inventare
  if (/^(?:toby[ ,]+)?(?:dimmi )?(?:che tempo (?:fa|farà|c'è)|com'è il tempo|(?:qual è )?il meteo|meteo\b|previsioni|(?:oggi|domani|stasera) piove|pioverà)/i.test(t)) return { tipo: "senza_internet", cosa: "il meteo" };
  if (/^(?:toby[ ,]+)?(?:dimmi |quali sono )?(?:le )?(?:ultime )?(?:notizie|news)(?: di oggi| del giorno)?[ ?!.]*$/i.test(t)) return { tipo: "senza_internet", cosa: "le notizie" };
  if (/^(?:toby[ ,]+)?(?:mettimi|metti|imposta(?:mi)?|puntami|punta|svegliami)\b.*\b(?:sveglia|timer|promemoria|alle? \d)/i.test(t)) return { tipo: "sveglia" };
  // --- ora e data
  if (rx("(?:dimmi )?(?:che (?:ora è|ore sono)|l'ora)(?: adesso| ora)?[ ?!.]*$").test(t)) return { tipo: "ora" };
  if (rx("(?:dimmi )?(?:che (?:giorno|data) (?:è|abbiamo)(?: oggi)?|quanti ne abbiamo(?: oggi)?|(?:la )?data di oggi|oggi che giorno è)[ ?!.]*$").test(t)) return { tipo: "data", giorno: mezzanotte(adesso) };
  if ((m = rx("(?:dimmi )?che giorno(?: della settimana)? (?:è|era|sarà|cade|viene) (.+)$").exec(t))) { const d = trovaData(m[1], adesso); if (d) return { tipo: "data", giorno: d }; }
  if ((m = rx("(?:dimmi )?(?:tra |fra )?quanti giorni (?:mancano|manca|restano|sono passati|ci sono)? ?(.+)$").exec(t))) { const d = trovaData(m[1], adesso); if (d) return { tipo: "giorni", giorno: d, quanti: giorniTra(adesso, d) }; }
  if ((m = rx("quanto manca (.+)$").exec(t))) { const d = trovaData(m[1], adesso); if (d) return { tipo: "giorni", giorno: d, quanti: giorniTra(adesso, d) }; }
  // --- conti
  m = rx("(?:dimmi )?(?:quanto fa(?:nno)?|quant'è|quanto è|quanto viene|calcola(?:mi)?|fammi il conto(?: di)?|risultato di)[ :]+(.+)$").exec(t);
  const espr = m ? pulisci(m[1]).replace(/=\s*$/, "") : /^[\d\s.,+\-*/x×÷:^()%√]+=?$/.test(t) && /\d\s*[+\-*/x×÷:^%]\s*[\d(√]/.test(t) && !/^\d{1,4}[\/\-.]\d{1,2}([\/\-.]\d{2,4})?$/.test(t) ? t.replace(/=\s*$/, "") : null;
  if (espr && /\d/.test(espr)) { try { const v = calcola(espr); if (/[+\-*/^%√]/.test(normalizzaEspressione(espr))) return { tipo: "conto", espressione: espr, valore: v }; } catch (e) { if (/zero|negativo/.test(e.message)) return { tipo: "conto", espressione: espr, errore: e.message }; } }
  // --- ricordi
  if (rx("(?:dimmi )?(?:(?:che )?cos[ae] (?:ti ricordi|ricordi|sai)(?: di me)?|quali sono i (?:tuoi|miei) ricordi|(?:mostrami|elenca|fammi vedere) (?:i |le )?(?:tuoi |miei |tue |mie )?(?:ricordi|note)|usa list_notes)[ ?!.]*$").test(t)) return { tipo: "note" };
  if ((m = rx("(?:dimentica(?:ti)?|cancella|elimina|togli) (?:il |la |l')?(?:ricordo|nota)(?: numero| n\\.?)? ?(\\d+)[ ?!.]*$").exec(t))) return { tipo: "nota_via", numero: +m[1] };
  if ((m = rx("(?:ricorda(?:ti)?(?: bene)?(?: che|:)|ricordati di|tieni a mente(?: che|:)|memorizza(?: che|:)?|segnati(?: che|:)|annota(?:ti)?(?: che|:)?)\\s+(.{2,500})$", "s").exec(t.replace(/\n+/g, " ")))) {
    if (!t.includes("?")) return { tipo: "nota", testo: (/(ricordati di)\s/i.test(m[0].slice(0, 40)) ? "devo " : "") + m[1].trim().replace(/[.\s]+$/, "") };
  }
  // --- file
  if (rx("(?:usa list_files.*|(?:mostrami|elenca|elencami|fammi vedere|dimmi|vedi|quali sono|che|quanti)(?: tutti)?(?: i)?(?: miei| tuoi)? ?file(?: ho| hai| ci sono| salvati| della cartella(?: di lavoro)?| nella cartella)*[ ?!.]*)$").test(t)) return { tipo: "elenco" };
  const nome = nomeFile(t);
  if (nome) {
    const vero = file.find((f) => f.toLowerCase() === nome.toLowerCase()) || file.find((f) => f.toLowerCase().endsWith("/" + nome.toLowerCase()));
    const en = "[\"'«“]?" + nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[\"'»”]?";
    if (rx("(?:leggi(?:mi)?|apri(?:mi)?|mostrami|fammi vedere|(?:che )?cosa c'è(?: scritto)? (?:in|nel|dentro))(?: (?:il |nel )?file)? (?:il |nel |di )?" + en + "[ ?!.]*$").test(t)) return { tipo: "leggi", file: vero || nome, esiste: !!vero };
    if (rx("(?:elimina|cancella|butta(?: via)?|rimuovi|archivia)(?: (?:il )?file)? (?:il )?" + en + "[ ?!.]*$").test(t)) return { tipo: "elimina", file: vero || nome, esiste: !!vero };
    m = new RegExp(INIZIO + "aggiungi(?: (?:al|nel|in fondo al)(?: file)?)? " + en + "\\s*(?::|la riga:?|il testo:?)\\s*([\\s\\S]+)$", "iu").exec(t) || new RegExp(INIZIO + "aggiungi\\s*:?\\s+([\\s\\S]+?)\\s+(?:al|nel|in fondo al)(?: file)? " + en + "[ .!]*$", "iu").exec(t);
    if (m && vero) return { tipo: "aggiungi", file: vero, testo: virgolette(m[1]) };
    m = new RegExp(INIZIO + "(?:crea(?:mi)?|scrivi(?:mi)?|salva(?:mi)?|fai|fammi)(?: un| il| nel| in un)?(?: nuovo)?(?: file)?(?: di testo)?(?: chiamato| di nome)? " + en + "\\s*([\\s\\S]*)$", "iu").exec(t);
    if (m) {
      const resto = m[1].trim();
      const esatto = /^(?:(?:con|e)?\s*(?:dentro|scritto|il testo|il contenuto|contenuto|scrivici|scrivi)?(?: dentro| scritto)?\s*:|(?:con|che)\s+(?:c'è\s+|su\s+)?(?:scritto|dice)\b:?|:)\s*([\s\S]+)$/i.exec(resto) || /^(?:con|e)?\s*(?:dentro|scritto|il testo)?\s*(["«“][\s\S]+["»”])[.!]?$/i.exec(resto);
      if (esatto) return { tipo: "scrivi", file: nome, testo: virgolette(esatto[1]) };
      if (resto.length > 3) return { tipo: "componi", file: nome, richiesta: resto };
      return { tipo: "scrivi", file: nome, testo: "" };
    }
    if (vero) return { tipo: "con_file", file: vero };
  }
  return null;
}
const virgolette = (s) => { const x = s.trim(); return /^(["«“])[\s\S]*(["»”])$/.test(x) && x.length > 1 ? x.slice(1, -1) : x; };

// ---------------------------------------------------------------- controllo anti-bugia
// Se la risposta dice di aver fatto qualcosa, uno strumento adatto deve averlo fatto davvero.
const PP = "[oaie]\\b";
const BUGIE = [
  [new RegExp(`\\b(?:ho|è stat[oa]|sono stat[ie])\\b[^.!?\\n]{0,40}\\b(?:creat|scritt|salvat|aggiornat|modificat|generat)${PP}[^!?\\n]{0,60}(?:\\bfile\\b|\\bdocumento\\b|\\.[a-z][a-z0-9]{1,4}\\b)`, "i"), ["write_file", "append_file"]],
  [new RegExp(`\\bfile\\b[^.!?\\n]{0,50}\\b(?:è stato|creat|salvat)[^.!?\\n]{0,20}\\b(?:creat|scritt|salvat|aggiornat|modificat)${PP}`, "i"), ["write_file", "append_file"]],
  [new RegExp(`\\b(?:ho|è stat[oa]|sono stat[ie])\\b[^.!?\\n]{0,30}\\b(?:cancellat|eliminat|rimoss|archiviat)${PP}`, "i"), ["delete_file", "delete_note", "delete_deadline", "delete_grade", "delete_list_item"]],
  [new RegExp(`\\b(?:ho|l'ho|me l[oa] sono|è stat[oa])\\b[^.!?\\n]{0,20}\\b(?:annotat|segnat|memorizzat)${PP}`, "i"), ["save_note", "save_deadline", "save_grade", "save_card"]],
  [new RegExp(`\\b(?:ho|è stat[oa])\\b[^.!?\\n]{0,20}\\b(?:aggiunt|registrat|inserit)${PP}[^.!?\\n]{0,50}\\b(?:scadenz[ae]|vot[oi]|calendario|agenda|verifica|interrogazione)\\b`, "i"), ["save_deadline", "save_grade"]],
  [new RegExp(`\\bho\\b[^.!?\\n]{0,40}\\b(?:aggiunt|mess|inserit)${PP}[^.!?\\n]{0,50}\\b(?:(?:alla|nella|tua) lista|list[ae] della spesa|(?:alla|nella) spesa|cose da fare|(?:nell'|all'|nel tuo )orario|zaino)`, "i"), ["save_list_item", "save_timetable", "save_material"]],
  [new RegExp(`\\b(?:ho|è stat[oa])\\b[^.!?\\n]{0,20}\\b(?:eseguit|lanciat)${PP}[^.!?\\n]{0,30}\\b(?:codice|programma|script)\\b`, "i"), ["run_code"]],
  [new RegExp(`\\b(?:ho|è stat[oa]|ti ho)\\b[^.!?\\n]{0,30}\\b(?:impostat|programmat|attivat|avviat|inviat|mandat|spedit)${PP}[^.!?\\n]{0,40}\\b(?:sveglia|promemoria|notifica|timer|email|e-mail|mail|messaggio)\\b`, "i"), []],
  [new RegExp(`\\bho\\b[^.!?\\n]{0,20}\\b(?:cercat|trovat|controllat)${PP}[^.!?\\n]{0,30}\\b(?:su internet|sul web|online|in rete|su google)\\b`, "i"), []],
  [/✅\s*fatto/i, ["write_file", "append_file", "delete_file", "save_note", "delete_note", "run_code", "save_deadline", "delete_deadline", "save_grade", "delete_grade", "save_card", "save_list_item", "check_list_item", "delete_list_item", "save_timetable", "save_material"]],
];
const DECISIONE_RE = /\b(?:annullat|rifiutat|confermat|autorizzat|negat)[oaie]\s+dall'utente\b|\bhai\s+(?:\w+\s+)?(?:annullato|rifiutato|confermato|autorizzato)\b/i;
// Riceve la risposta, gli strumenti riusciti e se c'e' stata una vera conferma. Restituisce "" se va bene, altrimenti il motivo.
export function bugia(risposta, riusciti = [], confermaVera = false) {
  const t = String(risposta || "").replace(/```[\s\S]*?```/g, " ");
  for (const [re, adatti] of BUGIE) if (re.test(t) && !adatti.some((a) => riusciti.includes(a))) return "dice di aver fatto un'azione che non è avvenuta";
  if (DECISIONE_RE.test(t) && !confermaVera) return "parla di una conferma che non c'è stata";
  return "";
}

// ---------------------------------------------------------------- controllo "pappagallo" e risposte rotte
const norma = (s) => String(s).toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
export function somiglianza(a, b) {
  const g = (s) => { const x = norma(s), o = new Set(); for (let i = 0; i < x.length - 2; i++) o.add(x.slice(i, i + 3)); return o; };
  const A = g(a), B = g(b); if (!A.size || !B.size) return 0;
  let k = 0; A.forEach((x) => { if (B.has(x)) k++; }); return k / (A.size + B.size - k);
}
export function pappagallo(risposta, { sistema = "", precedenti = [], domanda = "" } = {}) {
  const r = norma(risposta);
  if (!r) return "risposta vuota";
  if ((String(risposta).match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length > 3 && !/cinese|giapponese|coreano|kanji|cines/i.test(domanda)) return "risposta in un'altra lingua";
  if (r.length >= 25 && r === norma(domanda)) return "ripete la domanda";
  const sis = norma(sistema);
  if (sis.length > 80) for (let i = 0; i + 80 <= r.length; i += 20) if (sis.includes(r.slice(i, i + 80))) return "copia le istruzioni";
  if (r.length >= 40 && !chiacchiera(domanda) && !/ripet|ancora|di nuovo|riscriv/i.test(domanda) && precedenti.some((p) => somiglianza(p, risposta) > .92)) return "ripete una risposta di prima";
  return "";
}
// Le ultime risposte da non ripetere. Se rifai la stessa domanda, la stessa risposta va benissimo.
export function risposteRecenti(memoria, domanda) {
  const q = norma(domanda);
  return memoria.filter((m, i) => m.role === "assistant" && !(i && norma(memoria[i - 1].content) === q)).slice(-6).map((m) => m.content);
}
// Il modello si e' incantato? (la stessa frase tre volte di fila alla fine). Restituisce il testo pulito, o null se va bene.
export function incantato(testo) {
  for (let n = 12; n <= 160 && n * 3 <= testo.length; n++) {
    const a = testo.slice(-n); if (!/[\p{L}\d]/u.test(a) || new Set(a).size < 4) continue;
    if (testo.slice(-2 * n, -n) === a && testo.slice(-3 * n, -2 * n) === a) return testo.slice(0, testo.length - 2 * n).trimEnd();
  }
  return null;
}
// Toglie i ragionamenti interni e gli avanzi delle chiamate agli strumenti.
export function ripulisci(testo) {
  return String(testo || "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/^[\s\S]*?<\/think>/i, "").replace(/<think>[\s\S]*$/i, "")
    .replace(/<tool_call>[\s\S]*?(?:<\/tool_call>|$)/gi, "").replace(/<\|[^|>]*\|>/g, "").trim();
}

// ---------------------------------------------------------------- istruzioni per il modello
export function istruzioni({ nome = "", note = [], scadenze = [], adesso = new Date(), strumenti = false } = {}) {
  const chi = nome ? nome : "chi ti scrive";
  let s = `Sei Toby, l'assistente pratico, collaborativo e amichevole di ${chi}. Rispondi in italiano naturale, diretto e senza mostrare ragionamenti interni. Ammetti quando non sai qualcosa e non inventare risultati.\n`
    + `Giri dentro il telefono: non puoi cercare sul web da solo (l'utente può scrivere «cerca sul web …»), mandare messaggi o impostare sveglie. Oggi è ${dataLunga(adesso)}.`;
  if (note.length) s += `\nCose che ti ha chiesto di ricordare:\n` + note.map((n) => "- " + n).join("\n");
  if (scadenze.length) s += `\nLe sue prossime scadenze:\n` + scadenze.map((n) => "- " + n).join("\n");
  if (strumenti) s += `\nHai degli strumenti per i file, i conti e i ricordi. Usali quando servono e di' che un'azione è riuscita solo dopo un risultato positivo. Non ripetere una chiamata già fallita.`;
  return s;
}
// Stima dei "token" di un testo (circa 3,2 caratteri l'uno in italiano).
export const stimaToken = (s) => Math.ceil(String(s || "").length / 3.2) + 4;
// Quanta conversazione dare al modello (in token). "velocita" = token letti al secondo su questo telefono: dopo un taglio
// la rilettura deve durare pochi secondi, quindi un telefono veloce tiene piu' conversazione e uno lento di meno.
export const STORIA_MINIMA = 700, STORIA_MASSIMA = 1800;
export const spazioStoria = (velocita) => (velocita > 0 ? Math.round(Math.min(STORIA_MASSIMA, Math.max(STORIA_MINIMA, velocita * 6))) : STORIA_MINIMA);
// Sceglie da quale messaggio partire per stare nello spazio del modello. Taglia a blocchi: cosi' il modello riusa cio' che ha gia' letto.
export function taglia(messaggi, inizio, spazio) {
  const costo = (da) => messaggi.slice(da).reduce((n, m) => n + stimaToken(m.content), 0);
  let i = Math.min(inizio, messaggi.length);
  if (costo(i) > spazio) while (i < messaggi.length - 1 && costo(i) > spazio * .5) i++;
  while (i < messaggi.length - 1 && messaggi[i].role !== "user") i++;
  return i;
}

// Un pezzo iniziale di testo, tagliato alla fine di una frase.
export function accorciaTesto(t, n) { t = String(t).trim(); if (t.length <= n) return t; const x = t.slice(0, n), i = x.lastIndexOf(". "); return i > n * .5 ? x.slice(0, i + 1) : x; }
