// =============================================================================
//  LA PAGINA DI TOBY (versione telefono)
// =============================================================================
//  Collega tutto: aspetto e pannelli (come sul PC), conversazione, comandi con
//  "/", modelli, voce, file. Non c'e' nessun server: lavora tutto qui dentro.
//  Il testo del modello viene scritto sempre come testo, mai come HTML.
// =============================================================================
import * as scena from "./scena.js";
import * as C from "./cervello.js";
import { kv, file, creaCopia, rimettiCopia } from "./dati.js";
import { motore, CATALOGO, CONTESTO } from "./motore.js";
import { giro, peso } from "./giro.js";
import { riconosci } from "./giornata.js";
import { creaStudio } from "./studio.js";
import { creaLivelli } from "./livelli.js";
import { creaTimer } from "./timer.js";
import { creaPartite } from "./partite.js";
import { creaGuardaroba } from "./guardaroba.js";
import { creaAscolta } from "./ascolta.js";
import { creaAmici } from "./amiciui.js";
import { creaLaboratorio } from "./laboratorio.js";
import { creaAvventura } from "./avventuraui.js";
import { daChiave } from "./scuola.js";
import { striscia } from "./schermo.js";
import { creaTocchi, DICO } from "./vivo.js";
import { perVoce, scegliVoce } from "./voce.js";
import { creaTemi } from "./temiui.js";
import { creaFoto } from "./foto.js";
import { BASI } from "./temi.js";
import { carteDelModello, fondate } from "./testofoto.js";
const { coreSpin, core3D, reduced, coreWave, bump } = scena;

const VERSIONE = "7.3 telefono";
const $ = (id) => document.getElementById(id);
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* memoria privata */ } } };
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const daHome = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let busy = false, voiceOn = store.get("tobyVoice", "0") === "1", ferma = null, modelli = [], note = [], memoria = [], inizio = 0, fatti = [], nomiFile = [], ultimoTempo = "–";
const registro = [];

