// =============================================================================
//  STRUMENTI DI TOBY (versione telefono)
// =============================================================================
//  Stessi nomi del PC dove possibile. Ogni strumento restituisce { ok, ... }.
//  Le azioni importanti (sovrascrivere, eliminare, eseguire codice) chiedono
//  conferma nella pagina: se nessuno risponde in 5 minuti vale NO.
// =============================================================================
import { GIORNI, calcola, dataLunga, nomeFile, numeroItaliano, percorsoSicuro } from "./cervello.js";
import { file, kv, scadenze, voti, carte, liste } from "./dati.js";
import { cercaVoci, scriviOre, vociDi } from "./giornata.js";
import { daChiave, inOrdine, maiuscola, scriviVoto } from "./scuola.js";

const S = (nome, descrizione, proprieta = {}, obbligatori = []) => ({ type: "function", function: { name: nome, description: descrizione, parameters: { type: "object", properties: proprieta, required: obbligatori } } });
const T = (description) => ({ type: "string", description });
export const DEFINIZIONI = [
  S("list_files", "Elenca i file di Toby."),
  S("read_file", "Legge un file di testo.", { path: T("nome del file") }, ["path"]),
  S("write_file", "Crea o riscrive un file di testo con il contenuto completo.", { path: T("nome del file, es. spesa.txt"), content: T("testo completo del file") }, ["path", "content"]),
  S("append_file", "Aggiunge testo in fondo a un file che esiste.", { path: T("nome del file"), content: T("testo da aggiungere") }, ["path", "content"]),
  S("delete_file", "Elimina un file (va nell'Archivio).", { path: T("nome del file") }, ["path"]),
  S("search_files", "Cerca parole dentro i file.", { query: T("parole da cercare") }, ["query"]),
  S("save_note", "Salva un ricordo permanente.", { text: T("cosa ricordare") }, ["text"]),
  S("list_notes", "Elenca i ricordi salvati."),
  S("calculate", "Calcola un'espressione matematica.", { expression: T("es. (3+4)*2") }, ["expression"]),
  S("get_datetime", "Dice data e ora di adesso."),
  S("run_code", "Esegue un programma JavaScript senza internet e restituisce ciò che stampa con console.log.", { code: T("codice JavaScript") }, ["code"]),
];
const PER_GRUPPO = {
  file: ["list_files", "read_file", "write_file", "append_file", "delete_file", "search_files"], calculate: ["calculate"], get_datetime: ["get_datetime"],
  save_note: ["save_note", "list_notes"], run_code: ["run_code", "write_file", "read_file"], search_files: ["search_files", "read_file", "list_files"],
};
// Passa al modello solo gli strumenti utili alla richiesta: i modelli piccoli si confondono meno e rispondono prima.
export function definizioniPer(nomi) {
  const v = new Set();
  nomi.forEach((n) => (PER_GRUPPO[n] || (PER_GRUPPO.file.includes(n) ? PER_GRUPPO.file : [n])).forEach((x) => v.add(x)));
  return DEFINIZIONI.filter((d) => v.has(d.function.name));
}

const taglia = (s, n) => (s.length > n ? s.slice(0, n) + "\n…(tagliato)" : s);
const testoObbligatorio = (a, k) => { if (typeof a[k] !== "string" || !a[k].trim()) throw new Error(`manca il parametro "${k}"`); return a[k]; };

