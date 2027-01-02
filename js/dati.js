// =============================================================================
//  DATI DI TOBY: tutto resta nel telefono (IndexedDB)
// =============================================================================
//  - "kv":   conversazione, ricordi, registro, impostazioni
//  - "file": i file di Toby (nome -> testo). Niente viene cancellato davvero:
//            un file eliminato va nella cartella "Archivio/".
// =============================================================================
import { MASSIMO_TEMI, sano } from "./temi.js";
import { percorsoSicuro } from "./cervello.js";
import { sana, unisci } from "./crescita.js";
import { daChiave } from "./scuola.js";
import { sani, unisciRecord } from "./giochi.js";

let base = null;
function apri() {
  if (base) return base;
  base = new Promise((ok, no) => {
    const r = indexedDB.open("toby", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("file"); };
    r.onsuccess = () => { r.result.onclose = () => { base = null; }; ok(r.result); };
    r.onerror = () => { base = null; no(r.error); };
  });
  return base;
}
async function fai(deposito, modo, azione) {
  for (let prova = 0; ; prova++) {
    try {
      const db = await apri();
      return await new Promise((ok, no) => {
        const tx = db.transaction(deposito, modo), r = azione(tx.objectStore(deposito));
        tx.oncomplete = () => ok(r && r.result); tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error || new Error("salvataggio interrotto"));
      });
    } catch (e) { base = null; if (prova) throw e; }   // l'iPhone a volte chiude il database: riapro una volta
  }
}
export const kv = {
  leggi: async (k, altrimenti) => { const v = await fai("kv", "readonly", (s) => s.get(k)); return v === undefined ? altrimenti : v; },
  scrivi: (k, v) => fai("kv", "readwrite", (s) => s.put(v, k)),
};

// Elenchi ("scadenze", "voti", "carte", "liste"): ogni voce ha un id. Le modifiche passano una alla volta, cosi' non se ne perde nessuna.
let fila = Promise.resolve();
export const inFila = (f) => { const p = fila.then(f); fila = p.catch(() => {}); return p; };
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const MASSIMO = 2000;   // voci per elenco
export const elenco = (chiave) => ({
  tutte: () => inFila(() => kv.leggi(chiave, [])),
  aggiungi: (voci) => inFila(async () => {
    const v = await kv.leggi(chiave, []), nuove = [].concat(voci).map((x) => ({ ...x, id: nuovoId() }));
    if (v.length + nuove.length > MASSIMO) throw new Error("l'elenco è pieno: togli qualcosa di vecchio");
    await kv.scrivi(chiave, [...v, ...nuove]); return nuove;
  }),
  togli: (ids) => inFila(async () => { const via = new Set([].concat(ids)); await kv.scrivi(chiave, (await kv.leggi(chiave, [])).filter((x) => !via.has(x.id))); }),
  cambia: (id, campi) => inFila(async () => { await kv.scrivi(chiave, (await kv.leggi(chiave, [])).map((x) => (x.id === id ? { ...x, ...campi, id } : x))); }),
});
export const scadenze = elenco("scadenze"), voti = elenco("voti"), carte = elenco("carte"), liste = elenco("liste"), sessioni = elenco("sessioni"), mappe = elenco("mappe"), disegni = elenco("disegni");
// Controlla le voci di una copia: tiene solo quelle scritte bene, con i soli campi conosciuti.
const testoCorto = (x, n) => (typeof x === "string" && x.trim() ? x.slice(0, n) : null), giornoOk = (x) => (typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null), intero = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);
const FORME = {
  disegni: (x) => { const nome = testoCorto(x.nome, 40), testo = testoCorto(x.testo, 4000); return nome && testo && { nome, testo }; },
  mappe: (x) => { const titolo = testoCorto(x.titolo, 60), testo = testoCorto(x.testo, 6000); return titolo && testo && { titolo, testo }; },
  sessioni: (x) => { const m = testoCorto(x.materia, 40); return m && Number.isInteger(x.minuti) && x.minuti >= 1 && x.minuti <= 180 && daChiave(x.data) && { materia: m, minuti: x.minuti, data: x.data }; },
  liste: (x) => { const lista = testoCorto(x.lista, 30), testo = testoCorto(x.testo, 100); return lista && testo && { lista, testo, fatta: x.fatta === true }; },
  scadenze: (x) => { const testo = testoCorto(x.testo, 120), data = giornoOk(x.data); return testo && data && { testo, data }; },
  voti: (x) => { const materia = testoCorto(x.materia, 40), data = giornoOk(x.data); return materia && data && typeof x.voto === "number" && x.voto > 0 && x.voto <= 10 && { materia, voto: x.voto, data }; },
  carte: (x) => { const mazzo = testoCorto(x.mazzo, 40), domanda = testoCorto(x.domanda, 300), risposta = testoCorto(x.risposta, 600); return mazzo && domanda && risposta && { mazzo, domanda, risposta, livello: Math.min(5, intero(x.livello)), giuste: intero(x.giuste), sbagliate: intero(x.sbagliate), ...(giornoOk(x.prossima) ? { prossima: x.prossima } : {}) }; },
};