// ---------------------------------------------------------------- aspetto
const WELCOMES = [
  "Eccomi! Cosa facciamo oggi?", "Ciao! Sono acceso e pronto a darti una mano.", "Ehi, eccoti! Da dove partiamo?", "Il tuo robottino è qui: dimmi pure.",
  "Sono qui. Hai qualcosa in mente?", "Circuiti caldi, idee fresche: cosa ti serve?", "Ciao! Scrivimi pure, ti ascolto.",
];
const ACCENTS = {   // [modo scuro, modo chiaro]
  viola: ["#b98cff", "#7c4dff"], blu: ["#6ea8ff", "#2563eb"], ciano: ["#38d9ff", "#0083b0"], verde: ["#5ee08a", "#15803d"], lime: ["#c6f135", "#4d7c0f"],
  giallo: ["#ffd54a", "#a16207"], arancio: ["#ff9f3a", "#c2410c"], rosso: ["#ff6b6b", "#dc2626"], rosa: ["#ff7ac8", "#db2777"],
};
function luminance(hex) {
  const h = (hex || "").trim().replace("#", ""); if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return .5;
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * ch[0] + .7152 * ch[1] + .0722 * ch[2];
}
function applyLook() {
  const b = document.body, mode = store.get("tobyMode", "scuro") === "chiaro" ? "chiaro" : "scuro";
  let accent = store.get("tobyAccent", "tema"); if (accent !== "custom" && accent !== "tema" && !ACCENTS[accent]) accent = "tema";
  let custom = store.get("tobyAccentCustom", "#ff6b4a"); if (!/^#[0-9a-f]{6}$/i.test(custom)) custom = "#ff6b4a";
  b.dataset.mode = mode; b.dataset.accent = accent; b.style.removeProperty("--acc"); b.style.removeProperty("--on-acc");
  if (accent === "custom") b.style.setProperty("--acc", custom); else if (accent !== "tema") b.style.setProperty("--acc", ACCENTS[accent][mode === "chiaro" ? 1 : 0]);
  if (accent !== "tema") b.style.setProperty("--on-acc", luminance(getComputedStyle(b).getPropertyValue("--acc")) > .4 ? "#10131a" : "#ffffff");
  const mio = temi.vesti(b, mode); if (mio) b.dataset.accent = "custom"; $("coloreChip").hidden = mio;
  $("accent").value = accent; $("accentCustom").hidden = mio || accent !== "custom"; $("accentCustom").value = custom;
  const btn = $("btnMode"); btn.querySelector("use").setAttribute("href", mode === "chiaro" ? "#i-sun" : "#i-moon"); btn.querySelector("span").textContent = mode === "chiaro" ? "Chiaro" : "Scuro";
  btn.setAttribute("aria-label", mode === "chiaro" ? "Modo chiaro attivo: passa allo scuro" : "Modo scuro attivo: passa al chiaro");
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(b).getPropertyValue("--bg0").trim();
  scena.reloadPalette(); updateChrome();
}
function applyTheme(name, mio) {   // mio = e' la base di un tema tuo
  if (!mio) temi.lascia();
  if (!["saggio", "hud", "amico"].includes(name)) name = "saggio";
  document.body.dataset.theme = name; store.set("tobyTheme", name); applyLook(); temi.menu(); dock();
  if (name === "amico") scena.sizeFace();
}
function morph(fn, el) {   // cambio tema con transizione a cerchio, se il browser la supporta
  if (reduced || busy || !document.startViewTransition || document.visibilityState !== "visible") { fn(); return; }
  if (el && el.getBoundingClientRect) { const r = el.getBoundingClientRect(), s = document.documentElement.style; s.setProperty("--vt-x", Math.round(r.left + r.width / 2) + "px"); s.setProperty("--vt-y", Math.round(r.top + r.height / 2) + "px"); }
  try { const vt = document.startViewTransition(fn); [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p && p.catch(() => {})); } catch { fn(); }
}
$("theme").addEventListener("change", (e) => { const v = e.target.value; if (v === "crea") { temi.menu(); temi.apri(); } else morph(() => (v.startsWith("mio:") ? temi.usa(v.slice(4)) : applyTheme(v)), e.target); });
$("btnMode").addEventListener("click", (e) => morph(() => { store.set("tobyMode", document.body.dataset.mode === "chiaro" ? "scuro" : "chiaro"); applyLook(); }, e.currentTarget));
$("accent").addEventListener("change", (e) => { store.set("tobyAccent", e.target.value); applyLook(); if (e.target.value === "custom") $("accentCustom").click(); });
$("accentCustom").addEventListener("input", (e) => { store.set("tobyAccentCustom", e.target.value); store.set("tobyAccent", "custom"); applyLook(); });
$("btnMore").addEventListener("click", () => { const on = document.querySelector("header").classList.toggle("open"); $("btnMore").setAttribute("aria-expanded", String(on)); });

// saluto secondo l'ora, data e fase della luna vera
const acceso = Date.now();
function updateChrome() {
  const d = new Date(), h = d.getHours(), hud = document.body.dataset.theme === "hud", ora = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  if (hud) {
    const s = Math.floor((Date.now() - acceso) / 1000), p = (n) => String(n).padStart(2, "0");
    $("bKick").textContent = `T+${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; $("bTitle").textContent = busy ? "ELABORO" : motore.attivo ? "PRONTO" : "STANDBY";
    $("bMoonTxt").textContent = `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} · ${ora}`;
  } else {
    $("bKick").textContent = C.dataLunga(d); $("bTitle").textContent = h >= 5 && h < 13 ? "Buongiorno." : h >= 13 && h < 18 ? "Buon pomeriggio." : h >= 18 && h < 23 ? "Buonasera." : "Buonanotte.";
    const m = scena.drawMoon($("bMoon")); $("bMoonTxt").textContent = `${m.name} · ${Math.round(m.illum * 100)}%`;
  }
  $("sbClock").textContent = ora; $("sbModel").textContent = motore.attivo || "nessun modello"; $("sbState").textContent = $("coreState").textContent; $("sbBackend").textContent = "backend: telefono";
}
setInterval(() => { if (!document.hidden) { updateChrome(); if (studio.ogniTanto()) { livelli.disegna(); foco.disegna(); } } }, 1000);

// ---------------------------------------------------------------- sezioni (telefono) e schede
const largo = matchMedia("(min-width: 900px)");
function dock() {   // il Nucleo sta nel saluto quando chatti, grande nella sua sezione
  const nelSaluto = !largo.matches && document.body.dataset.view === "chat" && document.body.dataset.theme !== "amico", dove = nelSaluto ? $("coreDock") : $("coreHome");
  if ($("coreWrap").parentNode !== dove) { dove.appendChild($("coreWrap")); toggleCorePop(false); }
  scena.sizeCore();
}
function vista(v) {
  document.body.dataset.view = v; dock(); moveInk();
  document.querySelectorAll(".barra button").forEach((b) => (b.dataset.view === v ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  if (v === "chat") $("log").scrollTop = $("log").scrollHeight;
  if (v === "attivita") $("activity").scrollTop = $("activity").scrollHeight;
}
document.querySelectorAll(".barra button").forEach((b) => (b.onclick = () => vista(b.dataset.view)));
largo.addEventListener("change", dock);
const TABS = [...document.querySelectorAll(".tabs-panel [role=tab]")];
function moveInk() { const sel = TABS.find((t) => t.getAttribute("aria-selected") === "true"); if (sel && sel.offsetWidth) $("tabInk").style.transform = `translateX(${sel.offsetLeft}px) scaleX(${sel.offsetWidth / 100})`; }
function showTab(pane) { TABS.forEach((t) => { const on = t.dataset.pane === pane; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; $(t.dataset.pane).hidden = !on; }); store.set("tobyTab", pane); moveInk(); }
TABS.forEach((t, i) => { t.onclick = () => showTab(t.dataset.pane); t.onkeydown = (e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); const n = TABS[(i + d + TABS.length) % TABS.length]; showTab(n.dataset.pane); n.focus(); } }; });
requestAnimationFrame(() => $("tabInk").classList.add("ready")); new ResizeObserver(moveInk).observe(document.querySelector(".tabs-panel .tabs"));

// tastiera dell'iPhone: la pagina si accorcia invece di finire sotto. Schermo intero: vedi schermo.js
let misure = () => "", rifaiSchermo = () => {};
if (window.visualViewport) {
  const vv = visualViewport, sonda = document.body.appendChild(document.createElement("div")), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1, su = () => {
    const st = getComputedStyle(sonda), manca = store.get("tobySchermo", "") === "no" ? 0 : striscia({ casa: daHome, ios, largo: innerWidth, alto: innerHeight, visibile: vv.height * vv.scale, schermo: [screen.width, screen.height], sotto: parseFloat(st.paddingBottom) || 0 }), R = document.documentElement.style, prima = R.getPropertyValue("--giu");
    R.setProperty("--giu", manca + "px"); document.body.classList.toggle("ios-casa", daHome && ios && parseFloat(st.paddingTop) >= 40); if (prima !== manca + "px") scena.allunga(manca); if (manca && scrollY) scrollTo(0, 0);
    misure = () => `Schermo ${screen.width}×${screen.height}, pagina ${innerWidth}×${innerHeight}, visibile ${Math.round(vv.height)}, lvh ${sonda.offsetHeight}, bordi ${st.paddingTop}/${st.paddingBottom}, aggiunti ${manca}px.`;
    R.setProperty("--vh", Math.round(vv.height) + manca + "px"); document.body.style.top = Math.round(vv.offsetTop) + "px";
    document.body.classList.toggle("kb", !largo.matches && document.activeElement === $("input") && innerHeight - vv.height > 120 || !largo.matches && screen.height - vv.height > 320 && document.activeElement === $("input"));
  };
  sonda.className = "sonda"; rifaiSchermo = su; addEventListener("resize", su); addEventListener("pageshow", su); document.addEventListener("visibilitychange", () => setTimeout(su, 300)); [300, 1500].forEach((t) => setTimeout(su, t)); vv.addEventListener("resize", su); vv.addEventListener("scroll", su); $("input").addEventListener("focus", () => setTimeout(su, 60)); $("input").addEventListener("blur", () => setTimeout(su, 60)); su();
}

// ---------------------------------------------------------------- avvisi, icone, testo sicuro
function toast(text, ms, bottone) {
  const d = document.createElement("div"); d.className = "toast"; d.append(text); if (bottone) d.appendChild(bottone); $("toasts").appendChild(d);
  if (ms !== 0) setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 220); }, ms || 2200); return d;
}
document.addEventListener("toby-toast", (e) => toast(e.detail.text, e.detail.ms));
function svgIcon(name) { const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), u = document.createElementNS(NS, "use"); s.setAttribute("class", "ico"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#" + name); s.appendChild(u); return s; }
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const bott = (text, fn, cls) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
async function copia(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const ta = el("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* niente */ } ta.remove(); return ok; } }
function codeBox(pre) {
  const box = el("div", "codebox"), b = el("button", "copy"); b.type = "button"; b.setAttribute("aria-label", "Copia il codice"); b.appendChild(svgIcon("i-copy"));
  b.onclick = async () => { const ok = await copia(pre.textContent); toast(ok ? "Copiato" : "Copia non riuscita: seleziona il testo a mano"); if (ok) { b.classList.add("done"); b.replaceChildren(svgIcon("i-check")); setTimeout(() => { b.classList.remove("done"); b.replaceChildren(svgIcon("i-copy")); }, 1400); } };
  box.append(pre, b); return box;
}
function inline(parent, line) {
  const re = /(\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*\n]+\*\*|`[^`\n]+`|(?<![\w*])\*[^*\s][^*\n]*\*(?![\w*])|https?:\/\/[^\s)<>"]+)/g; let last = 0, m;
  while ((m = re.exec(line))) {
    if (m.index > last) parent.append(line.slice(last, m.index));
    const tok = m[0]; let e;
    if (tok[0] === "[") { const k = tok.indexOf("](http"); e = el("a", "", tok.slice(1, k)); e.href = tok.slice(k + 2, -1); e.target = "_blank"; e.rel = "noopener noreferrer"; } else if (tok.startsWith("**")) e = el("strong", "", tok.slice(2, -2)); else if (tok[0] === "`") e = el("code", "", tok.slice(1, -1)); else if (tok[0] === "*") e = el("em", "", tok.slice(1, -1));
    else { e = el("a", "", tok); e.href = tok; e.target = "_blank"; e.rel = "noopener noreferrer"; }
    parent.appendChild(e); last = m.index + tok.length;
  }
  if (last < line.length) parent.append(line.slice(last));
}
function renderRich(box, text) {
  text.split(/```/).forEach((pezzo, i) => {
    if (i % 2) { const pre = el("pre", "", pezzo.replace(/^[a-z0-9+#.-]*\n/i, "").replace(/\n$/, "")); box.appendChild(codeBox(pre)); return; }
    let lista = null, tipo = "", par = null;
    pezzo.split("\n").forEach((riga) => {
      const punto = /^\s*(?:([-*•])|(\d{1,3})[.)])\s+(.*)$/.exec(riga), titolo = /^#{1,6}\s+(.*)$/.exec(riga);
      if (punto) { const t = punto[1] ? "ul" : "ol"; if (!lista || tipo !== t) { lista = el(t); tipo = t; if (punto[2]) lista.start = +punto[2]; box.appendChild(lista); } const li = el("li"); inline(li, punto[3]); lista.appendChild(li); par = null; return; }
      lista = riga.trim() ? null : lista;
      if (titolo) { const h = el("h5"); inline(h, titolo[1]); box.appendChild(h); par = null; return; }
      if (!riga.trim()) { par = null; return; }
      if (par) par.appendChild(el("br")); else { par = el("p"); box.appendChild(par); }
      inline(par, riga);
    });
  });
}
const vicinoFondo = () => $("log").scrollHeight - $("log").scrollTop - $("log").clientHeight < 90;
function giu(forza) { if (forza) $("log").scrollTop = $("log").scrollHeight; else $("toBottom").classList.add("show"); }
function addMessage(kind, text, label) {
  const giuPrima = vicinoFondo(), div = el("div", "msg " + kind); if (label) div.appendChild(el("div", "who", label));
  const corpo = el("div", "corpo"); if (kind === "bot") renderRich(corpo, text); else corpo.textContent = text; div.appendChild(corpo);
  $("log").insertBefore(div, $("thinking")); giu(giuPrima || kind === "user"); return div;
}
let inFondo = true; new ResizeObserver(() => { if (inFondo) $("log").scrollTop = $("log").scrollHeight; }).observe($("log"));   // se cambia lo spazio (menu, tastiera) resto sull'ultimo messaggio
$("log").addEventListener("scroll", () => { inFondo = vicinoFondo(); if (vicinoFondo()) $("toBottom").classList.remove("show"); }, { passive: true });
$("toBottom").onclick = () => $("log").scrollTo({ top: $("log").scrollHeight, behavior: reduced ? "auto" : "smooth" });

// ---------------------------------------------------------------- attivita' e "sta facendo..."
function activity(text, cls) {
  text = String(text || "").trim(); if (!text) return;
  const box = $("activity"), ora = new Date().toLocaleTimeString("it-IT"), div = el("div", cls); box.querySelectorAll(".empty").forEach((e) => e.remove());
  div.append(el("span", "t", ora), el("span", "x", text)); box.appendChild(div); while (box.children.length > 300) box.firstChild.remove(); box.scrollTop = box.scrollHeight;
  registro.push(ora + "  " + text); if (registro.length > 200) registro.shift();
  const tool = /\[Toby usa lo strumento:\s*([^\]]+)\]/.exec(text);
  if (tool) { const g = vicinoFondo(); $("log").insertBefore(el("div", "step", tool[1]), $("thinking")); giu(g); }
  if (busy && cls !== "cmd") { $("doingText").textContent = tool ? "Uso lo strumento: " + tool[1] : text.replace(/^\[([^\]]+)\]\s*/, "$1: ").slice(0, 160); $("doing").className = "doing" + (cls ? " " + cls : ""); }
}
let doingSince = 0, doingTimer = 0;
function setMood(v) { scena.setSceneMood(v); document.body.dataset.mood = v; $("coreState").textContent = { idle: "in attesa", think: "elaboro", speak: "parlo", error: "anomalia" }[v] || v; }
function setBusy(v, testo) {
  busy = v; document.body.classList.toggle("is-busy", v); $("doing").hidden = $("actLive").hidden = !v; clearInterval(doingTimer);
  const s = $("send"); s.classList.toggle("stop", v); s.querySelector("use").setAttribute("href", v ? "#i-stop" : "#i-send"); s.querySelector("span").textContent = v ? "Ferma" : "Invia";
  if (v) { doingSince = performance.now(); $("doing").className = "doing"; $("doingText").textContent = testo || "Sto pensando…"; const t = () => { $("doingTime").textContent = Math.round((performance.now() - doingSince) / 1000) + " s"; }; t(); doingTimer = setInterval(t, 1000); setMood("think"); }
  else if (scena.getMood() === "think") setMood("idle");
  $("thinking").classList.toggle("show", v); if (v) $("log").scrollTop = $("log").scrollHeight;
  document.querySelectorAll(".quick button").forEach((b) => (b.disabled = v)); stato();
}

// ---------------------------------------------------------------- conferme (dopo 5 minuti senza risposta vale NO)
function chiedi(messaggio, si = "Sì, procedi") {
  return new Promise((ok) => {
    const d = $("confirm"); $("confirmText").textContent = messaggio; $("confirmYes").textContent = si;
    const fine = (v) => { clearTimeout(t); d.oncancel = $("confirmYes").onclick = $("confirmNo").onclick = null; if (d.open) d.close(); ok(v); }, t = setTimeout(() => fine(false), 300000);
    $("confirmYes").onclick = () => fine(true); $("confirmNo").onclick = () => fine(false); d.oncancel = (e) => { e.preventDefault(); fine(false); };
    d.showModal(); $("confirmNo").focus();
  });
}

const livelli = creaLivelli({ el, bott, toast, vista, attivita: activity, memoria: store, scena, guardaroba: () => guardaroba });
const guardaroba = creaGuardaroba({ el, bott, memoria: store, scena, livello: livelli.livello, temaAmico: () => applyTheme("amico") });
const studio = creaStudio({ el, bott, svgIcon, toast, chiedi, vista, attivita: activity, memoria: store, premia: livelli.premia, sfida: () => partite.apri("lampo"), ascolta: (m) => ascolta.carte(m), condividi: (...a) => condividi(...a) });
const foco = creaTimer({ el, bott, toast, vista, attivita: activity, memoria: store, premia: livelli.premia, scena, materie: () => { const x = studio.perGiro().scuola; return [...new Set([...x.materie, ...x.mazzi, ...Object.values(x.orario).flat()])].sort((a, b) => a.localeCompare(b, "it")); } });
const ascolta = creaAscolta({ el, bott, attivita: activity, memoria: store, scena, umore: (m) => { if (m === "speak" || scena.getMood() === "speak") setMood(m); }, zitto: () => zitto(), carte: studio.carte, interroga: (v) => studio.interroga(null, v) });
const partite = creaPartite({ el, bott, attivita: activity, premia: livelli.premia, scena, carte: studio.carte, ripassa: (v) => studio.interroga(null, v), vaiCarte: () => { studio.scheda("stCarte"); vista("studio"); } });
// Il suo amico: il modello serve solo quando scrivi tu qualcosa che non e' un comando.
let ultimoAmico = Promise.resolve();   // dopo un Ferma aspetto che il modello abbia smesso davvero
function parlaAmico(...a) { const r = ultimoAmico.then(() => (a[5].aborted ? "" : rispostaAmico(...a))); ultimoAmico = r.catch(() => {}); return r; }
async function rispostaAmico(chi, amico, storia, testo, pezzo, segnale) {
  if (busy) throw new Error("Aspetta che finisca di rispondere nell'altra chat."); const id = motore.attivo || sceltaOra(); if (!id) { const e = new Error("serve un modello"); e.senzaModello = true; throw e; }
  const tu = store.get("tobyNome", "") || "il ragazzo", io = chi === "toby" ? "Toby" : amico, lui = chi === "toby" ? amico : "Toby"; setBusy(true, io + " ci pensa…");
  try { if (!await accendi(id)) throw new Error("Il modello non si è acceso."); setBusy(true, io + " ci pensa…"); await raffredda(); if (segnale.aborted) return "";
    const r = await motore.rispondi({ messaggi: [{ role: "system", content: `Sei ${io}, un robottino ${chi === "toby" ? "gentile e curioso" : "spiritoso, a cui piace programmare"}. Il tuo amico robot si chiama ${lui}. Rispondi a ${tu} in italiano semplice, con una o due frasi brevi e allegre. Se non sai una cosa, dillo.` }, { role: "user", content: (storia ? `La chat fin qui:
${storia}

` : "") + `${tu} scrive: ${testo}

Rispondi come ${io}.` }], creativo: true, max: 120, segnale, pezzo: (t) => { pezzo(t); return true; } }); return r.testo; }
  finally { setBusy(false); ripassa(); }
}
const provaOra = (fn) => async (e) => { try { await fn(e); } catch (x) { toast("Non riuscito: " + (x && x.message || x), 3600); } };
const cestinoOra = (nome, fn) => { const b = bott("", fn, "via"); b.setAttribute("aria-label", nome); b.appendChild(svgIcon("i-trash")); return b; };
const laboratorio = creaLaboratorio({ el, bott, inline, toast, chiedi, prova: provaOra, cestino: cestinoOra, memoria: store, attivita: activity, premia: livelli.premia, condividi: (f) => condividi(f.name, f, f.type), colori: scena.colori, amico: () => amici.nome() });
const avventura = creaAvventura({ el, bott, chiedi, prova: provaOra, attivita: activity, premia: livelli.premia, colori: scena.colori, abiti: guardaroba.addosso, amico: () => amici.nome(), premio: () => guardaroba.premio("avventura") });
const amici = creaAmici({ el, bott, inline, memoria: store, attivita: activity, premia: livelli.premia, carte: studio.carte, abiti: guardaroba.addosso, colori: scena.colori, parla: parlaAmico, chiediConferma: chiedi, programma: () => laboratorio.apri(), avventura: () => avventura.apri(),
  situazione: () => { const s = studio.perGiro().scuola.scadenze[0], oggi = new Date(), g = s && daChiave(s.data), n = g ? C.giorniTra(oggi, g) : 99; return { ora: oggi.getHours(), nome: store.get("tobyNome", ""), fila: livelli.fila(), ...(n <= 2 ? { scadenza: { testo: s.testo, quando: n <= 0 ? "oggi" : n === 1 ? "domani" : "dopodomani" } } : {}) }; } });
const temi = creaTemi({ el, bott, toast, chiedi, attivita: activity, memoria: store, scena, rivesti: (base) => applyTheme(base, true) });
function temaDaFrase(d) {
  if (d.id) return temi.usa(d.id) ? `Ecco il tema **${d.nome}**.` : "Non trovo più quel tema."; if (d.base) { applyTheme(d.base); return `Ecco il tema **${BASI[d.base]}**.`; }
  store.set("tobyMode", d.modo); applyLook(); return `Fatto: modalità ${d.modo === "chiaro" ? "chiara" : "scura"}.`;
}
// Le carte dal testo di una foto: le scrive il modello, e tengo solo quelle che si ritrovano nel testo.
async function carteDaFoto(testo, pezzo, segnale) {
  const id = motore.attivo || sceltaOra(); if (!id) throw new Error("Per scriverle da solo mi serve un modello."); if (!await accendi(id)) throw new Error("Il modello non si è acceso.");
  await raffredda(); letto = ""; setBusy(true, "Preparo le carte…"); const parte = C.accorciaTesto(testo, 3200);
  try { const r = await motore.rispondi({ messaggi: [{ role: "system", content: "Prepari domande per ripassare. Usi solo quello che c'è scritto nel testo." }, { role: "user", content: `Testo:\n"""\n${parte}\n"""\n\nScrivi 6 domande su questo testo, ognuna con la sua risposta breve. Una per riga, con la domanda, poi il segno = e poi la risposta. Per esempio:\nIn che anno cadde Roma? = nel 476\nChi scrisse la Divina Commedia? = Dante Alighieri` }], max: 500, segnale, pezzo: (t) => { pezzo(t); return true; } }); return fondate(carteDelModello(r.testo), parte); }
  finally { setBusy(false); ripassa(); }
}
const foto = creaFoto({ ascolta: ascolta.testo, el, bott, toast, attivita: activity, generaCarte: carteDaFoto, mazzi: () => studio.perGiro().scuola.mazzi, salvaCarte: studio.salvaCarte,
  riposo: async () => { if (caldo || motore.attivo) { await raffredda(); await motore.spegni(); disegnaModelli(); } },   // leggere una foto vuole memoria: il modello si riaccende alla prossima domanda
  salvaFile: async (t) => { const d = new Date(), base = `foto-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, ci = await file.nomi(); let n = base + ".txt"; for (let i = 2; ci.includes(n); i++) n = `${base}-${i}.txt`; await file.scrivi(n, t); nomiFile = await file.nomi(); stato(); return n; },
  chiediA: (t) => { vista("chat"); $("input").value = t; autoGrow(); $("input").focus(); } });
$("btnFoto").onclick = () => { if (busy) toast("Aspetta che finisca la risposta"); else foto.apri(); };
if (largo.matches) $("cresci").open = false;
$("studioChiudi").onclick = () => vista("chat");

// ---------------------------------------------------------------- stato e modelli
function stato() {
  const s = motore.scarico, dot = $("dotServer"), m = motore.attivo;
  dot.className = "dot " + (motore.occupato || s ? "busy" : m ? "on" : "off");
  $("chipServer").textContent = s ? `scarico ${Math.floor(100 * s.fatto / s.tot)}%` : motore.occupato ? "accendo…" : m ? "pronto" : "no modello";
  $("ver").textContent = "S8 v" + VERSIONE.split(" ")[0]; $("stModel").textContent = m || "nessuno";
  const dt = motore.dettagli; $("stMode").textContent = "telefono" + (dt ? (dt.gpu ? " · scheda grafica" : ` · processore (${dt.fili})`) : "");
  $("stVoice").textContent = voiceOn ? "accesa" : "spenta"; $("stFolder").textContent = nomiFile.length + " salvati"; $("folderName").textContent = nomiFile.length ? String(nomiFile.length) : "File";
  $("stMem").textContent = memoria.length + " messaggi"; $("stTime").textContent = ultimoTempo;
}
const sceltaAuto = () => { const pesanti = motore.pesanti(), p = modelli.filter((m) => m.presente && !pesanti.includes(m.id)).sort((a, b) => b.forza - a.forza); return p[0] ? p[0].id : null; };
const eAuto = () => store.get("tobyModello", "auto") === "auto";
const sceltaOra = () => { const s = store.get("tobyModello", "auto"); return s !== "auto" && modelli.some((m) => m.id === s && m.presente) ? s : sceltaAuto(); };   // se quello scelto non c'e' piu', uso quello che c'e'
const gb = (mb) => (mb >= 1000 ? (mb / 1000).toFixed(1).replace(".", ",") + " GB" : mb + " MB");
function rigaModello(m, i) {
  const box = el("div", "model" + (motore.attivo === m.id ? " active" : "")), b = el("button", "scegli"), t = el("span"), s = motore.scarico, sta = s && s.id === m.id; b.type = "button";
  t.append(el("b", "", `${i + 1}. ${m.id}`), el("em", "", motore.pesanti().includes(m.id) ? "troppo pesante l'ultima volta" : m.nota)); b.append(t, el("small", "", sta ? `${Math.floor(100 * s.fatto / s.tot)}%` : (m.presente ? "" : "↓ ") + gb(m.mb)));
  b.onclick = () => (sta ? toast("Lo sto già scaricando") : m.presente ? comando("/modello " + m.id) : scarica(m.id)); box.appendChild(b);
  if (sta) { const x = bott("✕", () => s.ferma(), "via"); x.setAttribute("aria-label", "Ferma il download"); box.appendChild(x); const p = el("span", "avanza"); p.style.width = 100 * s.fatto / s.tot + "%"; box.appendChild(p); }
  else if (m.presente) { const x = el("button", "via"); x.type = "button"; x.setAttribute("aria-label", "Togli " + m.id + " dal telefono"); x.appendChild(svgIcon("i-trash")); x.onclick = async () => { if (busy) return; if (await chiedi(`Tolgo ${m.id} dal telefono?\nLibera ${gb(m.mb)}. Per usarlo ancora andrà riscaricato.`)) { try { await raffredda(); await motore.rimuovi(m.id); toast(m.id + " tolto"); } catch (e) { toast(e.message, 4000); } await aggiornaModelli(); } }; box.appendChild(x); }
  return box;
}
function disegnaModelli() {
  const auto = el("div", "model" + (eAuto() ? " active" : "")), b = el("button", "scegli"), t = el("span"), a = sceltaAuto(); b.type = "button";
  t.append(el("b", "", "AUTO"), el("em", "", a ? "adesso sceglie " + a : "Toby sceglie il migliore che hai scaricato")); b.appendChild(t); b.onclick = () => comando("/modello auto"); auto.appendChild(b);
  $("models").replaceChildren(auto, ...modelli.map(rigaModello), el("p", "hint", "I modelli girano dentro il telefono: internet serve solo per scaricarli."));
  $("inizioModelli").replaceChildren(...modelli.map(rigaModello)); stato();
}
async function aggiornaModelli() { modelli = await motore.elenco(); disegnaModelli(); disegnaAbilita(); }
async function scarica(id) {
  const m = modelli.find((x) => x.id === id); if (!m) return;
  if (motore.scarico) { toast("Sto già scaricando " + motore.scarico.id); return; }
  if (!await chiedi(`Scarico ${id} (${gb(m.mb)}) da Hugging Face?\nMeglio con il Wi-Fi. Tieni Toby aperto finché non finisce: se si interrompe, riparte da dove era arrivato.`, "Scarica")) return;
  activity("Scarico il modello " + id); const primo = !modelli.some((x) => x.presente); let last = 0;
  try {
    const p = motore.scarica(id, () => { const n = Date.now(); if (n - last > 700) { last = n; disegnaModelli(); } }); disegnaModelli(); await p;
    motore.perdona(id); activity("Modello scaricato: " + id); toast(id + " è nel telefono"); await aggiornaModelli(); if ($("inizio").open) $("inizio").close();
    if (primo || !motore.attivo) await accendi(eAuto() ? sceltaAuto() : id);
  } catch (e) { activity(e.message, e.fermato ? "" : "bad"); toast(e.message, 5200); await aggiornaModelli(); }
}
// Appena acceso, il modello legge gia' istruzioni e conversazione: la prima risposta parte prima.
const sicura = () => memoria.filter((m) => !m.dubbia);   // le risposte non verificate non tornano al modello
let caldo = null, fermaCaldo = null, letto = "", ripasso = 0;   // letto = istruzioni e punto di partenza che il modello ha gia' in testa
const sistemaOra = () => C.istruzioni({ nome: store.get("tobyNome", ""), note, scadenze: studio.perGiro().prossime });
const impronta = (sis, da) => motore.attivo + "|" + da + "|" + sis;
function scalda() {
  letto = "";
  const sis = sistemaOra(); fermaCaldo = new AbortController(); const io = fermaCaldo.signal;
  inizio = C.taglia(sicura(), inizio, C.spazioStoria(motore.lettura)); const segno = impronta(sis, inizio);
  caldo = motore.rispondi({ messaggi: [{ role: "system", content: sis }, ...sicura().slice(inizio).map((m) => ({ role: m.role, content: m.content })), { role: "user", content: "Ciao" }], max: 1, segnale: io }).then(() => { if (!io.aborted) letto = segno; }).catch(() => {}).then(() => { caldo = null; });
}
// Dopo una risposta: se la prossima domanda costringerebbe il modello a rileggere, lo fa adesso mentre tu leggi.
function ripassa() {
  clearTimeout(ripasso); if (!motore.attivo) return;
  ripasso = setTimeout(() => { if (busy || caldo || document.hidden || !motore.attivo || motore.occupato) return; if (impronta(sistemaOra(), C.taglia(sicura(), inizio, C.spazioStoria(motore.lettura))) !== letto) scalda(); }, 1200);
}
async function raffredda() { if (caldo) { fermaCaldo.abort(); await caldo; } }
async function accendi(id) {
  if (!id || motore.attivo === id) return true;
  await raffredda();
  const t0 = performance.now(); activity("Accendo " + id + "…");
  const p = motore.carica(id); stato();
  try { await p; if (!busy) scalda(); activity(`${id} acceso in ${((performance.now() - t0) / 1000).toFixed(1).replace(".", ",")} s`); return true; }
  catch (e) { activity(e.message, "bad"); addMessage("err", e.message + "\nProva un modello più piccolo nella sezione Modelli."); setMood("error"); setTimeout(() => { if (scena.getMood() === "error") setMood("idle"); }, 4000); return false; }
  finally { disegnaModelli(); updateChrome(); }
}
function disegnaAbilita() {
  const voci = "speechSynthesis" in window && speechSynthesis.getVoices().some((v) => /^it/i.test(v.lang));
  const A = [
    ["Concentrazione e giochi", "pronta", "Senza modello: «studio storia per 25 minuti», «quanto ho studiato questa settimana?», «giochiamo», «impiccato», «sfida lampo in storia»."],
    ["Ricerca sul web", "serve internet", "Solo quando lo chiedi: «cerca sul web Garibaldi». Legge Wikipedia e prepara il link per Google. Parte solo la frase da cercare."], ["Testo dalle foto", "pronta", "Legge una pagina stampata dentro il telefono e ne fa un file o le carte per ripassare."], ["Temi tuoi", "pronta", "«crea un tema»: colori, sfondo e velocità scelti da te."], ["Guardaroba", "pronta", "«mettiti il berretto», «apri il guardaroba»: cappelli, occhiali e altro per l'Amico, da sbloccare con i livelli."], ["L'amico di Toby", "pronta", "«chiama Bit», «programma un albero con Bit», «giocate a tris»: scrivono programmi veri, giocano e ripassano le tue carte. Per chiacchierare con loro serve un modello."], ["Programma con Bit", "pronta", "«voglio programmare», oppure direttamente «avanti 50, gira 90, ripeti 4»: istruzioni in italiano, 11 sfide, disegni da salvare come immagine."], ["Avventura", "pronta", "«avventura»: una storia a scelte con enigmi, 5 finali e un cappello da sbloccare."], ["Mappe per studiare", "pronta", "«mappa: Rivoluzione francese: cause (fame, tasse), fasi, protagonisti»: rami da aprire con un tocco, immagine da salvare e carte per ripassare."], ["Toby vivo", "pronta", "Con il tema Amico: accarezzami, fammi il solletico con tanti tocchi, oppure scrivi «balla». Dopo le 22 mi viene sonno."],
    ["Conti, date e ricordi", "pronta", "Subito e senza modello: «quanto fa 347×29», «quanti giorni mancano a Natale», «ricordati che…»."], ["Scadenze, voti e interrogazioni", "pronta", "Senza modello: «verifica di storia giovedì», «7 in mate», «che voto mi serve per avere 8 in mate?», «interrogami in storia»."], ["Orario, zaino e liste", "pronta", "Senza modello: «lunedì ho mate, storia e arte», «che ore ho domani?», «cosa metto nello zaino?», «aggiungi latte alla spesa»."], ["File", "pronta", "Crea, legge, cerca e aggiunge testo. I file restano nel telefono."],
    ["Scrivere e chiacchierare", motore.attivo ? "accesa" : "serve un modello", "Con il modello che gira nel telefono.", !!modelli.length && !modelli.some((m) => m.presente)], ["Programmi", "pronta", "Esegue JavaScript in una gabbia: niente internet, massimo 5 secondi, sempre con la tua conferma."],
    ["Voce", voci ? "pronta" : "senza voce italiana", "Legge le risposte, le carte («ripasso ad alta voce in storia») e i file con le voci dell'iPhone. Per dettare usa il microfono della tastiera.", !voci],
    ["Descrivere e creare immagini, modelli 3D, volti", "solo sul PC", "Servono modelli troppo grandi per il telefono.", true], ["Blender, ESP32, Telegram, Claude", "solo sul PC", "Servono i programmi del PC.", true],
  ];
  $("abilList").replaceChildren(...A.map(([n, s, d, off]) => { const x = el("div", "ab" + (off ? " off" : "")); x.append(el("span", "nm", n), el("span", "st", s), el("small", "", d)); return x; }));
}

// ---------------------------------------------------------------- voce (quelle dell'iPhone, offline)
const localVoice = () => { const v = "speechSynthesis" in window ? speechSynthesis.getVoices().filter((x) => /^it/i.test(x.lang)) : []; return v.find((x) => x.localService && /enhanced|premium|migliorat/i.test(x.name)) || v.find((x) => x.localService) || null; };
let parlato = 0;
function zitto() { parlato++; if ("speechSynthesis" in window) speechSynthesis.cancel(); scena.setSpeak(0); if (scena.getMood() === "speak") setMood("idle"); }
function speak(text) {
  const v = localVoice(); if (!v) { toast("Non trovo una voce italiana nel telefono. Aggiungila in Impostazioni > Accessibilità > Contenuto letto ad alta voce", 5200); return; }
  zitto(); const io = parlato, pulito = perVoce(text), frasi = pulito.match(/[^.!?\n]+[.!?]*\n?/g) || [];
  const righe = frasi.map((x) => x.trim()).filter((x) => /[\p{L}\d]/u.test(x)); if (!righe.length) return;
  const anima = () => { if (io !== parlato) return; scena.setSpeak(.25 + .6 * Math.abs(Math.sin(performance.now() / 120) * Math.sin(performance.now() / 310))); requestAnimationFrame(anima); };
  righe.forEach((r, i) => { const u = new SpeechSynthesisUtterance(r); u.voice = v; u.lang = v.lang; if (!i) u.onstart = () => { if (io === parlato) { setMood("speak"); anima(); } }; if (i === righe.length - 1) u.onend = u.onerror = () => { if (io === parlato) zitto(); }; speechSynthesis.speak(u); });
}
function updateVoiceButton() { const b = $("btnVoice"); b.classList.toggle("on", voiceOn); b.setAttribute("aria-pressed", String(voiceOn)); b.querySelector("use").setAttribute("href", voiceOn ? "#i-vol" : "#i-mute"); stato(); }
function setVoice(on) { voiceOn = on; store.set("tobyVoice", on ? "1" : "0"); updateVoiceButton(); if (on) speak("Voce accesa."); else zitto(); }
$("amiciBtn").onclick = () => amici.apri();
$("btnVoice").onclick = () => setVoice(!voiceOn);
if ("speechSynthesis" in window) speechSynthesis.addEventListener?.("voiceschanged", disegnaAbilita);

// ---------------------------------------------------------------- invio
async function salvaMemoria() { if (memoria.length > 50) { const via = memoria.length - 50; memoria = memoria.slice(via); inizio = Math.max(0, inizio - via); } await kv.scrivi("memoria", memoria); }
let apriDopo = 0;   // timer o gioco da aprire dopo la risposta: se scrivi altro non ti sposto
async function send(text) {
  clearTimeout(apriDopo); clearTimeout(ripasso);
  text = (text || "").trim(); if (!text) return;
  if (busy) { toast("Sto ancora rispondendo: premi Ferma per interrompermi"); return; }
  if (text.length > 6000) { addMessage("err", "Il messaggio è troppo lungo per il telefono (massimo 6000 caratteri). Salvalo come file e chiedimi di leggerlo."); return; }
  if (!largo.matches || document.body.dataset.view === "studio") vista("chat"); toggleCorePop(false);
  if (text.startsWith("/")) { await comando(text); return; }
  zitto(); addMessage("user", text, "Tu"); coreWave("acc2"); setBusy(true); const t0 = performance.now(); ferma = new AbortController();
  let vivo = null, prossimo = 0, ultimoPezzo = "";
  const togli = () => { clearTimeout(prossimo); prossimo = 0; if (vivo) { vivo.remove(); vivo = null; } };
  const etichetta = () => "Toby · telefono" + (motore.attivo ? " · " + (eAuto() ? "auto: " : "") + motore.attivo : "");
  const ridisegna = () => { prossimo = 0; if (!ultimoPezzo) return; const g = vicinoFondo(); if (!vivo) { vivo = addMessage("bot", ultimoPezzo, etichetta()); $("thinking").classList.remove("show"); } else { const c = vivo.querySelector(".corpo"); c.replaceChildren(); renderRich(c, ultimoPezzo); } giu(g); };
  const amb = {
    motore, note, nome: store.get("tobyNome", ""), nomiFile, inizio, fatti: fatti.flat(), memoria: sicura(), segnale: ferma.signal, ...studio.perGiro(), livello: livelli.frase, tema: temaDaFrase, abiti: guardaroba.frase, mappe: studio.mappe.frase, gesto: (g) => { const v = DICO[g]; return v[Math.floor(Math.random() * v.length)] + (document.body.dataset.theme === "amico" ? "" : "\nPer vedermi scrivi «metti il tema Amico»."); }, foco: foco.rispondi, record: partite.frase, velocita: motore.lettura,
    attivita: activity, chiedi: (m) => chiedi(m), pezzo: (t) => { ultimoPezzo = t; if (!t) { togli(); $("thinking").classList.add("show"); } else if (!prossimo) prossimo = setTimeout(ridisegna, 90); },
  };
  amb.scuola.timer = foco.acceso(); amb.scuola.temi = temi.perGiro(); amb.scuola.mappe = studio.mappe.titoli(); amb.scuola.amico = amici.nome();
  try {
    // se serve il modello ed e' spento, lo accendo adesso
    const d = riconosci(text, new Date(), nomiFile, amb.scuola);
    if ((!d || ["componi", "con_file"].includes(d.tipo)) && !motore.attivo) {
      const id = sceltaOra(); if (id) { $("doingText").textContent = "Accendo " + id + "…"; if (!await accendi(id)) return; $("doingText").textContent = "Sto pensando…"; }
    }
    if (caldo && (!d || ["componi", "con_file"].includes(d.tipo))) {   // se sta gia' leggendo la conversazione lo lascio finire: quel lavoro serve anche a questa risposta
      const giuPerFerma = () => fermaCaldo.abort(); ferma.signal.addEventListener("abort", giuPerFerma, { once: true });
      if (C.strumentiRichiesti(text).length) await raffredda(); else await caldo;
    }
    const r = await giro(text, amb); togli();
    ultimoTempo = ((performance.now() - t0) / 1000).toFixed(1).replace(".", ",") + " s" + (r.tempi && r.tempi.predicted_per_second ? ` · ${Math.round(r.tempi.predicted_per_second)} token/s` : "");
    inizio = r.inizio; if (!r.diretto) letto = r.strumenti ? "" : impronta(r.sistema, inizio); fatti.push(r.riusciti.slice()); fatti = fatti.slice(-4);
    memoria.push({ role: "user", content: text });
    if (r.testo) {
      const m = addMessage("bot", r.testo, r.diretto ? "Toby" : etichetta()); m.style.animation = "none";
      if (!r.verificata) { m.classList.add("unverified"); m.appendChild(el("span", "badge", "non verificato: nessuno strumento l'ha fatto davvero")); }
      const dubbia = !r.verificata || r.fallita; if (dubbia) memoria[memoria.length - 1].dubbia = true;
      memoria.push({ role: "assistant", content: r.testo, ...(dubbia ? { dubbia } : {}) });
    } else if (r.fermato) memoria.pop();
    await salvaMemoria(); coreWave("acc3"); note = await kv.leggi("note", []); nomiFile = await file.nomi(); if (r.riusciti.some((x) => /deadline|grade|card|timetable|material|item/.test(x))) await studio.ricarica();
    if (r.testo && !r.fermato && !r.fallita) livelli.premia("uso", ...["scadenza", "voto", "lista"].filter((_, i) => r.riusciti.includes(["save_deadline", "save_grade", "save_list_item"][i])));
    activity(r.fermato ? "Fermato" : "Risposta in " + ultimoTempo); setBusy(false);
    if (r.apri && r.apri.gesto) scena.react(r.apri.gesto); else if (document.body.dataset.theme === "amico" && !r.fermato) scena.react(r.riusciti.some((x) => /file/.test(x)) ? "wow" : /\?\s*$/.test(r.testo) ? "curious" : "happy");
    if (voiceOn && r.testo && !r.fermato) speak(r.testo);
    if (r.apri && "interroga" in r.apri) setTimeout(() => { if (!busy) studio.interroga(r.apri.interroga); }, reduced ? 0 : 700);
    if (r.apri && r.apri.foco) apriDopo = setTimeout(() => { if (!busy && !$("input").value) foco.apri(); }, reduced ? 0 : 1100);
    if (r.apri && (r.apri.temi || r.apri.foto || r.apri.abiti)) apriDopo = setTimeout(() => { if (!busy && !$("input").value && !document.querySelector("dialog[open]")) { if (r.apri.foto) foto.apri(); else if (r.apri.abiti) guardaroba.apri(); else temi.apri(true); } }, reduced ? 0 : 600);
    if (r.apri && (r.apri.mappa || r.apri.amici || r.apri.programma || r.apri.avventura)) apriDopo = setTimeout(() => { if (busy || $("input").value || document.querySelector("dialog[open]")) return; if (r.apri.mappa) studio.mappe.vai(r.apri.mappa, r.apri.titolo); else if (r.apri.programma) laboratorio.apri(r.apri.programma.trim()); else if (r.apri.avventura) avventura.apri(); else amici.apri(r.apri.amici); }, reduced ? 0 : 700);
    if (r.apri && r.apri.voce) apriDopo = setTimeout(async () => { if (busy || $("input").value || document.querySelector("dialog[open]")) return; const { file: f, mazzo } = r.apri.voce; if (f) ascolta.testo((await file.leggi(f)) ?? "", f); else ascolta.carte(mazzo); }, reduced ? 0 : 600);
    if (r.apri && "gioco" in r.apri) apriDopo = setTimeout(() => { if (!busy && !$("input").value && !document.querySelector("dialog[open]")) partite.apri(r.apri.gioco, r.apri.mazzo || undefined); }, reduced ? 0 : 600);
  } catch (e) {
    togli();
    if (e.serveModello) { const m = addMessage("err", "Per questa domanda mi serve un modello, e nel telefono non ce n'è ancora uno."); m.appendChild(bott("Scegli il modello", () => { showTab("paneModels"); vista("schede"); })); }
    else { activity(String(e.message || e), "bad"); addMessage("err", "Qualcosa è andato storto: " + (e.message || e)); await motore.spegni(); setMood("error"); coreWave("warn"); setTimeout(() => { if (scena.getMood() === "error") setMood("idle"); }, 4000); }
  } finally { ferma = null; if (busy) setBusy(false); disegnaModelli(); ripassa(); }
}
$("composer").addEventListener("submit", (e) => { e.preventDefault(); if (busy) { if (ferma) ferma.abort(); return; } const t = $("input").value; $("input").value = ""; autoGrow(); send(t); });
$("input").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy) $("composer").requestSubmit(); } });
function autoGrow() { const t = $("input"); t.style.height = "44px"; t.style.height = Math.min(140, t.scrollHeight) + "px"; }
$("input").addEventListener("input", () => { autoGrow(); scena.wakeUp(); const r = $("input").getBoundingClientRect(); scena.gazeTo(r.left + r.width * .4, r.top); });
document.querySelectorAll(".quick button").forEach((b) => (b.onclick = () => send(b.dataset.cmd || b.dataset.text)));
document.addEventListener("pointerdown", (e) => {   // onda sul pulsante Invia
  const b = e.target.closest && e.target.closest("button.primary"); if (!b || b.disabled || reduced) return; const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), i = el("span", "ripple");
  i.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`; b.appendChild(i); setTimeout(() => i.remove(), 600);
});

// ---------------------------------------------------------------- comandi con "/"
const AIUTO = `Comandi:
/modello              elenco dei modelli
/modello <numero|nome> cambia modello
/modello auto         Toby sceglie il migliore
/voce on | off        legge le risposte
/memoria              quanti messaggi ricordo
/memoria clear        nuova chat (prima fa una copia)
/note                 i ricordi salvati
/ricorda <testo>      salva un ricordo
/dimentica <numero>   toglie un ricordo
/cartella             i file di Toby
/studio               scadenze, voti, carte, orario e liste
/livello              a che livello è il Nucleo
/timer                concentrazione, con i minuti per materia
/giochi               impiccato, numero, calcolo veloce, sfida lampo
/sfida                quiz di un minuto con le tue carte
/ascolta              ti leggo le carte ad alta voce
/mappe                le tue mappe per studiare
/amici                la chat di Toby e del suo amico
/programma            scrivi istruzioni e Bit disegna
/avventura            la storia di Toby e Bit, a scelte
/schermo              se i pulsanti in basso si vedono male
/web <cosa>           cerca su Wikipedia
/foto                 legge il testo da una foto
/temi                 i tuoi colori e il tuo sfondo
/guardaroba           cappelli e occhiali per l'Amico
/nome <nome>          come ti chiami
/motore auto | cpu    scheda grafica o solo processore
/config  /log  /backup

Senza comandi: «quanto fa 20% di 350», «crea il file spesa.txt con dentro: latte, pane», «ricordati che…»,
«verifica di storia giovedì», «7 in mate», «interrogami in storia»,
«lunedì ho mate, storia e arte», «cosa metto nello zaino?», «aggiungi latte alla spesa»,
«studio storia per 25 minuti», «quanto ho studiato oggi?», «giochiamo»,
«cerca sul web Giuseppe Garibaldi», «leggi una foto», «crea un tema»,
«sfida lampo in storia», «mettiti il berretto»,
«ripasso ad alta voce in storia», «balla»,
«mappa: Roma: re, repubblica, impero», «chiama Bit»,
«avanti 50, gira 90, ripeti 4», «avventura»`;
async function comando(text) {
  if (busy) { toast("Aspetta che finisca la risposta"); return; }
  const [c, ...resto] = text.trim().split(/\s+/), arg = resto.join(" ").trim(), low = arg.toLowerCase(), sys = (t) => { if (!largo.matches) vista("chat"); return addMessage("sys", t); }; activity("comando " + text, "cmd");
  switch (c.toLowerCase()) {
    case "/help": case "/aiuto": sys(AIUTO); break;
    case "/modello": {
      if (!arg) { sys("Modelli:\n" + modelli.map((m, i) => `${i + 1}. ${m.id}  ${gb(m.mb)}  ${m.presente ? (motore.attivo === m.id ? "acceso" : "nel telefono") : "da scaricare"}`).join("\n") + `\nScelta: ${store.get("tobyModello", "auto")}`); break; }
      if (["claude", "nemotron", "nvidia"].includes(low)) { sys("Sul telefono uso solo modelli locali."); break; }
      if (low === "auto" || low === "locale") { store.set("tobyModello", "auto"); const a = sceltaAuto(); disegnaModelli(); if (!a) { toast("AUTO attivo: prima scarica un modello", 3200); break; } if (await accendi(a)) toast("AUTO: uso " + a); break; }
      const m = /^\d+$/.test(low) ? modelli[+low - 1] : modelli.find((x) => x.id === low || x.id.replace(":", " ") === low);
      if (!m) { sys(`Modello «${arg}» non trovato. Scrivi /modello per vedere l'elenco.`); break; }
      if (!m.presente) { await scarica(m.id); break; }
      if (motore.pesanti().includes(m.id) && !await chiedi(`L'ultima volta ${m.id} ha fatto chiudere la pagina: forse è troppo pesante per questo telefono. Riprovo?`)) break;
      motore.perdona(m.id); store.set("tobyModello", m.id); if (await accendi(m.id)) toast("Uso " + m.id); disegnaModelli(); break;
    }
    case "/voce": if (low === "on" || low === "off") setVoice(low === "on"); else sys("Voce " + (voiceOn ? "accesa" : "spenta") + ". Usa /voce on oppure /voce off."); break;
    case "/memoria":
      if (low === "clear") {
        if (!memoria.length) { sys("La conversazione è già vuota."); break; }
        if (!await chiedi("Comincio una nuova chat?\nLa conversazione di adesso va in un file dell'Archivio.")) break;
        const d = new Date(), n = `Archivio/chat-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}.txt`;
        await file.scrivi(n, memoria.map((m) => (m.role === "user" ? "TU: " : "TOBY: ") + m.content).join("\n\n")); memoria = []; inizio = 0; fatti = []; await kv.scrivi("memoria", []); nomiFile = await file.nomi();
        $("log").querySelectorAll(".msg, .step").forEach((x) => x.remove()); addMessage("bot", WELCOMES[Math.floor(Math.random() * WELCOMES.length)], "Toby"); toast("Nuova chat. Quella vecchia è nell'Archivio."); if (!largo.matches) vista("chat"); stato();
      } else sys(`${memoria.length} messaggi in memoria (massimo 50).\nIl modello rilegge i più recenti, fino a circa ${CONTESTO} token.`);
      break;
    case "/note": sys(note.length ? "Ricordi:\n" + note.map((n, i) => `${i + 1}. ${n}`).join("\n") + "\n\nPer toglierne uno: /dimentica <numero>" : "Nessun ricordo. Scrivi «ricordati che…» oppure /ricorda <testo>."); break;
    case "/ricorda": if (arg) await send("Ricordati che " + arg.replace(/\?/g, "")); else sys("Scrivi /ricorda seguito da cosa ricordare."); break;
    case "/dimentica": if (/^\d+$/.test(arg)) await send("dimentica il ricordo " + arg); else sys("Scrivi /dimentica seguito dal numero del ricordo (vedi /note)."); break;
    case "/giochi": partite.apri(low); break;
    case "/timer": foco.apri(); break;
    case "/temi": temi.apri(); break;
    case "/schermo": store.set("tobySchermo", store.get("tobySchermo", "") === "no" ? "" : "no"); rifaiSchermo(); addMessage("bot", (store.get("tobySchermo", "") === "no" ? "Correzione dello schermo **spenta**. Riscrivi /schermo per riaccenderla.\n" : "Correzione dello schermo **accesa**. Riscrivi /schermo per spegnerla.\n") + misure(), "Toby"); break;
    case "/guardaroba": guardaroba.apri(); break;
    case "/sfida": partite.apri("lampo"); break;
    case "/ascolta": ascolta.carte(""); break;
    case "/amici": amici.apri(); break;
    case "/programma": laboratorio.apri(); break;
    case "/avventura": avventura.apri(); break;
    case "/mappe": studio.mappe.vai("elenco"); break;
    case "/foto": foto.apri(); break;
    case "/web": if (arg) await send("cerca sul web " + arg); else { vista("chat"); $("input").value = "cerca sul web "; autoGrow(); $("input").focus(); } break;
    case "/livello": sys(livelli.frase().replace(/\*\*/g, "")); break;
    case "/studio": vista("studio"); break;
    case "/cartella": case "/file": openFolders(); break;
    case "/nome": if (arg) { store.set("tobyNome", arg.slice(0, 40)); sys("Piacere, " + arg.slice(0, 40) + "!"); } else sys("Ti chiamo: " + (store.get("tobyNome", "") || "(non lo so ancora)") + "\nPer cambiarlo: /nome <nome>"); break;
    case "/motore": if (low === "auto" || low === "cpu") { store.set("tobyMotore", low); await raffredda(); await motore.spegni(); disegnaModelli(); sys("Motore: " + (low === "cpu" ? "solo processore" : "automatico") + ". Vale dalla prossima risposta."); } else sys("Usa /motore auto oppure /motore cpu."); break;
    case "/config": {
      const q = await (navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().catch(() => null) : null), p = await (navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(() => false) : false), dt = motore.dettagli;
      sys(`Toby ${VERSIONE}\nModello: ${motore.attivo || "nessuno"} (scelta: ${store.get("tobyModello", "auto")})\nMotore: ${store.get("tobyMotore", "auto")}${dt ? ` · ${dt.gpu ? "scheda grafica" : "processore"} · ${dt.fili} thread · versione ${dt.safari ? "Safari" : "standard"}` : ""}\nContesto: ${CONTESTO} token\nTema: ${document.body.dataset.theme} ${document.body.dataset.mode}\nSpazio usato: ${q ? gb(Math.round(q.usage / 1e6)) + " su " + gb(Math.round(q.quota / 1e6)) : "non lo so"}\nDati protetti dal telefono: ${p ? "sì" : "no"}\nAperto dalla Home: ${daHome ? "sì" : "no"}\nPronto senza internet: ${navigator.serviceWorker && navigator.serviceWorker.controller ? "sì" : "non ancora"}`); break;
    }
    case "/log": sys(registro.slice(-40).join("\n") || "Registro vuoto."); break;
    case "/backup": await backup(); break;
    case "/esci": sys("Per spegnermi basta chiudere l'app. I tuoi dati restano nel telefono."); break;
    default: sys(`Comando sconosciuto: ${c}\nScrivi /help per l'elenco.`);
  }
}

