// =============================================================================
//  SCENA DI TOBY: sfondi, Nucleo e faccia dell'Amico
// =============================================================================
//  Il Nucleo 2D (sfera armillare del Saggio, sfera geodetica dell'HUD) e' il
//  codice originale del PC (v5.3 - v6.0). Gli sfondi, la luna e la faccia
//  dell'Amico sono riscritti seguendo le note della grafica v4.4 e v3.6.
// =============================================================================
import { copreAntenna, scendeSotto, vesti } from "./sartoria.js";
import { assonnato } from "./vivo.js";
const $ = (id) => document.getElementById(id);
let mood = "idle", speakLevel = 0, palette = {}, lastActive = 0;
export function setSceneMood(m) { mood = m; lastActive = performance.now(); }
export function setSpeak(v) { speakLevel = v; }
export function getMood() { return mood; }
export function wakeUp() { lastActive = performance.now(); }
export const colori = () => palette;
export function reloadPalette() { palette = readPalette(); }

function readPalette() {
  const cs = getComputedStyle(document.body);
  const g = (n) => cs.getPropertyValue(n).trim();
  return { acc: g("--acc"), acc2: g("--acc2"), acc3: g("--acc3"), warn: g("--warn"), dim: g("--dim") };
}
function hexA(hex, a) {
  const h = (hex || "#ffffff").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const stars = $("stars"), sctx = stars.getContext("2d");
let giu = 0; export function allunga(px) { giu = px; sizeStars(); }   // la striscia in fondo che iOS non conta
let SW = 0, SH = 0, starList = [], shapes = [], dust = [];
function sizeStars() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  SW = innerWidth; SH = innerHeight + giu;
  stars.width = SW * dpr; stars.height = SH * dpr;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Saggio: stelle in 3D (x, y sul piano, z = distanza) che vengono lentamente verso di te
  starList = Array.from({ length: Math.min(420, Math.round(SW * SH / 5200)) }, () => ({
    x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z0: Math.random(), r: Math.random() * 1.2 + .35,
    p: Math.random() * 6.28, s: Math.random() * .5 + .2, c: Math.random() < .12 ? "acc" : Math.random() < .2 ? "acc2" : "acc3",
  }));
  // Amico: forme che galleggiano (anelli che girano come monete, quadrati, pillole, puntini)
  shapes = Array.from({ length: SW < 700 ? 9 : 15 }, (_, i) => {
    const d = .35 + Math.random() * .65;
    return { x: Math.random(), y: Math.random(), d, k: i % 4, s: (16 + Math.random() * 34) * (.5 + d),
      sp: .5 + Math.random(), ph: Math.random() * 6.28, col: ["acc", "acc2", "acc3"][i % 3] };
  });
  // HUD: polvere che sale
  dust = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: .2 + Math.random() * .8, s: Math.random() * 1.6 + .4 }));
}
const core = $("core"), cctx = core.getContext("2d");
let CW = 300;
export function sizeCore() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  CW = core.clientWidth || 300;
  core.width = CW * dpr; core.height = CW * dpr;
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", () => { sizeStars(); sizeCore(); });
if (window.ResizeObserver) new ResizeObserver(() => { if (core.clientWidth && core.clientWidth !== CW) sizeCore(); }).observe(core);

export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const ZODIAC = "♈♉♊♋♌♍♎♏♐♑♒♓";
export const ZODIAC_NAMES = ["Ariete", "Toro", "Gemelli", "Cancro", "Leone", "Vergine", "Bilancia", "Scorpione", "Sagittario", "Capricorno", "Acquario", "Pesci"];
// segno in cui si trova il Sole oggi (date di inizio approssimate)
export function sunSign(d) {
  const m = d.getMonth(), start = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22][m];
  return d.getDate() >= start ? (m + 10) % 12 : (m + 9) % 12;
}
// v5.3: il Nucleo si puo' girare col dito/mouse (con inerzia) e risponde al puntatore
export const coreSpin = { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: null, over: false, mx: -1, my: -1, hover: 0, hit: null, kick: 0 };
let coreHits = [];

// ---- piccola geometria 3D: ruota un punto (attorno a Y poi a X) e lo proietta in prospettiva
function rot3(x, y, z, yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const X = x * cy + z * sy; let Z = -x * sy + z * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const Y = y * cp - Z * sp; Z = y * sp + Z * cp;
  return [X, Y, Z];
}
// anello: cerchio di raggio r alla quota oy, inclinato di tx attorno a X e girato di ry attorno a Y
function ring3(r, oy, tx, ry, yaw, pitch, n) {
  const pts = [], ct = Math.cos(tx), st = Math.sin(tx), cr = Math.cos(ry), sr = Math.sin(ry);
  for (let i = 0; i <= n; i++) {
    const a = i / n * 6.2832;
    let x = Math.cos(a) * r, y = oy, z = Math.sin(a) * r;
    const y1 = y * ct - z * st, z1 = y * st + z * ct; y = y1; z = z1;
    const x2 = x * cr + z * sr, z2 = -x * sr + z * cr; x = x2; z = z2;
    pts.push(rot3(x, y, z, yaw, pitch));
  }
  return pts;
}
// disegna una spezzata 3D divisa per profondita': dietro tenue, davanti forte. front: null = tutto, true/false = solo davanti/dietro
function stroke3(c, pts, P, color, a, w, front) {
  const buckets = [[], [], []];
  for (let i = 0; i < pts.length - 1; i++) {
    const z = (pts[i][2] + pts[i + 1][2]) / 2;
    if (front === true && z > 0) continue;
    if (front === false && z <= 0) continue;
    buckets[z > .35 ? 0 : z > -.35 ? 1 : 2].push(i);
  }
  buckets.forEach((list, b) => {
    if (!list.length) return;
    c.strokeStyle = hexA(color, a * [.22, .55, 1][b]); c.lineWidth = w * [.7, .9, 1.15][b];
    c.beginPath();
    list.forEach((i) => { const p = P(pts[i]), q = P(pts[i + 1]); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); });
    c.stroke();
  });
}
// icosfera per l'HUD (icosaedro suddiviso una volta: 42 vertici, 120 spigoli)
const ICO = (() => {
  const g = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const norm = (p) => { const l = Math.hypot(p[0], p[1], p[2]); return [p[0] / l, p[1] / l, p[2] / l]; };
  v = v.map(norm);
  const mid = {}, edges = new Set();
  const m = (a, b) => {
    const k = a < b ? a + "_" + b : b + "_" + a;
    if (mid[k] === undefined) { mid[k] = v.length; v.push(norm([(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2])); }
    return mid[k];
  };
  const e = (a, b) => edges.add(a < b ? a + "_" + b : b + "_" + a);
  f.forEach(([a, b, c]) => {
    const ab = m(a, b), bc = m(b, c), ca = m(c, a);
    [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]].forEach(([x, y, z]) => { e(x, y); e(y, z); e(z, x); });
  });
  return { v, e: [...edges].map((k) => k.split("_").map(Number)) };
})();
const motes = Array.from({ length: 64 }, () => {
  const u = Math.random() * 2 - 1, th = Math.random() * 6.2832, s = Math.sqrt(1 - u * u), r = 1.05 + Math.random() * .35;
  return { x: s * Math.cos(th) * r, y: u * r, z: s * Math.sin(th) * r, k: Math.random() };
});

