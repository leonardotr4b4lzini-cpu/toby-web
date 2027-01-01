// =============================================================================
//  MOTORE DI TOBY: fa girare i modelli DENTRO il telefono
// =============================================================================
//  Usa wllama, cioe' llama.cpp (lo stesso motore del PC) compilato per il
//  browser. Il modello si scarica una volta sola da Hugging Face e poi resta
//  nel telefono: da quel momento internet non serve piu'.
// =============================================================================
import { Wllama, LoggerWithoutDebug } from "../motore/wllama.js";

const HF = (repo, nome) => `https://huggingface.co/${repo}/resolve/main/${nome}`;
// Stessi nomi del PC. "forza" ordina i modelli per l'AUTO (piu' alto = piu' bravo).
export const CATALOGO = [
  { id: "qwen3:0.6b", nota: "velocissimo ma poco affidabile", mb: 397, forza: 1, url: HF("unsloth/Qwen3-0.6B-GGUF", "Qwen3-0.6B-Q4_K_M.gguf") },
  { id: "qwen3.5:0.8b", nota: "leggero, ma inventa spesso", mb: 533, forza: 2, url: HF("unsloth/Qwen3.5-0.8B-GGUF", "Qwen3.5-0.8B-Q4_K_M.gguf") },
  { id: "qwen3:1.7b", nota: "il più equilibrato (consigliato)", mb: 1107, forza: 3, url: HF("unsloth/Qwen3-1.7B-GGUF", "Qwen3-1.7B-Q4_K_M.gguf") },
  { id: "qwen3.5:2b", nota: "il più grande: solo per iPhone recenti", mb: 1280, forza: 4, url: HF("unsloth/Qwen3.5-2B-GGUF", "Qwen3.5-2B-Q4_K_M.gguf") },
];
export const CONTESTO = 4096, MAX_RISPOSTA = 1024;
const pref = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* memoria privata */ } } };
const indirizzo = (p) => new URL(p, import.meta.url).href;

let w = null, attivo = null, scarico = null, caricamento = null, suGpu = false;
function nuovo() {
  const x = new Wllama({ default: indirizzo("../motore/wllama.wasm") }, { logger: LoggerWithoutDebug, suppressNativeLog: true, allowOffline: true });
  x.setCompat({ wasm: indirizzo("../motore/wllama-safari.wasm") });   // versione per Safari, servita da qui e non da un sito esterno
  return x;
}
const gestore = () => (w || (w = nuovo())).modelManager;

