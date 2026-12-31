// =============================================================================
//  SCHEDE "ORARIO" E "LISTE" DELLA SEZIONE STUDIO
// =============================================================================
//  Frasi e regole stanno in giornata.js, i dati in dati.js: qui solo la pagina.
// =============================================================================
import * as G from "./giornata.js";
import { giornoChiave, maiuscola, pulisci } from "./scuola.js";
import { GIORNI } from "./cervello.js";
import { inFila, kv, liste } from "./dati.js";

const $ = (id) => document.getElementById(id);
export function creaPannelli({ el, bott, toast, chiedi, prova, cestino, premia, scadenze }) {
  let voci = [], orario = {}, materiale = {}, fatto = null; const aperti = new Set();
  const spunta = (testo, sotto, si, fn) => {   // riga con la casella: tocchi tutta la riga
    const li = el("li", "riga spunta" + (si ? " fatta" : "")), b = bott("", fn), q = el("span", "quadro", si ? "✓" : ""), t = el("span", "testo"); q.setAttribute("aria-hidden", "true"); t.append(el("b", "", testo), ...(sotto ? [el("small", "", sotto)] : []));
    b.setAttribute("role", "checkbox"); b.setAttribute("aria-checked", String(si)); b.append(q, t); li.appendChild(b); return li;
  };

  // ---------------------------------------------------------------- zaino e orario
  function disegnaOrario() {
    const box = $("zainoBox"), oggi = new Date(), g = G.prossimaScuola(orario, oggi);
    if (!g) box.replaceChildren(el("p", "vuoto", "Scrivi qui sotto le materie di ogni giorno: Toby ti prepara la lista per lo zaino. Puoi anche dirglielo in chat: «lunedì ho mate, 2 ore di storia e arte»."));
    else {
      const v = G.zaino(orario, materiale, g), k = giornoChiave(g), si = new Set(G.spuntate(fatto, g)), imp = scadenze().filter((s) => s.data === k), u = el("ul", "righe"), resta = v.filter((x) => !si.has(x.materia)).length, c = el("section", "materia zaino");
      u.append(...v.map((x) => spunta(maiuscola(x.materia), x.serve, si.has(x.materia), prova(async () => {
        let pronto = false; await inFila(async () => { const f = new Set(G.spuntate(await kv.leggi("zaino", null), g)); if (f.has(x.materia)) f.delete(x.materia); else { f.add(x.materia); pronto = v.every((y) => f.has(y.materia)); } fatto = { data: k, fatte: [...f] }; await kv.scrivi("zaino", fatto); });
        disegnaOrario(); if (pronto) { toast("Zaino pronto!"); premia("zaino"); }
      }))));
      const h = el("div", "capo"); h.append(el("h4", "", "Zaino per " + G.nomeGiorno(g)), el("small", "", resta ? `${resta} su ${v.length}` : "pronto")); c.append(h, u, ...(imp.length ? [el("p", "serve", "Quel giorno hai: " + imp.map((s) => s.testo).join(", ") + ".")] : [])); box.replaceChildren(c);
    }
    if (!$("settimana").contains(document.activeElement)) disegnaSettimana();
  }
  function disegnaSettimana() {
    $("settimana").replaceChildren(...[1, 2, 3, 4, 5, 6].map((g) => {
      const l = el("label", "giorno"), i = el("input"), n = (orario[g] || []).length; i.type = "text"; i.value = G.raggruppa(orario[g]).map((x) => (x.ore > 1 ? `${x.ore} ore di ` : "") + x.materia).join(", "); i.placeholder = g === 6 ? "Niente scuola" : "Es. mate, 2 ore di storia, arte"; i.maxLength = 400; i.autocomplete = "off"; i.enterKeyHint = "done"; i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); };
      i.onchange = prova(async () => {
        const t = pulisci(i.value), ore = t ? G.leggiMaterie(t, true, Object.values(orario).flat()) : []; if (!ore) { toast(`${maiuscola(GIORNI[g])}: scrivi le materie separate da virgole (massimo ${G.ORE_MASSIME} ore)`, 4200); return; }
        await inFila(async () => { orario = { ...await kv.leggi("orario", {}), [g]: ore }; await kv.scrivi("orario", orario); }); toast(`${maiuscola(GIORNI[g])} salvato`); setTimeout(disegnaOrario, 0);
      });
      const s = el("span"); s.append(el("b", "", maiuscola(GIORNI[g])), el("small", "", n ? (n === 1 ? "1 ora" : n + " ore") : "")); l.append(s, i); return l;
    }));
    const M = [...new Set(Object.values(orario).flat())].sort((a, b) => a.localeCompare(b, "it")); $("materialeBox").hidden = !M.length;
    $("materiale").replaceChildren(...M.map((m) => { const l = el("label", "giorno"), i = el("input"); i.type = "text"; i.value = materiale[m] || ""; i.placeholder = "Es. libro e quaderno"; i.maxLength = 120; i.autocomplete = "off"; i.enterKeyHint = "done"; i.onkeydown = (e) => { if (e.key === "Enter") i.blur(); }; i.onchange = prova(async () => { await inFila(async () => { materiale = { ...await kv.leggi("materiale", {}) }; const t = pulisci(i.value); if (t) materiale[m] = t; else delete materiale[m]; await kv.scrivi("materiale", materiale); }); toast("Salvato"); setTimeout(disegnaOrario, 0); }); l.append(el("b", "", maiuscola(m)), i); return l; }));
  }

  // ---------------------------------------------------------------- liste
  function disegnaListe() {
    $("listeBox").replaceChildren(...G.nomiListe(voci).map((nome) => {
      const v = G.vociDi(voci, nome), si = v.filter((x) => x.fatta), c = el("section", "materia"), h = el("div", "capo"), f = el("form", "inriga"), i = el("input"), b = el("button", "primary", "+"); h.append(el("h4", "", maiuscola(nome)), el("small", "", v.length ? `${v.length - si.length} da ${nome === "spesa" ? "prendere" : "fare"}` : "vuota"));
      i.type = "text"; i.maxLength = 200; i.placeholder = nome === "spesa" ? "Es. latte, pane" : "Aggiungi"; i.setAttribute("aria-label", "Aggiungi a " + nome); i.autocomplete = "off"; b.type = "submit"; b.setAttribute("aria-label", "Aggiungi a " + nome); f.append(i, b);
      f.addEventListener("submit", prova(async (e) => { e.preventDefault(); const x = G.dividi(i.value, nome); if (!x.length) { i.focus(); return; } await liste.aggiungi(x.map((t) => ({ lista: nome, testo: t, fatta: false }))); premia("lista"); await ricarica(); const n = [...$("listeBox").querySelectorAll("form input")][G.nomiListe(voci).indexOf(nome)]; if (n) n.focus(); }));
      const riga = (x) => { const li = spunta(x.testo, "", !!x.fatta, prova(async () => { await liste.cambia(x.id, { fatta: !x.fatta }); await ricarica(); })); li.appendChild(cestino("Togli " + x.testo, prova(async () => { if (await chiedi(`Tolgo «${x.testo}» dalla lista ${nome}?`, "Togli")) { await liste.togli(x.id); await ricarica(); } }))); return li; }, u = el("ul", "righe"); u.append(...v.filter((x) => !x.fatta).map(riga)); c.append(h, f, ...(v.length > si.length ? [u] : []));
      if (si.length) { const d = el("details", "blocco"), w = el("ul", "righe"); d.open = aperti.has(nome); d.ontoggle = () => (d.open ? aperti.add(nome) : aperti.delete(nome)); w.append(...si.map(riga)); d.append(el("summary", "", `Spuntate (${si.length})`), w, bott("Togli le spuntate", prova(async () => { if (await chiedi(si.length === 1 ? `Tolgo la voce spuntata da ${nome}?` : `Tolgo le ${si.length} voci spuntate da ${nome}?`, "Togli")) { await liste.togli(si.map((x) => x.id)); await ricarica(); } }))); c.appendChild(d); }
      return c;
    }));
  }
  $("listaForm").addEventListener("submit", prova(async (e) => {
    e.preventDefault(); const n = G.nomeLista($("listaNome").value), x = G.dividi($("listaPrima").value, n); if (!n) { $("listaNome").focus(); toast("Scrivi il nome della lista"); return; } if (!x.length) { $("listaPrima").focus(); toast("Scrivi almeno una cosa da metterci"); return; }
    await liste.aggiungi(x.map((t) => ({ lista: n, testo: t, fatta: false }))); $("listaNome").value = $("listaPrima").value = ""; premia("lista"); await ricarica(); toast("Lista «" + n + "» creata");
  }));

  async function ricarica() { [voci, orario, materiale, fatto] = await Promise.all([liste.tutte(), kv.leggi("orario", {}), kv.leggi("materiale", {}), kv.leggi("zaino", null)]); disegna(); }
  function disegna() { disegnaOrario(); disegnaListe(); }
  return { ricarica, disegna, dati: () => ({ liste: voci, orario }) };
}
