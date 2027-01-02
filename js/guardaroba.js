// =============================================================================
//  GUARDAROBA SULLO SCHERMO: scegli cosa si mette la faccia dell'Amico
// =============================================================================
import * as A from "./abiti.js";

const $ = (id) => document.getElementById(id);
export function creaGuardaroba({ el, bott, memoria, scena, livello, temaAmico }) {
  const premi = () => memoria.get("tobyPremi", "").split(",").filter(Boolean), mio = (k) => A.preso(k, livello(), premi());
  const d = $("abitiDlg"), addosso = () => A.sano(memoria.get("tobyAbiti", ""), livello(), premi()), applica = () => scena.setAbiti(addosso());
  function metti(nuovi) { memoria.set("tobyAbiti", JSON.stringify({ ...addosso(), ...nuovi })); applica(); if (d.open) disegna(); }
  function disegna() {
    const ora = addosso(), fuoco = document.activeElement && document.activeElement.dataset.abito;
    const gruppi = Object.entries(A.POSTI).flatMap(([p, titolo]) => { const g = el("div", "premi"); g.setAttribute("role", "group"); g.setAttribute("aria-label", titolo); ["", ...A.delPosto(p)].forEach((k) => { const a = A.ABITI[k], ok = !a || mio(k), b = bott(!a ? "Niente" : ok ? a.nome : `${a.nome} · ${a.premio || "liv. " + a.liv}`, () => { metti({ [p]: k }); scena.react(k ? "happy" : "curious"); }, ora[p] === k ? "on" : ""); b.disabled = !ok; b.dataset.abito = p + ":" + k; b.setAttribute("aria-pressed", String(ora[p] === k)); g.appendChild(b); }); return [el("h4", "titoletto", titolo), g]; });
    const caso = () => { const n = {}; for (const p in A.POSTI) { const v = ["", ...A.delPosto(p).filter(mio)], altri = v.filter((k) => k !== ora[p]); n[p] = (altri.length ? altri : v)[Math.floor(Math.random() * (altri.length || v.length))]; } metti(n); scena.react("wow"); }, r = el("div", "row"); r.append(bott("Togli tutto", () => metti(A.NUDO)), bott("A sorpresa", caso, "primary"));
    const avviso = document.body.dataset.theme === "amico" ? [el("p", "hint", "Ne sblocchi altri salendo di livello.")] : [el("p", "hint", "Toby si veste quando usi il tema Amico."), bott("Metti il tema Amico", () => { temaAmico(); disegna(); })];
    $("abitiCorpo").replaceChildren(...avviso, ...gruppi, r); if (fuoco) { const b = $("abitiCorpo").querySelector(`[data-abito="${fuoco}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  const nota = () => (document.body.dataset.theme === "amico" ? "" : "\nPer vedermi vestito scrivi «metti il tema Amico».");
  function frase(x) {
    if (x.tipo === "abiti_togli") { const o = addosso(); if (x.posto ? !o[x.posto] : !Object.values(o).some(Boolean)) return "Non ho niente da togliere."; metti(x.posto ? { [x.posto]: "" } : A.NUDO); return "Tolto."; }
    const a = A.ABITI[x.abito]; if (!mio(x.abito) && a.premio) return `**${a.nome}** si sblocca con il finale segreto dell'avventura. Scrivi «avventura» per giocare.`; if (!mio(x.abito)) return `**${a.nome}** si sblocca al livello ${a.liv}. Adesso sono al livello ${livello()}.`; metti({ [a.posto]: x.abito }); return `Messo: **${a.nome}**. Come sto?${nota()}`;
  }
  $("abitiClose").onclick = () => d.close(); d.addEventListener("close", () => scena.setSpecchio(null));
  return { applica, frase, addosso, premio(k) { if (!premi().includes(k)) memoria.set("tobyPremi", [...premi(), k].join(",")); applica(); }, apri() { if (d.open) return; disegna(); d.showModal(); d.scrollTop = 0; scena.setSpecchio($("abitiFaccia")); } };
}