// ---------------------------------------------------------------- file di Toby
async function condividi(nome, testo, tipo = "text/plain") {
  const f = new File([testo], nome.split("/").pop(), { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === "AbortError") return false; } }
  const a = el("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); return true;
}
async function backup() { try { const d = new Date(); if (await condividi(`Toby-copia-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`, await creaCopia(), "application/json")) { toast("Copia pronta: conversazione, ricordi, scuola e file"); activity("Copia di sicurezza creata"); } } catch (e) { toast("Copia non riuscita: " + e.message, 4000); } }
async function openFolders() { $("fReason").textContent = ""; await disegnaFile(); if (!$("folders").open) $("folders").showModal(); }
async function disegnaFile() {
  const v = (await file.elenco()).sort((a, b) => a.nome.startsWith("Archivio/") - b.nome.startsWith("Archivio/") || b.data - a.data); nomiFile = v.map((x) => x.nome); stato();
  $("fList").replaceChildren(...(v.length ? v.map((f) => { const li = el("li"), b = bott("", () => apriFile(f.nome)); b.append(el("span", "", f.nome), el("small", "", peso(f.byte))); li.appendChild(b); return li; }) : [el("li", "empty", "Ancora nessun file. Chiedi a Toby di crearne uno, oppure tocca «Nuovo».")]));
}
let aperto = null;
async function apriFile(nome) { aperto = nome; $("fileTitle").textContent = nome ? "Modifica" : "Nuovo file"; $("fileName").value = nome || ""; $("fileText").value = nome ? (await file.leggi(nome)) ?? "" : ""; $("fileReason").textContent = ""; $("fileDel").hidden = $("fileShare").hidden = !nome; if (!$("fileDlg").open) $("fileDlg").showModal(); }
$("btnFolder").onclick = openFolders; $("fClose").onclick = () => $("folders").close(); $("fileClose").onclick = () => $("fileDlg").close(); $("fNew").onclick = () => apriFile(null); $("fBackup").onclick = backup;
$("fileSave").onclick = async () => {
  try {
    const n = C.percorsoSicuro($("fileName").value), testo = $("fileText").value; if (!C.nomeFile(n)) throw new Error("aggiungi un'estensione al nome, es. .txt");
    if (n !== aperto && (await file.nomi()).includes(n)) throw new Error("esiste già un file con questo nome");
    await file.scrivi(n, testo); if (aperto && aperto !== n) await file.archivia(aperto); $("fileDlg").close(); toast("Salvato: " + n); await disegnaFile();
  } catch (e) { $("fileReason").textContent = "Non salvato: " + e.message; }
};
$("fileDel").onclick = async () => { if (!aperto) return; if (!await chiedi(aperto.startsWith("Archivio/") ? `Tolgo per sempre «${aperto}»?` : `Elimino «${aperto}»?\nVa nell'Archivio, quindi puoi recuperarlo.`)) return; try { await file.archivia(aperto); $("fileDlg").close(); await disegnaFile(); } catch (e) { $("fileReason").textContent = e.message; } };
$("fileVoce").onclick = () => ascolta.testo($("fileText").value, $("fileName").value.trim() || "File", true);
$("fileShare").onclick = () => condividi(aperto, $("fileText").value).catch((e) => ($("fileReason").textContent = e.message));
$("fImport").onchange = async (e) => {
  const no = []; let n = 0;
  for (const f of e.target.files) { try { if (f.size > 900000) throw new Error("troppo grande"); const t = await f.text(); if (t.includes("\u0000")) throw new Error("non è un file di testo"); const p = C.percorsoSicuro(f.name); if ((await file.nomi()).includes(p) && await file.leggi(p) !== t) await file.archivia(p); await file.scrivi(p, t); n++; } catch (x) { no.push(f.name + ": " + x.message); } }
  e.target.value = ""; $("fReason").textContent = no.join("\n"); if (n) toast(n === 1 ? "1 file importato" : n + " file importati"); await disegnaFile();
};
$("fRestore").onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { const t = await f.text(); if (!await chiedi("Rimetto questa copia di Toby?\nLa conversazione viene sostituita; ricordi, scadenze, voti, carte, liste e minuti di studio si sommano e i file diversi vanno nell'Archivio.")) return; const r = await rimettiCopia(t); note = await kv.leggi("note", []); memoria = await kv.leggi("memoria", []); inizio = 0; mostraStoria(); await studio.ricarica(); await livelli.ricarica(); await foco.ricarica(); await partite.ricarica(); await temi.ricarica(); await disegnaFile(); toast(`Rimessi ${r.file} file, ${r.note} ricordi, ${r.messaggi} messaggi e ${r.scuola} voci tra scuola e liste`, 3600); }
  catch (x) { $("fReason").textContent = "Copia non rimessa: " + x.message; }
};

