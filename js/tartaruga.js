// =============================================================================
//  PROGRAMMA CON BIT: un piccolo linguaggio in italiano che disegna
// =============================================================================
//  «avanti 50», «destra 90», «ripeti 4 … fine», «lato = 20», «impara stella …».
//  Qui si legge il programma e si calcola il disegno: niente eval, solo queste
//  istruzioni, con un limite di passi. Prove in prove/tartaruga.test.mjs, la
//  finestra e' in laboratorio.js. Si parte dal centro, guardando in su.
// =============================================================================
export const PASSI = 20000, PROFONDO = 40;
export const COLORI = { bianco: "#f2f5fa", rosso: "#ff5d4a", arancione: "#ff9f43", giallo: "#ffd166", verde: "#5ee08a", azzurro: "#5cc8ff", blu: "#4f7cff", viola: "#a78bfa", rosa: "#ff8ac4", marrone: "#b9805a", grigio: "#8a94a8", nero: "#000000" };
class Guaio extends Error { constructor(riga, testo) { super(testo); this.riga = riga; } }
const pulisci = (s) => s.replace(/[’]/g, "'").replace(/(?:#|\/\/).*$/, ""), NOME = /^[a-zàèéìòù_][a-zàèéìòù0-9_]*$/i;
const PAROLE = new Set("avanti indietro destra sinistra gira ripeti volte fine impara colore spessore cerchio penna su giù giu centro casa vai a al di e per volta".split(" "));

// ---- i conti: numeri, nomi, + - * / e parentesi
function conto(s, riga) {
  const t = s.replace(/(\d),(\d)/g, "$1.$2").match(/\d+(?:\.\d+)?|[a-zàèéìòù_][a-zàèéìòù0-9_]*|[-+*/()×:÷]|\S/gi) || []; let i = 0; const no = (x) => { throw new Guaio(riga, x); };
  const atomo = () => { const x = t[i++]; if (x === undefined) no("qui manca un numero"); if (x === "-") { const v = atomo(); return (a) => -v(a); } if (x === "(") { const v = somma(); if (t[i++] !== ")") no("manca una parentesi chiusa"); return v; } if (/^\d/.test(x)) { const n = Number(x); return () => n; } if (NOME.test(x) && !PAROLE.has(x.toLowerCase())) { const k = x.toLowerCase(); return (a) => { if (!a.has(k)) throw new Guaio(riga, `non so quanto vale «${x}»: prima scrivi ${x} = 10`); return a.get(k); }; } return no(`non capisco «${x}»: qui va un numero`); };
  const per = () => { let v = atomo(); while (/^[*×/:÷]$/.test(t[i] || "") || /^per$/i.test(t[i] || "")) { const o = t[i++], a = v, b = atomo(); v = /[/:÷]/.test(o) ? (m) => { const d = b(m); if (!d) throw new Guaio(riga, "non si può dividere per zero"); return a(m) / d; } : (m) => a(m) * b(m); } return v; };
  const somma = () => { let v = per(); while (t[i] === "+" || t[i] === "-") { const o = t[i++], a = v, b = per(); v = o === "+" ? (m) => a(m) + b(m) : (m) => a(m) - b(m); } return v; };
  const v = somma(); if (i < t.length) no(`non capisco «${t.slice(i).join(" ")}»`); return v;
}
// ---- le righe diventano istruzioni { riga, dentro, t }
function pezzi(testo) {
  const out = []; String(testo).split("\n").forEach((r, n) => { const s = pulisci(r), dentro = /^\s*/.exec(s)[0].replace(/\t/g, "  ").length; let gruppo = 0;
    for (const x of s.replace(/\[/g, ",[,").replace(/\]/g, ",],").replace(/(\d)\s*(?:°|gradi|passi|volte)(?![a-z])/gi, "$1").split(/[,;](?!\d)|(?:\s+e\s+(?:poi\s+)?|\s+poi\s+)(?=[a-z])/i).flatMap((y) => { const m = /^(\s*ripeti\s+[^:]*?|\s*impara\s+\S+?)\s*:\s*(.*)$/i.exec(y); return m ? [m[1], m[2]] : [y]; }).flatMap((y) => { const m = /^(\s*ripeti\s+[\w.()+*/ -]*?)\s+((?:avanti|indietro|destra|sinistra|gira|cerchio|colore|spessore|penna|ripeti)\b.*)$/i.exec(y); return m ? [m[1], m[2]] : [y]; })) { const t = x.trim().replace(/[.!]+$/, ""); if (t) out.push({ riga: n + 1, dentro, t, primo: !gruppo++ }); } }); return out;
}
export function leggi(testo) {
  const v = pezzi(testo), impara = new Set(); let i = 0; for (const x of v) { const m = /^impara\s+(\S+)$/i.exec(x.t); if (m) impara.add(m[1].toLowerCase()); }
  function corpo(testa, chi) {   // quello che sta sotto «ripeti» o «impara»
    const p = v[i]; if (!p) return null; if (p.t === "[") { i++; return blocco((x) => x.t === "]", () => { throw new Guaio(testa.riga, "manca la parentesi ] che chiude"); }); }
    if (p.riga === testa.riga) return blocco((x) => x.riga !== testa.riga || /^fine$/i.test(x.t), () => {}, (x) => /^fine$/i.test(x.t) && x.riga === testa.riga);
    if (p.dentro > testa.dentro) return blocco((x) => x.dentro <= testa.dentro, () => {}, (x) => /^fine$/i.test(x.t) && x.dentro === testa.dentro);
    return blocco((x) => /^fine$/i.test(x.t), () => { throw new Guaio(testa.riga, `manca «fine» per chiudere ${chi}`); });
  }
  function blocco(basta, finito, mangia = () => true) { const out = []; while (i < v.length) { if (basta(v[i])) { if (mangia(v[i])) i++; return out; } out.push(...una(out)); } finito(); return out; }
  function una(prima) {
    const x = v[i++], t = x.t, R = x.riga, no = (s) => { throw new Guaio(R, s); }, con = (k, s) => [{ k, riga: R, n: conto(s, R) }]; let m;
    if ((m = /^ripeti(?:\s+(.*?))?$/i.exec(t))) { if (!m[1]) no("quante volte? Scrivi per esempio: ripeti 4"); const n = conto(m[1], R), c = corpo(x, "«ripeti»"); if (c) { if (!c.length) no("dentro «ripeti» non c'è niente"); return [{ k: "ripeti", riga: R, n, c }]; } if (!prima.length) no("dentro «ripeti» non c'è niente"); const c2 = prima.splice(0); return [{ k: "ripeti", riga: R, n, c: c2 }]; }   // «avanti 50, gira 90, ripeti 4»: ripete quello che c'e' sopra
    if ((m = /^impara\s+(\S+)$/i.exec(t))) { const nome = m[1].toLowerCase(); if (!NOME.test(nome) || PAROLE.has(nome)) no(`«${m[1]}» non va bene come nome`); const c = corpo(x, "«impara»"); if (!c || !c.length) no(`«${m[1]}» è vuoto: scrivi sotto cosa deve fare, e poi «fine»`); return [{ k: "impara", riga: R, nome, c }]; }
    if (/^(?:fine|\])$/i.test(t)) no("c'è un «fine» di troppo"); if (t === "[") no("la parentesi [ va dopo «ripeti»");
    if ((m = /^(?:vai\s+)?(avanti|indietro)(?:\s+(?:di\s+)?(.+))?$/i.exec(t))) return m[2] ? con(m[1].toLowerCase(), m[2]) : no(`di quanto? Scrivi per esempio: ${m[1].toLowerCase()} 50`);
    if ((m = /^(?:gira(?:re)?\s+)?(?:a\s+)?(destra|sinistra)(?:\s+(?:di\s+)?(.+))?$/i.exec(t))) return con(m[1].toLowerCase(), m[2] || "90"); if ((m = /^gira\s+(?:di\s+)?(.+?)\s+(?:a\s+)?(destra|sinistra)$/i.exec(t))) return con(m[2].toLowerCase(), m[1]); if ((m = /^gira(?:\s+(?:di\s+)?(.+))?$/i.exec(t))) return con("destra", m[1] || "90");
    if ((m = /^cerchio(?:\s+(?:di\s+)?(.+))?$/i.exec(t))) return con("cerchio", m[1] || "30"); if ((m = /^spessore\s+(.+)$/i.exec(t))) return con("spessore", m[1]);
    if ((m = /^colore\s+(.+)$/i.exec(t))) { const c = m[1].toLowerCase().replace(/a$/, "o"), q = m[1].toLowerCase() === "arcobaleno" ? "arcobaleno" : Object.keys(COLORI).find((y) => y === m[1].toLowerCase() || y === c); return q ? [{ k: "colore", riga: R, c: q }] : no(`non conosco il colore «${m[1]}». Ho: ${Object.keys(COLORI).join(", ")} e arcobaleno`); }
    if (/^(?:alza\s+la\s+penna|penna\s+su|su)$/i.test(t)) return [{ k: "su", riga: R }]; if (/^(?:abbassa\s+la\s+penna|penna\s+gi[uù]|gi[uù])$/i.test(t)) return [{ k: "giu", riga: R }]; if (/^(?:(?:vai|torna)\s+)?(?:al\s+centro|a\s+casa|centro|casa)$/i.test(t)) return [{ k: "centro", riga: R }];
    if ((m = /^([a-zàèéìòù_][a-zàèéìòù0-9_]*)\s*=\s*(.+)$/i.exec(t))) return PAROLE.has(m[1].toLowerCase()) ? no(`«${m[1]}» è già un'istruzione: scegli un altro nome`) : [{ k: "metti", riga: R, nome: m[1].toLowerCase(), n: conto(m[2], R) }];
    if (impara.has(t.toLowerCase())) return [{ k: "chiama", riga: R, nome: t.toLowerCase() }];
    const p = t.split(/\s+/)[0].toLowerCase(), vicina = [...["avanti", "indietro", "destra", "sinistra", "gira", "ripeti", "fine", "colore", "cerchio", "spessore", "impara", "centro"], ...impara].find((y) => distanza(y, p) <= (y.length > 5 ? 2 : 1)); return no(`non conosco «${t.slice(0, 30)}»${vicina && vicina !== p ? `: volevi dire «${vicina}»?` : ""}`);
  }
  return blocco(() => false, () => {});
}
function distanza(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
export const conta = (v) => v.reduce((n, x) => n + 1 + (x.c && Array.isArray(x.c) ? conta(x.c) : 0), 0);

// Fa girare il programma. Restituisce { tratti, istruzioni } oppure { errore, riga, tratti }.
// tratto = { x, y, a, b, colore, s, riga } (linea) oppure con r (cerchio); i movimenti senza penna hanno vuoto: true
export function esegui(testo) {
  const tratti = [], mem = new Map(), noti = new Map(); let x = 0, y = 0, g = 0, colore = "azzurro", s = 3, penna = true, passi = 0;
  const num = (i) => { const n = i.n(mem); if (!Number.isFinite(n) || Math.abs(n) > 1e7) throw new Guaio(i.riga, "questo numero è troppo grande"); return n; };
  const tinta = () => (colore === "arcobaleno" ? `hsl(${(tratti.length * 14) % 360} 90% 65%)` : COLORI[colore]);
  function vai(v, fondo) {
    if (fondo > PROFONDO) throw new Guaio(v[0].riga, "questo pezzo richiama sé stesso all'infinito");
    for (const i of v) {
      if (++passi > PASSI) throw new Guaio(i.riga, "il programma è troppo lungo: prova con meno ripetizioni"); if (i.k === "ripeti") { const n = Math.round(num(i)); if (n < 0) throw new Guaio(i.riga, "non si può ripetere meno di zero volte"); for (let q = 0; q < n; q++) { if (++passi > PASSI) throw new Guaio(i.riga, "il programma è troppo lungo: prova con meno ripetizioni"); vai(i.c, fondo + 1); } }
      else if (i.k === "impara") noti.set(i.nome, i.c); else if (i.k === "chiama") { const c = noti.get(i.nome); if (!c) throw new Guaio(i.riga, `«${i.nome}» va imparato prima di usarlo`); vai(c, fondo + 1); } else if (i.k === "metti") mem.set(i.nome, num(i));
      else if (i.k === "avanti" || i.k === "indietro") { const d = num(i) * (i.k === "avanti" ? 1 : -1), a = x + Math.sin(g * Math.PI / 180) * d, b = y - Math.cos(g * Math.PI / 180) * d; tratti.push({ x, y, a, b, g, colore: tinta(), s, riga: i.riga, ...(penna ? {} : { vuoto: true }) }); x = a; y = b; if (Math.abs(x) > 1e5 || Math.abs(y) > 1e5) throw new Guaio(i.riga, "sei uscito dal foglio, e di tanto"); }
      else if (i.k === "destra") g += num(i); else if (i.k === "sinistra") g -= num(i); else if (i.k === "cerchio") { const r = Math.abs(num(i)); if (penna && r) tratti.push({ x, y, a: x, b: y, r, g, colore: tinta(), s, riga: i.riga }); } else if (i.k === "spessore") s = Math.max(.5, Math.min(40, num(i))); else if (i.k === "colore") colore = i.c; else if (i.k === "su") penna = false; else if (i.k === "giu") penna = true; else if (i.k === "centro") { x = y = g = 0; }
    }
  }
  try { const v = leggi(testo); if (!v.length) return { tratti, istruzioni: 0, errore: "il foglio è vuoto: scrivi per esempio «avanti 50»", riga: 0 }; vai(v, 0); return { tratti, istruzioni: conta(v), fine: { x, y, g } }; } catch (e) { if (!(e instanceof Guaio)) throw e; return { tratti, istruzioni: 0, errore: e.message, riga: e.riga }; }
}
export const visti = (t) => t.filter((z) => !z.vuoto);
export function bordi(tratti) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const t of tratti) { const r = t.r || 0; a = Math.min(a, t.x - r, t.a - r); b = Math.min(b, t.y - r, t.b - r); c = Math.max(c, t.x + r, t.a + r); d = Math.max(d, t.y + r, t.b + r); } return a === Infinity ? null : { a, b, c, d }; }