const waves = [];
export function coreWave(key) { if (!reduced && waves.length < 6) waves.push({ t0: performance.now(), key }); }
export function bump(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

function drawCore(t) {
  const c = cctx, W = CW, cx = W / 2, cy = W / 2;
  c.clearRect(0, 0, W, W);
  coreHits = [];
  const hud = document.body.dataset.theme === "hud";
  const light = document.body.dataset.mode === "chiaro";
  const speed = (mood === "think" ? 3.4 : mood === "speak" ? 1.7 : 1) + Math.min(4, Math.abs(coreSpin.vy) * 40);
  const pulse = (Math.sin(t / (mood === "think" ? 170 : 800)) + 1) / 2;
  const main = mood === "error" ? palette.warn : palette.acc;
  const R = W * (hud ? .4 : .36);
  // tempo "accelerato" quando pensa, senza scatti
  coreClock += Math.min(64, t - (coreLast || t)) * speed * moto.velocita; coreLast = t;
  const T = coreClock;
  const P = (p) => { const s = 3.4 / (3.4 + p[2]); return [cx + p[0] * R * s, cy + p[1] * R * s, s]; };

  if (!hud) {
    // ===== SAGGIO: sfera armillare d'ottone
    const yaw = T / 9000 + coreSpin.yaw, pitch = Math.max(-1.45, Math.min(1.45, -.42 + .06 * Math.sin(t / 5200) + coreSpin.pitch));
    const today = sunSign(new Date());
    // quadrante esterno fisso, come uno strumento: tacche ogni 5 gradi
    c.save(); c.translate(cx, cy); c.rotate(-T / 60000);
    c.strokeStyle = hexA(palette.acc, light ? .5 : .38); c.lineWidth = 1;
    c.beginPath(); c.arc(0, 0, R * 1.3, 0, 6.2832); c.stroke();
    c.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * 6.2832, l = i % 6 ? R * .035 : R * .08;
      c.moveTo(Math.cos(a) * R * 1.3, Math.sin(a) * R * 1.3); c.lineTo(Math.cos(a) * (R * 1.3 - l), Math.sin(a) * (R * 1.3 - l));
    }
    c.stroke();
    c.restore();

    const rings = [
      [1.06, 0, 0, 0, palette.acc, 1.6],            // orizzonte
      [1.0, 0, 1.5708, 0, palette.acc, 1.3],        // meridiano
      [.97, 0, 1.5708, 1.5708, palette.acc, .9],    // coluro
      [.84, 0, 0, 0, palette.acc2, 1],              // equatore
      [.77, .33, 0, 0, palette.acc2, .7],           // tropico del Cancro
      [.77, -.33, 0, 0, palette.acc2, .7],          // tropico del Capricorno
      [.86, 0, .4084, T / 30000, palette.acc3, 2.4], // eclittica (23,4 gradi)
    ];
    const ringPts = rings.map(([r, oy, tx, ry]) => ring3(r, oy, tx, ry, yaw, pitch, 72));
    const A = light ? .95 : .85;
    // prima la parte dietro
    ringPts.forEach((pts, i) => stroke3(c, pts, P, rings[i][4], A, rings[i][5], false));
    // pianeta sull'eclittica
    const pa = T / 2600, pr = .86;
    let px = Math.cos(pa) * pr, py = 0, pz = Math.sin(pa) * pr;
    { const ct = Math.cos(.4084), st = Math.sin(.4084), y1 = py * ct - pz * st, z1 = py * st + pz * ct; py = y1; pz = z1; }
    { const a = T / 30000, cr = Math.cos(a), sr = Math.sin(a), x2 = px * cr + pz * sr, z2 = -px * sr + pz * cr; px = x2; pz = z2; }
    const planet = rot3(px, py, pz, yaw, pitch), pp = P(planet);
    const drawPlanet = () => {
      c.fillStyle = hexA(palette.acc3, .95); c.beginPath(); c.arc(pp[0], pp[1], R * .045 * pp[2], 0, 6.2832); c.fill();
      c.strokeStyle = hexA(palette.acc3, .35); c.beginPath(); c.arc(pp[0], pp[1], R * .085 * pp[2], 0, 6.2832); c.stroke();
    };
    if (planet[2] > 0) drawPlanet();
    coreHits.push({ x: pp[0], y: pp[1], r: R * .12, label: "Pianeta", note: "gira sull'eclittica", key: "planet" });
    // globo centrale con luce di lato (con il 3D acceso lo disegna WebGL)
    if (!gl3dOn()) {
    const glow = R * (.32 + .05 * pulse + .16 * speakLevel + .08 * coreSpin.hover + .2 * coreSpin.kick);
    const halo = c.createRadialGradient(cx, cy, 0, cx, cy, glow * 2.2);
    halo.addColorStop(0, hexA(main, .32)); halo.addColorStop(1, hexA(main, 0));
    c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, glow * 2.2, 0, 6.2832); c.fill();
    const orbR = R * (.2 + .02 * pulse + .06 * speakLevel + .025 * coreSpin.hover + .05 * coreSpin.kick);
    const orb = c.createRadialGradient(cx - orbR * .4, cy - orbR * .45, orbR * .05, cx, cy, orbR);
    orb.addColorStop(0, hexA(palette.acc3, 1)); orb.addColorStop(.45, hexA(main, .95)); orb.addColorStop(1, hexA(main, .35));
    c.fillStyle = orb; c.beginPath(); c.arc(cx, cy, orbR, 0, 6.2832); c.fill();
    }
    // poi la parte davanti
    ringPts.forEach((pts, i) => stroke3(c, pts, P, rings[i][4], A, rings[i][5], true));
    if (planet[2] <= 0) drawPlanet();
    // segni dello zodiaco lungo l'eclittica
    c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.2832 + .26;
      let x = Math.cos(a) * 1.0, y = 0, z = Math.sin(a) * 1.0;
      { const ct = Math.cos(.4084), st = Math.sin(.4084), y1 = y * ct - z * st, z1 = y * st + z * ct; y = y1; z = z1; }
      { const b = T / 30000, cr = Math.cos(b), sr = Math.sin(b), x2 = x * cr + z * sr, z2 = -x * sr + z * cr; x = x2; z = z2; }
      const q = rot3(x, y, z, yaw, pitch), s = P(q);
      const hot = coreSpin.hit && coreSpin.hit.key === "z" + i, front = q[2] < 0;
      if (i === today) {   // il segno di oggi ha un alone
        c.strokeStyle = hexA(palette.acc2, front ? .8 : .3); c.lineWidth = 1;
        c.beginPath(); c.arc(s[0], s[1], W * .04 * s[2] * (1 + .12 * pulse), 0, 6.2832); c.stroke();
      }
      c.fillStyle = hot ? hexA(palette.acc2, 1) : hexA(palette.acc3, (front ? .9 : .28) * (light ? 1 : .9));
      c.font = `${Math.max(8, W * .042 * s[2] * (hot ? 1.45 : 1))}px "Segoe UI Symbol","Noto Sans Symbols",serif`;
      c.fillText(ZODIAC[i] + "\uFE0E", s[0], s[1]);   // FE0E: simbolo a linea, non emoji colorata
      if (front) coreHits.push({ x: s[0], y: s[1], r: W * .05, label: ZODIAC[i] + "\uFE0E " + ZODIAC_NAMES[i], note: i === today ? "il Sole e' qui oggi" : "", key: "z" + i });
    }
    // polvere di stelle attorno
    const my = T / 14000;
    motes.forEach((m) => {
      const q = rot3(m.x, m.y, m.z, my, pitch), s = P(q);
      c.fillStyle = hexA(m.k > .6 ? palette.acc3 : palette.acc, (q[2] < 0 ? .75 : .25) * (.4 + .6 * pulse * m.k));
      c.fillRect(s[0], s[1], 1.5 * s[2], 1.5 * s[2]);
    });
  } else {
    // ===== HUD: sfera geodetica in fil di ferro + anelli di puntamento
    const yaw = T / 6000 + coreSpin.yaw, pitch = Math.max(-1.45, Math.min(1.45, .35 * Math.sin(t / 7000) - .2 + coreSpin.pitch)), rs = .62;
    // anelli esterni a segmenti (2D)
    c.lineCap = "butt";
    [[1.0, .9, 1.5, 60, .14], [.9, -1.3, 3, 6, .38], [.8, 2.1, 1, 120, .5]].forEach(([k, dir, w, segs, gap], i) => {
      const r = R * k, rot = (T / 9000) * dir, step = 6.2832 / segs;
      c.strokeStyle = hexA(i === 1 ? palette.acc2 : main, light ? .8 : .7); c.lineWidth = w;
      c.beginPath();
      for (let s = 0; s < segs; s++) { const a0 = rot + s * step; c.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); c.arc(cx, cy, r, a0, a0 + step * (1 - gap)); }
      c.stroke();
    });
    // staffe agli angoli
    c.strokeStyle = hexA(main, .9); c.lineWidth = 2;
    for (let q = 0; q < 4; q++) {
      const a = q * 1.5708 + .7854 + Math.sin(t / 1300) * .02;
      c.beginPath(); c.arc(cx, cy, R * 1.1, a - .16, a + .16); c.stroke();
    }
    // nucleo luminoso (con il 3D acceso lo disegna WebGL)
    if (!gl3dOn()) {
    const glowR = R * (.16 + .05 * pulse + .14 * speakLevel + .06 * coreSpin.hover + .18 * coreSpin.kick);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, glowR * 2);
    g.addColorStop(0, hexA(palette.acc3, .9)); g.addColorStop(.35, hexA(main, .45)); g.addColorStop(1, hexA(main, 0));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, glowR * 2, 0, 6.2832); c.fill();
    }
    // icosfera: spigoli divisi per profondita'
    const V = ICO.v.map((p) => rot3(p[0] * rs, p[1] * rs, p[2] * rs, yaw, pitch));
    const S = V.map(P);
    const lv = [[], [], []];
    ICO.e.forEach(([a, b]) => { const z = (V[a][2] + V[b][2]) / 2 / rs; lv[z > .3 ? 0 : z > -.3 ? 1 : 2].push(a, b); });
    lv.forEach((list, b) => {
      c.strokeStyle = hexA(main, [.16, .38, .85][b] * (light ? 1.1 : 1)); c.lineWidth = [.7, .9, 1.2][b];
      c.beginPath();
      for (let i = 0; i < list.length; i += 2) { c.moveTo(S[list[i]][0], S[list[i]][1]); c.lineTo(S[list[i + 1]][0], S[list[i + 1]][1]); }
      c.stroke();
    });
    c.fillStyle = hexA(palette.acc3, .9);
    V.forEach((p, i) => { if (p[2] < -.1) c.fillRect(S[i][0] - 1.2, S[i][1] - 1.2, 2.4, 2.4); });
    // linea di scansione che percorre la sfera
    const sy = Math.sin(t / 1500) * rs * .96;
    stroke3(c, ring3(Math.sqrt(Math.max(0, rs * rs - sy * sy)), sy, 0, 0, yaw, pitch, 60), P, palette.acc2, 1, 1.6, null);
    // orbita con satellite
    const orbit = ring3(.95, 0, 1.15, T / 20000, yaw * .3, pitch, 80);
    stroke3(c, orbit, P, palette.acc2, .8, 1, null);
    const si = Math.floor((T / 60) % 80), sat = P(orbit[si]);
    c.fillStyle = hexA(palette.acc2, 1);
    c.beginPath(); c.moveTo(sat[0], sat[1] - 4); c.lineTo(sat[0] + 3.5, sat[1] + 3); c.lineTo(sat[0] - 3.5, sat[1] + 3); c.closePath(); c.fill();
    coreHits.push({ x: sat[0], y: sat[1], r: W * .06, label: "SAT-1", note: "orbita " + ((T / 20000 * 57.2958) % 360).toFixed(0) + "°", key: "sat" });
    // mirino che segue il puntatore e "aggancia" quello che c'e' sotto
    if (coreSpin.over && coreSpin.mx >= 0) {
      const lock = !!coreSpin.hit, mx = lock ? coreSpin.hit.x : coreSpin.mx, my = lock ? coreSpin.hit.y : coreSpin.my, k = lock ? 9 : 13;
      c.strokeStyle = hexA(lock ? palette.acc2 : palette.acc, .9); c.lineWidth = 1.2;
      c.beginPath();
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([dx, dy]) => {
        c.moveTo(mx + dx * k, my + dy * (k - 5)); c.lineTo(mx + dx * k, my + dy * k); c.lineTo(mx + dx * (k - 5), my + dy * k);
      });
      c.moveTo(mx - 3, my); c.lineTo(mx + 3, my); c.moveTo(mx, my - 3); c.lineTo(mx, my + 3);
      c.stroke();
      c.font = `${Math.max(8, W * .03)}px "Geist Mono",Consolas,monospace`; c.fillStyle = hexA(lock ? palette.acc2 : palette.acc, .9);
      c.textAlign = "left"; c.textBaseline = "top";
      c.fillText((lock ? "LOCK " : "") + ((mx / W - .5) * 2).toFixed(2) + " " + ((my / W - .5) * -2).toFixed(2), mx + k + 3, my + 2);
    }
    // letture numeriche agli angoli
    c.font = `${Math.max(8, W * .032)}px "Geist Mono",Consolas,monospace`; c.fillStyle = hexA(palette.acc, .8);
    c.textBaseline = "top"; c.textAlign = "left";
    c.fillText("AZ " + ((yaw * 57.2958) % 360).toFixed(1).padStart(5, "0"), W * .03, W * .03);
    c.textAlign = "right"; c.fillText("EL " + (pitch * 57.2958).toFixed(1), W * .97, W * .03);
    c.textBaseline = "bottom"; c.fillStyle = hexA(palette.acc2, .8);
    c.fillText(mood === "think" ? "CALC" : mood === "speak" ? "TX" : mood === "error" ? "ERR" : "STBY", W * .97, W * .97);
    c.textAlign = "left"; c.fillText("Δ " + (speakLevel * 100).toFixed(0).padStart(3, "0"), W * .03, W * .97);
  }

  // onda della voce
  if (!gl3dOn() && (mood === "speak" || speakLevel > .05)) {
    c.strokeStyle = hexA(palette.acc3, .75); c.lineWidth = 1.5; c.beginPath();
    for (let a = 0; a <= 6.2832; a += .05) {
      const rr = R * (hud ? .3 : .28) * (1 + .14 * Math.sin(a * 8 + t / 90) * (.4 + speakLevel));
      c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.closePath(); c.stroke();
  }
  // onde che si allargano: invio (acc2), risposta (acc3), errore (warn)
  for (let i = waves.length - 1; i >= 0; i--) {
    const k = (t - waves[i].t0) / 1100;
    if (k >= 1) { waves.splice(i, 1); continue; }
    if (k < 0) continue;
    const e = 1 - Math.pow(1 - k, 3);
    c.strokeStyle = hexA(palette[waves[i].key] || main, .6 * (1 - k)); c.lineWidth = 2 * (1 - k) + .5;
    c.beginPath(); c.arc(cx, cy, R * (.3 + .85 * e), 0, 6.2832); c.stroke();
  }
  if (decoro.effetto) decora(c, cx, cy, W / 2, t);
  if (riempi !== null) riempimento(c, cx, cy, W / 2, t);
  coreHover();
  if (gl3dOn()) core3D.render(t);
}
let coreClock = 0, coreLast = 0;
let moto = { velocita: 1, animato: true }, tempo = 0, prima = 0;   // temi tuoi: quanto corrono le animazioni e se lo sfondo si muove
export function setMoto(velocita, animato) { moto = { velocita, animato }; }