export const MAX_FILE = 1_000_000;   // caratteri
export const file = {
  async elenco() {
    const nomi = await fai("file", "readonly", (s) => s.getAllKeys()), voci = await fai("file", "readonly", (s) => s.getAll());
    return nomi.map((n, i) => ({ nome: n, byte: new Blob([voci[i].testo]).size, data: voci[i].data }));
  },
  async nomi() { return fai("file", "readonly", (s) => s.getAllKeys()); },
  async leggi(p) { const v = await fai("file", "readonly", (s) => s.get(percorsoSicuro(p))); return v ? v.testo : null; },
  async scrivi(p, testo) {
    const n = percorsoSicuro(p); testo = String(testo);
    if (testo.length > MAX_FILE) throw new Error("il file è troppo grande");
    await fai("file", "readwrite", (s) => s.put({ testo, data: Date.now() }, n));
    if (await this.leggi(n) !== testo) throw new Error("il file non è stato salvato bene");   // controllo vero, come sul PC
    return n;
  },
  // Sposta nell'Archivio (se e' gia' li' viene tolto davvero). Restituisce dove e' finito, o "".
  async archivia(p) {
    const n = percorsoSicuro(p), testo = await this.leggi(n);
    if (testo === null) throw new Error("il file non esiste: " + n);
    let dove = "";
    if (!n.startsWith("Archivio/")) {
      const corto = n.split("/").pop(), punto = corto.lastIndexOf("."), nomi = await this.nomi();
      dove = "Archivio/" + corto;
      for (let i = 2; nomi.includes(dove); i++) dove = "Archivio/" + (punto > 0 ? corto.slice(0, punto) + "-" + i + corto.slice(punto) : corto + "-" + i);
      await this.scrivi(dove, testo);
    }
    await fai("file", "readwrite", (s) => s.delete(n));
    return dove;
  },
};