// ---------------------------------------------------------------- Nucleo: trascina, tocca, pannello rapido (v5.3)
function lastBotText() { for (let i = memoria.length - 1; i >= 0; i--) if (memoria[i].role === "assistant") return memoria[i].content; return ""; }
function fillCorePop() {
  $("cpState").textContent = $("coreState").textContent; $("cpModel").textContent = motore.attivo || "nessuno"; $("cpTime").textContent = ultimoTempo; $("cpMem").textContent = memoria.length + " messaggi";
  const hud = document.body.dataset.theme === "hud", i = scena.sunSign(new Date()); $("cpSkyK").textContent = hud ? "Ora" : "Il Sole è in"; $("cpSky").textContent = hud ? new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : scena.ZODIAC_NAMES[i];
  $("cpRead").disabled = $("cpCopy").disabled = !lastBotText(); const fx = $("cpFx"), on = scena.gl3dOn(); fx.hidden = !core3D.start; fx.classList.toggle("fx-on", on); fx.setAttribute("aria-pressed", String(on));
}
function toggleCorePop(open) {
  const pop = $("corePop"), wrap = $("coreWrap"); if (open === undefined) open = pop.hidden;
  if (open) { fillCorePop(); pop.hidden = false; const r = wrap.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, H = window.visualViewport ? visualViewport.height : innerHeight; let y = r.bottom - r.height * .08; if (y + h > H - 10) y = Math.max(10, H - h - 10); pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + "px"; pop.style.top = y + "px"; coreSpin.kick = 1; coreWave("acc2"); } else pop.hidden = true;
  wrap.setAttribute("aria-expanded", String(open));
}
{
  const wrap = $("coreWrap"), core = $("core"), local = (e) => { const r = core.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  wrap.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; try { wrap.setPointerCapture(e.pointerId); } catch { /* niente */ } coreSpin.drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false }; coreSpin.vy = coreSpin.vp = 0; coreSpin.over = true; [coreSpin.mx, coreSpin.my] = local(e); });
  wrap.addEventListener("pointermove", (e) => {
    coreSpin.over = true; [coreSpin.mx, coreSpin.my] = local(e); const d = coreSpin.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y, now = performance.now(), dt = Math.max(8, now - d.t);
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 5) { d.moved = true; wrap.classList.add("dragging"); }
    if (d.moved) { coreSpin.yaw += dx * .012; coreSpin.pitch = Math.max(-1.1, Math.min(1.1, coreSpin.pitch + dy * .01)); coreSpin.vy = Math.max(-.25, Math.min(.25, dx * .012 * 16 / dt)); coreSpin.vp = Math.max(-.12, Math.min(.12, dy * .01 * 16 / dt)); } d.x = e.clientX; d.y = e.clientY; d.t = now;
  });
  const end = (e) => { const d = coreSpin.drag; coreSpin.drag = null; wrap.classList.remove("dragging"); if (d && !d.moved && e.type === "pointerup") toggleCorePop(); if (e.pointerType !== "mouse") { coreSpin.over = false; coreSpin.mx = -1; } };
  wrap.addEventListener("pointerup", end); wrap.addEventListener("pointercancel", end); wrap.addEventListener("pointerleave", () => { coreSpin.over = false; coreSpin.mx = -1; });
  wrap.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleCorePop(); } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); coreSpin.vy += e.key === "ArrowLeft" ? -.05 : .05; } });
  document.addEventListener("pointerdown", (e) => { if (!$("corePop").hidden && !$("corePop").contains(e.target) && !wrap.contains(e.target)) toggleCorePop(false); }); document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggleCorePop(false); });
  $("cpRead").onclick = () => { toggleCorePop(false); speak(lastBotText()); }; $("cpCopy").onclick = async () => toast(await copia(lastBotText()) ? "Ultima risposta copiata" : "Copia non riuscita"); $("cpWrite").onclick = () => { toggleCorePop(false); vista("chat"); $("input").focus(); };
  $("cpTheme").onclick = (e) => { const o = ["saggio", "hud", "amico"], n = o[(o.indexOf(document.body.dataset.theme) + 1) % 3]; toggleCorePop(false); morph(() => applyTheme(n), e.currentTarget); };
  $("cpFx").onclick = () => { if (scena.gl3dOn()) { store.set("tobyFx", "0"); core3D.stop(); toast("Nucleo 3D spento"); } else if (core3D.reduced) toast("Il 3D resta spento: nel telefono è attivo «Riduci movimento»", 3000); else if (core3D.start && core3D.start()) { store.set("tobyFx", "1"); toast("Nucleo 3D acceso"); } else toast("Questo browser non supporta il 3D: resta il Nucleo 2D", 3000); fillCorePop(); };
}
for (const f of [$("faceWrap"), $("abitiFaccia")]) {   // carezze, solletico e occhiolino
  const tocchi = creaTocchi((cosa, lato) => scena.react(cosa, lato)), dove = (e) => { const r = f.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e.timeStamp]; };
  f.addEventListener("pointerdown", (e) => { scena.gazeTo(e.clientX, e.clientY); tocchi.giu(...dove(e)); }); f.addEventListener("pointermove", (e) => { scena.gazeTo(e.clientX, e.clientY); tocchi.muovi(...dove(e)); }); f.addEventListener("pointerup", (e) => tocchi.su(e.timeStamp)); f.addEventListener("pointercancel", tocchi.via); f.addEventListener("pointerleave", tocchi.via);
}