// ---- premi dei livelli (v6.5): una tinta per il Nucleo e un effetto attorno. Li sceglie livelli.js.
let riempi = null;   // timer di concentrazione: da 0 a 1, null = spento
export function setRiempi(k) { riempi = k; }
let decoro = { effetto: "", tinta: "" };
export function setDecoro(effetto, tinta) { decoro = { effetto, tinta }; }
const TINTE = {   // [scuro, chiaro] = acc, acc2, acc3
  aurora: [["#45e6a6", "#8f7bff", "#a8ffe0"], ["#0c8a5c", "#5b3fd6", "#0b7f86"]], ghiaccio: [["#8fd8ff", "#dff4ff", "#ffffff"], ["#1b78b8", "#4a6fa5", "#0f5c8c"]],
  lava: [["#ff5a2a", "#ffc23d", "#ffe08a"], ["#c93408", "#a86400", "#9b2c00"]], oro: [["#ffc940", "#fff0b0", "#ffe27a"], ["#a87400", "#7d5a10", "#8f6200"]],
};
function hsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }; return "#" + f(0) + f(8) + f(4); }
function tinta(t) {
  const luce = document.body.dataset.mode === "chiaro"; if (!decoro.tinta) return palette;
  if (decoro.tinta === "arcobaleno") { const h = Math.floor(t / 300) * 4 % 360, l = luce ? .38 : .64; return { ...palette, acc: hsl(h, .85, l), acc2: hsl((h + 120) % 360, .8, l), acc3: hsl((h + 60) % 360, .9, luce ? .34 : .78), occhi: hsl((h + 60) % 360, .9, .78) }; }
  const x = TINTE[decoro.tinta]; if (!x) return palette; const [acc, acc2, acc3] = x[luce ? 1 : 0]; return { ...palette, acc, acc2, acc3, occhi: x[0][2] }; }   // gli occhi dell'Amico stanno su un vetro scuro: sempre la tinta chiara

