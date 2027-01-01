// =============================================================================
//  TEMI TUTTI TUOI SULLO SCHERMO: crearli, usarli, cambiarli
// =============================================================================
//  Le regole e i colori stanno in temi.js. Mentre provi i colori la pagina cambia
//  subito; se chiudi senza salvare torna com'era.
// =============================================================================
import * as T from "./temi.js";
import { inFila, kv } from "./dati.js";
import { perSfondo } from "./immagini.js";

const $ = (id) => document.getElementById(id), VARI = ["--acc2", "--acc3", "--bg0", "--bg1", "--panel", "--line", "--user"];
export function creaTemi({ el, bott, toast, chiedi, attivita, memoria, scena, rivesti }) {
  let lista = [], bozza = null, modifica = null, prima = null; const d = $("temaDlg"), attivo = () => lista.find((t) => t.id === memoria.get("tobyTema", "")) || null;
  const corrente = () => bozza || attivo(), modo = () => (memoria.get("tobyMode", "scuro") === "chiaro" ? "chiaro" : "scuro");
  async function salva(f) { await inFila(async () => { const v = f(await leggi()); await kv.scrivi("temi", v); lista = v; }); menu(); }
  const leggi = async () => (await kv.leggi("temi", [])).map((t) => { const s = T.sano(t); return s && { ...s, id: String(t.id) }; }).filter(Boolean);

  // Mette addosso alla pagina il tema (o toglie tutto se non ce n'e' uno tuo). La chiama applyLook.
  function vesti(b, m) {
    const t = corrente(), s = b.style, f = $("sfondo"); VARI.forEach((v) => s.removeProperty(v)); delete b.dataset.sfondo; f.style.backgroundImage = f.style.filter = ""; f.style.removeProperty("--velo"); scena.setMoto(t ? t.velocita : 1, t ? t.animato : true); if (!t) return false;
    const c = T.colori({ ...t, modo: m }); s.setProperty("--acc", c.acc); s.setProperty("--on-acc", c.suAcc); s.setProperty("--acc2", c.acc2); s.setProperty("--acc3", c.acc3); s.setProperty("--user", `color-mix(in srgb, ${c.acc} 17%, transparent)`);
    if (t.sfondo === "colore") { s.setProperty("--bg0", c.bg0); s.setProperty("--bg1", c.bg1); s.setProperty("--panel", `color-mix(in srgb, ${c.bg1} 84%, transparent)`); s.setProperty("--line", `color-mix(in srgb, ${c.acc} 26%, transparent)`); }
    if (t.sfondo === "foto") { b.dataset.sfondo = "foto"; f.style.backgroundImage = `url("${t.foto}")`; f.style.filter = t.sfoca ? `blur(${t.sfoca}px)` : ""; f.style.setProperty("--velo", t.velo + "%"); }
    return true;
  }
  function menu() {
    const s = $("theme"), g = $("temiMiei"); g.replaceChildren(...lista.map((t) => { const o = el("option", "", t.nome); o.value = "mio:" + t.id; return o; })); g.hidden = !lista.length; const a = attivo(); s.value = a ? "mio:" + a.id : document.body.dataset.theme;
  }
  function usa(id) { const t = lista.find((x) => x.id === id); if (!t) return false; memoria.set("tobyTema", id); memoria.set("tobyMode", t.modo); rivesti(t.base); return true; }
  function torna() { bozza = null; if (!prima) return; memoria.set("tobyMode", prima.modo); rivesti(prima.base); prima = null; }

  // ---------------------------------------------------------------- finestra
  function campo(nome, x) { const l = el("label", "campo", nome); l.appendChild(x); return l; }
  const scelta = (voci, v, fn) => { const s = el("select"); voci.forEach(([k, n]) => { const o = el("option", "", n); o.value = k; s.appendChild(o); }); s.value = v; s.onchange = () => fn(s.value); return s; };
  const ingresso = (tipo, v, fn, x = {}) => { const i = el("input"); i.type = tipo; Object.assign(i, x); i.value = v; i.oninput = () => fn(i.value); return i; };
  const mostra = () => { memoria.set("tobyMode", bozza.modo); rivesti(bozza.base); const p = $("temaProva"); if (p) p.className = "tema-prova" + (bozza.sfondo === "foto" ? " foto" : ""); if (p) { p.style.backgroundImage = bozza.sfondo === "foto" ? `url("${bozza.foto}")` : ""; p.style.setProperty("--velo", bozza.velo + "%"); } };

  function elenco() {
    bozza = null; modifica = null; $("temaTitolo").textContent = "I tuoi temi"; const a = attivo();
    $("temaCorpo").replaceChildren(...(lista.length ? lista.map((t) => {
      const r = el("div", "tema-riga" + (a && a.id === t.id ? " on" : "")), b = bott("", () => { usa(t.id); elenco(); }, "tema-nome"), c = T.colori(t), m = el("i", "tema-macchia"); m.style.background = t.sfondo === "foto" ? `center/cover url("${t.foto}")` : `linear-gradient(135deg, ${c.acc} 50%, ${c.acc2} 50%)`; m.setAttribute("aria-hidden", "true");
      b.append(m, el("span", "", t.nome), ...(a && a.id === t.id ? [el("small", "", "in uso")] : [])); b.setAttribute("aria-pressed", String(!!a && a.id === t.id)); const x = bott("Modifica", () => apriEditor(t)); x.setAttribute("aria-label", "Modifica il tema " + t.nome); r.append(b, x); return r;
    }) : [el("p", "hint", "Scegli colori, sfondo (anche una tua foto) e velocità delle animazioni. Il tema resta nel telefono.")]),
    (() => { const r = el("div", "row"); if (a) r.appendChild(bott("Torna a " + T.BASI[a.base], () => { memoria.set("tobyTema", ""); rivesti(a.base); menu(); elenco(); })); if (lista.length < T.MASSIMO_TEMI) r.appendChild(bott("Nuovo tema", () => apriEditor(null), "primary")); return r; })());
  }

  function apriEditor(t) {
    const a = attivo(); prima = { base: document.body.dataset.theme, modo: modo() }; modifica = t ? t.id : null; bozza = { ...T.NUOVO, ...(t || { base: prima.base, modo: prima.modo, ...(a ? { colore: a.colore, colore2: a.colore2 } : {}) }) }; $("temaTitolo").textContent = t ? "Modifica tema" : "Nuovo tema"; disegna();
  }
  function disegna() {
    const c = $("temaCorpo"), su = (k) => (v) => { bozza[k] = v; mostra(); }, num = (k) => (v) => { bozza[k] = +v; mostra(); }, prova = el("div", "tema-prova"); prova.id = "temaProva"; prova.setAttribute("aria-hidden", "true"); prova.append(el("p", "tu", "Ciao Toby!"), el("p", "", "Eccomi, ti piaccio così?"));
    const nome = ingresso("text", bozza.nome, (v) => (bozza.nome = v), { maxLength: 24, placeholder: "Es. Mare", autocomplete: "off" }), extra = [], err = el("p", "errore"); err.setAttribute("role", "status");
    if (bozza.sfondo === "colore") extra.push(campo("Colore dello sfondo", ingresso("color", bozza.tinta, su("tinta"))), el("p", "hint", "Se serve lo scurisco o lo schiarisco, così il testo si legge."));
    if (bozza.sfondo === "foto") extra.push(campo("Scurisci o schiarisci la foto", ingresso("range", bozza.velo, num("velo"), { min: 0, max: 90, step: 5 })), campo("Sfocatura", ingresso("range", bozza.sfoca, num("sfoca"), { min: 0, max: 20, step: 1 })));
    const file = ingresso("file", "", () => {}, { accept: "image/*", hidden: true }); file.oninput = null; file.onchange = async () => { const f = file.files[0]; if (!f || !bozza) return; try { const foto = await perSfondo(f, T.MASSIMA_FOTO); if (!bozza) return; Object.assign(bozza, { foto, sfondo: "foto" }); } catch (e) { err.textContent = "Foto non usata: " + e.message + "."; return; } disegna(); };
    const foto = el("label", "filebtn", bozza.foto ? "Cambia foto" : "Scegli una foto"); foto.appendChild(file);
    const anima = ingresso("checkbox", "", () => {}); anima.checked = bozza.animato; anima.oninput = () => { bozza.animato = anima.checked; mostra(); }; const sp = el("label", "spunta"); sp.append(anima, " Animazioni sullo sfondo");
    const riga = el("div", "row"); if (modifica) riga.appendChild(bott("Elimina", elimina, "danger")); riga.append(bott("Annulla", () => { torna(); elenco(); }), bott("Salva", () => conferma(err), "primary"));
    c.replaceChildren(prova, campo("Nome", nome), (() => { const g = el("div", "due"); g.append(campo("Stile", scelta(Object.entries(T.BASI), bozza.base, su("base"))), campo("Luce", scelta([["scuro", "Scuro"], ["chiaro", "Chiaro"]], bozza.modo, su("modo"))), campo("Colore principale", ingresso("color", bozza.colore, su("colore"))), campo("Secondo colore", ingresso("color", bozza.colore2, su("colore2")))); return g; })(),
      campo("Sfondo", scelta([["tema", "Quello dello stile"], ["colore", "Un colore"], ...(bozza.foto ? [["foto", "La tua foto"]] : [])], bozza.sfondo, (v) => { bozza.sfondo = v; disegna(); })), foto, ...extra, campo("Velocità delle animazioni", ingresso("range", bozza.velocita, num("velocita"), { min: .2, max: 3, step: .2 })), sp, err, riga); mostra();
  }
  async function conferma(err) {
    const s = T.sano(bozza); if (!s) { err.textContent = "Dai un nome al tema."; $("temaCorpo").querySelector("input[type=text]").focus(); return; }
    if (Object.hasOwn(T.BASI, s.nome.toLowerCase()) || lista.some((t) => t.id !== modifica && t.nome.toLowerCase() === s.nome.toLowerCase())) { err.textContent = "C'è già un tema con questo nome."; return; }
    const id = modifica || "t" + Date.now().toString(36); try { await salva((v) => (modifica ? v.map((t) => (t.id === id ? { ...s, id } : t)) : [...v, { ...s, id }].slice(0, T.MASSIMO_TEMI))); } catch (e) { err.textContent = "Tema non salvato: " + (e && e.message || e); return; }
    bozza = null; prima = null; usa(id); menu(); toast("Tema salvato: " + s.nome); attivita("Tema salvato: " + s.nome); elenco();
  }
  async function elimina() {
    const id = modifica, t = lista.find((x) => x.id === id); if (!t || !await chiedi(`Elimino il tema «${t.nome}»? Non si può recuperare.`, "Elimina")) return; const era = (attivo() || {}).id === id;
    try { await salva((v) => v.filter((x) => x.id !== id)); } catch (e) { toast("Tema non eliminato: " + (e && e.message || e)); return; } torna(); if (era) { memoria.set("tobyTema", ""); rivesti(t.base); } menu(); toast("Tema eliminato"); elenco();
  }
  $("temaClose").onclick = () => d.close(); d.addEventListener("close", () => { if (bozza) torna(); menu(); });
  return {
    vesti, menu, usa, corrente, perGiro: () => lista.map((t) => ({ id: t.id, nome: t.nome })),
    lascia: () => memoria.set("tobyTema", ""), apri: (nuovo) => { elenco(); if (nuovo && lista.length < T.MASSIMO_TEMI) apriEditor(null); if (!d.open) d.showModal(); },
    async ricarica() { lista = await leggi(); menu(); if (attivo()) rivesti(document.body.dataset.theme); },
  };
}