export const motore = {
  get attivo() { return attivo; },
  get scarico() { return scarico; },
  get occupato() { return !!caricamento; },
  get dettagli() { return w && attivo ? { fili: w.getNumThreads(), gpu: suGpu, safari: !("Suspending" in WebAssembly) } : null; },
  // Se la pagina si e' chiusa mentre caricava un modello, vuol dire che era troppo pesante per questo telefono.
  caduta() { return pref.get("tobyCarico", null); },
  dimenticaCaduta() { pref.set("tobyCarico", null); },
  pesanti() { try { return JSON.parse(pref.get("tobyPesanti", "[]")); } catch { return []; } },
  segnaPesante(id) { pref.set("tobyPesanti", JSON.stringify([...new Set([...this.pesanti(), id])])); },
  perdona(id) { pref.set("tobyPesanti", JSON.stringify(this.pesanti().filter((x) => x !== id))); },

  // Quanti token legge al secondo il modello acceso (0 = non lo so ancora). Serve a decidere quanta conversazione dargli.
  get lettura() { try { const x = JSON.parse(pref.get("tobyLettura", "{}"))[attivo]; return x > 0 ? x : 0; } catch { return 0; } },
  segnaLettura(t) {
    if (!attivo || !t || !(t.prompt_n >= 100) || !(t.prompt_per_second > 0)) return;
    let x = {}; try { x = JSON.parse(pref.get("tobyLettura", "{}")) || {}; } catch { /* riparto da zero */ }
    const prima = x[attivo] > 0 ? x[attivo] : 0; x[attivo] = Math.round((prima ? prima * .6 + t.prompt_per_second * .4 : t.prompt_per_second) * 10) / 10; pref.set("tobyLettura", JSON.stringify(x));
  },

  // Modelli gia' nel telefono: [{ id, mb, ... , presente: true }]
  async elenco() {
    let nel = [];
    try { nel = await gestore().getModels(); } catch { /* memoria non disponibile */ }
    const di = new Map(nel.map((m) => [m.url, m]));
    return CATALOGO.map((c) => ({ ...c, presente: di.has(c.url), mb: di.has(c.url) ? Math.round(di.get(c.url).size / 1e6) : c.mb }));
  },
  async scarica(id, avanza) {
    const c = CATALOGO.find((x) => x.id === id);
    if (!c) throw new Error("modello sconosciuto: " + id);
    if (scarico) throw new Error("sto già scaricando " + scarico.id);
    const ferma = new AbortController(); scarico = { id, fatto: 0, tot: c.mb * 1e6, ferma: () => ferma.abort() };
    let sveglia = null; try { sveglia = await navigator.wakeLock.request("screen"); } catch { /* lo schermo puo' spegnersi */ }
    try {
      try { await navigator.storage.persist(); } catch { /* non supportato */ }
      const q = await navigator.storage.estimate().catch(() => null);
      if (q && q.quota && q.quota - q.usage < c.mb * 1.05e6) throw new Error(`non c'è abbastanza spazio: servono ${c.mb} MB, liberi per Toby ${Math.round((q.quota - q.usage) / 1e6)} MB`);
      await gestore().downloadModel(c.url, { signal: ferma.signal, connections: 3, progressCallback: ({ loaded, total }) => { scarico.fatto = loaded; scarico.tot = total || scarico.tot; avanza && avanza(scarico); } });
    } catch (e) {
      if (ferma.signal.aborted) { const x = new Error("download fermato: quando riprovi riparte da dove era arrivato"); x.fermato = true; throw x; }
      throw new Error(navigator.onLine === false ? "serve internet per scaricare il modello (solo questa volta)" : "download non riuscito: " + (e.message || e));
    } finally { scarico = null; if (sveglia) sveglia.release().catch(() => {}); }
  },
  async rimuovi(id) {
    const c = CATALOGO.find((x) => x.id === id), m = c && (await gestore().getModels()).find((x) => x.url === c.url);
    if (!m) throw new Error("questo modello non è nel telefono");
    if (attivo === id) await this.spegni();
    await m.remove();
  },
  async spegni() { attivo = null; if (w) { const x = w; w = null; try { await x.exit(); } catch { /* gia' chiuso */ } } },

  async carica(id) {
    if (attivo === id) return;
    if (caricamento) { await caricamento.catch(() => {}); if (attivo === id) return; }
    caricamento = (async () => {
      await this.spegni();
      const c = CATALOGO.find((x) => x.id === id), m = c && (await gestore().getModels()).find((x) => x.url === c.url);
      if (!m) throw new Error("il modello " + id + " non è ancora nel telefono");
      pref.set("tobyCarico", id);
      const opz = { n_ctx: CONTESTO, n_batch: 256, n_parallel: 1, cache_type_k: "q8_0", cache_type_v: "q8_0", flash_attn: true, jinja: true };
      const soloCpu = pref.get("tobyMotore", "auto") === "cpu";
      try {
        suGpu = !soloCpu && w.isSupportWebGPU() && !!(await navigator.gpu.requestAdapter().catch(() => null));
        try { await w.loadModel(m, { ...opz, n_gpu_layers: suGpu ? 999 : 0 }); }
        catch (e) {
          if (!suGpu) throw e;
          try { await w.exit(); } catch { /* gia' chiuso */ }   // scheda grafica non adatta: riprovo con il processore
          w = nuovo(); suGpu = false; await w.loadModel((await gestore().getModels()).find((x) => x.url === c.url), { ...opz, n_gpu_layers: 0 });
        }
        attivo = id; pref.set("tobyCarico", null);
      } catch (e) { await this.spegni(); pref.set("tobyCarico", null); throw new Error("non riesco ad accendere " + id + ": " + (e.message || e)); }
    })();
    try { await caricamento; } finally { caricamento = null; }
  },

  // Una risposta del modello. "pezzo" riceve il testo mentre arriva. Restituisce { testo, chiamate, fine, tempi }.
  async rispondi({ messaggi, strumenti, creativo, max = MAX_RISPOSTA, segnale, pezzo }) {
    if (!attivo || !w) throw new Error("nessun modello acceso");
    const ferma = new AbortController(), via = () => ferma.abort();
    if (segnale) { if (segnale.aborted) via(); else segnale.addEventListener("abort", via, { once: true }); }
    let testo = "", fine = "", tempi = null, interrotto = false; const chiamate = [];
    pref.set("tobyCarico", attivo);   // se il telefono chiude la pagina durante la risposta, me ne accorgo dopo
    try {
      const flusso = await w.createChatCompletion({
        messages: messaggi, stream: true, max_tokens: max, abortSignal: ferma.signal, cache_prompt: true,
        seed: 1 + Math.floor(Math.random() * 2147483646), chat_template_kwargs: { enable_thinking: false },
        ...(creativo ? { temperature: .7, top_p: .92, top_k: 60, min_p: .05 } : { temperature: .3, top_p: .9, top_k: 40, min_p: .05 }),
        penalty_repeat: 1.08, penalty_last_n: 128, ...(strumenti && strumenti.length ? { tools: strumenti } : {}),
      });
      for await (const c of flusso) {
        const s = c.choices && c.choices[0]; if (c.timings) tempi = c.timings; if (!s) continue;
        const d = s.delta || {};
        if (d.content) { testo += d.content; if (pezzo && pezzo(testo) === false) { interrotto = true; ferma.abort(); break; } }
        (d.tool_calls || []).forEach((t) => { const i = t.index ?? 0, x = chiamate[i] || (chiamate[i] = { id: t.id || "c" + i, nome: "", argomenti: "" }); if (t.function) { x.nome += t.function.name || ""; x.argomenti += t.function.arguments || ""; } });
        if (s.finish_reason) fine = s.finish_reason;
      }
    } catch (e) { if (!ferma.signal.aborted) throw e; } finally { pref.set("tobyCarico", null); if (segnale) segnale.removeEventListener("abort", via); }
    this.segnaLettura(tempi);
    return { testo, chiamate: chiamate.filter(Boolean), fine: ferma.signal.aborted && !interrotto ? "fermato" : fine, tempi };
  },
};