const conTinta = (t, f) => { const p = palette; palette = tinta(t); try { f(); } finally { palette = p; } };
const semi = Array.from({ length: 16 }, (_, i) => { const x = Math.sin(i * 127.1) * 43758.5453, y = Math.sin(i * 311.7) * 24634.6345; return { a: x - Math.floor(x), b: y - Math.floor(y) }; });
// Il Nucleo si riempie di luce mentre studi: liquido con l'onda, piu' un arco che si chiude.
function riempimento(c, cx, cy, B, t) {
  const luce = document.body.dataset.mode === "chiaro", r = B * .7, y = cy + r - 2 * r * riempi, a = B * .022; c.save();
  c.beginPath(); c.arc(cx, cy, r, 0, 6.2832); c.clip(); [[palette.acc3, .14, 0], [palette.acc, .2, 2]].forEach(([col, al, f]) => { c.fillStyle = hexA(col, al * (luce ? 1.3 : 1)); c.beginPath(); c.moveTo(cx - r, cy + r + 2); for (let x = -r; x <= r + 4; x += 4) c.lineTo(cx + x, y + a * Math.sin(x / (B * .16) + t / 700 + f)); c.lineTo(cx + r + 4, cy + r + 2); c.fill(); }); c.restore();
  c.save(); c.lineCap = "round"; c.lineWidth = Math.max(2, B * .024); c.strokeStyle = hexA(palette.acc, .16); c.beginPath(); c.arc(cx, cy, B * .975 - c.lineWidth / 2, 0, 6.2832); c.stroke(); if (riempi > .002) { c.strokeStyle = hexA(palette.acc3, .95); c.beginPath(); c.arc(cx, cy, B * .975 - c.lineWidth / 2, -1.5708, -1.5708 + 6.2832 * riempi); c.stroke(); } c.restore();
}
// B = meta' del riquadro: tutto resta dentro 0,97 B.
function decora(c, cx, cy, B, t) {
  const luce = document.body.dataset.mode === "chiaro" ? 1.15 : 1, punto = (x, y, r, col, a) => { c.fillStyle = hexA(col, a * .22); c.beginPath(); c.arc(x, y, r * 3, 0, 6.2832); c.fill(); c.fillStyle = hexA(col, Math.min(1, a * luce)); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  c.save(); c.lineCap = "round";
  if (decoro.effetto === "cometa") {
    const q = (a) => { const x = Math.cos(a) * B * .92, y = Math.sin(a) * B * .5, k = -.5; return [cx + x * Math.cos(k) - y * Math.sin(k), cy + x * Math.sin(k) + y * Math.cos(k)]; }, a = t / 1500;
    for (let i = 26; i > 0; i--) { const p = q(a - i * .045), r = q(a - (i - 1) * .045), k = 1 - i / 26; c.strokeStyle = hexA(palette.acc3, k * k * .9); c.lineWidth = Math.max(.5, B * .028 * k); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(r[0], r[1]); c.stroke(); }
    const p = q(a); punto(p[0], p[1], B * .022, palette.acc3, 1);
  } else if (decoro.effetto === "lucciole") {
    semi.forEach((s, i) => { const a = s.a * 6.2832 + t / (6000 + s.b * 7000) * (i % 2 ? 1 : -1), r = B * (.5 + .36 * s.b + .06 * Math.sin(t / 1300 + i * 2)), l = Math.max(0, Math.sin(t / (700 + 500 * s.a) + i * 1.7)); punto(cx + Math.cos(a) * r, cy + Math.sin(a) * r + Math.sin(t / 900 + i) * B * .03, B * (.009 + .009 * l), i % 3 ? palette.acc3 : palette.acc2, .25 + .75 * l); });
  } else if (decoro.effetto === "saturno") {
    [[.94, .27, .02, 1], [.86, .235, .012, -1], [.78, .2, .007, 1]].forEach(([rx, ry, w, v], i) => { c.strokeStyle = hexA([palette.acc, palette.acc3, palette.acc2][i], .75); c.lineWidth = Math.max(.7, B * w); c.setLineDash(i === 1 ? [] : [B * .3, B * .035, B * .09, B * .035]); c.lineDashOffset = v * t / 1000 * B * .06; c.beginPath(); c.ellipse(cx, cy, B * rx, B * ry, -.32, 0, 6.2832); c.stroke(); });
  } else if (decoro.effetto === "costellazione") {
    const g = t / 40000, p = semi.slice(0, 11).map((s, i) => { const a = (i + s.a * .7) / 11 * 6.2832 + g, r = B * (.72 + .22 * s.b); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); c.strokeStyle = hexA(palette.acc2, .42 * luce); c.lineWidth = Math.max(.6, B * .006); c.beginPath(); p.forEach((x, i) => { if (i % 4 === 3) return; const y = p[(i + 1) % 11]; c.moveTo(x[0], x[1]); c.lineTo(y[0], y[1]); }); c.stroke();
    p.forEach((x, i) => punto(x[0], x[1], B * (.011 + .01 * semi[i].a), palette.acc3, .55 + .45 * Math.sin(t / 600 + i * 2.1)));
  } else if (decoro.effetto === "supernova") {
    const b = .5 + .5 * Math.sin(t / 900); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832 + t / 22000, n = .5 + .5 * Math.sin(i * 2.4 + t / 520) * Math.sin(i * 5.1 - t / 830), r0 = B * .77, r1 = B * (.8 + .16 * n * (.55 + .45 * b)); c.strokeStyle = hexA(i % 3 ? palette.acc : palette.acc3, (.35 + .6 * n) * Math.min(1, luce)); c.lineWidth = Math.max(.7, B * (i % 3 ? .008 : .014)); c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke(); }
    c.strokeStyle = hexA(palette.acc3, .25 + .3 * b); c.lineWidth = B * .012; c.beginPath(); c.arc(cx, cy, B * .765, 0, 6.2832); c.stroke();
  }
  c.restore();
}

// ponte verso il nucleo 3D (js/nucleo3d.js): gli passa lo stato, lui disegna il cuore WebGL
export const core3D = window.tobyCore3D = {
  reduced,
  get: () => ({ busy: document.body.classList.contains("is-busy"), mood, speak: speakLevel, yaw: coreSpin.yaw, pitch: coreSpin.pitch, hover: coreSpin.hover, kick: coreSpin.kick,
    clock: coreClock, palette, theme: document.body.dataset.theme, light: document.body.dataset.mode === "chiaro" }),
  pref: () => { let v = "auto"; try { v = localStorage.getItem("tobyFx") || "auto"; } catch (e) {} return v === "1" || v === "0" ? v : "auto"; },
  toast: (text, ms) => document.dispatchEvent(new CustomEvent("toby-toast", { detail: { text, ms } })),
};
export function gl3dOn() { return !!(core3D.active && core3D.active()); }

export function moonPhase(d) {
  const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  let age = ((d.getTime() - ref) / 86400000) % syn; if (age < 0) age += syn;
  const frac = age / syn, illum = (1 - Math.cos(frac * 6.2832)) / 2;
  const name = frac < .034 || frac >= .966 ? "Luna nuova" : frac < .216 ? "Luna crescente" : frac < .284 ? "Primo quarto"
    : frac < .466 ? "Gibbosa crescente" : frac < .534 ? "Luna piena" : frac < .716 ? "Gibbosa calante" : frac < .784 ? "Ultimo quarto" : "Luna calante";
  return { frac, illum, name };
}

function coreHover() {
  const tip = $("coreTip");
  let best = null;
  if (coreSpin.over && !coreSpin.drag && coreSpin.mx >= 0) {
    coreHits.forEach((h) => {
      const d = Math.hypot(h.x - coreSpin.mx, h.y - coreSpin.my);
      if (d < h.r && (!best || d < best.d)) best = { ...h, d };
    });
  }
  coreSpin.hit = best;
  if (!best) { tip.classList.remove("show"); return; }
  const text = best.label + (best.note ? "|" + best.note : "");
  if (tip.dataset.k !== text) {
    tip.dataset.k = text; tip.textContent = best.label;
    if (best.note) { const n = document.createElement("small"); n.textContent = best.note; tip.appendChild(n); }
  }
  tip.style.left = best.x + "px"; tip.style.top = best.y + "px";
  tip.classList.add("show");
}

// ---- luna vera: disegna la fase nel dischetto del saluto
export function drawMoon(canvas) {
  const m = moonPhase(new Date()), c = canvas.getContext("2d"), W = canvas.width, r = W * .42, x = W / 2, y = W / 2;
  const light = document.body.dataset.mode === "chiaro";
  c.clearRect(0, 0, W, W);
  c.fillStyle = light ? "rgba(60,50,30,.2)" : "rgba(255,255,255,.13)"; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
  // parte illuminata: mezzo cerchio + mezza ellisse (cresce da destra, cala verso sinistra)
  const k = Math.cos(m.frac * 6.2832), destra = m.frac < .5 ? 1 : -1;
  c.fillStyle = light ? "#b98a2e" : "#f6e3b4"; c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, destra < 0);
  c.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, destra > 0 ? k > 0 : k < 0);
  c.fill();
  return m;
}