// ---------------------------------------------------------------- avvio
function mostraStoria() { $("log").querySelectorAll(".msg, .step").forEach((x) => x.remove()); memoria.forEach((m) => addMessage(m.role === "user" ? "user" : "bot", m.content, m.role === "user" ? "Tu" : "Toby").classList.add("old")); if (!memoria.length) addMessage("bot", WELCOMES[Math.floor(Math.random() * WELCOMES.length)], "Toby"); $("log").scrollTop = $("log").scrollHeight; }
function apriInizio() { const home = iOS && !daHome && !sessionStorage.getItem("tobySaltaHome"); $("passoHome").hidden = !home; $("passoModello").hidden = home; $("nomeUtente").value = store.get("tobyNome", ""); if (!$("inizio").open) $("inizio").showModal(); }
$("homeSalta").onclick = () => { sessionStorage.setItem("tobySaltaHome", "1"); apriInizio(); }; $("inizioClose").onclick = () => $("inizio").close(); $("nomeUtente").onchange = (e) => store.set("tobyNome", e.target.value.trim().slice(0, 40));

// Service worker: fa funzionare Toby senza internet e permette al motore di usare piu' processori insieme.
async function serviceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const nuovaPagina = !navigator.serviceWorker.controller, r = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    const avvisa = (w) => { if (!w || !navigator.serviceWorker.controller) return; const t = toast("C'è una nuova versione di Toby. ", 0, bott("Aggiorna", () => { t.remove(); w.postMessage("aggiorna"); })); };
    if (r.waiting) avvisa(r.waiting); r.addEventListener("updatefound", () => { const w = r.installing; w && w.addEventListener("statechange", () => { if (w.state === "installed") avvisa(w); }); });
    let fatto = false; navigator.serviceWorker.addEventListener("controllerchange", () => { if (fatto) return; if (nuovaPagina && (crossOriginIsolated || sessionStorage.getItem("tobyRicarica") || motore.scarico || busy)) return; fatto = true; sessionStorage.setItem("tobyRicarica", "1"); location.reload(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && navigator.onLine) r.update().catch(() => {}); });
    if (nuovaPagina) await new Promise((ok) => { navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true }); setTimeout(ok, 5000); if (navigator.serviceWorker.controller) ok(); });   // prima volta: aspetto che sia pronto (la pagina si ricarica una volta)
    if (nuovaPagina && r.active && !navigator.serviceWorker.controller && !sessionStorage.getItem("tobyRicarica")) { sessionStorage.setItem("tobyRicarica", "1"); location.reload(); }
  } catch (e) { activity("Uso senza internet non disponibile: " + e.message, "bad"); }
}
// Se sei tu a chiudere o a cambiare app, la pagina prima diventa nascosta: non e' un blocco e il modello non ha colpa.
let sospeso = null;
const nascosta = () => { sospeso = motore.caduta() || sospeso; motore.dimenticaCaduta(); };
document.addEventListener("visibilitychange", () => { if (document.hidden) nascosta(); else { if (sospeso && (busy || motore.occupato)) store.set("tobyCarico", sospeso); sospeso = null; } });
addEventListener("pagehide", nascosta);

