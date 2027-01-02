// =============================================================================
//  LIVELLI DEL NUCLEO: il riquadro nella sezione Nucleo e i premi scelti
// =============================================================================
//  Le regole stanno in crescita.js, i disegni in scena.js.
// =============================================================================
import * as K from "./crescita.js";
import { ABITI, nuoviAl } from "./abiti.js";
import { inFila, kv } from "./dati.js";

const $ = (id) => document.getElementById(id);
export function creaLivelli({ el, bott, toast, vista, attivita, memoria, scena, guardaroba }) {
  let s = K.VUOTA;
  const scelta = (tipo) => { const n = memoria.get(tipo === "effetto" ? "tobyEffetto" : "tobyTinta", ""); return K.sbloccato(tipo, n, s.punti) ? n : ""; };
  const applica = () => scena.setDecoro(scelta("effetto"), scelta("colore"));
  function scegli(tipo, nome) { memoria.set(tipo === "effetto" ? "tobyEffetto" : "tobyTinta", nome); applica(); scena.coreWave("acc3"); disegna(); }
  function gruppo(titolo, tipo) {
    const g = el("div", "premi"), righe = K.LIVELLI.map((l, i) => ({ ...l, n: i + 1 })).filter((l) => l[tipo]), ora = scelta(tipo); g.setAttribute("role", "group"); g.setAttribute("aria-label", titolo);
    [{ nome: tipo === "effetto" ? "Nessuno" : "Del tema", [tipo]: "", n: 1 }, ...righe].forEach((l) => { const ok = K.livello(s.punti) >= l.n, nome = l[tipo] === "arcobaleno" ? "Arcobaleno" : l.nome, b = bott(ok ? nome : `${nome} · liv. ${l.n}`, () => scegli(tipo, l[tipo]), l[tipo] === ora ? "on" : ""); b.disabled = !ok; b.setAttribute("aria-pressed", String(l[tipo] === ora)); g.appendChild(b); });
    return [el("h4", "", titolo), g];
  }
  function disegna() {
    const n = K.livello(s.punti), l = K.LIVELLI[n - 1], d = K.LIVELLI[n], fila = K.filaOra(s, new Date()), barra = el("div", "avanti"), i = el("i"); i.style.width = (d ? 100 * (s.punti - l.da) / (d.da - l.da) : 100) + "%"; barra.appendChild(i);
    $("cresciTitolo").replaceChildren(el("b", "", `Livello ${n} · ${l.nome}`), el("small", "", fila ? `${fila} ${fila === 1 ? "giorno" : "giorni di fila"}` : `${s.punti} punti`));
    $("cresciCorpo").replaceChildren(barra, el("p", "hint", d ? `${s.punti} punti. Te ne ${d.da - s.punti === 1 ? "manca 1" : "mancano " + (d.da - s.punti)} per «${d.nome}».` : `${s.punti} punti: hai sbloccato tutto.`), ...gruppo("Effetto", "effetto"), ...gruppo("Colore", "colore"), el("h4", "", "Vestiti dell'Amico"), bott("Apri il guardaroba", () => guardaroba().apri(), "largo"), el("p", "hint", `Guadagni punti studiando con il timer, ripassando le carte, preparando lo zaino, segnando voti e scadenze e parlando con Toby. Il primo gesto del giorno vale di più se torni ogni giorno.${s.record > 1 ? ` Record: ${s.record} giorni di fila.` : ""}`));
  }
  // Aggiunge i punti di un evento e festeggia se si sale di livello. Non deve mai disturbare chi la chiama.
  async function premia(...eventi) {
    try {
      let salito = 0; await inFila(async () => { let x = K.sana(await kv.leggi("crescita", K.VUOTA)); for (const e of eventi) { const r = K.premia(x, e, new Date()); x = r.stato; salito = r.salito || salito; } await kv.scrivi("crescita", x); s = x; });
      disegna(); if (!salito) return; guardaroba().applica(); const vestiti = nuoviAl(salito).map((k) => ABITI[k].nome.toLowerCase());
      const l = K.LIVELLI[salito - 1]; attivita(`Livello ${salito}: ${l.nome}`); for (let i = 0; i < 3; i++) setTimeout(() => scena.coreWave(i % 2 ? "acc2" : "acc3"), i * 260); if (document.body.dataset.theme === "amico") scena.react("balla");
      const t = toast(`Livello ${salito}: ${l.nome}!${vestiti.length ? ` Nel guardaroba: ${vestiti.join(", ")}.` : ""} `, 8000, bott("Provalo", () => { t.remove(); if (l.effetto) scegli("effetto", l.effetto); if (l.colore) scegli("colore", l.colore); $("cresci").open = true; vista("nucleo"); }));
    } catch (e) { attivita("Punti non salvati: " + (e && e.message || e), "bad"); }
  }
  async function ricarica() { s = K.sana(await kv.leggi("crescita", K.VUOTA)); disegna(); applica(); guardaroba().applica(); }
  const frase = () => { const n = K.livello(s.punti), d = K.LIVELLI[n], f = K.filaOra(s, new Date()); return `Sono al **livello ${n}, ${K.LIVELLI[n - 1].nome}**, con ${s.punti} punti.${f ? ` Siamo a **${f} ${f === 1 ? "giorno" : "giorni di fila"}**.` : ""}${d ? ` Mancano ${d.da - s.punti} punti per «${d.nome}».` : " Hai sbloccato tutto!"}\nEffetti e colori li scegli nella sezione Nucleo.`; };
  return { ricarica, premia, frase, disegna, livello: () => K.livello(s.punti), fila: () => K.filaOra(s, new Date()) };
}
