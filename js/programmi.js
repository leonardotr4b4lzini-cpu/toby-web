// =============================================================================
//  I PROGRAMMI DI TOBY E BIT: disegnano davvero, con il codice che si vede
// =============================================================================
//  In chat compare il testo di queste stesse funzioni: quello che leggi e'
//  quello che gira. L'errore di Bit o di Toby e' un numero sbagliato, e con i
//  cursori puoi cambiarli anche tu. c = foglio, t = secondi.
// =============================================================================
/* eslint-disable no-shadow */
function albero(c, W, H, t, { rami, angolo }) {
  function ramo(lungo, n) {
    if (n === 0) return;
    c.lineWidth = n;
    c.strokeStyle = n < 3 ? "#7ee081" : "#c08a5a";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -lungo);
    c.stroke();
    c.translate(0, -lungo);
    const vento = Math.sin(t * 1.5) * 0.03;
    for (const lato of [-1, 1]) {
      c.save();
      c.rotate(lato * angolo + vento);
      ramo(lungo * 0.76, n - 1);
      c.restore();
    }
  }
  c.translate(W / 2, H);
  ramo(H * 0.23, rami);
}

function fuochi(c, W, H, t, { scintille, gravita }) {
  for (let f = 0; f < 3; f++) {
    const eta = (t + f * 0.7) % 2.1;
    const x = W * (0.25 + 0.25 * f);
    const y = H * (0.35 + 0.1 * (f % 2));
    c.fillStyle = ["#ff6b4a", "#5eead4", "#f2c14e"][f];
    c.globalAlpha = 1 - eta / 2.1;
    for (let i = 0; i < scintille; i++) {
      const a = (i / scintille) * Math.PI * 2;
      const dx = Math.cos(a) * eta * 45;
      const dy = Math.sin(a) * eta * 45;
      const cade = gravita * eta * eta;
      c.fillRect(x + dx, y + dy + cade, 4, 4);
    }
  }
}

function girasole(c, W, H, t, { semi, angolo }) {
  c.translate(W / 2, H / 2);
  c.rotate(t * 0.15);
  for (let i = 0; i < semi; i++) {
    const a = (i * angolo * Math.PI) / 180;
    const r = 5.6 * Math.sqrt(i);
    c.fillStyle = `hsl(${40 - i / 12}, 90%, 60%)`;
    c.beginPath();
    c.arc(r * Math.cos(a), r * Math.sin(a), 2.6, 0, 7);
    c.fill();
  }
}

function neve(c, W, H, t, { fiocchi, caduta }) {
  c.fillStyle = "#eaf2ff";
  for (let i = 0; i < fiocchi; i++) {
    const grande = 1 + (i % 4);
    const giu = i * 53 + t * caduta * grande;
    const y = ((giu % H) + H) % H;
    const x = (i * 97 + Math.sin(t + i) * 12) % W;
    c.beginPath();
    c.arc(x, y, grande, 0, 7);
    c.fill();
  }
}

function pallina(c, W, H, t, { salto, pavimento }) {
  const terra = H * pavimento;
  c.fillStyle = "#56627a";
  c.fillRect(0, H * 0.85, W, 3);
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.9 + i * 0.25) % 1;
    const alta = 4 * k * (1 - k) * H * salto;
    c.fillStyle = `hsl(${i * 80}, 85%, 65%)`;
    c.beginPath();
    c.arc(W * (0.2 + i * 0.2), terra - 12 - alta, 12, 0, 7);
    c.fill();
  }
}

function orologio(c, W, H, t, { oreInUnGiro, tacche }) {
  const ora = new Date();
  const minuti = ora.getMinutes() + ora.getSeconds() / 60;
  const ore = ora.getHours() + minuti / 60;
  const R = Math.min(W, H) * 0.42;
  c.translate(W / 2, H / 2);
  c.strokeStyle = "#dfe5ee";
  c.lineCap = "round";
  function lancetta(giro, da, a, spessa) {
    c.save();
    c.rotate(giro * Math.PI * 2);
    c.lineWidth = spessa;
    c.beginPath();
    c.moveTo(0, -da);
    c.lineTo(0, -a);
    c.stroke();
    c.restore();
  }
  for (let i = 0; i < tacche; i++) lancetta(i / tacche, R * 0.9, R, 3);
  lancetta(ore / oreInUnGiro, 0, R * 0.5, 6);
  lancetta(minuti / 60, 0, R * 0.78, 4);
  c.strokeStyle = "#ff6b4a";
  lancetta(ora.getSeconds() / 60, 0, R * 0.85, 2);
}