async function avvio() {
  const t0 = performance.now(); applyTheme(store.get("tobyTheme", "saggio"), true); showTab(TABS.some((t) => t.dataset.pane === store.get("tobyTab")) ? store.get("tobyTab") : "paneModels"); vista("chat"); scena.startScene(); import("./nucleo3d.js").catch(() => {});
  const via = () => { const s = $("splash"); if (s && !s.classList.contains("done")) { s.classList.add("done"); setTimeout(() => s.remove(), 600); } }; setTimeout(via, 2600);
  try { memoria = (await kv.leggi("memoria", [])).filter((m) => m && typeof m.content === "string"); note = await kv.leggi("note", []); nomiFile = await file.nomi(); await studio.ricarica(); await livelli.ricarica(); await foco.ricarica(); await partite.ricarica(); await temi.ricarica(); }
  catch (e) { addMessage("err", "Non riesco ad aprire la memoria del telefono: " + (e && e.message || e) + "\nSe sei in navigazione privata, apri Toby in una scheda normale."); }
  mostraStoria(); updateVoiceButton(); updateChrome(); const sw = serviceWorker();
  const caduto = motore.caduta(); motore.dimenticaCaduta(); if (caduto) motore.segnaPesante(caduto);
  await aggiornaModelli(); setTimeout(via, reduced ? 0 : Math.max(0, 750 - (performance.now() - t0))); await sw;
  if (caduto) { const m = addMessage("err", `L'ultima volta la pagina si è chiusa mentre usavo ${caduto}: forse è troppo pesante per questo telefono. Non lo riaccendo da solo.`); m.appendChild(bott("Scegli un altro modello", () => { showTab("paneModels"); vista("schede"); })); return; }
  if (!modelli.some((m) => m.presente)) { apriInizio(); return; }
  const id = sceltaOra(); if (id && !busy) await accendi(id);
}
avvio();