// ---- due disegni sono uguali? Confronta i punti, dopo averli centrati: non importa da dove sei partito.
function punti(tratti) { const v = visti(tratti), q = bordi(v), out = []; if (!q) return out; const mx = (q.a + q.c) / 2, my = (q.b + q.d) / 2; for (const t of v) { if (out.length > 30000) break; if (t.r) { const n = Math.max(12, Math.ceil(t.r * 3)); for (let i = 0; i < n; i++) out.push([t.x + Math.cos(i / n * 2 * Math.PI) * t.r - mx, t.y + Math.sin(i / n * 2 * Math.PI) * t.r - my]); } else { const n = Math.min(4000, Math.max(1, Math.ceil(Math.hypot(t.a - t.x, t.b - t.y) / 2))); for (let i = 0; i <= n; i++) out.push([t.x + (t.a - t.x) * i / n - mx, t.y + (t.b - t.y) * i / n - my]); } } return out; }
export function uguali(uno, due, tolla = 3) {
  const A = punti(uno), B = punti(due); if (!A.length || !B.length) return false; const copre = (P, Q) => { const g = new Map(), k = (x, y) => Math.floor(x / tolla) + "," + Math.floor(y / tolla); for (const p of P) { const h = k(...p); if (!g.has(h)) g.set(h, []); g.get(h).push(p); } return Q.every(([x, y]) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of g.get(k(x + i * tolla, y + j * tolla)) || []) if (Math.hypot(p[0] - x, p[1] - y) <= tolla) return true; return false; }); }; return copre(A, B) && copre(B, A);
}

