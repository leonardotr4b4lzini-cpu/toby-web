// =============================================================================
//  LEGGI DALLE FOTO: da una pagina stampata al testo, tutto nel telefono
// =============================================================================
//  Il lettore e' Tesseract (licenza Apache 2.0), nella cartella lettura/: circa
//  6 MB, scaricati solo la prima volta che lo usi. La foto non viene salvata.
// =============================================================================
import { suTela, apriFoto } from "./immagini.js";
import { giudizio, pulisciPagina, riordina } from "./testofoto.js";

const $ = (id) => document.getElementById(id), LATO = 2400, MAX_TESTO = 20000;
export function creaFoto({ el, bott, toast, attivita, riposo, generaCarte, salvaCarte, salvaFile, chiediA, mazzi, ascolta }) {
  const d = $("fotoDlg"), corpo = $("fotoCorpo"); let img = null, gira = 0, lettore = null, turno = 0, ferma = null;
  const dire = (t, cls) => { const p = el("p", cls || "hint", t); p.setAttribute("role", "status"); return p; }, riga = (...b) => { const r = el("div", "row"); r.append(...b); return r; };
  const spegni = async () => { const l = lettore; lettore = null; if (l) try { await l.terminate(); } catch { /* gia' spento */ } };
  const scegli = (testo, cls) => { const l = el("label", "filebtn" + (cls ? " " + cls : ""), testo), f = el("input"); f.type = "file"; f.accept = "image/*"; f.hidden = true; f.onchange = async () => { const x = f.files[0]; f.value = ""; if (!x) return; const mio = ++turno; try { const i = await apriFoto(x); if (mio !== turno) return; img = i; gira = 0; controlla(); } catch (e) { inizio("Foto non aperta: " + e.message + "."); } }; l.appendChild(f); return l; };

  function inizio(errore) {
    turno++; img = null; $("fotoTitolo").textContent = "Leggi una foto"; const v = el("ul", "consigli"); ["Testo stampato: con la scrittura a mano sbaglio spesso.", "Una pagina per volta, dall'alto e con buona luce.", "La foto resta nel telefono e non la salvo."].forEach((t) => v.appendChild(el("li", "", t)));
    corpo.replaceChildren(...(errore ? [dire(errore, "errore")] : []), v, scegli("Scatta o scegli una foto", "grande"));
  }
  function controlla() {
    $("fotoTitolo").textContent = "Si legge dritta?"; const t = suTela(img, 900, gira); t.className = "foto-vista"; t.setAttribute("role", "img"); t.setAttribute("aria-label", "La foto scelta");
    corpo.replaceChildren(t, dire("Il testo deve essere dritto e a fuoco."), riga(scegli("Cambia"), bott("Gira", () => { gira++; controlla(); }), bott("Leggi", leggi, "primary")));
  }
  async function leggi() {
    let l = null; const mio = ++turno, barra = el("div", "avanti"), i = el("i"), stato = dire("Preparo la foto…"); barra.appendChild(i); i.style.width = "3%"; $("fotoTitolo").textContent = "Leggo…"; corpo.replaceChildren(barra, stato, riga(bott("Ferma", () => { turno++; spegni(); controlla(); })));
    const passo = (m) => { if (mio !== turno || !m) return; const p = typeof m.progress === "number" ? m.progress : 0; if (m.status === "recognizing text") { stato.textContent = "Leggo il testo…"; i.style.width = 30 + 70 * p + "%"; } else { stato.textContent = "Accendo il lettore (la prima volta lo scarico: 6 MB)…"; i.style.width = 5 + 22 * p + "%"; } };
    try {
      await riposo(); await new Promise((ok) => setTimeout(ok, 30)); const t = suTela(img, LATO, gira, 2), c = t.getContext("2d"), px = c.getImageData(0, 0, t.width, t.height); pulisciPagina(px.data, t.width, t.height); c.putImageData(px, 0, 0); if (mio !== turno) return;
      const base = new URL("lettura/", document.baseURI).href, T = (await import("../lettura/tesseract.esm.min.js")).default; if (mio !== turno) return;
      let rotto = null; const guasto = new Promise((_, no) => { rotto = no; }); guasto.catch(() => {});
      const nuovo = T.createWorker("ita", 1, { workerPath: base + "worker.min.js", corePath: base + "tesseract-core-simd-lstm.wasm.js", langPath: base.replace(/\/$/, ""), workerBlobURL: false, cacheMethod: "none", gzip: true, logger: passo, errorHandler: (e) => rotto(new Error(String(e && e.message || e))) });
      l = await Promise.race([nuovo, guasto, new Promise((_, no) => setTimeout(() => no(new Error("ci mette troppo ad accendersi")), 90000))]); if (mio !== turno) return; lettore = l;
      const r = await Promise.race([l.recognize(t, { rotateAuto: true }), guasto]); if (mio !== turno) return; const testo = riordina(r.data.text).slice(0, MAX_TESTO), g = giudizio(r.data.confidence || 0, testo); attivita(`Foto letta: ${testo.length} caratteri, sicurezza ${Math.round(r.data.confidence || 0)}%`); t.width = t.height = 1;
      if (g === "niente") { inizio("Non ho trovato testo in questa foto. Prova più da vicino e con più luce."); return; } risultato(testo, g);
    } catch (e) { if (mio !== turno) return; attivita("Foto non letta: " + (e && e.message || e), "bad"); inizio(navigator.onLine === false ? "Non riesco ad accendere il lettore. La prima volta serve internet." : "Non sono riuscito a leggere la foto: " + (e && e.message || e) + "."); } finally { if (l) { if (lettore === l) lettore = null; try { await l.terminate(); } catch { /* gia' spento */ } } }
  }
  function risultato(testo, g) {
    $("fotoTitolo").textContent = "Ecco il testo"; const a = el("textarea"), fuori = dire(""); a.rows = 11; a.value = testo; a.setAttribute("aria-label", "Testo letto dalla foto"); const vuoto = () => { if (a.value.trim()) return false; fuori.textContent = "Il testo è vuoto."; return true; };
    const salva = async () => { if (vuoto()) return ""; try { const n = await salvaFile(a.value.trim()); toast("Salvato: " + n); return n; } catch (e) { fuori.textContent = "Non salvato: " + (e && e.message || e); return ""; } };
    corpo.replaceChildren(dire({ bene: "Ricontrollalo: qualche lettera può essere sbagliata.", cosi: "Ho qualche dubbio: ricontrolla bene, soprattutto numeri e nomi.", male: "Si leggeva male, quindi ci saranno diversi errori. Una foto più nitida aiuta." }[g], g === "bene" ? "hint" : "errore"), a,
      riga(bott("Fai le carte", () => { if (!vuoto()) carte(a.value.trim()); }, "primary"), bott("Salva come file", async (e) => { const b = e.currentTarget; b.disabled = true; const n = await salva(); b.disabled = false; if (n) fuori.textContent = "Salvato in File: " + n; }), bott("Chiedi a Toby", async () => { const n = await salva(); if (n) { d.close(); chiediA(`Riassumi il file ${n}`); } }), bott("Ascolta", () => { if (!vuoto()) ascolta(a.value.trim(), "Dalla foto", true); })), fuori, riga(scegli("Un'altra foto")));
  }
  async function carte(testo) {
    const mio = ++turno, stato = dire("Il modello prepara le domande…"), vivo = el("pre", "foto-vivo"); ferma = new AbortController(); const f = ferma; $("fotoTitolo").textContent = "Preparo le carte"; corpo.replaceChildren(stato, vivo, riga(bott("Ferma", () => f.abort()))); let v = [], errore = "";
    try { v = await generaCarte(testo, (t) => { if (mio === turno) vivo.textContent = t; }, f.signal); } catch (e) { errore = e && e.message || String(e); } if (mio !== turno) return; ferma = null;
    $("fotoTitolo").textContent = v.length ? "Controlla le carte" : "Scrivi le carte"; const a = el("textarea"), m = el("input"), dl = el("datalist"), fuori = dire(""), l = el("label", "campo", "Materia"); a.rows = 9; a.value = v.join("\n"); a.placeholder = "domanda = risposta"; a.setAttribute("aria-label", "Carte, una per riga"); m.maxLength = 40; m.placeholder = "Es. storia"; m.autocomplete = "off"; dl.id = "fotoMazzi"; m.setAttribute("list", "fotoMazzi"); mazzi().forEach((x) => { const o = el("option"); o.value = x; dl.appendChild(o); }); l.append(m, dl);
    corpo.replaceChildren(dire(v.length ? "Le ha scritte il modello e può sbagliare: correggile prima di salvarle. Una per riga, domanda = risposta." : errore ? errore + " Puoi scriverle tu: una per riga, domanda = risposta." : "Non sono uscite carte affidabili da questo testo. Puoi scriverle tu: una per riga, domanda = risposta.", v.length ? "hint" : "errore"), a, l,
      riga(bott("Torna al testo", () => { turno++; risultato(testo, "bene"); }), bott("Salva le carte", async (e) => { const b = e.currentTarget; b.disabled = true; try { const r = await salvaCarte(a.value, m.value); if (r.errore) fuori.textContent = r.errore; else { toast(r.detto, 3600); d.close(); } } catch (x) { fuori.textContent = "Carte non salvate: " + (x && x.message || x); } b.disabled = false; }, "primary")), fuori);
  }
  $("fotoClose").onclick = () => d.close(); d.addEventListener("close", () => { turno++; if (ferma) ferma.abort(); ferma = null; spegni(); img = null; corpo.replaceChildren(); });
  return { apri() { if (d.open) return; inizio(); d.showModal(); } };
}