// ---- sfondo animato, diverso per tema
let meteor = null, nextMeteor = 4000;
function drawBackdrop(t, theme) {
  const c = sctx, W = SW, H = SH;
  if (!W) return;
  c.clearRect(0, 0, W, H);
  const light = document.body.dataset.mode === "chiaro";
  if (theme === "saggio") {
    // stelle in 3D che vengono lentamente verso di te
    const cx = W / 2, cy = H * .42;
    starList.forEach((s) => {
      const z = 1 - ((s.z0 + t / 90000 * (.6 + s.s)) % 1), f = .32 / (z + .08);
      const x = cx + s.x * W * f, y = cy + s.y * H * f;
      if (x < -4 || y < -4 || x > W + 4 || y > H + 4) return;
      const a = Math.min(1, (1 - z) * 1.5) * (.45 + .4 * Math.sin(t / 900 * s.s + s.p));
      c.fillStyle = hexA(palette[s.c], Math.max(0, a) * (light ? .5 : .85));
      const r = s.r * (1.5 - z); c.fillRect(x, y, r, r);
    });
    // ogni tanto una stella cadente
    if (!meteor && t > nextMeteor) meteor = { t0: t, x: Math.random() * W * .7, y: Math.random() * H * .3, a: .35 + Math.random() * .4, l: 90 + Math.random() * 90 };
    if (meteor) {
      const k = (t - meteor.t0) / 900;
      if (k >= 1) { meteor = null; nextMeteor = t + 7000 + Math.random() * 14000; }
      else {
        const x = meteor.x + Math.cos(meteor.a) * k * W * .6, y = meteor.y + Math.sin(meteor.a) * k * W * .6, a = Math.sin(k * Math.PI);
        const g = c.createLinearGradient(x, y, x - Math.cos(meteor.a) * meteor.l, y - Math.sin(meteor.a) * meteor.l);
        g.addColorStop(0, hexA(palette.acc3, a * .9)); g.addColorStop(1, hexA(palette.acc, 0));
        c.strokeStyle = g; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x - Math.cos(meteor.a) * meteor.l, y - Math.sin(meteor.a) * meteor.l); c.stroke();
      }
    }
  } else if (theme === "hud") {
    // pavimento a griglia in prospettiva che scorre
    const hor = H * .56, vel = mood === "think" ? 900 : 2600, a = light ? .22 : .3;
    const g = c.createLinearGradient(0, hor, 0, H); g.addColorStop(0, hexA(palette.acc, 0)); g.addColorStop(1, hexA(palette.acc, a));
    c.strokeStyle = g; c.lineWidth = 1; c.beginPath();
    for (let i = -14; i <= 14; i++) { c.moveTo(W / 2 + i * W * .03, hor); c.lineTo(W / 2 + i * W * .22, H); }
    const off = (t / vel) % 1;
    for (let i = 0; i < 12; i++) { const k = (i + off) / 12, y = hor + (H - hor) * k * k; c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
    dust.forEach((d) => { const y = 1 - ((d.y + t / 26000 * d.v) % 1); c.fillStyle = hexA(palette.acc3, .5 * Math.sin(y * Math.PI)); c.fillRect(d.x * W, y * H, d.s, d.s); });
  } else {
    // Amico: forme che galleggiano e girano come monete
    shapes.forEach((s) => {
      const x = s.x * W + Math.sin(t / 5200 * s.sp + s.ph) * 26 * s.d, y = s.y * H + Math.cos(t / 4300 * s.sp + s.ph) * 30 * s.d, sx = Math.cos(t / 2600 * s.sp + s.ph);
      c.save(); c.translate(x, y); c.rotate(t / 9000 * s.sp + s.ph); c.scale(s.k === 3 ? 1 : Math.max(.08, Math.abs(sx)), 1);
      c.globalAlpha = .1 + .13 * s.d; c.strokeStyle = c.fillStyle = palette[s.col]; c.lineWidth = Math.max(2, s.s * .16);
      c.beginPath();
      if (s.k === 0) { c.arc(0, 0, s.s * .5, 0, 6.2832); c.stroke(); }
      else if (s.k === 1) { rr(c, -s.s * .4, -s.s * .4, s.s * .8, s.s * .8, s.s * .2); c.stroke(); }
      else if (s.k === 2) { rr(c, -s.s * .55, -s.s * .2, s.s * 1.1, s.s * .4, s.s * .2); c.fill(); }
      else { c.arc(0, 0, s.s * .16, 0, 6.2832); c.fill(); }
      c.restore();
    });
  }
}
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