// ---- le sfide: max = istruzioni per la seconda stella
export const SFIDE = [
  { nome: "Una riga", chiede: "Fai una riga lunga 100.", aiuto: "Basta «avanti» con un numero.", soluzione: "avanti 100", max: 1 },
  { nome: "Il quadrato", chiede: "Un quadrato con il lato di 80.", aiuto: "Avanti e poi gira di 90, quattro volte. «ripeti 4» ti fa risparmiare righe.", soluzione: "ripeti 4\n  avanti 80\n  destra 90\nfine", max: 3 },
  { nome: "La scala", chiede: "Tre gradini: ogni gradino sale di 30 e va a destra di 30.", aiuto: "Su, destra, avanti, sinistra: e sei pronto per il gradino dopo.", soluzione: "ripeti 3\n  avanti 30\n  destra 90\n  avanti 30\n  sinistra 90\nfine", max: 5 },
  { nome: "Il triangolo", chiede: "Un triangolo con tre lati uguali di 100. Parti dritto in su.", aiuto: "Un giro intero è 360 gradi. Diviso 3 fa…", soluzione: "ripeti 3\n  avanti 100\n  destra 120\nfine", max: 3 },
  { nome: "Il tratteggio", chiede: "Sei trattini in fila, lunghi 15, con 10 di spazio in mezzo.", aiuto: "«penna su» ti sposta senza disegnare, «penna giù» riprende.", soluzione: "ripeti 6\n  avanti 15\n  penna su\n  avanti 10\n  penna giù\nfine", max: 5 },
  { nome: "La stella", chiede: "Una stella a cinque punte, con le righe lunghe 120. Parti dritto in su.", aiuto: "Cinque righe, e ogni volta giri di 144.", soluzione: "ripeti 5\n  avanti 120\n  destra 144\nfine", max: 3 },
  { nome: "L'esagono", chiede: "Sei lati uguali di 50. Parti dritto in su.", aiuto: "360 diviso 6.", soluzione: "ripeti 6\n  avanti 50\n  destra 60\nfine", max: 3 },
  { nome: "I cerchi intrecciati", chiede: "Otto cerchi di raggio 40, con i centri a 40 dal punto di partenza, uno ogni 45 gradi.", aiuto: "Vai avanti di 40 con la penna su, fai il cerchio, torna indietro e gira.", soluzione: "penna su\nripeti 8\n  avanti 40\n  penna giù\n  cerchio 40\n  penna su\n  indietro 40\n  destra 45\nfine", max: 8 },
  { nome: "Il fiore di quadrati", chiede: "Otto quadrati di lato 60, girati di 45 gradi uno dall'altro.", aiuto: "Un «ripeti» dentro un altro «ripeti». Oppure: impara quadrato.", soluzione: "impara quadrato\n  ripeti 4\n    avanti 60\n    destra 90\n  fine\nfine\nripeti 8\n  quadrato\n  destra 45\nfine", max: 7 },
  { nome: "La spirale", chiede: "Venti righe: la prima è lunga 5, ogni riga è 5 più lunga, e giri sempre di 90.", aiuto: "Usa un nome: lato = 5, e a ogni giro lato = lato + 5.", soluzione: "lato = 5\nripeti 20\n  avanti lato\n  destra 90\n  lato = lato + 5\nfine", max: 5 },
  { nome: "Il fiocco", chiede: "Sei braccia lunghe 80, una ogni 60 gradi. Su ogni braccio, a 50 dal centro, due rametti di 20 girati di 45.", aiuto: "Fai un braccio e torna al centro. Poi gira di 60 e ripeti.", soluzione: "ripeti 6\n  avanti 50\n  ripeti 2\n    sinistra 45\n    avanti 20\n    indietro 20\n    destra 90\n    avanti 20\n    indietro 20\n    sinistra 45\n  fine\n  avanti 30\n  indietro 80\n  destra 60\nfine", max: 13 },
];
export const stelle = (sfida, r) => (r.errore || !uguali(r.tratti, esegui(SFIDE[sfida].soluzione).tratti) ? 0 : r.istruzioni <= SFIDE[sfida].max ? 2 : 1);
export const ESEMPI = [["Fiore", "colore rosa\nripeti 12\n  ripeti 4\n    avanti 70\n    destra 90\n  fine\n  destra 30\nfine"], ["Spirale arcobaleno", "colore arcobaleno\nlato = 2\nripeti 90\n  avanti lato\n  destra 91\n  lato = lato + 2\nfine"], ["Casetta", "colore giallo\nripeti 4\n  avanti 70\n  destra 90\nfine\navanti 70\ncolore rosso\ndestra 30\navanti 70\ndestra 120\navanti 70"], ["Sole", "colore arancione\ncerchio 35\nripeti 16\n  penna su\n  avanti 45\n  penna giù\n  avanti 30\n  penna su\n  indietro 75\n  destra 22.5\nfine"]];

