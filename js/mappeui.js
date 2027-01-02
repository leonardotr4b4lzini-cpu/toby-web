// =============================================================================
//  MAPPE SULLO SCHERMO: elenco in Studio, schema da aprire e immagine da salvare
// =============================================================================
import * as M from "./mappe.js";
import { mappe } from "./dati.js";

const $ = (id) => document.getElementById(id), TINTE = [18, 168, 262, 42, 210, 325, 95, 190];
export const colore = (i, chiaro) => `hsl(${TINTE[i % TINTE.length]} ${chiaro ? "62% 33%" : "72% 68%"})`;
export function creaMappe({ el, bott, toast, chiedi, attivita, premia, prova, cestino, salvaCarte, condividi, vaiA }) {
  const d = $("mappaDlg"), corpo = $("mappaCorpo"); let tutte = [], aperta = null, chiusi = new Set();
  const perTitolo = (t) => tutte.find((x) => x.titolo.toLowerCase() === String(t).toLowerCase()), chiaro = () => document.body.dataset.mode === "chiaro";
  async function ricarica() { tutte = await mappe.tutte(); elenco(); }
  function elenco() {
    $("mappeLista").replaceChildren(...(tutte.length ? [...tutte].reverse().map((m) => { const n = M.conta(M.rami(m.testo)), c = el("div", "riga mappa-riga"), b = bott("", () => apri(m.id)); b.append(el("b", "", m.titolo), el("small", "", n === 1 ? "1 ramo" : n + " rami")); c.append(b, cestino("Elimina la mappa " + m.titolo, prova(() => elimina(m)))); return c; }) : [el("p", "vuoto", "Ancora nessuna mappa. Creala qui sotto, oppure scrivi a Toby «mappa: Rivoluzione francese: cause (fame, tasse), fasi, protagonisti».")]));
  }
  async function elimina(m) { if (!await chiedi(`Elimino la mappa «${m.titolo}»? Non si può recuperare.`, "Elimina")) return false; await mappe.togli(m.id); if (aperta === m.id && d.open) d.close(); await ricarica(); return true; }
  async function salva(titolo, testo, id) {
    titolo = titolo.replace(/\s+/g, " ").trim().slice(0, 60); if (!titolo) throw new Error("manca il titolo"); if (!M.rami(testo).length) throw new Error("scrivi almeno un ramo"); const gia = perTitolo(titolo); if (gia && gia.id !== id) throw new Error(`hai già una mappa «${gia.titolo}»`);
    if (id) await mappe.cambia(id, { titolo, testo: testo.slice(0, 6000) }); else { id = (await mappe.aggiungi({ titolo, testo: testo.slice(0, 6000) }))[0].id; attivita("Mappa creata: " + titolo); premia("mappa"); } await ricarica(); return id;
  }

  function albero(v, l, radice, sopra) {
    const u = el("ul", "ramo-lista"); v.forEach((x, i) => {
      const r = l ? radice : i, k = sopra + "/" + i, li = el("li"), su = !chiusi.has(k), b = x.figli.length ? bott("", () => { if (chiusi.has(k)) chiusi.delete(k); else chiusi.add(k); mostra(k); }, "ramo") : el("div", "ramo"); li.style.setProperty("--ramo", colore(r, chiaro())); b.dataset.k = k; b.append(el("span", "", x.t));
      if (x.figli.length) { b.setAttribute("aria-expanded", String(su)); b.appendChild(el("small", "", su ? "−" : "+" + M.conta(x.figli))); } li.appendChild(b); if (x.figli.length && su) li.appendChild(albero(x.figli, l + 1, r, k)); u.appendChild(li);
    }); return u;
  }
  const conFigli = (v, sopra = "") => v.flatMap((x, i) => (x.figli.length ? [sopra + "/" + i, ...conFigli(x.figli, sopra + "/" + i)] : []));
  function mostra(fuoco) {
    const m = tutte.find((x) => x.id === aperta); if (!m) { d.close(); return; } const v = M.rami(m.testo), k = conFigli(v), qualcunoChiuso = k.some((x) => chiusi.has(x)), su = d.scrollTop; $("mappaTitolo").textContent = "Mappa";
    const r = el("div", "mappa-tasti"); r.append(...(k.length ? [bott(qualcunoChiuso ? "Apri tutto" : "Chiudi tutto", () => { chiusi = new Set(qualcunoChiuso ? [] : k); mostra(); })] : []), bott("Modifica", () => scrivi(m)), ...(k.length ? [bott("Fai le carte", prova(async () => { const c = M.carteDaMappa(m.titolo, v), esito = await salvaCarte(c, m.titolo); toast(esito, 3200); }))] : []), bott("Salva immagine", prova(async () => { const f = await immagine(m, v); await condividi(f); }), "primary"));
    corpo.replaceChildren(el("div", "mappa-cima", m.titolo), albero(v, 0, 0, ""), ...(k.length ? [el("p", "hint", "Per ripassare: chiudi tutto, prova a ricordare cosa c'è sotto e poi tocca il ramo.")] : []), r); d.scrollTop = su; if (fuoco) { const b = corpo.querySelector(`[data-k="${fuoco}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  function apri(id) { aperta = id; chiusi = new Set(); if (!d.open) d.showModal(); mostra(); d.scrollTop = 0; }
  function scrivi(m) {
    const t = el("input"), a = el("textarea"), fuori = el("p", "errore"), id = m.id; t.maxLength = 60; t.placeholder = "Titolo"; t.setAttribute("aria-label", "Titolo della mappa"); t.value = m.titolo || ""; a.rows = 10; a.maxLength = 6000; a.setAttribute("aria-label", "Rami, uno per riga"); a.placeholder = "Cause\n- Fame\n- Tasse\nFasi\nProtagonisti"; a.value = m.testo || ""; fuori.setAttribute("role", "status"); $("mappaTitolo").textContent = id ? "Modifica la mappa" : "Nuova mappa";
    const r = el("div", "row"); r.append(bott("Annulla", () => (id ? mostra() : d.close())), bott("Salva", async () => { try { apri(await salva(t.value, a.value, id)); } catch (e) { fuori.textContent = "Non salvata: " + (e && e.message || e) + "."; } }, "primary")); corpo.replaceChildren(t, a, el("p", "hint", "Una riga per ramo. Metti «- » davanti ai rami più piccoli."), fuori, r); d.scrollTop = 0; (t.value ? a : t).focus();
  }

  // L'immagine: titolo al centro e rami ai lati, su un foglio grande quanto serve.
  async function immagine(m, v) {
    const c0 = el("canvas").getContext("2d"), F = getComputedStyle(document.body), fam = F.getPropertyValue("--ui").trim() || "sans-serif", car = (l) => `${l < 2 ? 700 : 500} ${[38, 27, 23, 21][l]}px ${fam}`; try { await document.fonts.load(car(0)); await document.fonts.load(car(2)); } catch { /* va bene il carattere di riserva */ }
    const misura = (t, l) => { c0.font = car(l); const max = [420, 330, 340, 320][l], righe = []; let r = ""; for (let p of t.split(" ")) { while (c0.measureText(p).width > max) { let n = p.length; while (n > 1 && c0.measureText(p.slice(0, n)).width > max) n--; if (r) { righe.push(r); r = ""; } righe.push(p.slice(0, n)); p = p.slice(n); } if (r && c0.measureText(r + " " + p).width > max) { righe.push(r); r = p; } else r = r ? r + " " + p : p; } if (r) righe.push(r); const a = [48, 35, 30, 28][l]; return { righe, a, w: Math.max(...righe.map((x) => c0.measureText(x).width)) + [64, 44, 28, 24][l], h: righe.length * a + [44, 26, 16, 14][l] }; };
    const D = M.disponi(m.titolo, v, misura), k = Math.min(2, 4000 / Math.max(D.W, D.H), Math.sqrt(12e6 / (D.W * D.H))), t = el("canvas"); t.width = Math.round(D.W * k); t.height = Math.round(D.H * k); const c = t.getContext("2d"); c.scale(k, k); c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, D.W, D.H); c.lineCap = "round";
    for (const l of D.linee) { c.strokeStyle = colore(l.ramo, true); c.lineWidth = l.l === 1 ? 5 : 3; const mx = (l.da[0] + l.a[0]) / 2; c.beginPath(); c.moveTo(...l.da); c.bezierCurveTo(mx, l.da[1], mx, l.a[1], ...l.a); c.stroke(); }
    c.textBaseline = "middle"; c.textAlign = "center"; for (const n of D.nodi) { const q = n.l === 0 ? "#1b2130" : colore(n.ramo, true); c.beginPath(); const R = n.l === 0 ? 26 : 14; c.roundRect ? c.roundRect(n.x, n.y, n.w, n.h, R) : c.rect(n.x, n.y, n.w, n.h); c.fillStyle = n.l < 2 ? q : "#ffffff"; c.fill(); if (n.l >= 2) { c.strokeStyle = q; c.lineWidth = 2; c.stroke(); } c.fillStyle = n.l < 2 ? "#ffffff" : "#1b2130"; c.font = car(n.l); n.righe.forEach((r, i) => c.fillText(r, n.x + n.w / 2, n.y + n.h / 2 + (i - (n.righe.length - 1) / 2) * n.a + 1)); }
    const b = await new Promise((ok, no) => t.toBlob((x) => (x ? ok(x) : no(new Error("immagine troppo grande"))), "image/png")); t.width = 1; return new File([b], "mappa-" + (m.titolo.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "toby") + ".png", { type: "image/png" });
  }

  $("mappaForm").addEventListener("submit", prova(async (e) => { e.preventDefault(); const id = await salva($("mappaNome").value, $("mappaTesto").value); $("mappaNome").value = $("mappaTesto").value = ""; apri(id); })); $("mappaClose").onclick = () => d.close();
  // Dalla chat. Restituisce { detto, apri } dove apri = id della mappa, "nuova" o "elenco".
  async function frase(x) {
    if (x.tipo === "mappe") return tutte.length ? { detto: "Le tue mappe:\n" + tutte.map((m) => `- **${m.titolo}**`).join("\n"), apri: "elenco" } : { detto: "Non hai ancora mappe. Scrivi per esempio «mappa: Rivoluzione francese: cause (fame, tasse), fasi, protagonisti»." };
    if (x.tipo === "mappa" && !x.testo) { const gia = x.titolo && perTitolo(x.titolo); return gia ? { detto: `Questa ce l'hai già: apro **${gia.titolo}**.`, apri: gia.id } : { detto: "Scrivi tu i rami: uno per riga, con «- » davanti a quelli più piccoli.", apri: "nuova", titolo: x.titolo }; }
    if (x.tipo === "mappa") { if (perTitolo(x.titolo)) return { detto: `Hai già una mappa «${x.titolo}». Per allungarla scrivi «aggiungi alla mappa ${x.titolo}: …».` }; const id = await salva(x.titolo, x.testo); return { detto: `Ecco la mappa **${x.titolo}**.`, apri: id }; }
    const m = perTitolo(x.titolo || x.cerca); if (!m) return { detto: `Non trovo una mappa «${x.cerca}».${tutte.length ? " Hai: " + tutte.map((y) => y.titolo).join(", ") + "." : " Non ne hai ancora."}` }; if (x.tipo === "mappa_apri") return { detto: `Apro **${m.titolo}**.`, apri: m.id };
    if (x.tipo === "mappa_togli") return { detto: await elimina(m) ? `Eliminata: ${m.titolo}.` : "Va bene, la tengo." }; await salva(m.titolo, m.testo.trimEnd() + "\n" + x.righe.join("\n"), m.id); return { detto: `Aggiunto a **${m.titolo}**: ${x.righe.filter((r) => !r.startsWith("-")).join(", ")}.`, apri: m.id };
  }
  return { ricarica, frase, titoli: () => tutte.map((m) => m.titolo), vai(x, titolo) { if (x === "elenco") vaiA(); else if (x === "nuova") { aperta = null; if (!d.open) d.showModal(); scrivi({ titolo: titolo || "", testo: "" }); } else apri(x); } };
}
