// =============================================================================
//  LA CHAT DI TOBY E DEL SUO AMICO
// =============================================================================
//  Le scenette sono gia' scritte (amici.js) e non usano il modello. Il modello
//  serve solo quando scrivi tu qualcosa che non e' un comando.
// =============================================================================
import * as A from "./amici.js";
import * as P from "./programmi.js";
import { faccina } from "./faccine.js";
import { kv } from "./dati.js";

const $ = (id) => document.getElementById(id), TIENI = 60;
export function creaAmici({ el, bott, inline, memoria, attivita, premia, carte, situazione, abiti, colori, parla, chiediConferma, programma, avventura }) {
  const d = $("amiciDlg"), log = $("amiciLog"), fermo = matchMedia("(prefers-reduced-motion: reduce)").matches; let righe = [], giro = 0, chi = "", umore = "", finoUmore = 0, indovina = null, modello = null, quieto = 0, viste = [], anim = [], svelto = false, sbriga = null, caricata = false;
  const nome = () => A.nomeBuono(memoria.get("tobyAmico", A.NOME)) || A.NOME, io = (x) => (x === "toby" ? "Toby" : x === "bit" ? nome() : "Tu");
  const aspetta = (ms) => new Promise((ok) => { if (svelto) { setTimeout(ok, 30); return; } const t = setTimeout(fine, ms); function fine() { clearTimeout(t); sbriga = null; ok(); } sbriga = fine; });
  const giu = () => { log.scrollTop = log.scrollHeight; };
  function riga(da, testo) { const r = el("div", "am " + da), b = el("div", "am-testo"); r.append(el("small", "", io(da)), b); if (testo) inline(b, testo); log.appendChild(r); while (log.children.length > 140) { const v = log.firstChild; anim = anim.filter((a) => !v.contains(a.tela)); v.remove(); } giu(); return b; }
  async function ricorda(...v) { righe = [...righe, ...v].slice(-TIENI); try { await kv.scrivi("amici", righe); } catch (e) { attivita("Chat degli amici non salvata: " + (e && e.message || e), "bad"); } }

  // ---- le due facce e i disegni che si muovono: un solo giro di disegno, solo a finestra aperta
  function disegna(t) {
    if (!d.open) return; if (!fermo) requestAnimationFrame(disegna); if (document.hidden) return; const f = $("amiciFacce"), q = Math.min(2, devicePixelRatio || 1), W = f.clientWidth, H = f.clientHeight; if (!W) return; if (f.width !== Math.round(W * q) || f.height !== Math.round(H * q)) { f.width = Math.round(W * q); f.height = Math.round(H * q); }
    const c = f.getContext("2d"), S = Math.min(H * .78, W * .3), q0 = colori(), p = document.body.dataset.mode === "chiaro" && !q0.occhi ? { ...q0, occhi: "#ffe3a3" } : q0, um = t < finoUmore ? umore : ""; c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H); const a = abiti(); faccina(c, "toby", W * .29, H * .57, S, t, { parla: chi === "toby", umore: um && um.endsWith("toby") ? um.slice(0, -4) : "", guarda: chi ? 1 : Math.sin(t / 2600) }, p, a); faccina(c, "bit", W * .71, H * .57, S * .92, t, { parla: chi === "bit", umore: um && um.endsWith("bit") ? um.slice(0, -3) : "", guarda: chi ? -1 : Math.sin(t / 3100 + 2) }, p);
    for (const x of anim.slice(-3)) { const r = x.tela.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; foglio(x, (t - x.t0) / 1000); }
  }
  function foglio(x, s) { try { const k = x.tela.width / 300; x.c.setTransform(k, 0, 0, k, 0, 0); P.esegui(x.p, x.c, 300, 200, fermo ? 2 : s, x.v); } catch { anim = anim.filter((y) => y !== x); } }

  // ---- un programma: il codice si scrive riga per riga, poi gira
  async function programma(x, mio, subito) {
    const b = riga(x.chi), v = { ...x.v }, pre = el("pre", "am-codice"), tela = el("canvas", "am-tela"), R = P.codice(x.programma, v), righePre = []; pre.tabIndex = 0; pre.setAttribute("aria-label", "Codice di " + P.PROGRAMMI[x.programma].nome); b.classList.add("largo-am"); b.append(pre); const q = Math.min(2, devicePixelRatio || 1); tela.width = 300 * q; tela.height = 200 * q; tela.setAttribute("role", "img"); tela.setAttribute("aria-label", P.PROGRAMMI[x.programma].nome + (x.sbagliato ? ", con un errore" : ""));
    for (const r of R) { if (mio !== giro) return; const s = el("span", "", r + "\n"); if (x.sbagliato && r.startsWith("const " + x.sbagliato)) s.className = "sospetta"; pre.appendChild(s); righePre.push(s); pre.scrollTop = pre.scrollHeight; giu(); if (!subito && !x.cursori) await aspetta(r ? 45 : 10); }
    if (mio !== giro) return; pre.scrollTop = 0; b.appendChild(tela); const a = { tela, c: tela.getContext("2d"), p: x.programma, v, t0: performance.now() }; anim.push(a); foglio(a, 0);
    if (x.cursori) { const box = el("div", "am-cursori"); for (const [k, [n, min, max, passo]] of Object.entries(P.PROGRAMMI[x.programma].cursori)) { const l = el("label"), i = el("input"), o = el("output", "", String(v[k]).replace(".", ",")); i.type = "range"; i.min = min; i.max = max; i.step = passo; i.value = v[k]; i.oninput = () => { quieto = performance.now(); v[k] = +i.value; o.textContent = String(v[k]).replace(".", ","); righePre[Object.keys(v).indexOf(k)].textContent = `const ${k} = ${v[k]};\n`; anim = [...anim.filter((y) => y !== a), a]; if (fermo) foglio(a, 2); }; l.append(el("span", "", n), i, o); box.appendChild(l); } b.appendChild(box); }
    giu();
  }

  async function recita(passi) {
    const mio = ++giro; svelto = false; indovina = null; $("amiciSalta").hidden = false;
    for (const x of passi) {
      if (mio !== giro || !d.open) return false; quieto = performance.now();
      if (x.programma) { chi = ""; await programma(x, mio); if (mio !== giro) return false; await ricorda({ chi: x.chi, programma: x.programma, v: x.v, ...(x.sbagliato ? { sbagliato: x.sbagliato } : {}), ...(x.cursori ? { cursori: true } : {}) }); if (x.cursori) premia("gioco"); await aspetta(x.sbagliato ? 2600 : 1800); continue; }
      const b = riga(x.chi); b.classList.add("scrive"); b.textContent = "…"; giu(); await aspetta(350 + Math.min(900, x.dice.length * 14)); if (mio !== giro) { b.parentNode.remove(); return false; } b.classList.remove("scrive"); b.textContent = ""; inline(b, x.dice); giu(); chi = x.chi; if (x.umore) { umore = x.umore + x.chi; finoUmore = performance.now() + 2200; } await ricorda({ chi: x.chi, testo: x.dice }); await aspetta(Math.min(2600, 500 + x.dice.length * 32)); if (mio === giro) chi = ""; if (x.attesa) await aspetta(x.attesa);
    }
    if (mio === giro) { chi = ""; $("amiciSalta").hidden = true; } return mio === giro;
  }

  // ---- tris: fra loro, oppure tu contro il suo amico
  async function tris(tu) {
    if (!await recita(tu ? [{ chi: "bit", dice: "Tu contro di me! Tu hai la X e cominci." }] : [{ chi: "bit", dice: "Tris! Io faccio la O." }, { chi: "toby", dice: "E io la X. Comincio io." }])) return; const mio = ++giro, g = Array(9).fill(""), b = riga("bit"), t = el("div", "tris"); svelto = false; $("amiciSalta").hidden = tu; b.appendChild(t); let turno = "x", finita = false;
    const segna = (i) => { g[i] = turno; turno = turno === "x" ? "o" : "x"; quieto = performance.now(); disegnaT(); }, disegnaT = () => { const w = A.vince(g); t.replaceChildren(...g.map((x, i) => { const q = bott(x.toUpperCase(), () => tocca(i), (x || "") + (w && w.tris.includes(i) ? " su" : "")); q.disabled = !tu || !!x || !!w || turno !== "x"; q.setAttribute("aria-label", `Casella ${i + 1}: ${x ? x.toUpperCase() : "vuota"}`); return q; })); giu(); return w; };
    const fine = async () => { const w = A.vince(g); if (!w) return false; finita = true; $("amiciSalta").hidden = true; const v = w.chi === "x" ? (tu ? "tu" : "toby") : w.chi === "o" ? "bit" : ""; if (tu) premia("gioco"); await recita(v === "tu" ? [{ chi: "bit", dice: "Hai vinto! Rivincita?" }, { chi: "toby", dice: "L'ho visto tutto. Bella mossa!", umore: "festa" }] : v === "toby" ? [{ chi: "toby", dice: "Tris! Ho vinto io.", umore: "festa" }, { chi: "bit", dice: "Mi ero distratto a contare le caselle." }] : v ? [{ chi: "bit", dice: tu ? "Tris! Stavolta ho vinto io." : "Tris! Hai visto che roba?", umore: "festa" }, { chi: "toby", dice: tu ? "Non arrenderti: ogni tanto si distrae." : "Ok, era bella. Rivincita!" }] : [{ chi: "bit", dice: "Pari!" }, { chi: "toby", dice: "Siamo troppo forti." }]); return true; };
    async function tocca(i) { if (mio !== giro || finita || g[i] || turno !== "x") return; segna(i); if (await fine()) return; await aspetta(700); if (mio !== giro) return; segna(A.mossa(g, "o", .7)); await fine(); }
    disegnaT(); if (tu) return; while (mio === giro && d.open) { await aspetta(900); if (mio !== giro) return; segna(A.mossa(g, turno, .8)); if (await fine()) return; }
  }

  async function fai(x) {
    quieto = performance.now(); if (modello) smetti();
    if (x.fa === "programma") { const tutti = Object.keys(P.PROGRAMMI), v = tutti.filter((k) => !viste.includes(k)), p = x.p || (v.length ? v : tutti)[Math.floor(Math.random() * (v.length || tutti.length))]; viste = [...viste.filter((k) => k !== p), p].slice(-5); await recita(A.scenaProgramma(p)); }
    else if (x.fa === "tris" || x.fa === "tris_tu") await tris(x.fa === "tris_tu"); else if (x.fa === "barzelletta") { const s = A.scenaBarzelletta(Math.random, sentite); sentite = [...sentite, s.i].slice(-12); await recita(s.passi); }
    else if (x.fa === "indovinello") { const i = A.INDOVINELLI[contaInd++ % A.INDOVINELLI.length]; if (await recita([{ chi: "bit", dice: "Indovinello per te! " + i[0] }, { chi: "toby", dice: "Scrivi la risposta qui sotto, oppure «mi arrendo»." }])) indovina = { i, prove: 0 }; }
    else if (x.fa === "ripasso") await recita(A.scenaRipasso(carte())); else if (x.fa === "ciao") await recita(A.scenaSaluto({ ...situazione(), prima: false, amico: nome() })); else if (x.fa === "nome") { memoria.set("tobyAmico", x.nome); intesta(); tasti(); await recita([{ chi: "bit", dice: `**${x.nome}**! Mi piace. Da oggi mi chiamo così.`, umore: "festa" }, { chi: "toby", dice: `Ciao ${x.nome}!` }]); }
  }
  let salutati = -1e9, sentite = [], contaInd = Math.floor(Math.random() * A.INDOVINELLI.length);

  async function scrivi(testo) {
    giro++; svelto = false; chi = ""; $("amiciSalta").hidden = true; for (const x of log.querySelectorAll(".scrive")) x.parentNode.remove(); quieto = performance.now(); const ind = indovina; riga("tu").textContent = testo; await ricorda({ chi: "tu", testo }); giu();
    if (ind) {
      if (/arrend|non lo so|boh|dimmelo/i.test(testo)) { await recita([{ chi: "bit", dice: `Era: **${ind.i[2]}**` }]); return; } if (A.indovinato(testo, ind.i[1])) { premia("gioco"); await recita([{ chi: "bit", dice: `Esatto! ${ind.i[2]}`, umore: "festa" }, { chi: "toby", dice: "Io ci avrei messo un'ora." }]); return; }
      if (!A.capisci(testo, nome())) { const n = ind.prove + 1; if (n >= 3) await recita([{ chi: "bit", dice: `Niente da fare. Era: **${ind.i[2]}**` }]); else if (await recita([{ chi: "bit", dice: n === 1 ? "No, ma ci sei quasi. Forse." : "Nemmeno. Ultima prova!" }])) indovina = { i: ind.i, prove: n }; return; }
    }
    const c = A.capisci(testo, nome()); if (c) { await fai(c); return; }
    const da = A.aChi(testo, nome()), mio = ++giro, b = riga(da); b.textContent = "…"; b.classList.add("scrive"); $("amiciInvia").textContent = "Ferma"; modello = new AbortController(); const mia = modello;
    try {
      const storia = righe.filter((r) => r.testo).slice(-7, -1).map((r) => `${io(r.chi)}: ${r.testo.replace(/\*\*/g, "")}`).join("\n"), r = await parla(da, nome(), storia, testo, (t) => { if (mio !== giro) return; chi = da; b.classList.remove("scrive"); b.textContent = t; quieto = performance.now(); giu(); }, mia.signal), t = String(r || "").replace(new RegExp("^\\s*(?:Toby|" + nome().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")\\s*:\\s*", "i"), "").trim();
      if (mio !== giro) { if (b.classList.contains("scrive")) b.parentNode.remove(); return; } b.textContent = ""; b.classList.remove("scrive"); if (!t) throw new Error("Non mi è venuto in mente niente."); inline(b, t); await ricorda({ chi: da, testo: t.slice(0, 600) });
    } catch (e) { if (mio !== giro || mia.signal.aborted) { if (b.classList.contains("scrive")) b.parentNode.remove(); } else { b.parentNode.remove(); await recita([{ chi: da, dice: e.senzaModello ? "Per chiacchierare così mi serve un modello: si scarica nella sezione Modelli. Intanto scegli qualcosa qui sotto!" : "Mi sono impicciato. " + (e && e.message || e) }]); } }
    finally { if (modello === mia) { modello = null; $("amiciInvia").textContent = "Invia"; } if (mio === giro) chi = ""; giu(); }
  }

  // Ferma si vede subito, anche se il modello ci mette un attimo a smettere davvero.
  function smetti() { if (modello) modello.abort(); modello = null; giro++; chi = ""; for (const x of log.querySelectorAll(".scrive")) x.parentNode.remove(); $("amiciInvia").textContent = "Invia"; }
  function intesta() { $("amiciTitolo").textContent = "Toby e " + nome(); $("amiciTesto").placeholder = `Scrivi a Toby e ${nome()}…`; }
  function tasti() { $("amiciFare").replaceChildren(bott("Programmo io", () => { d.close(); programma(); }, "primary"), bott("Avventura", () => { d.close(); avventura(); }), ...[["Programmate!", "programma"], ["Giocate a tris", "tris"], [`Io contro ${nome()}`, "tris_tu"], ["Ripassate", "ripasso"], ["Barzelletta", "barzelletta"], ["Indovinello", "indovinello"]].map(([t, fa]) => bott(t, () => fai({ fa }))), bott("Svuota", async () => { if (await chiediConferma("Svuoto questa chat?\nToby e il suo amico ricominciano da capo.", "Svuota")) { giro++; indovina = null; anim = []; righe = []; log.replaceChildren(); await ricorda(); } })); }
  async function apri(x) {
    if (d.open) return; if (!caricata) { const v = await kv.leggi("amici", []); righe = (Array.isArray(v) ? v : []).filter((r) => r && ["toby", "bit", "tu"].includes(r.chi) && (typeof r.testo === "string" || Object.hasOwn(P.PROGRAMMI, r.programma || ""))); caricata = true; }
    intesta(); tasti(); d.showModal(); log.replaceChildren(); anim = []; const mio = ++giro; for (const r of righe.slice(-24)) { if (r.programma) await programma({ ...r, v: { ...P.numeri(r.programma), ...r.v } }, mio, true); else if (r.chi === "tu") riga("tu").textContent = r.testo; else riga(r.chi, r.testo); } giu(); quieto = performance.now(); requestAnimationFrame(disegna); if (!d.open) return;
    if (x && x.fa) await fai(x); else if (!righe.length || performance.now() - salutati > 600000) { const prima = !righe.length; salutati = performance.now(); await recita(A.scenaSaluto({ ...situazione(), prima, amico: nome() })); }
  }
  // Se nessuno fa niente per un po', chiacchierano fra loro (poche volte, e mai mentre scrivi).
  let chiacchiere = 0; setInterval(() => { if (!d.open || document.hidden || modello || indovina || !$("amiciSalta").hidden || $("amiciTesto").value || chiacchiere >= 3 || performance.now() - quieto < 28000 || document.querySelector(".tris button:not(:disabled)")) return; chiacchiere++; recita(A.scenaIntermezzo()); }, 4000);
  d.addEventListener("close", () => { smetti(); if (sbriga) sbriga(); anim = []; chiacchiere = 0; indovina = null; log.replaceChildren(); }); $("amiciClose").onclick = () => d.close(); $("amiciSalta").onclick = () => { svelto = true; if (sbriga) sbriga(); };
  $("amiciForm").addEventListener("submit", (e) => { e.preventDefault(); if (modello) { smetti(); return; } const t = $("amiciTesto").value.trim().slice(0, 400); if (!t) return; $("amiciTesto").value = ""; scrivi(t); });
  $("amiciFacce").addEventListener("click", (e) => { const r = $("amiciFacce").getBoundingClientRect(); umore = "ride" + (e.clientX - r.left < r.width / 2 ? "toby" : "bit"); finoUmore = performance.now() + 1500; });
  return { apri, nome };
}
