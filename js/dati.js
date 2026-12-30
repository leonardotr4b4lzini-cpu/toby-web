// =============================================================================
//  DATI DI TOBY: tutto resta nel telefono (IndexedDB)
// =============================================================================
//  - "kv":   conversazione, ricordi, registro, impostazioni
//  - "file": i file di Toby (nome -> testo). Niente viene cancellato davvero:
//            un file eliminato va nella cartella "Archivio/".
// =============================================================================
import { percorsoSicuro } from "./cervello.js";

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
  return JSON.stringify({ toby: "telefono", versione: 1, data: new Date().toISOString(), memoria: await kv.leggi("memoria", []), note: await kv.leggi("note", []), file: f }, null, 1);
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
  return { file: buoni.length, note: note.length, messaggi: messaggi.length };
}
