// =============================================================================
//  GIOCHI SULLO SCHERMO: la finestra con impiccato, numero e calcolo veloce
// =============================================================================
//  Le regole stanno in giochi.js. I tasti sono nella pagina: niente tastiera dell'iPhone.
// =============================================================================
import * as G from "./giochi.js";
import * as L from "./lampo.js";
import { inFila, kv } from "./dati.js";

const $ = (id) => document.getElementById(id);
export function creaPartite({ el, bott, attivita, premia, scena, carte, ripassa, vaiCarte }) {
  const d = $("gioco"), corpo = $("giocoCorpo"); let rec = G.sani(null), tasto = null, tempo = 0, giro = 0; const viste = [];
  const titolo = (s) => { $("giocoTitolo").textContent = s; }, dire = (t, cls) => { const p = el("p", "gioco-dire" + (cls ? " " + cls : ""), t); p.setAttribute("role", "status"); return p; };
  let ballo = null;
  function pulisci() { clearInterval(tempo); tasto = null; giro++; if (ballo) { ballo = null; scena.setSpecchio(null); } }
  // record battuto: la faccia di Toby compare qui e balla
  function festa(si) { if (!si) return []; ballo = el("canvas", "ballo"); ballo.setAttribute("role", "img"); ballo.setAttribute("aria-label", "Toby balla per il tuo record"); const b = ballo; requestAnimationFrame(() => { if (ballo !== b || !b.isConnected) return; scena.setSpecchio(b); scena.react("balla"); }); return [b]; }
  async function segna(gioco, valore, mazzo) { let n = false; try { await inFila(async () => { const r = G.segna(await kv.leggi("record", {}), gioco, valore, mazzo); await kv.scrivi("record", r.record); rec = r.record; n = r.nuovo; }); } catch (e) { attivita("Record non salvato: " + (e && e.message || e), "bad"); } premia(gioco === "lampo" && valore >= 3 ? "sfida" : "gioco"); if (n) scena.coreWave("acc3"); return n; }
  const finali = (gioco, mazzo) => { const r = el("div", "row"); r.append(bott("Altri giochi", menu), bott("Ancora", () => apri(gioco, mazzo), "primary")); return r; };
  const numeri = (fn) => { const t = el("div", "tastiera"); ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].forEach((k) => { const b = bott(k, () => fn(k), k === "OK" ? "primary" : ""); if (k === "⌫") b.setAttribute("aria-label", "Cancella"); t.appendChild(b); }); return t; };

  function menu() {
    pulisci(); titolo("Giochi"); const DI = { impiccato: "Indovina la parola prima che la batteria di Toby si scarichi", numero: "Penso un numero da 1 a 100: tu lo trovi", calcolo: "Più conti giusti che puoi in un minuto", lampo: "Un quiz di un minuto con le tue carte di Interrogami" };
    corpo.replaceChildren(...Object.keys(G.NOMI).map((g) => { const b = bott("", () => apri(g), "gioco-voce"), r = G.scriviRecord(rec, g); b.append(el("b", "", G.NOMI[g]), el("span", "", DI[g]), ...(r ? [el("small", "", "Record: " + r)] : [])); return b; }));
  }

  function impiccato() {
    let s = G.nuovaParola(viste), finita = false; viste.push(s.parola); if (viste.length > 40) viste.shift(); const mio = giro;
    const bat = el("div", "batteria"), par = el("div", "parola"), sotto = el("div"), lett = el("div", "lettere"), tasti = G.ALFABETO.map((l) => { const b = bott(l, () => premi(l)); lett.appendChild(b); return b; });
    bat.setAttribute("role", "img"); par.setAttribute("role", "img"); corpo.replaceChildren(el("p", "hint", s.tema), bat, par, sotto, lett);
    function disegna() {
      const e = G.ENERGIA - s.errori, v = G.vista(s); bat.className = "batteria" + (e <= 2 ? " bassa" : ""); bat.setAttribute("aria-label", `Batteria: ${e} su ${G.ENERGIA}`); bat.replaceChildren(...Array.from({ length: G.ENERGIA }, (_, i) => el("i", i < e ? "su" : "")));
      par.setAttribute("aria-label", v.map((l) => l || "vuoto").join(" ")); par.style.setProperty("--n", s.parola.length); par.replaceChildren(...[...s.parola].map((l, i) => el("span", v[i] ? "su" : finita ? "persa" : "", v[i] || (finita ? l : ""))));
      tasti.forEach((b, i) => { const l = G.ALFABETO[i], u = s.lettere.includes(l); b.disabled = u || finita; b.className = u ? (s.parola.includes(l) ? "si" : "no") : ""; });
    }
    async function premi(l) {
      if (finita) return; s = G.provaLettera(s, l); finita = G.vinta(s) || G.persa(s); disegna(); if (!finita) return;
      const ok = G.vinta(s), n = await segna("impiccato", ok); if (mio !== giro) return; lett.hidden = true;
      sotto.replaceChildren(...festa(ok && n && rec.parole > 1), dire(ok ? (n && rec.parole > 1 ? `Bravo! Nuovo record: ${rec.parole} parole di fila.` : rec.fila > 1 ? `Bravo! ${rec.fila} parole di fila.` : "Bravo, l'hai trovata!") : `Batteria scarica. Era «${s.parola.toLowerCase()}».`, ok ? "ok" : "ko"), finali("impiccato"));
    }
    tasto = (k) => { if (/^\p{L}$/u.test(k)) premi(k); }; disegna();
  }

  function numero() {
    let s = G.nuovoNumero(), scritto = "", finita = false; const mio = giro, fra = el("p", "hint"), dis = el("div", "display"), msg = el("div"), prove = el("div", "prove"), tast = numeri(premi); corpo.replaceChildren(fra, dis, msg, tast, prove); msg.replaceChildren(dire("Ho pensato un numero. Qual è?"));
    const mostra = () => { fra.textContent = `È tra ${s.da} e ${s.a} · tentativi: ${s.prove.length}`; dis.textContent = scritto || "?"; prove.textContent = s.prove.length ? "Già detti: " + s.prove.join(", ") : ""; };
    async function premi(k) {
      if (finita) return; if (k === "⌫") scritto = scritto.slice(0, -1); else if (k !== "OK") scritto = (scritto + k).replace(/^0+/, "").slice(0, 3);
      else if (scritto) {
        const n = +scritto; s = G.provaNumero(s, n); scritto = ""; if (s.esito !== "giusto") { msg.replaceChildren(dire({ alto: `${n}? Il mio è più alto.`, basso: `${n}? Il mio è più basso.`, gia: `${n} l'hai già detto.`, fuori: "Deve stare tra 1 e 100." }[s.esito])); mostra(); return; }
        finita = true; const q = s.prove.length, nuovo = await segna("numero", q); if (mio !== giro) return; fra.textContent = ""; dis.textContent = s.segreto; tast.remove(); prove.textContent = ""; msg.replaceChildren(...festa(nuovo), dire(`Trovato in ${q} ${q === 1 ? "tentativo" : "tentativi"}!${nuovo ? " È il tuo record." : ""}`, "ok"), finali("numero")); return;
      }
      mostra();
    }
    tasto = (k) => premi(k === "Enter" ? "OK" : k === "Backspace" ? "⌫" : /^\d$/.test(k) ? k : ""); mostra();
  }

  function calcolo() {
    const mio = giro; let resta = G.SECONDI * 1000, prima = performance.now(), giuste = 0, saltati = 0, c = G.conto(0), scritto = "", finita = false, blocco = false; const testa = el("div", "avanti"), bar = el("i"), info = el("p", "hint"), dom = el("div", "display"), ris = el("div", "display ris"), msg = el("div"), tast = numeri(premi); bar.style.width = "100%"; testa.appendChild(bar); tast.lastChild.textContent = "Salta"; tast.lastChild.className = ""; corpo.replaceChildren(testa, info, dom, ris, tast, msg);
    const mostra = () => { info.textContent = `${Math.ceil(resta / 1000)} secondi · ${giuste} ${giuste === 1 ? "giusta" : "giuste"}`; dom.textContent = c.testo; ris.textContent = scritto || "?"; };
    function premi(k) {
      if (finita || blocco) return; if (k === "OK") { saltati++; c = G.conto(giuste); scritto = ""; } else if (k === "⌫") scritto = scritto.slice(0, -1); else if (/^\d$/.test(k)) { scritto += k; const e = G.controlla(c, scritto); if (e === "giusto") { giuste++; ris.className = "display ris ok"; c = G.conto(giuste); scritto = ""; setTimeout(() => (ris.className = "display ris"), 160); } else if (e) { blocco = true; mostra(); ris.className = "display ris ko"; setTimeout(() => { blocco = false; scritto = ""; ris.className = "display ris"; if (mio === giro && !finita) mostra(); }, 380); return; } }
      mostra();
    }
    tempo = setInterval(async () => {   // se il telefono si blocca il tempo non corre
      const ora = performance.now(); resta -= Math.min(300, ora - prima); prima = ora; bar.style.width = Math.max(0, resta / G.SECONDI / 10) + "%"; if (resta > 0) { info.textContent = `${Math.ceil(resta / 1000)} secondi · ${giuste} ${giuste === 1 ? "giusta" : "giuste"}`; return; }
      clearInterval(tempo); finita = true; const nuovo = await segna("calcolo", giuste); if (mio !== giro) return; info.textContent = "Tempo scaduto"; dom.textContent = giuste; ris.remove(); tast.remove(); testa.remove();
      msg.replaceChildren(...festa(nuovo), dire(`${giuste === 1 ? "Un conto giusto" : giuste + " conti giusti"} in un minuto.${nuovo ? " È il tuo record!" : rec.calcolo ? ` Il record è ${rec.calcolo}.` : ""}`, giuste ? "ok" : ""), finali("calcolo"));
    }, 100);
    tasto = (k) => premi(k === "Enter" ? "OK" : k === "Backspace" ? "⌫" : k); mostra();
  }

  // ---- sfida lampo: un minuto di domande con le tue carte
  function lampo(mazzo) {
    const tutte = carte(), M = [...new Set(tutte.map((c) => c.mazzo))].filter((m) => L.giocabili(tutte, m).length).sort((a, b) => a.localeCompare(b, "it"));
    if (!M.length) { corpo.replaceChildren(dire(tutte.length ? "Servono almeno 4 carte con risposte diverse." : "Non hai ancora carte."), el("p", "hint", "Scrivile in Studio, oppure fotografa una pagina e premi «Fai le carte»."), (() => { const r = el("div", "row"); r.append(bott("Altri giochi", menu), bott("Vai alle carte", () => { d.close(); vaiCarte(); }, "primary")); return r; })()); return; }
    if (mazzo !== undefined && (mazzo === "" || M.includes(mazzo))) { gioca(mazzo, tutte); return; }
    const voce = (m, nome, n) => { const b = bott("", () => apri("lampo", m), "gioco-voce"), r = G.scriviRecord(rec, "lampo", m); b.append(el("b", "", nome), el("span", "", n === 1 ? "1 carta" : n + " carte"), ...(r ? [el("small", "", "Record: " + r)] : [])); return b; };
    corpo.replaceChildren(el("p", "hint", mazzo ? `Per «${mazzo}» servono più carte. Scegli un'altra materia.` : "Hai un minuto. Ogni errore ti costa 2 secondi."), ...(M.length > 1 ? [voce("", "Tutte le materie", L.giocabili(tutte).length)] : []), ...M.map((m) => voce(m, m.charAt(0).toUpperCase() + m.slice(1), L.giocabili(tutte, m).length)));
  }
  function gioca(mazzo, tutte) {
    const mio = giro, buone = L.giocabili(tutte, mazzo); let resta = G.SECONDI * 1000, prima = performance.now(), giuste = 0, fila = [], c = null, tasti = [], giusta = "", fermo = false, finita = false; const sbagliate = [], testa = el("div", "avanti"), bar = el("i"), info = el("p", "hint"), dom = el("p", "lampo-dom"), scelte = el("div", "lampo-scelte"), msg = el("div");
    bar.style.width = "100%"; testa.appendChild(bar); msg.setAttribute("aria-live", "polite"); corpo.replaceChildren(testa, info, dom, scelte, msg); const quanto = () => `${Math.max(0, Math.ceil(resta / 1000))} secondi · ${giuste} ${giuste === 1 ? "giusta" : "giuste"}`;
    function nuova() {
      if (mio !== giro || finita) return; if (resta <= 0) { fermo = false; msg.replaceChildren(); return; } fila = L.prossima(fila, buone, c); c = fila.shift(); giusta = c.risposta; fermo = false; msg.replaceChildren(); dom.textContent = c.domanda; tasti = L.opzioni(c, tutte).map((x) => bott(x, () => premi(x))); scelte.replaceChildren(...tasti); info.textContent = quanto();
    }
    function premi(x) {
      if (finita || fermo || mio !== giro) return; fermo = true; const ok = x === giusta; tasti.forEach((b) => { b.disabled = true; b.className = b.textContent === giusta ? "si" : b.textContent === x ? "no" : "via"; }); if (ok) giuste++; else { resta -= L.ERRORE * 1000; if (!sbagliate.includes(c)) sbagliate.push(c); msg.replaceChildren(dire("Era quella accesa.", "ko")); } info.textContent = quanto(); setTimeout(nuova, ok ? 350 : 1700);   // intanto il tempo e' fermo
    }
    tempo = setInterval(async () => {
      const ora = performance.now(); if (!fermo) resta -= Math.min(300, ora - prima); prima = ora; bar.style.width = Math.max(0, resta / G.SECONDI / 10) + "%"; if (resta > 0) { info.textContent = quanto(); return; } if (fermo && giusta && msg.firstChild) return;   // lascia leggere la risposta giusta
      clearInterval(tempo); finita = true; const nuovo = await segna("lampo", giuste, mazzo); if (mio !== giro) return; const r = G.scriviRecord(rec, "lampo", mazzo); testa.remove(); info.textContent = "Tempo scaduto"; dom.className = "display"; dom.textContent = giuste; scelte.remove();
      const el1 = dire(`${giuste === 1 ? "Una risposta giusta" : giuste + " risposte giuste"} in un minuto.${nuovo ? " È il tuo record!" : r ? ` Il record è ${parseInt(r, 10)}.` : ""}`, giuste ? "ok" : ""), pezzi = [...festa(nuovo), el1];
      if (sbagliate.length) { const u = el("ul", "lampo-errori"); sbagliate.slice(0, 8).forEach((x) => { const li = el("li"); li.append(el("span", "", x.domanda), el("b", "", x.risposta)); u.appendChild(li); }); pezzi.push(el("p", "hint", "Da ripassare"), u, bott(sbagliate.length === 1 ? "Ripassala adesso" : "Ripassale adesso", () => { d.close(); ripassa(sbagliate); }, "largo")); } pezzi.push(finali("lampo", mazzo)); msg.replaceChildren(...pezzi);
    }, 100);
    tasto = (k) => { const b = /^[1-4]$/.test(k) && tasti[+k - 1]; if (b) b.click(); }; nuova();
  }

  function apri(g, mazzo) { pulisci(); if (!d.open) d.showModal(); if (!Object.hasOwn(G.NOMI, g)) { menu(); return; } titolo(G.NOMI[g]); d.scrollTop = 0; ({ impiccato, numero, calcolo, lampo })[g](mazzo); corpo.focus({ preventScroll: true }); }
  document.addEventListener("keydown", (e) => { if (!d.open || !tasto || e.ctrlKey || e.metaKey || e.altKey || (e.key === "Enter" && e.target.closest("button"))) return; if (/^[\p{L}\d]$/u.test(e.key) || e.key === "Enter" || e.key === "Backspace") { e.preventDefault(); tasto(e.key); } });
  d.addEventListener("close", pulisci); $("giocoClose").onclick = () => d.close(); $("giocaBtn").onclick = () => apri("");
  async function ricarica() { rec = G.sani(await kv.leggi("record", {})); }
  const frase = () => { const v = Object.keys(G.NOMI).map((g) => [G.NOMI[g], G.scriviRecord(rec, g)]).filter((x) => x[1]); return v.length ? "I tuoi record:\n" + v.map(([n, r]) => `- **${n}**: ${r}`).join("\n") : "Non hai ancora record. Scrivi «giochiamo» e scegline uno."; };
  return { apri, ricarica, frase };
}