// ---- copia di sicurezza: un solo file JSON con conversazione, ricordi e file (mai i modelli)
export async function creaCopia() {
  const nomi = await file.nomi(), f = {};
  for (const n of nomi) f[n] = await file.leggi(n);
  return JSON.stringify({ toby: "telefono", versione: 1, data: new Date().toISOString(), memoria: await kv.leggi("memoria", []), note: await kv.leggi("note", []), scadenze: await scadenze.tutte(), voti: await voti.tutte(), carte: await carte.tutte(), liste: await liste.tutte(), obiettivi: await kv.leggi("obiettivi", {}), orario: await kv.leggi("orario", {}), materiale: await kv.leggi("materiale", {}), crescita: sana(await kv.leggi("crescita", {})), sessioni: await sessioni.tutte(), mappe: await mappe.tutte(), disegni: await disegni.tutte(), record: sani(await kv.leggi("record", {})), temi: await kv.leggi("temi", []), file: f }, null, 1);
}
// Rimette una copia: i file che ci sono gia' e sono diversi finiscono prima nell'Archivio.
export async function rimettiCopia(testo) {
  const c = JSON.parse(testo);
  if (!c || c.toby !== "telefono" || typeof c.file !== "object") throw new Error("non è una copia di Toby");
  const messaggi = (Array.isArray(c.memoria) ? c.memoria : []).filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string").map((m) => ({ role: m.role, content: m.content }));
  const note = (Array.isArray(c.note) ? c.note : []).filter((n) => typeof n === "string").map((n) => n.slice(0, 500));
  const buoni = Object.entries(c.file || {}).filter(([n, t]) => { try { percorsoSicuro(n); return typeof t === "string" && t.length <= MAX_FILE; } catch { return false; } });
  for (const [n, t] of buoni) { const gia = await file.leggi(n); if (gia !== null && gia !== t && !n.startsWith("Archivio/")) await file.archivia(n); await file.scrivi(n, t); }
  const vecchie = await kv.leggi("note", []);
  await kv.scrivi("note", [...new Set([...vecchie, ...note])]);
  if (messaggi.length) await kv.scrivi("memoria", messaggi.slice(-50));
  let scuola = 0;   // scadenze, voti e carte si sommano a quelle che ci sono: lo stesso id non entra due volte
  for (const k of Object.keys(FORME)) await inFila(async () => {
    const ora = await kv.leggi(k, []), visti = new Set(ora.map((x) => x.id)), nuove = [];
    for (const x of Array.isArray(c[k]) ? c[k] : []) { const v = x && typeof x === "object" && typeof x.id === "string" && x.id.length < 40 && !visti.has(x.id) && FORME[k](x); if (v) { visti.add(x.id); nuove.push({ ...v, id: x.id }); } }
    if (nuove.length) await kv.scrivi(k, [...ora, ...nuove].slice(0, MASSIMO)); scuola += nuove.length;
  });
  if (c.obiettivi && typeof c.obiettivi === "object") { const o = Object.entries(c.obiettivi).filter(([m, v]) => m.length <= 40 && typeof v === "number" && v >= 1 && v <= 10); await kv.scrivi("obiettivi", { ...Object.fromEntries(o), ...await kv.leggi("obiettivi", {}) }); }
  if (c.orario && typeof c.orario === "object" && !Object.values(await kv.leggi("orario", {})).some((x) => x.length)) {   // l'orario che c'e' gia' vince
    const o = {}; for (let g = 1; g <= 6; g++) { const v = Array.isArray(c.orario[g]) ? c.orario[g].map((m) => testoCorto(m, 40)).filter(Boolean).slice(0, 10) : []; if (v.length) o[g] = v; } await kv.scrivi("orario", o);
  }
  if (c.materiale && typeof c.materiale === "object") await kv.scrivi("materiale", { ...Object.fromEntries(Object.entries(c.materiale).filter(([m, v]) => m.length <= 40 && testoCorto(v, 120)).slice(0, 60)), ...await kv.leggi("materiale", {}) });
  if (c.crescita) await inFila(async () => kv.scrivi("crescita", unisci(await kv.leggi("crescita", {}), c.crescita)));
  if (c.record) await inFila(async () => kv.scrivi("record", unisciRecord(await kv.leggi("record", {}), c.record)));
  if (Array.isArray(c.temi)) await inFila(async () => {   // i temi si sommano; con lo stesso nome vince quello che c'e' gia'
    const ora = await kv.leggi("temi", []), nomi = new Set(ora.map((t) => String(t.nome).toLowerCase())), nuovi = []; for (const x of c.temi) { const t = sano(x); if (t && !nomi.has(t.nome.toLowerCase())) { nomi.add(t.nome.toLowerCase()); nuovi.push({ ...t, id: "t" + Date.now().toString(36) + nuovi.length }); } }
    if (nuovi.length) await kv.scrivi("temi", [...ora, ...nuovi].slice(0, MASSIMO_TEMI));
  });
  return { scuola, file: buoni.length, note: note.length, messaggi: messaggi.length };
}
