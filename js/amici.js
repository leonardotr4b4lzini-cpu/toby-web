// =============================================================================
//  TOBY E IL SUO AMICO: cosa si dicono e cosa fanno insieme
// =============================================================================
//  Qui ci sono solo i testi e le regole (prove in prove/mappe.test.mjs); la chat
//  e' in amiciui.js. Ogni scenetta e' un elenco di passi: { chi, dice } oppure
//  { programma, v, sbagliato }, { tris }, { cursori }.
// =============================================================================
import { PROGRAMMI, numeri } from "./programmi.js";
import { opzioni } from "./lampo.js";
import { CHIAMA, re } from "./scuola.js";

export const NOME = "Bit";
const uno = (v, r) => v[Math.floor(r() * v.length)];
export const altro = (chi) => (chi === "toby" ? "bit" : "toby");
export const nomeBuono = (x) => { const n = String(x).replace(/[^\p{L}\p{N} '-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16); return n && !/^toby$/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1) : ""; };

// ---- scrivono un programma, uno dei due sbaglia e l'altro se ne accorge
export function scenaProgramma(p, r = Math.random) {
  const x = PROGRAMMI[p], a = r() < .5 ? "toby" : "bit", b = altro(a);
  return [{ chi: a, dice: x.idea }, { chi: b, dice: uno(["Ci sto! Scrivi tu, io controllo.", "Sì! Tu scrivi, io guardo che non ci siano errori.", "Bella idea. Parti tu."], r) }, { chi: a, dice: x.trucco }, { chi: a, programma: p, v: numeri(p, true), sbagliato: Object.keys(x.sbaglio)[0] }, { chi: b, dice: x.vede, umore: "ride" }, { chi: a, dice: uno(["Ops. Fammi guardare i numeri…", "Aspetta, aspetta. Trovo l'errore.", "Ah. Non era previsto."], r) }, { chi: a, dice: x.perche }, { chi: a, programma: p, v: numeri(p), cursori: true }, { chi: b, dice: x.bello, umore: "festa" }, { chi: a, dice: "Adesso prova tu: sposta i cursori qui sopra." }];
}

// ---- tris
const TRE = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export function vince(g) { for (const [a, b, c] of TRE) if (g[a] && g[a] === g[b] && g[a] === g[c]) return { chi: g[a], tris: [a, b, c] }; return g.every(Boolean) ? { chi: "", tris: [] } : null; }
// bravura da 0 a 1: ogni tanto si distraggono, se no finirebbe sempre pari.
export function mossa(g, io, bravura = .75, r = Math.random) {
  const lui = io === "x" ? "o" : "x", libere = g.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0), chiude = (k) => libere.find((i) => { const h = [...g]; h[i] = k; const w = vince(h); return w && w.chi === k; });
  const mia = chiude(io); if (mia !== undefined) return mia; if (r() < bravura) { const sua = chiude(lui); if (sua !== undefined) return sua; if (!g[4]) return 4; const angoli = libere.filter((i) => [0, 2, 6, 8].includes(i)); if (angoli.length) return uno(angoli, r); } return uno(libere, r);
}

// ---- barzellette (chi, battuta) e indovinelli
export const BARZELLETTE = [
  ["Perché il computer è andato dal dottore?", "Perché aveva preso un virus!"], ["Cosa fa un robot prima di dormire?", "Si stacca… la spina!"], ["Cosa dice un protone a un elettrone triste?", "Pensa positivo!"], ["Perché il libro di matematica è triste?", "Perché è pieno di problemi."], ["Qual è il colmo per un giardiniere?", "Piantare tutto e andarsene."], ["Cosa dice uno zero a un otto?", "Bella cintura!"], ["Perché gli scheletri non litigano mai?", "Perché non hanno fegato."],
  ["Qual è il colmo per un orologiaio?", "Non avere mai tempo."], ["Cosa ordina un programmatore al bar?", "Un Java, lungo."], ["Cosa dice un muro a un altro muro?", "Ci vediamo all'angolo!"], ["Cosa fanno due telefoni innamorati?", "Si scambiano gli squilli."], ["Come si chiama un boomerang che non torna?", "Bastone."], ["Perché il pomodoro è arrossito?", "Perché ha visto l'insalata senza condimento."], ["Cosa fa un'ape in palestra?", "Fa ape-sistica!"], ["Ci sono 10 tipi di robot al mondo.", "Chi capisce il binario e chi no!"], ["Cosa fa un gallo in mezzo al mare?", "Galleggia!"],
];
export const INDOVINELLI = [
  ["Più ne togli e più diventa grande. Cos'è?", "buco|fosso|fossa", "Un buco!"], ["Ha i denti ma non morde. Cos'è?", "pettine|sega|zip|cerniera", "Il pettine!"], ["Ha le lancette ma non cuce. Cos'è?", "orologio", "L'orologio!"], ["Ha città ma non case, fiumi ma non acqua. Cos'è?", "mappa|cartina|carta geografica|atlante", "Una cartina geografica!"], ["Più asciuga e più si bagna. Cos'è?", "asciugamano|telo|strofinaccio", "L'asciugamano!"], ["Va su e giù ma non si muove mai. Cos'è?", "scala|scale|strada", "La scala!"], ["È tuo, ma lo usano più gli altri di te. Cos'è?", "nome", "Il tuo nome!"], ["Ha un collo ma non ha la testa. Cos'è?", "bottiglia|camicia|maglione|maglia", "La bottiglia!"], ["Se dici il mio nome, sparisco. Cosa sono?", "silenzio", "Il silenzio!"], ["Corre sempre ma non ha gambe. Cos'è?", "fiume|acqua|tempo|torrente", "Il fiume!"], ["Ha tante pagine ma non è un albero con le foglie. Cos'è?", "libro|quaderno|diario", "Il libro!"], ["Vola senza ali e piange senza occhi. Cos'è?", "nuvola|nube|nuvole", "La nuvola!"],
];
export const indovinato = (risposta, chiave) => re("(?:^|[^\\p{L}])(?:" + chiave + ")(?![\\p{L}])").test(String(risposta));
export function scenaBarzelletta(r = Math.random, viste = []) { const v = BARZELLETTE.map((_, i) => i).filter((i) => !viste.includes(i)), i = uno(v.length ? v : BARZELLETTE.map((_, k) => k), r), a = r() < .5 ? "toby" : "bit", b = altro(a), x = BARZELLETTE[i]; return { i, passi: [{ chi: a, dice: x[0] }, { chi: b, dice: uno([/^Perché/.test(x[0]) ? "Boh… perché?" : "Boh, dimmi!", "Non lo so, dimmi!", "Mi arrendo subito."], r) }, { chi: a, dice: x[1], umore: "festa" }, { chi: b, dice: uno(["Ahahah! Questa me la segno.", "Ahah, è terribile. Ancora!", "Mi si è surriscaldato il processore dal ridere.", "…Ho riso solo per gentilezza. Ok, no, ho riso davvero."], r), umore: "ride" }] }; }

// ---- ripasso con le carte di chi usa Toby: uno chiede, l'altro a volte sbaglia e viene corretto
export function scenaRipasso(carte, r = Math.random) {
  if (!carte.length) return [{ chi: "bit", dice: "Volevamo ripassare con le tue carte, ma non ne trovo." }, { chi: "toby", dice: "Scrivile in Studio, oppure fotografa una pagina e premi «Fai le carte»." }];
  const v = [...carte].map((c) => [r(), c]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]), passi = [{ chi: "bit", dice: "Ripassiamo con le tue carte? Rispondi anche tu, a mente." }, { chi: "toby", dice: "Pronto!" }]; let a = "bit";
  for (const c of v) { const b = altro(a), sbagli = (opzioni(c, carte, r) || []).filter((x) => x !== c.risposta), no = sbagli.length && r() < .4; passi.push({ chi: a, dice: `**${c.domanda}**`, attesa: 2600 }); if (no) passi.push({ chi: b, dice: `Mmm… ${sbagli[0]}?` }, { chi: a, dice: `No! È **${c.risposta}**.` }, { chi: b, dice: uno(["Giusto, mi confondo sempre.", "Ah, ecco. Me lo segno.", "Uffa, lo sapevo!"], r) }); else passi.push({ chi: b, dice: `Facile: **${c.risposta}**.` }, { chi: a, dice: uno(["Esatto!", "Giusto!", "Bravissimo!"], r), umore: "festa" }); a = b; }
  return [...passi, { chi: a, dice: uno(["E tu, quante ne sapevi?", "A te com'è andata? Se vuoi riprovarle, vai in Studio e premi Interrogami."], r) }];
}

// ---- due chiacchiere con le cose vere: x = { ora, scadenza: { testo, quando }, fila, livello, nome }
export function scenaSaluto(x, r = Math.random) {
  const n = x.nome ? " " + x.nome : "", p = [{ chi: "bit", dice: x.prima ? `Ciao${n}! Io sono ${x.amico}, l'amico di Toby. Lui parla tanto, io combino guai.` : uno([`Ehi${n}, eccoci qua!`, `Oh, abbiamo visite! Ciao${n}!`, `Ciao${n}! Stavamo giusto litigando su un punto e virgola.`], r) }];
  if (x.prima) p.push({ chi: "toby", dice: "Non è vero che parlo tanto. Cioè, un po'. Insieme scriviamo programmi, giochiamo e ripassiamo." }, { chi: "bit", dice: "Scegli qui sotto cosa farci fare, oppure scrivici qualcosa!" });
  else if (x.scadenza) p.push({ chi: "toby", dice: `${x.amico}, ${x.scadenza.quando} c'è «${x.scadenza.testo}».` }, { chi: "bit", dice: uno(["Allora facciamo il tifo! Vuoi ripassare con noi?", "Forza! Se vuoi ripassiamo insieme."], r) });
  else if (x.fila >= 2) p.push({ chi: "toby", dice: `Sai che siamo a ${x.fila} giorni di fila?` }, { chi: "bit", dice: "Mica male! Io al massimo resto acceso due ore di fila.", umore: "festa" });
  else if (x.ora >= 22 || x.ora < 6) p.push({ chi: "toby", dice: "È tardi… ho gli occhi a mezz'asta." }, { chi: "bit", dice: "Io di notte programmo meglio. Gli errori, almeno, vengono benissimo." });
  else p.push(...uno([[{ chi: "toby", dice: "Cosa facciamo oggi?" }, { chi: "bit", dice: "Un programma! O un tris. O un programma che gioca a tris!" }], [{ chi: "toby", dice: `${x.amico} ha chiamato una variabile «coso2».` }, { chi: "bit", dice: "Perché «coso» era già occupato!" }], [{ chi: "toby", dice: "Ho contato fino a un milione, stamattina." }, { chi: "bit", dice: "Io fino a 1. Ma in binario fa lo stesso la sua figura." }]], r));
  return p;
}
export const INTERMEZZI = [[["bit", "Toby, secondo te i cactus sono abbracciabili?"], ["toby", "Una volta sola."]], [["toby", "Ho trovato un errore nel codice."], ["bit", "Era mio?"], ["toby", "Aveva il tuo nome scritto sopra."]], [["bit", "Se spengo la luce, tu sparisci?"], ["toby", "No, ma divento molto misterioso."]], [["toby", "Secondo te quanto fa 0,1 più 0,2?"], ["bit", "0,30000000000000004."], ["toby", "Ecco perché ti voglio bene."]], [["bit", "Ho imparato una parola nuova: ricorsione."], ["toby", "Cosa vuol dire?"], ["bit", "Vedi: ricorsione."]], [["toby", "Di che colore è il tuo gatto?"], ["bit", "Non ho un gatto. Ho un file che si chiama gatto."]], [["bit", "Facciamo una gara a chi sta zitto?"], ["toby", "Ok."], ["bit", "…Ho perso."]]];
export const scenaIntermezzo = (r = Math.random) => uno(INTERMEZZI, r).map(([chi, dice]) => ({ chi, dice }));

// Quello che scrivi nella loro chat: un comando, o null se e' una chiacchiera per il modello.
export function capisci(testo, nome = NOME) {
  const t = String(testo).trim().replace(/[’]/g, "'"), c = (x) => re(x).test(t); let m; if (!t) return null;
  if ((m = re("(?:chiamati|ti\\s+chiamo|ti\\s+chiamerai|il\\s+tuo\\s+nome\\s+(?:è|sarà))\\s+(.{1,20}?)[ .!]*$").exec(t))) { const n = nomeBuono(m[1]); if (n) return { fa: "nome", nome: n }; }
  if (/\bio\b|contro di me|con me|contro \w+ gioco/i.test(t) && c("\\btris\\b")) return { fa: "tris_tu" }; if (c("\\btris\\b")) return { fa: "tris" };
  for (const [k, x] of Object.entries(PROGRAMMI)) if (t.length < 80 && c("(?:programm|disegn|fa(?:te|i|temi|cciamo)|scriv|voglio|codice).*(?<![\\p{L}])(?:" + x.dire + ")(?![\\p{L}])")) return { fa: "programma", p: k };
  if (c("^(?:(?:toby|dai|ok|su|allora|perché\\s+non)[ ,]+)*programm(?:a|ate|iamo)(?![\\p{L}])|(?:fate|fai|fatemi|scrivete|scrivi|scriviamo|facciamo|voglio|potete\\s+(?:fare|scrivere))\\s+(?:un\\s+(?:altro\\s+)?(?:programma|disegno)|(?:del\\s+)?codice)")) return { fa: "programma" };
  if (c("barzellett|fatemi\\s+ridere|fammi\\s+ridere|battuta")) return { fa: "barzelletta" }; if (c("indovinell")) return { fa: "indovinello" }; if (c("ripass(?:a|o|iamo|ate)(?![\\p{L}])|interrogatevi|le\\s+mie\\s+carte")) return { fa: "ripasso" };
  if (c("^(?:ciao|ehi|hey|salve|buongiorno|buonasera|hola)(?:\\s+(?:a\\s+tutti|ragazzi|amici|toby|" + nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "|e|,))*[ !.]*$")) return { fa: "ciao" };
  return null;
}
export const aChi = (testo, nome = NOME) => (/\btoby\b/i.test(testo) && !String(testo).toLowerCase().includes(nome.toLowerCase()) ? "toby" : "bit");

// Dalla chat principale: «chiama Bit», «programma con il tuo amico», «giocate a tris»
export function richiestaAmici(testo, nome = NOME) {
  const t = String(testo).trim().replace(/[’]/g, "'"); if (!t || t.length > 90 || t.startsWith("/")) return null; const FIN = "[ ?!.]*$", N = "(?:" + nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "|(?:il\\s+)?(?:tuo|suo)\\s+amico)", s = (x) => re(CHIAMA + x + FIN).test(t); let m;
  if (s("(?:chiama|apri|dov'è|chi\\s+è|parla\\s+con|fammi\\s+parlare\\s+con|voglio\\s+parlare\\s+con|salutami|vai\\s+da)\\s+(?:la\\s+chat\\s+(?:di|con|degli)\\s+)?(?:" + N + "|amici)") || s("(?:hai\\s+(?:un\\s+amico|degli\\s+amici|amici)|(?:apri\\s+)?la\\s+(?:vostra|tua)\\s+chat|" + N + ")")) return { tipo: "amici", fa: "" };
  if (s("gioca(?:te)?\\s+a\\s+tris(?:\\s+con\\s+" + N + ")?|(?:fate|fai)\\s+(?:una\\s+partita\\s+a\\s+)?tris(?:\\s+con\\s+" + N + ")?")) return { tipo: "amici", fa: "tris" }; if (s("(?:voglio\\s+giocare|giochiamo|gioco(?:\\s+io)?|una\\s+partita)?\\s*(?:a\\s+)?tris(?:\\s+(?:contro|con)\\s+" + N + ")?")) return { tipo: "amici", fa: "tris_tu" };
  if ((m = re(CHIAMA + "(?:programmate|(?:programma|scrivi)(?=.*\\s(?:con|insieme\\s+a)\\s+" + N + ")|scrivete)\\s*(.{0,50}?)(?:\\s*(?:con|insieme\\s+a)\\s+" + N + ")?" + FIN).exec(t))) { const p = Object.keys(PROGRAMMI).find((k) => re("(?<![\\p{L}])(?:" + PROGRAMMI[k].dire + ")(?![\\p{L}])").test(m[1] || "")); return { tipo: "amici", fa: "programma", ...(p ? { p } : {}) }; }
  if (s("(?:raccontatevi|raccontatemi)\\s+(?:una\\s+)?barzellett[ae]")) return { tipo: "amici", fa: "barzelletta" };
  return null;
}
