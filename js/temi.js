// =============================================================================
//  TEMI TUTTI TUOI: regole, colori leggibili e frasi (prove in prove/novita.test.mjs)
// =============================================================================
//    tema = { id, nome, base: "saggio", modo: "scuro", colore: "#ff6b4a", colore2: "#5eead4",
//             sfondo: "tema" | "colore" | "foto", tinta: "#102030", foto: "data:image/jpeg…", velo: 40, sfoca: 0, velocita: 1, animato: true }
// =============================================================================
import { CHIAMA, re } from "./scuola.js";

export const BASI = { saggio: "Saggio", hud: "HUD", amico: "Amico" }, MASSIMO_TEMI = 12, MASSIMA_FOTO = 1.5e6;
const HEX = /^#[0-9a-f]{6}$/i, FOTO = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, num = (x, a, b, d) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d);
export const NUOVO = { nome: "", base: "saggio", modo: "scuro", colore: "#ff6b4a", colore2: "#5eead4", sfondo: "tema", tinta: "#1b2a4a", foto: "", velo: 45, sfoca: 0, velocita: 1, animato: true };
export function sano(t) {
  if (!t || typeof t !== "object" || typeof t.nome !== "string" || !t.nome.trim()) return null; const foto = typeof t.foto === "string" && t.foto.length <= MASSIMA_FOTO && FOTO.test(t.foto) ? t.foto : "";
  return { nome: t.nome.trim().replace(/\s+/g, " ").slice(0, 24), base: Object.hasOwn(BASI, t.base) ? t.base : "saggio", modo: t.modo === "chiaro" ? "chiaro" : "scuro", colore: HEX.test(t.colore) ? t.colore.toLowerCase() : NUOVO.colore, colore2: HEX.test(t.colore2) ? t.colore2.toLowerCase() : NUOVO.colore2, sfondo: t.sfondo === "colore" ? "colore" : t.sfondo === "foto" && foto ? "foto" : "tema", tinta: HEX.test(t.tinta) ? t.tinta.toLowerCase() : NUOVO.tinta, foto, velo: num(t.velo, 0, 90, 45), sfoca: num(t.sfoca, 0, 20, 0), velocita: num(t.velocita, .2, 3, 1), animato: t.animato !== false };
}

// ---------------------------------------------------------------- colori
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (v) => "#" + v.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("");
export const mescola = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); };
export function luce(h) { const c = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
export const contrasto = (a, b) => { const x = luce(a), y = luce(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// Schiarisce o scurisce un colore finche' si legge sul fondo.
export function leggibile(colore, fondo, minimo = 4.5) { const verso = luce(fondo) > .3 ? "#000000" : "#ffffff"; for (let k = 0; k <= 1; k += .05) { const c = mescola(colore, verso, k); if (contrasto(c, fondo) >= minimo) return c; } return verso; }
// Il colore dello sfondo resta scuro con lo scuro e chiaro con il chiaro: il testo si deve leggere sempre.
export function fondo(tinta, modo) { const verso = modo === "chiaro" ? "#ffffff" : "#000000"; for (let k = 0; k <= 1; k += .05) { const c = mescola(tinta, verso, k); if (modo === "chiaro" ? luce(c) >= .72 : luce(c) <= .03) return c; } return verso; }
export function colori(t) {
  const chiaro = t.modo === "chiaro", f = t.sfondo === "colore" ? fondo(t.tinta, t.modo) : chiaro ? "#f4f4f2" : "#171b24", peggiore = chiaro ? mescola(f, "#000000", .06) : mescola(f, "#ffffff", .08), acc = leggibile(t.colore, peggiore), acc2 = leggibile(t.colore2, peggiore);
  return { acc, acc2, acc3: leggibile(mescola(t.colore2, chiaro ? "#000000" : "#ffffff", .35), peggiore), suAcc: contrasto("#10131a", acc) >= contrasto("#ffffff", acc) ? "#10131a" : "#ffffff", bg0: f, bg1: mescola(f, chiaro ? "#ffffff" : "#ffffff", chiaro ? .5 : .07) };
}

// ---------------------------------------------------------------- frasi: «metti il tema Mare», «crea un tema»
export function richiestaTema(testo, temi = []) {
  const t = String(testo).trim().replace(/[’]/g, "'"); let m; if (!t || t.length > 80 || t.startsWith("/")) return null; const FIN = "[ ?!.]*$";
  if (re(CHIAMA + "(?:(?:crea(?:mi)?|creiamo|fammi|facciamo|voglio|nuovo|personalizza)\\s+(?:un\\s+|il\\s+|il\\s+mio\\s+)?(?:nuovo\\s+)?tema(?:\\s+(?:tutto\\s+mio|mio|nuovo|personalizzato|tuo|di\\s+toby))*|(?:i\\s+)?miei\\s+temi|apri\\s+i\\s+(?:miei\\s+)?temi)" + FIN).test(t)) return { tipo: "tema_crea" };
  m = re(CHIAMA + "(?:(?:metti(?:mi)?|usa|attiva|cambia|passa|torna|imposta)\\s+)?(?:(?:il|al|in|nel|col|con\\s+il)\\s+)?tema\\s+(?:in\\s+|di\\s+toby\\s+)?[«\"']?(.{2,24}?)[»\"']?" + FIN).exec(t) || re(CHIAMA + "(?:metti|attiva|passa\\s+(?:al)?l?a?)\\s*(?:la\\s+)?modalità\\s+(scura|chiara)" + FIN).exec(t); if (!m) return null;
  const n = m[1].toLowerCase(), mio = temi.find((x) => x.nome.toLowerCase() === n); if (mio) return { tipo: "tema", id: mio.id, nome: mio.nome }; if (Object.hasOwn(BASI, n)) return { tipo: "tema", base: n, nome: BASI[n] }; if (/^(?:scur|chiar)[oa]$/.test(n)) return { tipo: "tema", modo: n.startsWith("s") ? "scuro" : "chiaro", nome: n };
  return null;
}
