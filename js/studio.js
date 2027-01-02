// =============================================================================
//  SEZIONE STUDIO: scadenze, voti e interrogazioni sullo schermo
// =============================================================================
//  I conti stanno in scuola.js, i dati in dati.js: qui c'e' solo la pagina.
//  Il testo scritto da te finisce sempre come testo, mai come HTML.
// =============================================================================
import * as S from "./scuola.js";
import { dataLunga, giorniTra } from "./cervello.js";
import { kv, scadenze, voti, carte, MASSIMO } from "./dati.js";
import { creaPannelli } from "./pannelli.js";
import { creaMappe } from "./mappeui.js";

const $ = (id) => document.getElementById(id);
const SCHEDE = ["stScadenze", "stVoti", "stCarte", "stMappe", "stOrario", "stListe"];

export function creaStudio({ el, bott, svgIcon, toast: avvisa, chiedi, vista, attivita, memoria, premia, sfida, ascolta, condividi }) {
  let avviso = null; const toast = (t, ms) => { if (avviso) avviso.remove(); avviso = avvisa(t, ms); };   // uno alla volta
  const dati = { scadenze: [], voti: [], carte: [], obiettivi: {} }; let esame = null, giornoVisto = "", coperto = false;
  const materie = () => [...new Set(dati.voti.map((v) => v.materia))], mazzi = () => [...new Set(dati.carte.map((c) => c.mazzo))].sort((a, b) => a.localeCompare(b, "it"));
  const cestino = (nome, fn) => { const b = bott("", fn, "via"); b.setAttribute("aria-label", nome); b.appendChild(svgIcon("i-trash")); return b; };
  const vuoto = (t) => el("p", "vuoto", t);
  const prova = (f) => async (...a) => { try { await f(...a); } catch (e) { toast("Non salvato: " + (e && e.message || e), 4200); attivita(String(e && e.message || e), "bad"); } };

  async function ricarica() { [dati.scadenze, dati.voti, dati.carte, dati.obiettivi] = await Promise.all([scadenze.tutte(), voti.tutte(), carte.tutte(), kv.leggi("obiettivi", {})]); await pannelli.ricarica(); await mappe.ricarica(); disegna(); }
  const pannelli = creaPannelli({ el, bott, toast, chiedi, prova, cestino, premia, scadenze: () => dati.scadenze });
  const mappe = creaMappe({ el, bott, toast, chiedi, attivita, premia, prova, cestino, condividi: (f) => condividi(f.name, f, f.type), vaiA: () => { scheda("stMappe"); vista("studio"); },
    salvaCarte: async (v, titolo) => { const m = S.materia(titolo, mazzi()) || titolo.toLowerCase().slice(0, 40), nuove = v.filter((c) => !dati.carte.some((y) => y.mazzo === m && y.domanda === c.domanda && y.risposta === c.risposta)); if (!nuove.length) return "Queste carte ci sono già in " + m; await carte.aggiungi(nuove.map((c) => ({ mazzo: m, ...c }))); await ricarica(); return `${nuove.length === 1 ? "1 carta salvata" : nuove.length + " carte salvate"} in ${m}`; } });
  function disegna() { giornoVisto = S.giornoChiave(new Date()); striscia(); disegnaScadenze(); disegnaVoti(); if (!esame) disegnaCarte(); }

  // ---------------------------------------------------------------- striscia in cima alla chat
  function striscia() {
    const oggi = new Date(), v = S.prossime(dati.scadenze, oggi), b = $("scadBar"); b.hidden = !v.length; if (!v.length) return;
    b.replaceChildren(svgIcon("i-cal"), ...v.slice(0, 2).map((s) => { const g = S.daChiave(s.data), r = el("span", "sc" + (giorniTra(oggi, g) <= 1 ? " presto" : "")); r.append(el("b", "", S.quando(g, oggi)), el("span", "", s.testo)); return r; }), ...(v.length > 2 ? [el("small", "", "+" + (v.length - 2))] : []));
    b.setAttribute("aria-label", "Scadenze: " + v.slice(0, 2).map((s) => s.testo + " " + S.quando(S.daChiave(s.data), oggi)).join(", ") + (v.length > 2 ? ` e altre ${v.length - 2}` : ""));
  }
  $("scadBar").onclick = () => { scheda("stScadenze"); vista("studio"); };

  // ---------------------------------------------------------------- schede
  const T = SCHEDE.map((p) => document.querySelector(`[data-studio=${p}]`));
  function scheda(p) { if (!SCHEDE.includes(p)) p = SCHEDE[0]; T.forEach((t) => { const on = t.dataset.studio === p; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; $(t.dataset.studio).hidden = !on; if (on && t.offsetWidth) t.scrollIntoView({ block: "nearest", inline: "nearest" }); }); memoria.set("tobyStudio", p); }
  T.forEach((t, i) => { t.onclick = () => scheda(t.dataset.studio); t.onkeydown = (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); const n = T[(i + d + T.length) % T.length]; scheda(n.dataset.studio); n.focus(); } }; });

  // ---------------------------------------------------------------- scadenze
  function rigaScadenza(s, oggi) {
    const g = S.daChiave(s.data), n = giorniTra(oggi, g), li = el("li", "riga" + (n < 0 ? " passata" : n <= 1 ? " presto" : "")), t = el("div", "testo"), conto = el("div", "conto");
    conto.append(...(n < 0 || n > 1 ? [el("b", "", String(Math.abs(n))), el("small", "", Math.abs(n) === 1 ? "giorno fa" : n < 0 ? "giorni fa" : "giorni")] : [el("b", "parola", n ? "domani" : "oggi")])); t.append(el("b", "", s.testo), el("small", "", dataLunga(g, g.getFullYear() !== oggi.getFullYear())));
    li.append(conto, t, cestino("Togli " + s.testo, prova(async () => { if (await chiedi(`Tolgo questa scadenza?\n«${s.testo}», ${dataLunga(g)}`, "Togli")) { await scadenze.togli(s.id); await ricarica(); } }))); return li;
  }
  function disegnaScadenze() {
    const oggi = new Date(), k = S.giornoChiave(oggi), dopo = S.prossime(dati.scadenze, oggi), prima = S.inOrdine(dati.scadenze).filter((s) => s.data < k).reverse(), box = $("scadLista"), ul = (v) => { const u = el("ul", "righe"); u.append(...v.map((s) => rigaScadenza(s, oggi))); return u; };
    box.replaceChildren(dopo.length ? ul(dopo) : vuoto("Nessuna scadenza. Aggiungila qui sopra, oppure scrivi a Toby «verifica di storia giovedì»."));
    if (prima.length) { const d = el("details", "blocco"); d.append(el("summary", "", `Passate (${prima.length})`), ul(prima), bott("Togli tutte le passate", prova(async () => { if (await chiedi(prima.length === 1 ? "Tolgo la scadenza passata?" : `Tolgo le ${prima.length} scadenze passate?`, "Togli")) { await scadenze.togli(prima.map((s) => s.id)); await ricarica(); } }))); box.appendChild(d); }
  }
  $("scadForm").addEventListener("submit", prova(async (e) => {
    e.preventDefault(); const testo = $("scadTesto").value.replace(/\s+/g, " ").trim(), data = $("scadData").value; if (!testo) { $("scadTesto").focus(); toast("Scrivi cosa devi fare"); return; } if (!S.daChiave(data)) { $("scadData").focus(); toast("Scegli il giorno"); return; }
    if (data < S.giornoChiave(new Date())) { toast("Quel giorno è già passato"); return; } await scadenze.aggiungi({ testo: S.maiuscola(testo).slice(0, 120), data }); $("scadTesto").value = ""; $("scadData").value = ""; premia("scadenza"); await ricarica(); toast("Scadenza segnata");
  }));

  // ---------------------------------------------------------------- voti
  const nomeQuarto = (v) => { const i = Math.floor(v), r = v - i; return r === .25 ? `${i}+` : r === .5 ? `${i}½` : r === .75 ? `${i + 1}−` : String(i); };
  { const s = $("votoVal"); for (let v = 10; v >= 1; v -= .25) { const o = el("option", "", nomeQuarto(v) + (v % 1 ? `  (${S.scriviVoto(v)})` : "")); o.value = v; s.appendChild(o); } }
  function disegnaVoti() {
    const g = S.perMateria(dati.voti), box = $("votiLista"); $("materie").replaceChildren(...[...new Set([...g.map((x) => x.materia), "italiano", "matematica", "inglese", "storia", "geografia", "scienze", "fisica", "arte"])].map((m) => { const o = el("option"); o.value = S.maiuscola(m); return o; }));
    if (!g.length) { box.replaceChildren(vuoto("Ancora nessun voto. Aggiungilo qui sopra, oppure scrivi a Toby «7 in mate».")); return; }
    const tot = el("p", "totale", "Media tra le materie "); tot.appendChild(el("b", "", S.scriviVoto(S.media(g.map((x) => x.media)))));
    box.replaceChildren(...(g.length > 1 ? [tot] : []), ...g.map((x) => {
      const c = el("section", "materia"), h = el("div", "capo"), v = x.voti.map((y) => y.voto), ob = dati.obiettivi[x.materia] || S.obiettivoNaturale(x.media), chip = el("div", "voti"); h.append(el("h4", "", S.maiuscola(x.materia)), el("b", "media" + (x.media < 6 ? " sotto" : ""), S.scriviVoto(x.media)));
      chip.append(...x.voti.map((y) => { const b = bott(S.scriviVoto(y.voto), prova(async () => { if (await chiedi(`Tolgo questo voto?\n${S.maiuscola(y.materia)}: ${S.scriviVoto(y.voto)}, ${dataLunga(S.daChiave(y.data))}`, "Togli")) { await voti.togli(y.id); await ricarica(); } }), y.voto < 6 ? "sotto" : ""); b.setAttribute("aria-label", `Voto ${S.scriviVoto(y.voto)} del ${dataLunga(S.daChiave(y.data))}: tocca per toglierlo`); return b; }));
      const r = el("label", "obiettivo", "Obiettivo "), s = el("select"); for (let o = 10; o >= 4; o -= .5) { const e = el("option", "", S.scriviVoto(o)); e.value = o; s.appendChild(e); } if (![...s.options].some((o) => +o.value === ob)) { const e = el("option", "", S.scriviVoto(ob)); e.value = ob; s.prepend(e); } s.value = ob; s.setAttribute("aria-label", "Obiettivo in " + x.materia);
      s.onchange = prova(async () => { dati.obiettivi = { ...dati.obiettivi, [x.materia]: +s.value }; await kv.scrivi("obiettivi", dati.obiettivi); disegnaVoti(); }); r.appendChild(s); c.append(h, chip, r, el("p", "serve", S.fraseServe(v, ob, true))); return c;
    }), el("p", "hint", "Tocca un voto per toglierlo. Nella media pesano tutti uguale."));
  }
  $("votoForm").addEventListener("submit", prova(async (e) => {
    e.preventDefault(); const t = $("votoMat").value.replace(/\s+/g, " ").trim().slice(0, 40), v = +$("votoVal").value; if (!t) { $("votoMat").focus(); toast("Scrivi la materia"); return; } if (!v) { $("votoVal").focus(); toast("Scegli il voto"); return; }
    const m = S.materia(t, materie()) || t.toLowerCase(); await voti.aggiungi({ materia: m, voto: v, data: S.giornoChiave(new Date()) }); $("votoVal").value = ""; premia("voto"); await ricarica(); toast(`${S.scriviVoto(v)} in ${m}: media ${S.scriviVoto(S.media(dati.voti.filter((x) => x.materia === m).map((x) => x.voto)))}`, 3000);
  }));

  // ---------------------------------------------------------------- interrogazioni
  function disegnaCarte() {
    $("esame").hidden = true; $("carteCasa").hidden = false; const oggi = new Date(), pronte = S.daRipassare(dati.carte, oggi).length, box = $("carteLista"), M = mazzi();
    $("mazzi").replaceChildren(...M.map((m) => { const o = el("option"); o.value = S.maiuscola(m); return o; }));
    if (!M.length) { box.replaceChildren(vuoto("Ancora nessuna domanda. Scrivine qualcuna qui sotto e Toby ti interroga: quelle che sbagli tornano prima, quelle che sai tornano dopo qualche giorno.")); return; }
    const via = bott(pronte ? `Interrogami (${pronte})` : "Ripassa lo stesso", () => interroga(null), "primary"); via.id = "interrogaTutto"; const capo = el("div", "due-bottoni"); capo.append(via, bott("Sfida lampo", () => sfida()), bott("Ripasso ad alta voce", () => ascolta(""), "tutto"));
    box.replaceChildren(el("p", "totale", pronte ? (pronte === 1 ? "1 carta da ripassare oggi" : `${pronte} carte da ripassare oggi`) : "Per oggi hai ripassato tutto."), capo, ...M.map((m) => {
      const v = dati.carte.filter((c) => c.mazzo === m), n = S.daRipassare(v, oggi).length, d = el("details", "blocco mazzo"), s = el("summary"), u = el("ul", "righe"); s.append(el("b", "", S.maiuscola(m)), el("small", "", `${v.length === 1 ? "1 carta" : v.length + " carte"}${n ? ` · ${n} per oggi` : ""}`));
      u.append(...v.map((c) => { const li = el("li", "riga"), t = el("div", "testo"); t.append(el("b", "", c.domanda), el("small", "", c.risposta)); li.append(t, cestino("Togli la carta " + c.domanda, prova(async () => { if (await chiedi(`Tolgo questa carta?\n«${c.domanda}»`, "Togli")) { await carte.togli(c.id); await ricarica(); } }))); return li; }));
      d.append(s, bott("Interrogami in " + m, () => interroga(m)), bott("Ad alta voce", () => ascolta(m)), u); return d;
    }));
  }
  $("cartaForm").addEventListener("submit", prova(async (e) => {
    e.preventDefault(); const mt = $("cartaMazzo").value.replace(/\s+/g, " ").trim().slice(0, 40), m = mt ? S.materia(mt, mazzi()) || mt.toLowerCase() : "generale", d = $("cartaD").value.trim().slice(0, 300), r = $("cartaR").value.trim().slice(0, 600);
    if (!d || !r) { $(d ? "cartaR" : "cartaD").focus(); toast(d ? "Manca la risposta" : "Manca la domanda"); return; } await carte.aggiungi({ mazzo: m, domanda: d, risposta: r }); $("cartaD").value = $("cartaR").value = ""; $("cartaD").focus(); await ricarica(); toast("Carta salvata in " + m);
  }));
  async function salvaCarte(testo, mazzo) {   // da una foto: righe "domanda = risposta"
    const mt = String(mazzo || "").replace(/\s+/g, " ").trim().slice(0, 40), m = mt ? S.materia(mt, mazzi()) || mt.toLowerCase() : "generale", { carte: nuove, scartate } = S.carteDaTesto(testo);
    if (!nuove.length) return { errore: "Scrivi una carta per riga: domanda = risposta." }; if (scartate.length) return { errore: `In ${scartate.length === 1 ? "questa riga" : "queste righe"} manca « = »: ${scartate.slice(0, 2).join(" / ").slice(0, 120)}` }; if (dati.carte.length + nuove.length > MASSIMO) return { errore: "Hai troppe carte." };
    await carte.aggiungi(nuove.map((c) => ({ mazzo: m, ...c }))); await ricarica(); return { detto: `${nuove.length === 1 ? "1 carta salvata" : nuove.length + " carte salvate"} in ${m}` };
  }
  $("carteTante").onclick = prova(async () => {
    const mt = $("cartaMazzo").value.replace(/\s+/g, " ").trim().slice(0, 40), m = mt ? S.materia(mt, mazzi()) || mt.toLowerCase() : "generale", { carte: nuove, scartate } = S.carteDaTesto($("carteTesto").value); if (!nuove.length) { toast("Scrivi una carta per riga: domanda = risposta", 3400); return; }
    if (dati.carte.length + nuove.length > MASSIMO) { toast("Sono troppe carte"); return; } await carte.aggiungi(nuove.map((c) => ({ mazzo: m, ...c }))); $("carteTesto").value = scartate.join("\n"); await ricarica(); toast(`${nuove.length === 1 ? "1 carta salvata" : nuove.length + " carte salvate"} in ${m}` + (scartate.length ? `. ${scartate.length === 1 ? "1 riga" : scartate.length + " righe"} senza «=» da sistemare` : ""), 3600);
  });
  function interroga(mazzo, scelte) {
    const v = scelte || dati.carte.filter((c) => !mazzo || c.mazzo === mazzo); if (!v.length) { toast("Qui non ci sono carte"); return false; }
    const pronte = scelte ? v : S.daRipassare(v, new Date()); esame = { mazzo, fila: S.mescola(pronte.length ? pronte : v), tot: 0, fatte: 0, giuste: 0, sbagliate: [] }; esame.tot = esame.fila.length; scheda("stCarte"); vista("studio"); domanda(); return true;
  }
  function domanda() {
    const x = $("esame"), e = esame; $("carteCasa").hidden = true; x.hidden = false; if (!e.fila.length) return fine(); const c = e.fila[0], ripeti = e.sbagliate.includes(c.id); coperto = true;
    const barra = el("div", "avanti"); barra.appendChild(el("i")).style.width = 100 * e.fatte / e.tot + "%";
    const ris = el("p", "risposta", c.risposta); ris.hidden = true; ris.tabIndex = -1; const mostra = bott("Mostra la risposta", () => { if (!coperto) return; coperto = false; ris.hidden = false; mostra.hidden = true; giudizio.hidden = false; ris.focus({ preventScroll: true }); }, "primary"), giudizio = el("div", "giudizio"); giudizio.hidden = true;
    giudizio.append(bott("Non la sapevo", () => segna(false), "danger"), bott("La sapevo", () => segna(true), "primary"));
    x.replaceChildren(barra, el("p", "hint", `${S.maiuscola(c.mazzo)} · ${ripeti ? "di nuovo" : `${e.fatte + 1} di ${e.tot}`}`), el("p", "domanda", c.domanda), ris, mostra, giudizio, bott("Smetti", () => { esame = null; ricarica(); }, "smetti")); x.scrollTop = 0; $("stCarte").scrollTop = 0;
  }
  const segna = prova(async (giusta) => {
    if (coperto || !esame) return; coperto = true; const e = esame, c = e.fila.shift(), ripeti = e.sbagliate.includes(c.id), oggi = new Date(), attesa = !c.prossima || c.prossima <= S.giornoChiave(oggi);
    if (!ripeti) { e.fatte++; if (giusta) e.giuste++; else e.sbagliate.push(c.id); }
    const n = !giusta || attesa ? S.dopoRisposta(c, giusta, oggi) : null, nuova = { ...c, ...n }; if (n) dati.carte = dati.carte.map((y) => (y.id === c.id ? nuova : y)); if (!giusta) e.fila.push(nuova); domanda(); if (!ripeti) premia("ripasso"); if (n) await carte.cambia(c.id, n);
  });
  function fine() {
    const x = $("esame"), e = esame, no = dati.carte.filter((c) => e.sbagliate.includes(c.id)), u = el("ul", "righe"); esame = null; attivita(`Interrogazione finita: ${e.giuste} su ${e.tot}`);
    u.append(...no.map((c) => { const li = el("li", "riga"), t = el("div", "testo"); t.append(el("b", "", c.domanda), el("small", "", c.risposta)); li.appendChild(t); return li; }));
    x.replaceChildren(el("p", "esito", `${e.giuste} su ${e.tot}`), el("p", "hint", !no.length ? "Le sapevi tutte. Te le richiedo tra qualche giorno." : "Queste non le sapevi al primo colpo. Domani te le richiedo:"), u, ...(no.length ? [bott("Riprova queste", () => interroga(e.mazzo, no))] : []), bott("Fine", () => ricarica(), "primary"));
  }

  let vecchia = memoria.get("tobyStudio", SCHEDE[0]); scheda(vecchia);
  return {
    ricarica, interroga, scheda,
    ogniTanto: () => { if (giornoVisto && giornoVisto !== S.giornoChiave(new Date())) { disegna(); pannelli.disegna(); return true; } return false; },      // a mezzanotte i giorni cambiano
    mappe, salvaCarte, carte: () => dati.carte, perGiro: () => ({ scuola: { scadenze: S.prossime(dati.scadenze, new Date()), materie: materie(), mazzi: mazzi(), ...pannelli.dati() }, prossime: S.perIlModello(dati.scadenze, new Date()), obiettivi: dati.obiettivi }),
  };
}