function fiocco(c, W, H, t, { braccia, rametti }) {
  const R = Math.min(W, H) * 0.44;
  c.translate(W / 2, H / 2);
  c.rotate(t * 0.2);
  c.strokeStyle = "#bfe3ff";
  c.lineWidth = 2.5;
  c.lineCap = "round";
  for (let b = 0; b < braccia; b++) {
    c.rotate((Math.PI * 2) / braccia);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -R);
    for (let i = 1; i <= rametti; i++) {
      const y = (-R * i) / (rametti + 1);
      const l = R * 0.28 * (1 - i / (rametti + 2));
      c.moveTo(-l, y - l);
      c.lineTo(0, y);
      c.lineTo(l, y - l);
    }
    c.stroke();
  }
}

function pianeti(c, W, H, t, { quanti, distanza }) {
  c.translate(W / 2, H / 2);
  c.fillStyle = "#f2c14e";
  c.beginPath();
  c.arc(0, 0, 13, 0, 7);
  c.fill();
  for (let i = 1; i <= quanti; i++) {
    const r = 16 + i * distanza;
    const a = (t * 2.4) / Math.pow(i, 1.5) + i;
    c.strokeStyle = "rgba(255,255,255,.15)";
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.stroke();
    c.fillStyle = `hsl(${i * 67}, 75%, 65%)`;
    c.beginPath();
    c.arc(r * Math.cos(a), r * Math.sin(a), 3 + (i % 3) * 1.5, 0, 7);
    c.fill();
  }
}