// ---- Amico: la faccia del robottino
let face = $("face"), fctx = face.getContext("2d"), specchio = false, abiti = {};
export function setAbiti(a) { abiti = a; }
export function setSpecchio(tela) { specchio = !!tela; face = tela || $("face"); fctx = face.getContext("2d"); sizeFace(); if (reduced) frame(performance.now()); }   // nel guardaroba la faccia si vede li' dentro
let FW = 0, FH = 0;
export function sizeFace() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  FW = face.clientWidth; FH = face.clientHeight;
  face.width = Math.max(1, FW * dpr); face.height = Math.max(1, FH * dpr);
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", sizeFace);
if (window.ResizeObserver) new ResizeObserver(() => { if (face.clientWidth !== FW || face.clientHeight !== FH) sizeFace(); }).observe($("face"));
// reazioni: "wow", "curious", "happy", "love" (carezza), "wake", "ride" (solletico), "occhiolino", "sbadiglio", "balla"
const DURATE = { wow: 1500, curious: 2200, happy: 1700, love: 2400, wake: 900, ride: 1700, occhiolino: 1100, sbadiglio: 2600, balla: 5200 };
let reaz = null, prossimoSbadiglio = 0; const cuori = [];
export function react(name, lato = 1) {
  if (name === "dorme") { reaz = null; lastActive = -1e9; return; }
  reaz = { name, lato, t0: performance.now() }; lastActive = performance.now();
  if (name === "love") for (let i = 0; i < 6; i++) cuori.push({ x: .5 + (Math.random() - .5) * .7, t0: performance.now() + i * 170, s: .6 + Math.random() * .7 });
}
const sguardo = { x: 0, y: 0, tx: 0, ty: 0, fino: 0 };
export function gazeTo(px, py) {   // guarda un punto dello schermo
  const r = face.getBoundingClientRect(); if (!r.width) return;
  sguardo.tx = Math.max(-1, Math.min(1, (px - r.left - r.width / 2) / (r.width / 2)));
  sguardo.ty = Math.max(-1, Math.min(1, (py - r.top - r.height / 2) / (r.height / 2))); sguardo.fino = performance.now() + 2600;
}
const F = { occhi: 1, bocca: 0, larga: 1, guance: 0, riso: 0, su: 0 };   // valori animati (inseguono i loro obiettivi)
let blink = 0, prossimoBlink = 2200, addormentato = false;
function drawFace(t) {
  const c = fctx, W = FW, H = FH; if (!W || !H) return;
  c.clearRect(0, 0, W, H);
  const light = document.body.dataset.mode === "chiaro", now = performance.now();
  if (reaz && now - reaz.t0 > DURATE[reaz.name]) reaz = null;
  const r = reaz && reaz.name, eta = reaz ? (now - reaz.t0) / DURATE[reaz.name] : 0;
  const sera = assonnato(new Date()), dorme = mood === "idle" && !r && now - lastActive > (sera ? 40000 : 90000);   // dopo un po' si appisola, la sera prima
  if (sera && !dorme && !r && mood === "idle" && now > prossimoSbadiglio) { if (prossimoSbadiglio) { const q = lastActive; react("sbadiglio"); lastActive = q; } prossimoSbadiglio = now + 14000 + Math.random() * 12000; }
  if (addormentato && !dorme && !r) react("wake");
  const sbad = r === "sbadiglio" ? Math.sin(Math.min(1, eta * 1.15) * Math.PI) : 0, festa = r === "balla" ? Math.min(1, eta * 9, (1 - eta) * 9) : 0, batte = eta * DURATE.balla / 1000 * Math.PI * 2;   // un passo al secondo
  addormentato = dorme;
  // sguardo: segue il dito, se no si guarda in giro
  if (now > sguardo.fino) { if (mood === "think") { sguardo.tx = Math.sin(t / 900) * .5; sguardo.ty = -.6; } else if (Math.random() < .008) { sguardo.tx = (Math.random() - .5) * 1.1; sguardo.ty = (Math.random() - .5) * .6; } }
  sguardo.x += (sguardo.tx - sguardo.x) * .08; sguardo.y += (sguardo.ty - sguardo.y) * .08;
  if (t > prossimoBlink) { blink = t; prossimoBlink = t + 1800 + Math.random() * 4200; }
  const bk = Math.min(1, Math.abs((t - blink) / 80 - 1));
  // obiettivi secondo l'umore
  const parla = mood === "speak", lip = parla ? Math.max(.12, speakLevel) : 0;
  const vis = parla ? (Math.sin(t / 95) + Math.sin(t / 61 + 1)) / 2 : 0;   // visemi: bocca ora larga (e, i) ora tonda (o, u)
  const ob = { occhi: dorme ? .05 : r === "wow" ? 1.3 : r === "happy" || r === "love" ? .5 : mood === "error" ? .7 : sera && mood === "idle" ? .62 : 1, bocca: r === "wow" ? .8 : r === "ride" ? .6 + .25 * Math.sin(t / 55) : sbad ? Math.max(0, sbad) * .62 : festa ? .3 + .25 * Math.sin(batte * 2) : lip, larga: r === "wow" ? .45 : sbad > .1 ? .6 : parla ? .85 + vis * .35 : 1,
    guance: r === "love" || r === "ride" ? 1 : r === "happy" || festa || r === "occhiolino" ? .7 : 0, riso: dorme ? .15 : mood === "error" ? -.8 : ["happy", "love", "occhiolino", "ride", "balla"].includes(r) ? 1.4 : mood === "think" ? .2 : .8, su: r === "happy" ? Math.abs(Math.sin(eta * 9)) * (1 - eta) : festa ? Math.abs(Math.sin(batte)) * .8 * festa : 0 };
  for (const k in F) F[k] += (ob[k] - F[k]) * (k === "bocca" ? .4 : .16);
  const conCappello = copreAntenna(abiti.testa), S = Math.min(W * .78, H * (conCappello ? .9 : specchio || scendeSotto(abiti.altro) ? .93 : 1.12), 430), hw = S, hh = S * .7, cx = W / 2, respiro = Math.sin(t / (dorme ? 1700 : 1100)) * S * .008;
  const cy = H / 2 + S * (conCappello ? .075 : .04) + respiro - F.su * S * .07 + (dorme ? S * .03 : 0), gx = sguardo.x, gy = sguardo.y;
  if (riempi !== null) riempimento(c, cx, H / 2, Math.min(W, H) / 2, t);
  if (decoro.effetto) decora(c, cx, H / 2, Math.min(W, H * 1.25, 460) / 2, t);   // dietro la testa
  c.save(); c.translate(cx + Math.sin(batte) * S * .05 * festa, cy); if (festa) c.scale(1 - .14 * festa, 1 - .14 * festa); c.rotate((r === "ride" ? Math.sin(t / 38) * .035 * (1 - eta) : Math.sin(batte) * .13 * festa) + (r === "curious" ? Math.sin(Math.min(1, eta * 4) * 1.57) * (1 - Math.max(0, eta - .8) * 5) * .11 : 0) + gx * .025 + (mood === "error" ? Math.sin(t / 45) * .008 : 0));
  // ombra, antenna, orecchie
  c.fillStyle = light ? "rgba(30,50,80,.13)" : "rgba(255,255,255,.05)"; c.beginPath(); c.ellipse(0, hh * .66, hw * .36, hh * .045, 0, 0, 6.2832); c.fill();
  const lampo = mood === "think" ? (Math.sin(t / 130) + 1) / 2 : mood === "speak" ? speakLevel : .25;
  if (!conCappello) {
  c.strokeStyle = light ? "#8c9bb0" : "#56627a"; c.lineWidth = S * .018; c.lineCap = "round"; c.beginPath(); c.moveTo(-gx * S * .01, -hh * .5); c.quadraticCurveTo(gx * -S * .02, -hh * .6, gx * -S * .045, -hh * .68); c.stroke();
  c.fillStyle = mood === "error" ? palette.warn : palette.acc; c.shadowColor = c.fillStyle; c.shadowBlur = S * .09 * lampo; c.beginPath(); c.arc(gx * -S * .045, -hh * .7, S * (.028 + .01 * lampo), 0, 6.2832); c.fill(); c.shadowBlur = 0;
  }
  c.fillStyle = light ? "#c3cedd" : "#39435a"; [-1, 1].forEach((l) => { c.beginPath(); rr(c, l * hw * .5 - S * .035 - gx * S * .012, -hh * .15, S * .07, hh * .3, S * .03); c.fill(); });
  // testa (si gira un poco verso dove guarda) e visiera
  const gt = c.createLinearGradient(0, -hh / 2, 0, hh / 2); gt.addColorStop(0, light ? "#ffffff" : "#eef2f8"); gt.addColorStop(1, light ? "#dfe6f0" : "#b9c3d4");
  c.fillStyle = gt; c.beginPath(); rr(c, -hw / 2, -hh / 2, hw, hh, S * .19); c.fill();
  c.save(); c.translate(gx * S * .03, gy * S * .02);
  const gv = c.createLinearGradient(0, -hh * .38, 0, hh * .38); gv.addColorStop(0, "#1c2433"); gv.addColorStop(1, "#0d121c");
  c.fillStyle = gv; c.beginPath(); rr(c, -hw * .43, -hh * .39, hw * .86, hh * .78, S * .14); c.fill();
  c.fillStyle = "rgba(255,255,255,.05)"; c.beginPath(); rr(c, -hw * .37, -hh * .35, hw * .5, hh * .13, S * .05); c.fill();
  // occhi
  const col = mood === "error" ? palette.warn : palette.occhi || palette.acc3, ew = S * .095, eh = S * .15, ap = Math.max(.06, F.occhi * (dorme ? 1 : bk));
  c.translate(gx * S * .035, gy * S * .025); c.fillStyle = c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = S * .05;
  [-1, 1].forEach((l) => {
    const x = l * S * .15, y = -hh * .07;
    if (r === "love") { cuore(c, x, y, S * (.075 + .012 * Math.sin(t / 110)), palette.acc); c.fillStyle = col; return; }
    if (r === "ride") { c.lineWidth = S * .026; c.lineJoin = "round"; c.beginPath(); c.moveTo(x + l * S * .045, y - S * .045); c.lineTo(x - l * S * .04, y); c.lineTo(x + l * S * .045, y + S * .045); c.stroke(); return; }   // > <
    if (r === "happy" || dorme || festa || sbad > .45 || (r === "occhiolino" && l === reaz.lato)) { c.lineWidth = S * .026; c.beginPath(); const giu = dorme || sbad > .45; c.arc(x, y + (giu ? -S * .02 : S * .03), S * .05, giu ? .25 : Math.PI + .25, giu ? Math.PI - .25 : -.25); c.stroke(); return; }
    const w = ew * (r === "wow" ? 1.12 : 1), h = eh * ap * (r === "curious" && l > 0 ? 1.18 : 1); c.beginPath(); rr(c, x - w / 2, y - h / 2, w, h, w / 2); c.fill();
  });
  // bocca
  const by = hh * .185, mw = S * .085 * F.larga; c.lineWidth = S * .022;
  if (F.bocca > .07) { c.beginPath(); rr(c, -mw, by - S * .012, mw * 2, S * (.03 + .11 * F.bocca), S * .045); c.fill(); }
  else { c.beginPath(); c.moveTo(-mw, by); c.quadraticCurveTo(0, by + S * .055 * F.riso, mw, by); c.stroke(); }
  c.shadowBlur = 0;
  if (F.guance > .02) { c.fillStyle = hexA(palette.acc, .45 * F.guance); [-1, 1].forEach((l) => { c.beginPath(); c.ellipse(l * S * .27, hh * .11, S * .042, S * .025, 0, 0, 6.2832); c.fill(); }); }
  vesti(c, abiti, "viso", S, palette, t); c.restore(); vesti(c, abiti, "testa", S, palette, t);
  c.restore();
  // "z" di quando dorme e cuori delle carezze
  if (dorme) for (let i = 0; i < 3; i++) { const k = ((t / 3600 + i / 3) % 1); c.fillStyle = hexA(palette.acc2, Math.sin(k * Math.PI) * .8); c.font = `700 ${S * (.05 + .05 * k)}px "Bricolage Grotesque",sans-serif`; c.fillText("z", cx + S * (.36 + .1 * Math.sin(k * 5) + k * .06), cy - S * (.28 + .22 * k)); }
  if (festa) for (let i = 0; i < 4; i++) { const k = (eta * 2.6 + i / 4) % 1, lx = cx + (i % 2 ? 1 : -1) * S * (.5 + .05 * Math.sin(k * 7 + i)), ly = cy + S * (.18 - .5 * k), q = S * .04; c.globalAlpha = Math.sin(k * Math.PI) * festa; c.fillStyle = c.strokeStyle = i % 2 ? palette.acc3 : palette.acc; c.lineWidth = q * .35; c.beginPath(); c.ellipse(lx, ly, q * .8, q * .6, -.35, 0, 6.2832); c.fill(); c.beginPath(); c.moveTo(lx + q * .65, ly); c.lineTo(lx + q * .65, ly - q * 2.4); c.quadraticCurveTo(lx + q * 1.1, ly - q * 1.7, lx + q * 1.6, ly - q * 1.5); c.stroke(); c.globalAlpha = 1; }   // note musicali
  for (let i = cuori.length - 1; i >= 0; i--) { const q = cuori[i], k = (now - q.t0) / 1700; if (k >= 1) { cuori.splice(i, 1); continue; } if (k > 0) { c.globalAlpha = 1 - k; cuore(c, W * q.x, cy - S * (.1 + .5 * k), S * .045 * q.s, palette.acc); c.globalAlpha = 1; } }
}
function cuore(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.35, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.35, x + s * 1.7, y - s * .2, x, y + s); c.fill(); }