// Esegue uno strumento. "chiedi" apre la conferma nella pagina e restituisce true/false.
export async function esegui(nome, a, chiedi) {
  try {
    a = a && typeof a === "object" ? a : {};
    switch (nome) {
      case "list_files": return { ok: true, files: (await file.elenco()).map((f) => ({ path: f.nome, bytes: f.byte })) };
      case "read_file": {
        const p = percorsoSicuro(testoObbligatorio(a, "path")), t = await file.leggi(p);
        return t === null ? { ok: false, error: "il file non esiste: " + p } : { ok: true, path: p, content: taglia(t, 5000) };
      }
      case "write_file": {
        const p = percorsoSicuro(testoObbligatorio(a, "path"));
        if (typeof a.content !== "string") throw new Error('manca il parametro "content"');
        if (!nomeFile(p)) throw new Error("il nome del file deve avere un'estensione, es. spesa.txt");
        const prima = await file.leggi(p);
        if (prima !== null && prima !== a.content) {
          if (!await chiedi(`Il file «${p}» esiste già. Lo riscrivo?\nLa versione di adesso va nell'Archivio.`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
          await file.archivia(p);
        }
        await file.scrivi(p, a.content); return { ok: true, path: p, bytes: new Blob([a.content]).size };
      }
      case "append_file": {
        const p = percorsoSicuro(testoObbligatorio(a, "path")), prima = await file.leggi(p);
        if (prima === null) return { ok: false, error: "il file non esiste: " + p };
        const testo = testoObbligatorio(a, "content");
        await file.scrivi(p, prima + (prima && !prima.endsWith("\n") ? "\n" : "") + testo); return { ok: true, path: p };
      }
      case "delete_file": {
        const p = percorsoSicuro(testoObbligatorio(a, "path"));
        if (await file.leggi(p) === null) return { ok: false, error: "il file non esiste: " + p };
        const gia = p.startsWith("Archivio/");
        if (!await chiedi(gia ? `Tolgo per sempre «${p}»?` : `Elimino il file «${p}»?\nLo sposto nell'Archivio, quindi puoi recuperarlo.`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        return { ok: true, path: p, archived_to: await file.archivia(p) };
      }
      case "search_files": {
        const q = testoObbligatorio(a, "query").toLowerCase().split(/\s+/).filter((w) => w.length > 2), r = [];
        for (const n of await file.nomi()) {
          (await file.leggi(n)).split("\n").forEach((riga, i) => { const k = q.filter((w) => riga.toLowerCase().includes(w)).length; if (k) r.push({ path: n, line: i + 1, text: riga.trim().slice(0, 200), k }); });
        }
        return { ok: true, results: r.sort((x, y) => y.k - x.k).slice(0, 12).map(({ k, ...x }) => x) };
      }
      case "save_note": {
        const t = testoObbligatorio(a, "text").trim().slice(0, 500), n = await kv.leggi("note", []);
        if (n.length >= 40) return { ok: false, error: "ho già 40 ricordi: cancellane qualcuno con /note" };
        if (!n.some((x) => x.toLowerCase() === t.toLowerCase())) { n.push(t); await kv.scrivi("note", n); }
        return { ok: true, saved: t, total: n.length };
      }
      case "list_notes": return { ok: true, notes: await kv.leggi("note", []) };
      case "delete_note": {
        const n = await kv.leggi("note", []), i = Number(a.number) - 1;
        if (!n[i]) return { ok: false, error: "non c'è un ricordo con questo numero" };
        if (!await chiedi(`Dimentico questo ricordo?\n«${n[i]}»`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        const [via] = n.splice(i, 1); await kv.scrivi("note", n); return { ok: true, removed: via };
      }
      // --- scuola: li usa Toby quando riconosce la frase, il modello non li vede
      case "save_deadline": {
        const testo = testoObbligatorio(a, "text").trim().slice(0, 120), data = a.date; if (!daChiave(data)) throw new Error("data non valida");
        if ((await scadenze.tutte()).some((s) => s.data === data && s.testo.toLowerCase() === testo.toLowerCase())) return { ok: true, gia: true, text: testo, date: data };
        await scadenze.aggiungi({ testo, data }); return { ok: true, text: testo, date: data };
      }
      case "list_deadlines": return { ok: true, deadlines: inOrdine(await scadenze.tutte()) };
      case "delete_deadline": {
        const s = (await scadenze.tutte()).find((x) => x.id === a.id); if (!s) return { ok: false, error: "non trovo questa scadenza" };
        if (!await chiedi(`Tolgo questa scadenza?\n«${s.testo}», ${dataLunga(daChiave(s.data))}`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        await scadenze.togli(s.id); return { ok: true, removed: s.testo };
      }
      case "save_grade": {
        const materia = testoObbligatorio(a, "subject").slice(0, 40), voto = Number(a.grade); if (!(voto > 0 && voto <= 10)) throw new Error("il voto deve essere tra 1 e 10"); if (!daChiave(a.date)) throw new Error("data non valida");
        await voti.aggiungi({ materia, voto, data: a.date }); return { ok: true, subject: materia, grade: voto };
      }
      case "list_grades": return { ok: true, grades: await voti.tutte() };
      case "delete_grade": {
        const v = (await voti.tutte()).find((x) => x.id === a.id); if (!v) return { ok: false, error: "non trovo questo voto" };
        if (!await chiedi(`Tolgo questo voto?\n${maiuscola(v.materia)}: ${scriviVoto(v.voto)}, ${dataLunga(daChiave(v.data))}`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        await voti.togli(v.id); return { ok: true, subject: v.materia, grade: v.voto };
      }
      case "save_card": { const c = { mazzo: testoObbligatorio(a, "deck").slice(0, 40), domanda: testoObbligatorio(a, "question").slice(0, 300), risposta: testoObbligatorio(a, "answer").slice(0, 600) }; await carte.aggiungi(c); return { ok: true, deck: c.mazzo }; }
      // --- orario, zaino e liste
      case "save_timetable": {
        const g = Number(a.day), o = await kv.leggi("orario", {}), prima = o[g] || []; if (!(g >= 1 && g <= 6) || !Array.isArray(a.lessons)) throw new Error("giorno non valido");
        if (prima.length && prima.join() !== a.lessons.join() && !await chiedi(`Cambio l'orario di ${GIORNI[g]}?\nAdesso: ${scriviOre(prima)}\nNuovo: ${scriviOre(a.lessons) || "nessuna lezione"}`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        await kv.scrivi("orario", { ...o, [g]: a.lessons }); return { ok: true, day: g, lessons: a.lessons };
      }
      case "list_timetable": return { ok: true, timetable: await kv.leggi("orario", {}), material: await kv.leggi("materiale", {}) };
      case "save_material": { const m = testoObbligatorio(a, "subject").slice(0, 40), s = testoObbligatorio(a, "text").slice(0, 120); await kv.scrivi("materiale", { ...await kv.leggi("materiale", {}), [m]: s }); return { ok: true, subject: m, text: s }; }
      case "save_list_item": {
        const l = testoObbligatorio(a, "list").slice(0, 30), gia = await liste.tutte(), v = (Array.isArray(a.items) ? a.items : []).filter((x) => typeof x === "string" && x.trim()), nuove = v.filter((x, i) => v.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i && !gia.some((y) => y.lista === l && !y.fatta && y.testo.toLowerCase() === x.toLowerCase()));
        const riprese = gia.filter((y) => y.lista === l && y.fatta && nuove.some((x) => x.toLowerCase() === y.testo.toLowerCase())); for (const y of riprese) await liste.cambia(y.id, { fatta: false });   // c'era gia' spuntata: torna da prendere
        const vere = nuove.filter((x) => !riprese.some((y) => y.testo.toLowerCase() === x.toLowerCase())); if (vere.length) await liste.aggiungi(vere.map((x) => ({ lista: l, testo: x.slice(0, 100), fatta: false }))); return { ok: true, list: l, added: nuove, open: (await liste.tutte()).filter((x) => x.lista === l && !x.fatta).length };
      }
      case "list_items": return { ok: true, items: await liste.tutte() };
      case "check_list_item": { const x = (await liste.tutte()).find((y) => y.id === a.id); if (!x) return { ok: false, error: "non trovo questa voce" }; await liste.cambia(x.id, { fatta: true }); return { ok: true, item: x.testo, list: x.lista, open: (await liste.tutte()).filter((y) => y.lista === x.lista && !y.fatta).length }; }
      case "delete_list_item": {
        const tutte = vociDi(await liste.tutte(), a.list), v = a.done ? tutte.filter((x) => x.fatta) : cercaVoci(tutte, String(a.text || "")).slice(0, 1); if (!v.length) return { ok: false, vuoto: true, error: "non trovo niente da togliere" };
        if (!await chiedi(v.length === 1 ? `Tolgo «${v[0].testo}» dalla lista ${a.list}?` : `Tolgo ${v.length} voci spuntate dalla lista ${a.list}?`)) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        await liste.togli(v.map((x) => x.id)); return { ok: true, removed: v.map((x) => x.testo) };
      }
      case "calculate": { const e = testoObbligatorio(a, "expression"); return { ok: true, expression: e, result: numeroItaliano(calcola(e)) }; }
      case "get_datetime": { const d = new Date(); return { ok: true, date: dataLunga(d), time: d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) }; }
      case "run_code": {
        const c = testoObbligatorio(a, "code");
        if (!await chiedi("Eseguo questo programma? Gira chiuso, senza internet e senza vedere i tuoi file.\n\n" + taglia(c, 1200))) return { ok: false, declined: true, error: "l'utente ha detto di no" };
        return await gabbia(c);
      }
      default: return { ok: false, error: "strumento sconosciuto: " + nome };
    }
  } catch (e) { return { ok: false, error: e.message || String(e) }; }
}

// La "gabbia": il codice gira in un worker a parte, senza rete ne' memoria del telefono, e viene fermato dopo 5 secondi.
const CHIUSURA = `"use strict";(() => {
  const via = ["fetch","XMLHttpRequest","WebSocket","WebSocketStream","EventSource","WebTransport","importScripts","indexedDB","caches","Worker","SharedWorker","BroadcastChannel","navigator","RTCPeerConnection","FileReaderSync","webkitRequestFileSystem","webkitRequestFileSystemSync","webkitResolveLocalFileSystemURL","webkitResolveLocalFileSystemSyncURL","cookieStore","Notification","location","origin"];
  for (const n of via) for (let o = self; o; o = Object.getPrototypeOf(o)) { if (Object.prototype.hasOwnProperty.call(o, n)) { try { delete o[n]; } catch (e) {} if (Object.prototype.hasOwnProperty.call(o, n)) { try { Object.defineProperty(o, n, { value: undefined, writable: false, configurable: false }); } catch (e) {} } } }
  const righe = [], manda = self.postMessage.bind(self); let n = 0;
  const testo = (x) => { if (typeof x === "string") return x; try { const j = JSON.stringify(x); return j === undefined ? String(x) : j; } catch (e) { return String(x); } };
  const stampa = (...a) => { const r = a.map(testo).join(" "); n += r.length; if (n < 8000) righe.push(r); };
  self.console = { log: stampa, info: stampa, warn: stampa, error: stampa, table: stampa, debug: stampa };
  self.__fine = (ok, errore) => manda({ ok, output: righe.join("\\n"), error: errore });
  self.onerror = (m) => { self.__fine(false, String(m)); return true; };
  self.addEventListener("unhandledrejection", (e) => self.__fine(false, String(e.reason && e.reason.message || e.reason)));
})();\n`;
export function gabbia(codice, ms = 5000) {
  return new Promise((ok) => {
    const url = URL.createObjectURL(new Blob([CHIUSURA + "(async () => {\n" + codice + "\n})().then(() => __fine(true), (e) => __fine(false, String(e && e.message || e)));"], { type: "text/javascript" }));
    let w; const fine = (r) => { clearTimeout(t); if (w) w.terminate(); URL.revokeObjectURL(url); ok(r); };
    const t = setTimeout(() => fine({ ok: false, error: "il programma ci mette troppo: l'ho fermato dopo " + ms / 1000 + " secondi" }), ms);
    try {
      w = new Worker(url);
      w.onmessage = (e) => { const d = e.data || {}; fine(d.ok ? { ok: true, output: String(d.output || "") || "(nessun testo stampato)" } : { ok: false, output: String(d.output || ""), error: String(d.error || "errore") }); };
      w.onerror = (e) => { e.preventDefault(); fine({ ok: false, error: e.message || "il codice contiene un errore di scrittura" }); };
    } catch (e) { fine({ ok: false, error: e.message }); }
  });
}
