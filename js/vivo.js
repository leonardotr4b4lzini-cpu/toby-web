// =============================================================================
//  TOBY VIVO: carezze, solletico, occhiolino, sonno della sera e frasi
// =============================================================================
//  Qui si capisce cosa fa il dito (prove in prove/voce.test.mjs). I movimenti
//  della faccia sono in scena.js.
// =============================================================================
import { CHIAMA, re } from "./scuola.js";

export const assonnato = (data) => data.getHours() >= 22 || data.getHours() < 6;
// Coordinate da 0 a 1 dentro il riquadro della faccia, tempi in millisecondi.
export function creaTocchi(reagisci) {
  let giu = null, strada = 0, ultima = -1e9; const colpi = [];
  return {
    giu(x, y, t) { giu = { x, y, x0: x, y0: y, t }; strada = 0; },
    muovi(x, y, t) { if (!giu) return; strada += Math.hypot(x - giu.x, y - giu.y); giu.x = x; giu.y = y; if (strada > .55 && t - ultima > 1500) { strada = 0; ultima = t; giu.lungo = true; reagisci("love"); } },
    su(t) {
      if (!giu) return; const g = giu; giu = null; if (g.lungo || Math.hypot(g.x - g.x0, g.y - g.y0) > .12 || t - g.t > 700) return;
      colpi.push(t); while (colpi[0] < t - 1700) colpi.shift(); if (colpi.length >= 4) { reagisci("ride"); return; }
      reagisci(colpi.length === 1 && g.y0 > .3 && g.y0 < .6 && Math.abs(Math.abs(g.x0 - .5) - .12) < .08 ? "occhiolino" : "love", g.x0 < .5 ? -1 : 1);
    },
    via() { giu = null; },
  };
}
export const DICO = { balla: ["Musica!", "Guarda che passi!", "Questa è la mia mossa migliore."], ride: ["Ahah, basta!", "Ahah, lì no!", "Ahah, mi fai il solletico!"], love: ["Che bello, ancora!", "Grazie, mi piace.", "Così divento rosso."], occhiolino: ["Ecco!", "Fatto, l'hai visto?"], dorme: ["Va bene, mi riposo un po'. Toccami per svegliarmi.", "Chiudo gli occhi un attimo. Toccami per svegliarmi."] };
export function richiestaGesto(testo) {
  const t = String(testo).trim().replace(/[’]/g, "'"); if (!t || t.length > 50 || t.startsWith("/")) return null; const si = (x) => re(CHIAMA + "(?:" + x + ")(?:\\s+(?:per\\s+me|un\\s+po'|ancora|adesso|toby))?[ ,]*(?:toby)?[ ?!.]*$").test(t), g = (gesto) => ({ tipo: "gesto", gesto });
  return si("balla|fai\\s+un\\s+ball(?:o|etto)|fammi\\s+un\\s+ball(?:o|etto)|sai\\s+ballare") ? g("balla") : si("ridi|(?:ti\\s+faccio\\s+il\\s+)?solletico") ? g("ride") : si("ti\\s+(?:accarezzo|coccolo)|(?:ti\\s+faccio\\s+(?:una\\s+)?)?(?:carezz[ae]|coccole)") ? g("love") : si("fa(?:i|mmi)\\s+(?:l'|un\\s+)occhiolino") ? g("occhiolino") : si("dormi|vai\\s+a\\s+(?:dormire|nanna)|riposati") ? g("dorme") : null;
}
