// =============================================================================
//  QUANTO E' ALTO LO SCHERMO DAVVERO
// =============================================================================
//  Toby aperto dalla Home su iPhone: iOS 26 dice alla pagina un'altezza piu'
//  corta di quella vera, proprio della fascia dell'orologio (873 invece di 932
//  su un 16 Plus). Restava una striscia vuota in basso. Qui si riconosce quel
//  caso preciso; con la tastiera aperta o altrove non si tocca niente.
//  Regole provate in prove/schermo.test.mjs.
// =============================================================================
// x = { casa, ios, largo, alto, visibile, schermo: [l, a], sotto, tocca }
//   alto = altezza detta alla pagina, visibile = senza la tastiera, sotto = bordo della barretta in basso
export function striscia(x) {
  if (!x.casa || !x.ios || !(x.sotto > 0)) return 0;                     // sotto > 0: la pagina arriva davvero in fondo allo schermo
  const [l, a] = x.schermo, inPiedi = x.alto >= x.largo, vera = inPiedi ? Math.max(l, a) : Math.min(l, a), lato = inPiedi ? Math.min(l, a) : Math.max(l, a);
  if (Math.abs(lato - x.largo) > 1 || x.alto - x.visibile > 60) return 0;   // finestra affiancata, zoom, o tastiera aperta
  const manca = Math.round(vera - x.alto); return manca > 0 && manca <= 70 ? manca : 0;
}
