// =============================================================================
//  ASCOLTA: Toby legge ad alta voce le carte o un testo
// =============================================================================
//  Domanda, qualche secondo per pensare, risposta. Su iPhone la pausa delle voci
//  non e' affidabile e a volte "ho finito" non arriva: per questo la pausa ferma
//  e poi riparte dalla frase, e una guardia va avanti se la voce si e' persa.
// =============================================================================
import * as V from "./voce.js";
import { maiuscola, mescola } from "./scuola.js";

const $ = (id) => document.getElementById(id), PAUSE = [3, 5, 8, 12], RITMI = { "0.85": "Lenta", 1: "Normale", 1.2: "Veloce" };
export function creaAscolta({ el, bott, attivita, memoria, scena, umore, zitto, carte, interroga }) {
  const d = $("voceDlg"), corpo = $("voceCorpo"), C = "speechSynthesis" in window; let giro = 0, guardia = 0, conto = 0, detto = null, schermo = null, lavoro = null;
  const voci = () => (C ? speechSynthesis.getVoices() : []), pref = (k, v) => { const x = memoria.get(k, String(v)); return x; };
  const titolo = (t) => { $("voceTitolo").textContent = t; }, nota = (t, c = "hint") => el("p", c, t), riga = (...b) => { const r = el("div", "row"); r.append(...b); return r; };
  async function sveglio(si) { try { if (si && !schermo && !document.hidden) { schermo = await navigator.wakeLock.request("screen"); schermo.addEventListener("release", () => { schermo = null; }); if (!d.open) sveglio(false); } else if (!si && schermo) { const s = schermo; schermo = null; await s.release(); } } catch { /* lo schermo puo' spegnersi: Toby si mette in pausa */ } }
  function taci() { giro++; clearInterval(guardia); clearInterval(conto); detto = null; if (C && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); scena.setSpeak(0); umore("idle"); }

  // Dice un testo, un pezzo alla volta, poi chiama "poi".
  function di(testo, l, poi) {
    const io = giro, pezzi = V.spezza(V.perVoce(testo)), v = V.scegliVoce(voci(), l) || V.scegliVoce(voci(), "it"), passo = +pref("tobyVoceRitmo", 1) || 1; let i = 0, riprovato = -1;
    const anima = () => { if (io !== giro || scena.getMood() !== "speak") return; scena.setSpeak(.25 + .6 * Math.abs(Math.sin(performance.now() / 120) * Math.sin(performance.now() / 310))); requestAnimationFrame(anima); };
    const prossimo = () => {
      if (io !== giro) return; clearInterval(guardia); if (i >= pezzi.length) { scena.setSpeak(0); umore("idle"); poi(); return; }
      const t = pezzi[i++], u = new SpeechSynthesisUtterance(t); let fatto = false, partita = false; const t0 = performance.now(), avanti = () => { if (fatto) return; fatto = true; prossimo(); }; u.voice = v; u.lang = v.lang; u.rate = passo; detto = u; u.onstart = () => { partita = true; };
      u.onend = avanti; u.onerror = (e) => { if (io !== giro || fatto) return; if (e.error === "not-allowed") { fatto = true; pausa("Tocca «Riprendi» per farmi parlare."); } else avanti(); };
      guardia = setInterval(() => { if (io !== giro || detto !== u) return; const ms = performance.now() - t0; if (ms > 1800 && !partita && !speechSynthesis.speaking && riprovato !== i) { riprovato = i--; fatto = true; prossimo(); return; }   // persa prima di partire: la ridico una volta
        if ((ms > 1800 && !speechSynthesis.speaking && !speechSynthesis.pending) || ms > 7000 + t.length * 190 / passo) { speechSynthesis.cancel(); avanti(); } }, 400); speechSynthesis.speak(u);
    };
    umore("speak"); anima(); prossimo();
  }

  // lavoro = { tappe: [{ cosa, testo, lingua, attesa }], i, pausa, mostra(tappa), fine() }
  function tappa() {
    const L = lavoro; if (!L) return; taci(); L.pausa = false; if (L.i >= L.tappe.length) { lavoro = null; sveglio(false); L.fine(); return; } const io = giro, x = L.tappe[L.i]; L.mostra(x); tasti(); sveglio(true);
    const poi = () => { if (io === giro) { L.i++; tappa(); } };
    if (x.attesa) { const t0 = performance.now(); conto = setInterval(() => { const k = (performance.now() - t0) / x.attesa; if (L.barra) L.barra.style.width = Math.min(100, k * 100) + "%"; if (k >= 1) { clearInterval(conto); poi(); } }, 100); } else di(x.testo, x.lingua, () => { if (io === giro) conto = setTimeout(poi, 350); });
  }
  function pausa(perche) { if (!lavoro || lavoro.pausa) return; taci(); clearTimeout(conto); lavoro.pausa = true; sveglio(false); tasti(perche); }
  function salta(n) { if (!lavoro) return; const L = lavoro, c = L.tappe[L.i].n + n, i = L.tappe.findIndex((x) => x.n === c); clearTimeout(conto); L.i = i >= 0 ? i : n < 0 ? 0 : L.tappe.length; tappa(); }
  function tasti(perche) { const L = lavoro; if (!L) return; const p = bott(L.pausa ? "Riprendi" : "Pausa", () => (L.pausa ? tappa() : pausa()), "primary"); L.sotto.replaceChildren(...(perche ? [nota(perche)] : []), (() => { const r = el("div", "voce-tasti"); r.append(bott("Indietro", () => salta(-1)), p, bott("Avanti", () => salta(1))); return r; })()); if (L.fuoco) p.focus({ preventScroll: true }); L.fuoco = true; }
  const senzaVoce = () => { if (V.scegliVoce(voci(), "it")) return false; taci(); lavoro = null; corpo.replaceChildren(nota("Non trovo una voce italiana nel telefono.", "gioco-dire"), nota("Aggiungila in Impostazioni → Accessibilità → Contenuto letto ad alta voce → Voci, poi riapri Toby."), riga(bott("Ho capito", () => d.close(), "primary"))); return true; };
  function scelta(nome, voci, ora, cambia) { const l = el("label", "voce-scelta"), s = el("select"); l.append(el("span", "", nome), s); voci.forEach(([v, t]) => { const o = el("option", "", t); o.value = v; s.appendChild(o); }); s.value = String(ora); if (s.selectedIndex < 0) s.selectedIndex = 0; s.onchange = () => cambia(s.value); return l; }
  const sceltaRitmo = () => scelta("Voce", Object.entries(RITMI), pref("tobyVoceRitmo", 1), (v) => memoria.set("tobyVoceRitmo", v));
  const lati = () => { try { const x = JSON.parse(memoria.get("tobyVoceLati", "{}")); return x && typeof x === "object" ? x : {}; } catch { return {}; } };

  function prepara(mazzo) {
    taci(); lavoro = null; titolo("Ripasso ad alta voce"); if (senzaVoce()) return; const tutte = carte(), M = [...new Set(tutte.map((c) => c.mazzo))].sort((a, b) => a.localeCompare(b, "it"));
    if (!M.length) { corpo.replaceChildren(nota("Non hai ancora carte.", "gioco-dire"), nota("Scrivile in Studio, oppure fotografa una pagina e premi «Fai le carte»."), riga(bott("Ho capito", () => d.close(), "primary"))); return; }
    const m = M.includes(mazzo) ? mazzo : "", v = tutte.filter((c) => !m || c.mazzo === m), l = V.LINGUE[m], latoOra = l ? (Object.hasOwn(V.LATI, lati()[m] || "") ? lati()[m] : V.lato(v, m)) : "nessuna";
    corpo.replaceChildren(nota(`Ti leggo la domanda, aspetto che ci pensi e poi ti dico la risposta. ${v.length === 1 ? "C'è 1 carta" : `Ci sono ${v.length} carte`}.`), scelta("Materia", [["", "Tutte"], ...M.map((x) => [x, maiuscola(x)])], m, prepara), scelta("Tempo per pensare", PAUSE.map((n) => [n, n + " secondi"]), pref("tobyVocePausa", 5), (x) => memoria.set("tobyVocePausa", x)), sceltaRitmo(),
      ...(l ? [scelta({ inglese: "L'inglese è", francese: "Il francese è", spagnolo: "Lo spagnolo è", tedesco: "Il tedesco è" }[m], Object.entries(V.LATI), latoOra, (x) => memoria.set("tobyVoceLati", JSON.stringify({ ...lati(), [m]: x }))), ...(V.scegliVoce(voci(), l) ? [] : [nota(`Nel telefono non c'è una voce per ${m}: leggo tutto con quella italiana.`)])] : []), riga(bott("Comincia", () => leggiCarte(mescola(v)), "primary")));
  }
  function leggiCarte(v) {
    const attesa = (+pref("tobyVocePausa", 5) || 5) * 1000, segnate = new Set(), conta = nota(""), dom = el("p", "lampo-dom"), sotto = el("div", "voce-sotto"), barra = el("div", "avanti"), i = el("i"), ris = el("p", "gioco-dire ok"), segna = bott("Segna da ripassare", () => { const c = segna.carta; if (segnate.has(c)) segnate.delete(c); else segnate.add(c); stato(c); }, "largo"), ferma = () => { taci(); clearTimeout(conto); lavoro = null; sveglio(false); fine(v, segnate); };
    const stato = (c) => { segna.carta = c; const si = segnate.has(c); segna.textContent = si ? "Segnata da ripassare ✓" : "Segna da ripassare"; segna.setAttribute("aria-pressed", String(si)); segna.classList.toggle("on", si); }, L = {}; for (const c of v) if (!(c.mazzo in L)) L[c.mazzo] = Object.hasOwn(V.LATI, lati()[c.mazzo] || "") ? lati()[c.mazzo] : V.lato(carte().filter((x) => x.mazzo === c.mazzo), c.mazzo);
    barra.appendChild(i); corpo.replaceChildren(conta, dom, barra, ris, segna, sotto, bott("Smetti", ferma, "smetti"));
    lavoro = { i: 0, barra: i, sotto, tappe: v.flatMap((c, n) => [{ n, c, cosa: "domanda", testo: c.domanda, lingua: V.lingua(c.mazzo, L[c.mazzo], "domanda") }, { n, c, cosa: "pensa", attesa }, { n, c, cosa: "risposta", testo: c.risposta, lingua: V.lingua(c.mazzo, L[c.mazzo], "risposta") }, { n, c, cosa: "respiro", attesa: 900 }]), fine: () => fine(v, segnate),
      mostra(x) { conta.textContent = `${maiuscola(x.c.mazzo)} · ${x.n + 1} di ${v.length}`; dom.textContent = x.c.domanda; stato(x.c); const giu = x.cosa === "risposta" || x.cosa === "respiro"; ris.textContent = giu ? x.c.risposta : x.cosa === "pensa" ? "Pensaci…" : "\u00a0"; ris.className = "gioco-dire" + (giu ? " ok" : ""); if (x.cosa !== "pensa") i.style.width = giu ? "100%" : "0"; } }; tappa();
  }
  function fine(v, segnate) {
    const no = [...segnate], u = el("ul", "lampo-errori"); attivita("Ripasso ad alta voce finito"); u.append(...no.slice(0, 12).map((c) => { const li = el("li"); li.append(el("span", "", c.domanda), el("b", "", c.risposta)); return li; }));
    corpo.replaceChildren(nota("Finito!", "gioco-dire ok"), ...(no.length ? [nota("Da ripassare"), u, bott(no.length === 1 ? "Interrogami su questa" : "Interrogami su queste", () => { d.close(); interroga(no); }, "largo")] : [nota("Non hai segnato carte da ripassare.")]), riga(bott("Ancora", () => leggiCarte(mescola(v))), bott("Fine", () => d.close(), "primary")));
  }
  function leggiTesto(testo, nome, subito) {
    taci(); lavoro = null; titolo(nome || "Ad alta voce"); if (senzaVoce()) return; const pezzi = V.spezza(V.perVoce(testo)); if (!pezzi.length) { corpo.replaceChildren(nota("Qui non c'è niente da leggere.", "gioco-dire"), riga(bott("Chiudi", () => d.close(), "primary"))); return; }
    const via = () => { const conta = nota(""), dom = el("p", "voce-testo"), barra = el("div", "avanti"), i = el("i"), sotto = el("div", "voce-sotto"); barra.appendChild(i); corpo.replaceChildren(barra, conta, dom, sotto); lavoro = { i: 0, sotto, tappe: pezzi.map((t, n) => ({ n, testo: t, lingua: "it" })), mostra(x) { conta.textContent = `Frase ${x.n + 1} di ${pezzi.length}`; i.style.width = 100 * x.n / pezzi.length + "%"; dom.textContent = x.testo; }, fine() { corpo.replaceChildren(nota("Ho finito di leggere.", "gioco-dire ok"), riga(bott("Da capo", via), bott("Chiudi", () => d.close(), "primary"))); } }; tappa(); };
    if (subito) via(); else corpo.replaceChildren(nota(pezzi.length === 1 ? "È una frase sola." : `Sono ${pezzi.length} frasi.`), sceltaRitmo(), riga(bott("Comincia", via, "primary")));
  }
  function apri() { zitto(); if (!d.open) { d.showModal(); scena.setSpecchio($("voceFaccia")); } d.scrollTop = 0; }
  d.addEventListener("close", () => { taci(); clearTimeout(conto); lavoro = null; sveglio(false); scena.setSpecchio(null); corpo.replaceChildren(); }); $("voceClose").onclick = () => d.close();
  document.addEventListener("visibilitychange", () => { if (document.hidden) pausa("In pausa: resto zitto quando non sono sullo schermo."); });
  if (C) speechSynthesis.addEventListener?.("voiceschanged", () => { if (d.open && !lavoro && corpo.dataset.mazzo !== undefined && !corpo.querySelector("select")) prepara(corpo.dataset.mazzo); });
  return { carte(mazzo) { corpo.dataset.mazzo = mazzo || ""; apri(); prepara(mazzo || ""); }, testo(t, nome, subito) { delete corpo.dataset.mazzo; apri(); leggiTesto(t, nome, subito); } };
}