// Dalla chat: «voglio programmare», oppure direttamente le istruzioni
export function richiestaProgramma(testo, amico = "Bit") {
  const t = String(testo).trim().replace(/[’]/g, "'"); if (!t || t.length > 1500 || t.startsWith("/")) return null; const N = "(?:" + amico.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "|il\\s+tuo\\s+amico|te)";
  if (new RegExp("^(?:toby[,!]?\\s+)?(?:(?:voglio|vorrei|posso|fammi|insegnami\\s+a|imparo\\s+a)\\s+programmare|programm(?:o\\s+io|iamo|a))(?:\\s+(?:con|insieme\\s+a)\\s+" + N + ")?[ ?!.]*$", "i").test(t) && !/^programma[ ?!.]*$/i.test(t) || /^(?:toby[,!]?\s+)?(?:apri\s+(?:il\s+)?laboratorio|sfid[ae]\s+di\s+programmazione|(?:apri\s+)?i\s+miei\s+(?:disegni|programmi))[ ?!.]*$/i.test(t)) return { tipo: "programma", testo: "" };
  if (!/^(?:avanti|indietro|destra|sinistra|gira|ripeti|impara|colore|cerchio|penna)\b/i.test(t) || !/\b(?:avanti|indietro|cerchio)\s+\d/i.test(t)) return null; const r = esegui(t); return r.errore || !visti(r.tratti).length || r.istruzioni < 2 ? null : { tipo: "programma", testo: t.includes("\n") ? t : t.replace(/\s*[,;]\s*(?!\d)/g, "\n") };
}
