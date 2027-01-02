// =============================================================================
//  L'AVVENTURA SULLO SCHERMO: disegno in alto, storia, scelte ed enigmi
// =============================================================================
import * as V from "./avventura.js";
import { ospite, sfondo } from "./luoghi.js";
import { faccina } from "./faccine.js";
import { kv } from "./dati.js";

const $ = (id) => document.getElementById(id), NOMI = { toby: "Toby", gufo: "Gufo", rotella: "Rotella", ruggine: "Ruggine" };
export function creaAvventura({ el, bott, chiedi, prova, attivita, premia, colori, abiti, amico, premio }) {
  const d = $("avvDlg"), foglio = $("avvFoglio"), corpo = $("avvCorpo"), fermo = matchMedia("(prefers-reduced-motion: reduce)").matches; let s = V.sana(null), letta = false, turno = 0, parla = "", sbagli = 0, sbriga = null;
  const salva = () => kv.scrivi("avventura", s).catch((e) => attivita("Avventura non salvata: " + (e && e.message || e), "bad"));
  const aspetta = (ms) => new Promise((ok) => { const t = setTimeout(via, ms); function via() { clearTimeout(t); sbriga = null; ok(); } sbriga = via; });
  function disegna(t) {
    if (!d.open) return; if (!fermo) requestAnimationFrame(disegna); if (document.hidden) return; const q = Math.min(2, devicePixelRatio || 1), W = foglio.clientWidth, H = foglio.clientHeight; if (!W) return; if (foglio.width !== Math.round(W * q) || foglio.height !== Math.round(H * q)) { foglio.width = Math.round(W * q); foglio.height = Math.round(H * q); }
    const c = foglio.getContext("2d"), k = Math.max(W / 360, H / 170), w = W / k, h = H / k, z = V.SCENE[s.dove], ospiti = [...new Set(z.righe.map((r) => r[0]))].filter((x) => x && x !== "toby" && x !== "bit"), festa = s.dove === "disco" || s.dove === V.PREMIO; c.setTransform(q * k, 0, 0, q * k, 0, 0); c.clearRect(0, 0, w, h); sfondo(c, z.luogo, w, h, t, s.cose);
    const p = { ...colori(), occhi: colori().occhi || "#ffe3a3" }, base = h - 42, u = festa ? "festa" : ""; faccina(c, "toby", ospiti.length ? w * .2 : w * .34, base, 62, t, { parla: parla === "toby", umore: u, guarda: .8 }, p, abiti()); faccina(c, "bit", ospiti.length ? w * .43 : w * .66, base + 4, 54, t, { parla: parla === "bit", umore: u, guarda: ospiti.length ? .8 : -.8 }, p); ospiti.forEach((o, i) => ospite(c, o, w * (.72 + i * .18), base - 2, 54, t, parla === o));
  }
  const suo = (t) => t.replace(/\bBit\b/g, amico());   // se gli hai cambiato nome, anche la storia lo chiama cosi'
  function riga(chi, t) { t = suo(t); const r = el("p", chi ? "avv-dice" : "avv-narra"); if (chi) { const b = el("b", chi === "bit" ? "bit" : "", (chi === "bit" ? amico() : NOMI[chi]) + " "); r.append(b, t); } else r.textContent = t; return r; }
  async function scena(svelto) {
    const mio = ++turno, z = V.SCENE[s.dove], giu = () => { corpo.scrollTop = corpo.scrollHeight; }; sbagli = 0; corpo.replaceChildren(); corpo.scrollTop = 0; $("avvCose").textContent = s.cose.length ? "Hai: " + s.cose.map((x) => V.COSE[x]).join(", ") : ""; if (fermo) requestAnimationFrame(disegna);
    for (const [chi, t] of V.righe(s.dove, s.cose)) { corpo.appendChild(riga(chi, t)); giu(); parla = chi; if (!svelto && !fermo) await aspetta(Math.min(3400, 700 + t.length * 30)); if (mio !== turno) return; } parla = "";
    if (z.finale) { fine(z); return; } const g = el("div", "avv-scelte");
    if (z.enigma) { const f = el("form", "avv-enigma"), i = el("input"), esito = el("p", "avv-esito"); i.maxLength = 40; i.placeholder = "La tua risposta"; i.setAttribute("aria-label", "La tua risposta"); i.autocomplete = "off"; i.enterKeyHint = "send"; esito.setAttribute("role", "status"); const b = el("button", "primary", "Rispondi"); b.type = "submit"; f.append(i, b); f.onsubmit = (e) => { e.preventDefault(); if (!i.value.trim()) return; if (V.indovina(s.dove, i.value)) { premia("gioco"); vai({ vai: z.enigma.vai }); return; } const a = z.enigma.aiuti[Math.min(sbagli++, z.enigma.aiuti.length - 1)]; esito.replaceChildren("Non è questa. ", ...riga(a[0], a[1]).childNodes); i.select(); giu(); }; corpo.append(f, esito); }
    for (const x of V.scelte(s.dove, s.cose)) g.appendChild(bott(suo(x.t), () => vai(x))); corpo.appendChild(g); giu();
  }
  function vai(x) { s = { ...s, dove: x.vai, cose: V.prendi(s.cose, x) }; salva(); scena(); }
  function fine(z) {
    const nuovo = !s.finali.includes(s.dove); if (nuovo) { s.finali = [...s.finali, s.dove]; salva(); premia("gioco"); attivita("Avventura, finale trovato: " + z.finale); } const vinto = s.dove === V.PREMIO, b = el("div", "avv-fine"); b.append(el("small", "", nuovo ? "Nuovo finale" : "Finale"), el("h4", "", z.finale), el("p", "", `Finali trovati: ${s.finali.length} su ${V.FINALI.length}`)); const u = el("ul"); V.FINALI.forEach((k) => u.appendChild(el("li", s.finali.includes(k) ? "si" : "", s.finali.includes(k) ? V.SCENE[k].finale : "? ? ?"))); b.appendChild(u);
    if (vinto) { premio(); b.appendChild(el("p", "premio-avv", "Hai sbloccato il **cappello da esploratore**: lo trovi nel guardaroba.".replace(/\*\*/g, ""))); } else if (!s.finali.includes(V.PREMIO)) b.appendChild(el("p", "hint", "C'è un finale segreto con un premio. Qualcuno lungo la strada può aiutarti.")); b.appendChild(bott("Gioca di nuovo", () => vai({ vai: V.INIZIO }), "primary")); corpo.appendChild(b); s.cose = []; corpo.scrollTop = corpo.scrollHeight;
  }
  $("avvDaCapo").onclick = prova(async () => { if (s.dove !== V.INIZIO && !V.SCENE[s.dove].finale && !await chiedi("Ricomincio la storia da capo?\nI finali trovati restano.", "Ricomincia")) return; s = { ...s, cose: [] }; vai({ vai: V.INIZIO }); });
  corpo.addEventListener("click", (e) => { if (!e.target.closest("button, input") && sbriga) sbriga(); }); $("avvClose").onclick = () => d.close(); d.addEventListener("close", () => { turno++; parla = ""; if (sbriga) sbriga(); });
  return { async apri() { if (d.open) return; if (!letta) { s = V.sana(await kv.leggi("avventura", null)); letta = true; } if (V.SCENE[s.dove].finale) s = { ...s, dove: V.INIZIO, cose: [] }; if (d.open) return; d.showModal(); requestAnimationFrame(disegna); scena(s.dove !== V.INIZIO); } };
}