// ---- un fotogramma di tutta la scena. Per la batteria: mentre il modello pensa disegna meno (il telefono serve a lui).
let ultimo = 0; const intoppi = { n: 0 };
export function frame(t) {
  if (!reduced) requestAnimationFrame(frame);
  if (document.hidden) return;
  const passo = document.body.classList.contains("is-busy") ? 60 : 30; if (!reduced && t - ultimo < passo) return; ultimo = t;
  try {
    if (!coreSpin.drag) {
      coreSpin.yaw += coreSpin.vy; coreSpin.vy *= .95;
      coreSpin.pitch = (coreSpin.pitch + coreSpin.vp) * .985; coreSpin.vp *= .9;
    }
    coreSpin.hover += ((coreSpin.over ? 1 : 0) - coreSpin.hover) * .12;
    coreSpin.kick *= .93;
    const theme = document.body.dataset.theme;
    tempo += Math.min(200, t - (prima || t)) * moto.velocita; prima = t;
    if (moto.animato) drawBackdrop(tempo, theme); else if (SW) sctx.clearRect(0, 0, SW, SH);
    conTinta(t, () => { if (specchio || theme === "amico") drawFace(t); else if (core.clientWidth) drawCore(t); });
  } catch (e) { if (!intoppi.n++) console.error("scena:", e); }
}
export function startScene() { sizeStars(); sizeCore(); sizeFace(); lastActive = performance.now(); requestAnimationFrame(frame); if (reduced) setInterval(() => frame(performance.now()), 1000); }
