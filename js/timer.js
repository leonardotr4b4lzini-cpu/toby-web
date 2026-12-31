// =============================================================================
//  CONCENTRAZIONE SULLO SCHERMO: riquadro nel Nucleo, striscia in chat, suono
// =============================================================================
//  I conti stanno in concentrazione.js. Il Nucleo pieno lo disegna scena.js.
// =============================================================================
import * as F from "./concentrazione.js";
import { giornoChiave, maiuscola, materia, pulisci } from "./scuola.js";
import { kv, sessioni } from "./dati.js";

const $ = (id) => document.getElementById(id);
export function creaTimer({ el, bott, toast, vista, attivita, memoria, premia, scena, materie }) {
  let t = null, esito = null, fatte = [], audio = null, schermo = null, chiedo = false, chiude = false, minuti = +memoria.get("tobyMinuti", "25") || 25, forma = "";
  const ora = () => Date.now(), va = () => !!t && t.resta == null;

  // ---- suono e schermo acceso
  function sblocca() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== "running") audio.resume().catch(() => {}); } catch { /* senza suono */ } }
  document.addEventListener("pointerdown", () => { if (t) sblocca(); }, { passive: true });   // l'iPhone fa partire il suono solo dopo un tocco
  function suona() {
    try { if (!audio || audio.state !== "running") return; [523, 659, 784].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), q = audio.currentTime + i * .22; o.frequency.value = f; g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(.25, q + .02); g.gain.exponentialRampToValueAtTime(.001, q + .6); o.connect(g).connect(audio.destination); o.start(q); o.stop(q + .65); }); } catch { /* senza suono */ }
  }
  async function tieniAcceso() {
    if (va() && !document.hidden && !schermo && !chiedo) { chiedo = true; try { const s = await navigator.wakeLock.request("screen"); s.addEventListener("release", () => { if (schermo === s) schermo = null; }); schermo = s; } catch { /* si spegnera' da solo: il conto resta giusto */ } chiedo = false; }
    if (!va() && schermo) { const s = schermo; schermo = null; s.release().catch(() => {}); }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) passo(); });

  // ---- comandi (dal riquadro e dalla chat). Ognuno restituisce la frase da dire.
  async function cambia(nuovo) { t = nuovo; await kv.scrivi("timer", t); disegna(); tieniAcceso(); }
  async function salva(x, quanti, quando) {
    if (x.tipo !== "studio" || quanti < 1) return false;
    await sessioni.aggiungi({ materia: x.materia || "studio", minuti: quanti, data: giornoChiave(quando) }); fatte = await sessioni.tutte(); if (quanti >= F.MINUTI_PUNTI) premia("studio"); return true;
  }
  async function avvia(tipo, min, nome) {
    if (!(min >= 1 && min <= F.MASSIMO_MINUTI)) return `Posso contare da 1 a ${F.MASSIMO_MINUTI} minuti.`;
    if (t) return `C'è già un timer acceso: ${F.nomeTimer(t)}, mancano ${F.orologio(F.mancano(t, ora()))}. Per cambiarlo scrivi «ferma il timer».`;
    sblocca(); esito = null; await cambia(F.nuovo(tipo, min, nome, ora())); attivita(`Timer: ${F.nomeTimer(t)}, ${F.scriviMinuti(min)}`);
    return `${tipo === "pausa" ? "Buona pausa" : "Via"}: **${F.scriviMinuti(min)}${tipo === "pausa" ? "" : nome ? (tipo === "timer" ? ` (${nome})` : ` di ${nome}`) : ""}**.\nTieni Toby aperto: se lo chiudi il conto va avanti, ma alla fine non posso avvisarti.`;
  }
  async function basta() {
    if (!t) return "Non c'è nessun timer acceso."; const x = t, n = F.fatti(x, ora()); await cambia(null); esito = null; const ok = await salva(x, n, new Date()); disegna();
    return x.tipo !== "studio" ? "Fermato." : ok ? `Fermato. Ho segnato ${F.scriviMinuti(n)} di ${x.materia || "studio"}.` : "Fermato. Meno di un minuto non lo segno.";
  }
  async function pausa() { if (!t) return "Non c'è nessun timer acceso."; if (!va()) return "È già in pausa."; await cambia(F.ferma(t, ora())); return `In pausa. Mancano ${F.orologio(t.resta)}. Quando vuoi scrivi «riprendi».`; }
  async function riparti() { if (!t) return "Non c'è nessun timer acceso."; if (va()) return "Sta già andando."; sblocca(); await cambia(F.riprendi(t, ora())); return `Si riparte: mancano ${F.orologio(F.mancano(t, ora()))}.`; }
  const manca = () => (t ? `${F.nomeTimer(t)}: ${va() ? "mancano" : "in pausa, mancano"} **${F.orologio(F.mancano(t, ora()))}**.` : "Non c'è nessun timer acceso. Scrivi «studio storia per 25 minuti».");
  function quanto(solo) {
    const r = F.riepilogo(fatte, new Date(), solo), di = solo ? " " + solo : ""; if (!r.tutto) return `Non ho ancora minuti di studio${solo ? " per " + solo : ""}. Si contano col timer: «studio ${solo || "storia"} per 25 minuti».`;
    return `Hai studiato${di}: oggi **${F.scriviMinuti(r.oggi)}**, questa settimana **${F.scriviMinuti(r.settimana)}**.` + (!solo && r.materie.length > 1 ? "\n" + r.materie.map(([m, n]) => `- ${maiuscola(m)}: ${F.scriviMinuti(n)}`).join("\n") : "");
  }
  async function fine() {
    if (chiude) return; chiude = true;
    try {
      const x = t, quando = new Date(x.fine), tardi = ora() - x.fine > 60000; esito = x; await cambia(null); await salva(x, x.minuti, quando); disegna(); suona(); for (let i = 0; i < 3; i++) setTimeout(() => scena.coreWave(i % 2 ? "acc2" : "acc3"), i * 260); if (document.body.dataset.theme === "amico") scena.react("happy");
      const f = x.tipo === "pausa" ? "Pausa finita" : `${F.nomeTimer(x)}: ${F.scriviMinuti(x.minuti)}, finito`; attivita(f, "ok");
      const a = toast(f + (tardi ? ` alle ${quando.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}. ` : "! "), 9000, bott("Apri", () => { a.remove(); apri(); }));
    } catch (e) { attivita("Minuti non salvati: " + (e && e.message || e), "bad"); toast("Non sono riuscito a salvare i minuti", 4200); } finally { chiude = false; }
  }

  // ---- pagina
  const dal = (f) => async () => { try { const r = await f(); if (r && !t) toast(r.replace(/\*\*/g, "").split("\n")[0], 3200); } catch (e) { toast("Non riuscito: " + (e && e.message || e), 4200); } };
  function disegna() {
    const c = $("focoCorpo"), r = F.riepilogo(fatte, new Date()), nuova = t ? "va" + va() : esito ? "fine" : "fermo"; forma = nuova;
    if (t) {
      const o = el("div", "foco-ora"), b = el("div", "avanti"), riga = el("div", "premi"); o.id = "focoOra"; o.setAttribute("role", "timer"); b.append(el("i")); b.firstChild.id = "focoBarra"; riga.append(va() ? bott("Pausa", dal(pausa)) : bott("Riprendi", dal(riparti), "primary"), bott(t.tipo === "studio" ? "Ferma e segna" : "Ferma", dal(basta)));
      c.replaceChildren(o, b, riga, el("p", "hint", va() ? "Tieni Toby aperto: alla fine suona, se il telefono non è in silenzioso." : "In pausa: il tempo è fermo."));
    } else {
      const f = el("form", "foco-nuovo"), i = el("input"), dl = el("datalist"), g = el("div", "premi"), via = el("button", "primary", "Comincia"); i.type = "text"; i.id = "focoMateria"; i.maxLength = 40; i.placeholder = "Materia, es. storia"; i.setAttribute("aria-label", "Cosa studi"); i.autocomplete = "off"; i.setAttribute("list", "focoMaterie"); dl.id = "focoMaterie"; dl.append(...materie().map((m) => { const x = el("option"); x.value = m; return x; })); if (esito && esito.tipo === "studio") i.value = esito.materia;
      g.setAttribute("role", "group"); g.setAttribute("aria-label", "Quanto tempo"); [15, 25, 45, 60].forEach((n) => { const b = bott(n + " min", () => { minuti = n; memoria.set("tobyMinuti", String(n)); [...g.children].forEach((y) => { const si = y === b; y.classList.toggle("on", si); y.setAttribute("aria-pressed", String(si)); }); }, n === minuti ? "on" : ""); b.setAttribute("aria-pressed", String(n === minuti)); g.appendChild(b); });
      via.type = "submit"; f.append(i, dl, g, via); f.onsubmit = (e) => { e.preventDefault(); const s = pulisci(i.value); i.blur(); dal(() => avvia("studio", minuti, s ? materia(s, materie()) || s.toLowerCase() : ""))(); };
      const testa = []; if (esito) { const q = el("div", "premi"), y = esito; q.append(y.tipo === "pausa" ? bott("Chiudi", () => { esito = null; disegna(); }) : bott("Pausa di 5 minuti", dal(() => avvia("pausa", 5, "")), "primary")); testa.push(el("p", "esito", y.tipo === "pausa" ? "Pausa finita. Si riparte?" : `Fatto: ${F.scriviMinuti(y.minuti)}${y.tipo === "studio" ? " di " + (y.materia || "studio") : ""}!`), q); }
      c.replaceChildren(...testa, f, ...(r.settimana ? [el("p", "hint", `Oggi ${F.scriviMinuti(r.oggi)}. Questa settimana ${F.scriviMinuti(r.settimana)}: ${r.materie.slice(0, 5).map(([m, n]) => `${m} ${F.scriviMinuti(n)}`).join(", ")}.`)] : []));
    }
    aggiorna();
  }
  function aggiorna() {
    const b = $("focoBar"), m = t && F.mancano(t, ora()), s = t && F.orologio(m), r = F.riepilogo(fatte, new Date()); scena.setRiempi(t ? F.parte(t, ora()) : null); b.hidden = !t && !esito;
    $("focoTitolo").replaceChildren(el("b", "", t ? F.nomeTimer(t) : "Concentrazione"), el("small", "", t ? (va() ? s : "in pausa") : r.oggi ? `oggi ${F.scriviMinuti(r.oggi)}` : ""));
    if (t) { $("focoOra").textContent = s; $("focoBarra").style.width = 100 * F.parte(t, ora()) + "%"; b.replaceChildren(el("b", "", s), el("span", "", F.nomeTimer(t) + (va() ? "" : " · in pausa"))); } else if (esito) b.replaceChildren(el("b", "", "Finito"), el("span", "", F.nomeTimer(esito)));
  }
  function passo() { if (t && va() && ora() >= t.fine) return void fine(); if (t) { if (forma !== "va" + va()) disegna(); else aggiorna(); tieniAcceso(); } }
  function apri() { $("foco").open = true; vista("nucleo"); $("foco").scrollIntoView({ block: "nearest" }); }
  $("focoBar").onclick = apri;
  setInterval(() => { if (!document.hidden) passo(); }, 500);

  async function ricarica() { fatte = await sessioni.tutte(); t = F.sano(await kv.leggi("timer", null)); disegna(); passo(); }
  const rispondi = (d) => ({ foco_via: () => avvia(d.foco, d.minuti, d.materia), foco_basta: basta, foco_ferma: pausa, foco_riprendi: riparti, foco_manca: manca, foco_quanto: () => quanto(d.materia), foco_apri: () => (t ? manca() : "Ti apro il timer: scegli la materia e quanto tempo.") })[d.tipo]();
  return { ricarica, rispondi, apri, disegna, acceso: () => !!t };
}