// giusti / sbagliati = numeri con cui gira; cursori = [nome, minimo, massimo, passo]
export const PROGRAMMI = {
  albero: { nome: "Albero", dire: "alber[oi]", fn: albero, giusti: { rami: 9, angolo: 0.45 }, sbaglio: { angolo: 2.6 }, cursori: { rami: ["Rami", 2, 11, 1], angolo: ["Apertura", 0.1, 1.6, 0.05] }, idea: "E se disegnassimo un albero con una funzione che chiama sé stessa?", trucco: "Ogni ramo ne fa due più piccoli, e così via.", vede: "Ehm… i rami tornano indietro. Sembra un cespuglio spettinato!", perche: "L'angolo era 2.6: quasi mezzo giro. Metto 0.45.", bello: "Guarda, si muove anche col vento!" },
  fuochi: { nome: "Fuochi d'artificio", dire: "fuochi(?:\\s+d'artificio)?", fn: fuochi, giusti: { scintille: 26, gravita: 14 }, sbaglio: { gravita: -60 }, cursori: { scintille: ["Scintille", 5, 60, 1], gravita: ["Gravità", -60, 60, 2] }, idea: "Facciamo i fuochi d'artificio!", trucco: "Ogni scintilla parte in una direzione e poi la gravità la tira giù.", vede: "Le scintille cadono… in su?!", perche: "La gravità aveva il segno meno. Con 14 vanno giù.", bello: "Boom! Questi sì che sono fuochi." },
  girasole: { nome: "Girasole", dire: "girasol[ei]", fn: girasole, giusti: { semi: 320, angolo: 137.5 }, sbaglio: { angolo: 90 }, cursori: { semi: ["Semi", 20, 500, 10], angolo: ["Angolo", 80, 180, 0.5] }, idea: "Sai come mette i semi un girasole? Copiamolo.", trucco: "Ogni seme gira di un angolo fisso rispetto a quello prima.", vede: "È venuta una croce, non un girasole.", perche: "Con 90 gradi i semi finiscono sempre sulle stesse quattro righe. L'angolo giusto è 137,5.", bello: "Si chiama angolo aureo. Il girasole lo sapeva prima di noi." },
  neve: { nome: "Nevicata", dire: "neve|nevicata", fn: neve, giusti: { fiocchi: 90, caduta: 14 }, sbaglio: { caduta: -14 }, cursori: { fiocchi: ["Fiocchi", 10, 250, 10], caduta: ["Caduta", -30, 60, 2] }, idea: "Facciamo nevicare!", trucco: "I fiocchi più grandi cadono più svelti, così sembra profondo.", vede: "Sta nevicando verso il cielo.", perche: "La caduta era -14. Tolgo il meno.", bello: "Adesso ci vuole una cioccolata calda. Anzi, una ricarica calda." },
  pallina: { nome: "Palline", dire: "pallin[ae]|palla", fn: pallina, giusti: { salto: 0.6, pavimento: 0.85 }, sbaglio: { pavimento: 1.2 }, cursori: { salto: ["Salto", 0.1, 0.8, 0.05], pavimento: ["Pavimento", 0.4, 1.2, 0.05] }, idea: "Quattro palline che rimbalzano: ci stai?", trucco: "La strada di una palla che salta è una parabola.", vede: "Le palline passano sotto il pavimento! Dove vanno?", perche: "Il pavimento era a 1.2, cioè fuori dal foglio. Lo metto a 0.85.", bello: "Boing, boing, boing. Potrei guardarle per ore." },
  orologio: { nome: "Orologio", dire: "orologi[oa]?", fn: orologio, giusti: { oreInUnGiro: 12, tacche: 12 }, sbaglio: { oreInUnGiro: 10 }, cursori: { oreInUnGiro: ["Ore in un giro", 6, 24, 1], tacche: ["Tacche", 4, 60, 1] }, idea: "Costruiamo un orologio che segna l'ora vera.", trucco: "Ogni lancetta fa un giro: quella delle ore in 12 ore, quella dei minuti in 60 minuti.", vede: "La lancetta corta è nel posto sbagliato. Arriveremmo in ritardo ovunque!", perche: "Avevo messo 10 ore in un giro. Sono 12.", bello: "Perfetto, e segna proprio l'ora di adesso." },
  fiocco: { nome: "Fiocco di neve", dire: "fiocco(?:\\s+di\\s+neve)?", fn: fiocco, giusti: { braccia: 6, rametti: 4 }, sbaglio: { braccia: 5 }, cursori: { braccia: ["Braccia", 3, 12, 1], rametti: ["Rametti", 0, 8, 1] }, idea: "Un fiocco di neve solo, ma fatto bene.", trucco: "Disegno un braccio e poi lo ripeto girando il foglio.", vede: "Ha cinque braccia. I fiocchi veri ne hanno sei!", perche: "Vero, è per come si attaccano le molecole d'acqua. Metto 6.", bello: "Eccolo. E non si scioglie." },
  pianeti: { nome: "Pianeti", dire: "pianet[ai]|sistema\\s+solare", fn: pianeti, giusti: { quanti: 6, distanza: 13 }, sbaglio: { distanza: 0 }, cursori: { quanti: ["Pianeti", 1, 8, 1], distanza: ["Distanza", 0, 14, 1] }, idea: "Facciamo un piccolo sistema solare.", trucco: "I pianeti lontani vanno più piano, come quelli veri.", vede: "Sono tutti appiccicati al Sole. Si bruciano!", perche: "La distanza era 0. Con 13 ognuno ha la sua strada.", bello: "Quello piccolo lo chiamo Bullone." },
};
export const numeri = (p, sbagliato) => ({ ...PROGRAMMI[p].giusti, ...(sbagliato ? PROGRAMMI[p].sbaglio : {}) });
// Le righe da mostrare: prima i numeri, poi la funzione vera.
export const codice = (p, v) => [...Object.entries(v).map(([k, x]) => `const ${k} = ${x};`), "", ...PROGRAMMI[p].fn.toString().split("\n")];
export function esegui(p, c, W, H, t, v) { c.save(); c.globalAlpha = 1; c.fillStyle = "#10141d"; c.fillRect(0, 0, W, H); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.lineCap = "butt"; PROGRAMMI[p].fn(c, W, H, t, v); c.restore(); }
