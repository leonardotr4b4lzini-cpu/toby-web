// =============================================================================
//  IL GIRO DI TOBY: da una richiesta a una risposta controllata
// =============================================================================
//  1. Strumenti diretti: conti, date, file e ricordi semplici (subito, senza modello).
//  2. Altrimenti il modello, con gli strumenti solo se servono (max 6 giri, 12 chiamate).
//  3. Controlli: anti-bugia e pappagallo; se la risposta non va riprova una volta,
//     se resta non vera la segna come "non verificata".
// =============================================================================
import { cercaWeb, google } from "./web.js";
import * as C from "./cervello.js";
import * as S from "./scuola.js";
import * as G from "./giornata.js";
import { definizioniPer, esegui } from "./strumenti.js";
import { CONTESTO, MAX_RISPOSTA } from "./motore.js";

const GIRI = 6, CHIAMATE = 12;
const scegli = (v) => v[Math.floor(Math.random() * v.length)];
const SENZA_ORARIO = "Non so ancora il tuo orario. Scrivimi un giorno alla volta, per esempio «lunedì ho mate, 2 ore di storia e arte», oppure compilalo in Studio, scheda Orario.";
const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// amb = { motore, attivita(testo, classe), passo(nome), chiedi(msg), pezzo(testo|null), segnale, note, nome, memoria, inizio, fatti, nomiFile }
// Restituisce { testo, verificata, diretto, inizio, riusciti, tempi }
export async function giro(domanda, amb) {
  const d = G.riconosci(domanda, new Date(), amb.nomiFile, amb.scuola);
  if (d && !["componi", "con_file"].includes(d.tipo)) return { testo: await diretto(d, amb), verificata: true, diretto: true, apri: amb.apri || null, inizio: amb.inizio, riusciti: amb.riusciti || [] };
  return conModello(domanda, d, amb);
}

async function usa(nome, a, amb) {
  amb.attivita(`[Toby usa lo strumento: ${nome}]`, "tool");
  let chiesto = false;
  const r = await esegui(nome, a, async (m) => { chiesto = true; return amb.chiedi(m); });
  if (r.ok) (amb.riusciti || (amb.riusciti = [])).push(nome);
  else amb.attivita(r.declined ? "rifiutato" : "[Errore] " + r.error, "bad");
  if (chiesto) amb.conferma = true;
  return r;
}

async function diretto(d, amb) {
  const no = (r) => (r.declined ? "Va bene, non tocco niente." : "Non ci sono riuscito: " + r.error + ".");
  switch (d.tipo) {
    case "senza_internet": return `Da solo ${d.cosa} non posso saperlo: cerco solo su Wikipedia, e preferisco dirtelo che inventare.\n[Guarda su Google](${google(d.cosa.replace(/^(?:il|le) /, "") + " oggi")})`;
    // --- ricerca sul web, temi e foto
    case "google": return `Google non si lascia leggere da un'app come me, ma la ricerca è pronta:\n[Cerca «${d.cerca.replace(/[[\]*]/g, "")}» su Google](${google(d.cerca)})`;
    case "web": {
      const altro = `[Cerca su Google](${google(d.cerca)})`; amb.attivita("[Toby usa lo strumento: cerca su Wikipedia]", "tool"); let v;
      try { v = await (amb.cerca || cercaWeb)(d.cerca, { segnale: amb.segnale }); } catch (e) { amb.attivita("[Errore] " + e.message, "bad"); return `Non ho cercato: ${e.message}.\n${altro}`; }
      if (!v.length) return `Su Wikipedia non trovo niente per «${d.cerca}».\n${altro}`;
      const voce = (x) => `[${x.titolo.replace(/[[\]*]/g, "")}](${x.url})`; return `**${v[0].titolo}**\n${v[0].testo}\n\nFonte: Wikipedia, ${voce(v[0])}.` + (v.length > 1 ? `\nAltre voci: ${v.slice(1).map(voce).join(", ")}.` : "") + "\n" + altro;
    }
    case "voce": if (d.manca) return `Non trovo il file «${d.manca}».`; if (d.file) { amb.apri = { voce: { file: d.file } }; return `Ti leggo **${d.file}**.`; }
      { const M = amb.scuola.mazzi || []; if (!M.length) return "Per il ripasso ad alta voce mi servono le tue carte. Scrivile nella sezione Studio, oppure fotografa una pagina e premi «Fai le carte»."; if (d.mazzo && !M.includes(d.mazzo)) return `Non ho carte di «${d.mazzo}». Ho: ${M.join(", ")}.`; } amb.apri = { voce: { mazzo: d.mazzo } }; return "Apro il ripasso ad alta voce: premi «Comincia» quando sei pronto.";
    case "mappa": case "mappe": case "mappa_apri": case "mappa_piu": case "mappa_togli": { const r = await amb.mappe(d); if (r.apri) amb.apri = { mappa: r.apri, titolo: r.titolo }; return r.detto; }
    case "avventura": amb.apri = { avventura: true }; return "Si parte: **La notte senza luci**.";
    case "programma": amb.apri = { programma: d.testo || " " }; return d.testo ? `Bello! Lo passo a ${amb.scuola.amico || "Bit"}, che lo disegna.` : `Apro il foglio: tu scrivi le istruzioni e ${amb.scuola.amico || "Bit"} disegna.`;
    case "amici": amb.apri = { amici: { fa: d.fa, p: d.p } }; return `Chiamo ${amb.scuola.amico || "Bit"}: vieni nella nostra chat!`;
    case "gesto": amb.apri = { gesto: d.gesto }; return amb.gesto(d.gesto);
    case "abiti_apri": amb.apri = { abiti: true }; return "Apro il guardaroba: vestimi tu!";
    case "abito": case "abiti_togli": return amb.abiti(d);
    case "tema": return amb.tema(d);
    case "tema_crea": amb.apri = { temi: true }; return "Volentieri! Scegli colori e sfondo: la pagina cambia mentre provi.";
    case "foto": amb.apri = { foto: true }; return "Va bene: fammi vedere la pagina.";
    case "sveglia": return "Dal telefono non posso impostare sveglie o promemoria con avviso: usa l'app Orologio. Un timer sì, ma devi tenermi aperto: «timer di 25 minuti». Le scadenze invece le tengo io: scrivi «verifica di storia giovedì» e le vedi ogni volta che mi apri.";
    // --- timer e giochi
    case "foco_via": case "foco_basta": case "foco_ferma": case "foco_riprendi": case "foco_manca": case "foco_quanto": case "foco_apri": { const f = await amb.foco(d); if (d.tipo === "foco_apri" || (d.tipo === "foco_via" && /^(?:Via|Buona)/.test(f))) amb.apri = { foco: true }; return f; }
    case "gioco": if (d.gioco === "lampo") {
      const M = amb.scuola.mazzi || []; if (!M.length) return "Per la sfida lampo mi servono le tue carte. Scrivile nella sezione Studio, oppure fotografa una pagina e premi «Fai le carte»."; if (d.mazzo && !M.includes(d.mazzo)) return `Non ho carte di «${d.mazzo}». Ho: ${M.join(", ")}.`; }
      amb.apri = { gioco: d.gioco, mazzo: d.mazzo }; return d.gioco ? "Apro il gioco. In bocca al lupo!" : "Volentieri! Scegli tu: impiccato, indovina il numero, calcolo veloce o sfida lampo con le tue carte.";
    case "record": return amb.record();
    // --- orario e zaino
    case "orario": { const r = await usa("save_timetable", { day: d.giorno, lessons: d.ore }, amb), g = C.GIORNI[d.giorno]; return !r.ok ? no(r) : d.ore.length ? `Orario di **${g}** salvato: ${G.scriviOre(d.ore)}.\nQuando vuoi chiedimi «cosa metto nello zaino?».` : `Va bene: ${g} niente lezioni.`; }
    case "settimana": {
      const o = (await usa("list_timetable", {}, amb)).timetable, v = [1, 2, 3, 4, 5, 6].filter((g) => (o[g] || []).length);
      return v.length ? "Il tuo orario:\n" + v.map((g) => `- **${maiuscola(C.GIORNI[g])}**: ${G.scriviOre(o[g])}`).join("\n") : SENZA_ORARIO;
    }
    case "giornata": {
      const r = await usa("list_timetable", {}, amb), ore = r.timetable[d.giorno.getDay()] || [], k = S.giornoChiave(d.giorno), imp = (await usa("list_deadlines", {}, amb)).deadlines.filter((s) => s.data === k), f = G.festa(d.giorno), vuoto = !Object.values(r.timetable).some((x) => x.length), q = S.quando(d.giorno, new Date()), titolo = maiuscola(G.nomeGiorno(d.giorno)) + (/^tra/.test(q) ? "" : ` (${q})`);
      const scuola = f && f.certa ? `è ${f.nome}, quindi niente scuola.` : ore.length ? (f ? `di solito sono ${f.nome}. L'orario normale sarebbe: ${G.scriviOre(ore)}.` : `${ore.length === 1 ? "1 ora" : ore.length + " ore"}. ${maiuscola(G.scriviOre(ore))}.`) : vuoto ? "non so ancora il tuo orario. Scrivimi «lunedì ho mate, storia e arte»." : "nessuna lezione.";
      return `**${titolo}**: ${scuola}` + (imp.length ? "\nHai anche:\n" + imp.map((s) => `- ${s.testo}`).join("\n") : vuoto ? "" : "\nNessuna scadenza per quel giorno.");
    }
    case "zaino": {
      const r = await usa("list_timetable", {}, amb), g = d.giorno || G.prossimaScuola(r.timetable, new Date()); if (!g) return SENZA_ORARIO;
      const f = G.festa(g); if (f && f.certa) return `${maiuscola(G.nomeGiorno(g))} è ${f.nome}: niente scuola, niente zaino.`;
      const v = G.zaino(r.timetable, r.material, g); if (!v.length) return `Per ${G.nomeGiorno(g)} non ho lezioni, quindi niente zaino.`;
      const k = S.giornoChiave(g), imp = (await usa("list_deadlines", {}, amb)).deadlines.filter((s) => s.data === k); return `Zaino per **${G.nomeGiorno(g)}**:\n` + v.map((x) => `- ${maiuscola(x.materia)}${x.serve ? ": " + x.serve : ""}`).join("\n") + (imp.length ? "\n\nQuel giorno hai: " + imp.map((s) => s.testo).join(", ") + "." : "") + "\n\nLe spunte sono in Studio, scheda Orario.";
    }
    case "materiale": { const r = await usa("save_material", { subject: d.materia, text: d.serve }, amb); return r.ok ? `Va bene: quando hai ${d.materia} nello zaino ti metto anche «${r.text}».` : no(r); }
    // --- liste
    case "lista_piu": { const r = await usa("save_list_item", { list: d.lista, items: d.voci }, amb); return !r.ok ? no(r) : r.added.length ? `Aggiunto a **${d.lista}**: ${r.added.join(", ")}. ${r.open === 1 ? "C'è 1 voce" : `Ci sono ${r.open} voci`} nella lista.` : `C'era già, in **${d.lista}**: ${d.voci.join(", ")}.`; }
    case "lista": { const v = G.vociDi((await usa("list_items", {}, amb)).items, d.lista), a = v.filter((x) => !x.fatta); return a.length ? `**${maiuscola(d.lista)}**:\n` + a.map((x) => `- ${x.testo}`).join("\n") + (v.length > a.length ? `\n\nGià spuntate: ${v.length - a.length}.` : "") : v.length ? `In **${d.lista}** hai già spuntato tutto.` : `La lista **${d.lista}** è vuota. Scrivimi «aggiungi ${d.lista === "spesa" ? "latte alla spesa" : d.lista === "cose da fare" ? "riordinare la camera alle cose da fare" : `qualcosa alla lista ${d.lista}`}».`; }
    case "liste": { const v = (await usa("list_items", {}, amb)).items; return "Le tue liste:\n" + G.nomiListe(v).map((l) => { const a = G.vociDi(v, l).filter((x) => !x.fatta); return `- **${maiuscola(l)}**: ${a.length ? a.slice(0, 6).map((x) => x.testo).join(", ") + (a.length > 6 ? ` e altre ${a.length - 6}` : "") : "vuota"}`; }).join("\n"); }
    case "lista_fatta": { if (!d.id) return `Non trovo «${d.testo}» nelle liste, quindi non ho spuntato niente.`; const r = await usa("check_list_item", { id: d.id }, amb); return r.ok ? `Spuntato: ${r.item}. ${r.open ? (r.open === 1 ? "Resta 1 voce" : `Restano ${r.open} voci`) + ` in ${r.list}.` : `Hai finito la lista ${r.list}!`}` : no(r); }
    case "lista_meno": case "lista_pulisci": { const r = await usa("delete_list_item", { list: d.lista, text: d.cerca, done: d.tipo === "lista_pulisci" }, amb); return r.ok ? `Tolto da ${d.lista}: ${r.removed.join(", ")}.` : r.vuoto ? (d.cerca ? `Non trovo «${d.cerca}» in ${d.lista}, quindi non ho tolto niente.` : `In ${d.lista} non c'è niente di spuntato.`) : no(r); }
    case "livello": return amb.livello();
    // --- scadenze
    case "scadenza": {
      if (d.passata) return `Il ${C.dataLunga(d.giorno)} è già passato, quindi non l'ho segnata. Mi ridici la data?`;
      const r = await usa("save_deadline", { text: d.testo, date: S.giornoChiave(d.giorno) }, amb); if (!r.ok) return no(r); const q = S.quando(d.giorno, new Date());
      return r.gia ? `Ce l'avevo già: **${r.text}**, ${C.dataLunga(d.giorno)} (${q}).` : `Segnata: **${r.text}**, ${C.dataLunga(d.giorno)} (${q}).\nLa trovi in alto ogni volta che mi apri. Avvisi non posso mandarteli.`;
    }
    case "scadenza_quando": return `Per quando? Scrivimi tutto insieme, per esempio «${d.testo.charAt(0).toLowerCase() + d.testo.slice(1)} giovedì».`;
    case "scadenze": {
      const oggi = new Date(), r = await usa("list_deadlines", {}, amb), tutte = S.prossime(r.deadlines, oggi), v = d.cerca ? S.trovaVoci(tutte, d.cerca) : tutte;
      if (!v.length) return d.cerca ? `Non ho segnato niente per «${d.cerca}».` + (tutte.length ? " Scrivi «scadenze» per vedere quelle che ho." : "") : "Non hai scadenze segnate. Scrivimi per esempio «verifica di storia giovedì».";
      if (d.cerca && v.length === 1) return `**${v[0].testo}**: ${C.dataLunga(S.daChiave(v[0].data))} (${S.quando(S.daChiave(v[0].data), oggi)}).`;
      return "Le tue scadenze:\n" + v.slice(0, 20).map((s, i) => `${d.cerca ? "-" : i + 1 + "."} **${s.testo}**: ${C.dataLunga(S.daChiave(s.data), false)} (${S.quando(S.daChiave(s.data), oggi)})`).join("\n") + (v.length > 20 ? `\n\nE altre ${v.length - 20} nella sezione Studio.` : "");
    }
    case "scadenza_via": {
      const tutte = S.prossime((await usa("list_deadlines", {}, amb)).deadlines, new Date()), v = d.numero ? [tutte[d.numero - 1]].filter(Boolean) : S.trovaVoci(tutte, d.cerca);
      if (!v.length) return d.numero ? `Non c'è una scadenza numero ${d.numero}. Scrivi «scadenze» per vederle.` : `Non trovo una scadenza per «${d.cerca}», quindi non ho tolto niente.`;
      if (v.length > 1) return "Ne ho più di una. Quale tolgo? Scrivi «togli la scadenza» e il numero:\n" + v.slice(0, 10).map((s) => `- numero ${tutte.indexOf(s) + 1}: ${s.testo}, ${C.dataLunga(S.daChiave(s.data), false)}`).join("\n");
      const r = await usa("delete_deadline", { id: v[0].id }, amb); return r.ok ? `Tolta: «${r.removed}».` : no(r);
    }
    // --- voti: i conti li fa scuola.js
    case "voto": {
      const r = await usa("save_grade", { subject: d.materia, grade: d.voto, date: S.giornoChiave(d.giorno) }, amb); if (!r.ok) return no(r);
      const v = (await usa("list_grades", {}, amb)).grades.filter((x) => x.materia === d.materia).map((x) => x.voto), m = S.media(v), ob = amb.obiettivi[d.materia] || S.obiettivoNaturale(m);
      return `Segnato: **${S.scriviVoto(d.voto)}** in ${d.materia}. ${v.length === 1 ? "È il primo voto che mi dai per questa materia." : `La media è **${S.scriviVoto(m)}** (${v.length} voti).`}${m < 10 ? "\n" + S.fraseServe(v, ob) : ""}`;
    }
    case "media": {
      const g = S.perMateria((await usa("list_grades", {}, amb)).grades);
      if (d.materia) { const x = g.find((y) => y.materia === d.materia); if (!x) return `Non ho ancora voti di ${d.materia}. Scrivimi per esempio «7 in ${d.materia}».`; const v = x.voti.map((y) => y.voto), ob = amb.obiettivi[d.materia] || S.obiettivoNaturale(x.media); return `**${S.maiuscola(d.materia)}**: media **${S.scriviVoto(x.media)}** (${v.length === 1 ? "1 voto" : v.length + " voti"}: ${v.map(S.scriviVoto).join(" · ")}).${x.media < 10 ? "\n" + S.fraseServe(v, ob) : ""}`; }
      if (!g.length) return "Non ho ancora nessun voto. Scrivimi per esempio «7 in mate».";
      return "Le tue medie:\n" + g.map((x) => `- ${S.maiuscola(x.materia)}: **${S.scriviVoto(x.media)}** (${x.voti.length === 1 ? "1 voto" : x.voti.length + " voti"})`).join("\n") + (g.length > 1 ? `\n\nMedia tra le materie: **${S.scriviVoto(S.media(g.map((x) => x.media)))}**` : "");
    }
    case "serve": {
      const g = S.perMateria((await usa("list_grades", {}, amb)).grades), mat = d.materia || (g.length === 1 ? g[0].materia : null); if (!mat) return "In quale materia? Per esempio: «che voto mi serve per avere 8 in mate?».";
      const v = ((g.find((x) => x.materia === mat) || {}).voti || []).map((x) => x.voto); if (!v.length) return `Non ho ancora voti di ${mat}, quindi non posso fare il conto. Scrivimi per esempio «7 in ${mat}».`;
      const m = S.media(v); return `In ${mat} hai **${S.scriviVoto(m)}** (${v.length === 1 ? "1 voto" : v.length + " voti"}). ${S.fraseServe(v, d.obiettivo || amb.obiettivi[mat] || S.obiettivoNaturale(m))}\nIl conto vale se tutti i voti pesano uguale.`;
    }
    case "voto_via": {
      const v = (await usa("list_grades", {}, amb)).grades.filter((x) => x.materia === d.materia && (d.voto === null || x.voto === d.voto)), x = v[v.length - 1]; if (!x) return `Non trovo ${d.voto === null ? "voti" : `un ${S.scriviVoto(d.voto)}`} di ${d.materia}, quindi non ho tolto niente.`;
      const r = await usa("delete_grade", { id: x.id }, amb); return r.ok ? `Tolto il ${S.scriviVoto(r.grade)} di ${r.subject}.` : no(r);
    }
    // --- interrogazioni
    case "carta": { const r = await usa("save_card", { deck: d.mazzo, question: d.domanda, answer: d.risposta }, amb); return r.ok ? `Carta salvata in **${r.deck}**. Quando vuoi ripassare scrivi «interrogami${r.deck === "generale" ? "" : " in " + r.deck}».` : no(r); }
    case "interroga": if (amb.scuola.mazzi.length && (!d.mazzo || amb.scuola.mazzi.includes(d.mazzo))) amb.apri = { interroga: d.mazzo };
      return amb.scuola.mazzi.length ? (d.mazzo && !amb.scuola.mazzi.includes(d.mazzo) ? `Non ho carte di «${d.mazzo}». Ho: ${amb.scuola.mazzi.join(", ")}.` : `Va bene, ti interrogo${d.mazzo ? " in " + d.mazzo : ""}. Apro la sezione Studio.`) : "Non ho ancora domande da farti. Scrivile nella sezione Studio, oppure scrivimi «domanda di storia: … risposta: …».";
    case "ora": { const r = await usa("get_datetime", {}, amb); return `Sono le **${r.time}**.`; }
    case "data": {
      const n = C.giorniTra(new Date(), d.giorno); if (n === 0) await usa("get_datetime", {}, amb);
      const quando = { "-1": "Ieri era", 0: "Oggi è", 1: "Domani è", 2: "Dopodomani è" }[n];
      return quando ? `${quando} **${C.dataLunga(d.giorno)}**.` : `Il ${d.giorno.getDate()} ${C.MESI[d.giorno.getMonth()]} ${d.giorno.getFullYear()} ${n < 0 ? "era" : "è"} un${d.giorno.getDay() === 0 ? "a" : ""} **${C.GIORNI[d.giorno.getDay()]}**.`;
    }
    case "giorni": {
      const n = d.quanti, q = C.dataLunga(d.giorno);
      return n === 0 ? `È oggi! (${q})` : n < 0 ? `È passato: **${-n} ${n === -1 ? "giorno" : "giorni"}** fa (${q}).` : `${n === 1 ? "Manca" : "Mancano"} **${n} ${n === 1 ? "giorno" : "giorni"}** (${q}).`;
    }
    case "conto": {
      if (d.errore) return maiuscola(d.errore) + ".";
      const r = await usa("calculate", { expression: d.espressione }, amb);
      return r.ok ? `${d.espressione.trim()} = **${r.result}**` : no(r);
    }
    case "note": {
      const r = await usa("list_notes", {}, amb);
      return r.notes.length ? "Ecco cosa mi ricordo:\n" + r.notes.map((n, i) => `${i + 1}. ${n}`).join("\n") + "\n\nPer togliere un ricordo scrivi «dimentica il ricordo 1»." : "Non ho ancora ricordi. Scrivimi «ricordati che…» e me lo segno.";
    }
    case "nota": { const r = await usa("save_note", { text: d.testo }, amb); return r.ok ? scegli(["Segnato", "Me lo ricordo", "Fatto, l'ho messo tra i ricordi"]) + `: «${r.saved}».` : no(r); }
    case "nota_via": { const r = await usa("delete_note", { number: d.numero }, amb); return r.ok ? `Dimenticato: «${r.removed}».` : no(r); }
    case "elenco": {
      const r = await usa("list_files", {}, amb);
      return !r.ok ? no(r) : r.files.length ? `I tuoi file (${r.files.length}):\n` + r.files.map((f) => `- ${f.path} (${peso(f.bytes)})`).join("\n") : "Non c'è ancora nessun file. Prova: «crea il file spesa.txt con dentro: latte, pane».";
    }
    case "leggi": {
      if (!d.esiste) return `Non trovo il file «${d.file}».` + (amb.nomiFile.length ? " Ci sono: " + amb.nomiFile.slice(0, 8).join(", ") + "." : " Non c'è ancora nessun file.");
      const r = await usa("read_file", { path: d.file }, amb); return r.ok ? `**${d.file}**\n\`\`\`\n${r.content || "(vuoto)"}\n\`\`\`` : no(r);
    }
    case "elimina": {
      if (!d.esiste) return `Non trovo il file «${d.file}», quindi non ho eliminato niente.`;
      const r = await usa("delete_file", { path: d.file }, amb); return r.ok ? (r.archived_to ? `Ho spostato «${d.file}» nell'Archivio.` : `Ho tolto per sempre «${d.file}».`) : no(r);
    }
    case "scrivi": { const r = await usa("write_file", { path: d.file, content: d.testo }, amb); return r.ok ? `Ho creato il file **${r.path}** (${peso(r.bytes)}).` : no(r); }
    case "aggiungi": { const r = await usa("append_file", { path: d.file, content: d.testo }, amb); return r.ok ? `Ho aggiunto il testo in fondo a **${r.path}**.` : no(r); }
  }
  return "";
}
export const peso = (b) => (b < 1000 ? b + " byte" : b < 1e6 ? (b / 1000).toFixed(1).replace(".", ",") + " kB" : (b / 1e6).toFixed(1).replace(".", ",") + " MB");

async function conModello(domanda, d, amb) {
  if (!amb.motore.attivo) { const e = new Error("nessun modello"); e.serveModello = true; throw e; }
  const richiesti = C.strumentiRichiesti(domanda), componi = d && d.tipo === "componi";
  const strumenti = componi || (d && d.tipo === "con_file" && !/aggiung|modific|corregg|riscriv|salv|cambi|sostitu|elimin|cancell/i.test(domanda)) ? [] : definizioniPer(richiesti);
  const sistema = C.istruzioni({ nome: amb.nome, note: amb.note, scadenze: amb.prossime, strumenti: strumenti.length > 0 });
  const riusciti = (amb.riusciti || (amb.riusciti = []));
  let testoDomanda = domanda;
  if (d && d.tipo === "con_file") {   // il file nominato lo leggo io: il modello lo trova gia' nella richiesta
    const r = await usa("read_file", { path: d.file }, amb);
    if (r.ok) testoDomanda = `Contenuto del file ${d.file}:\n\`\`\`\n${r.content}\n\`\`\`\n\n${domanda}`;
  }
  if (componi) testoDomanda = `Scrivi ${d.richiesta.replace(/^(?:con|che contiene|che contenga|contenente)\s+(?:dentro\s+)?/i, "").replace(/[.\s]+$/, "")}.\nRispondi solo con il testo richiesto, senza commenti prima o dopo.`;

  const spazio = CONTESTO - MAX_RISPOSTA - C.stimaToken(sistema) - C.stimaToken(testoDomanda) - strumenti.length * 70;
  // Con gli strumenti il modello deve comunque rileggere da capo: gli do meno conversazione e non sposto il punto di partenza delle altre domande.
  const storia = C.spazioStoria(amb.velocita), da = C.taglia(amb.memoria, amb.inizio, Math.max(300, Math.min(spazio, strumenti.length ? storia * .6 : storia))), inizio = strumenti.length ? amb.inizio : da;
  const base = [{ role: "system", content: sistema }, ...amb.memoria.slice(da).map((m) => ({ role: m.role, content: m.content })), { role: "user", content: testoDomanda }];
  const precedenti = C.risposteRecenti(amb.memoria, domanda);
  const creativo = !strumenti.length && !(d && d.tipo === "con_file");
  let tempi = null, ultimo = "", motivo = "";

  for (let prova = 0; prova < 2; prova++) {
    const messaggi = [...base], gia = new Map(); let chiamate = 0;
    if (prova && motivo && !/copia|ripete|vuota|lingua/.test(motivo)) messaggi[messaggi.length - 1] = { role: "user", content: testoDomanda + "\n\n(Attenzione: non dire di aver fatto azioni che non hai fatto con uno strumento.)" };
    for (let g = 0; g <= GIRI; g++) {
      amb.pezzo("");
      let fermatoPerGiri = false;
      const r = await amb.motore.rispondi({
        messaggi, strumenti: g < GIRI ? strumenti : [], creativo, segnale: amb.segnale,
        pezzo: (t) => { const c = C.incantato(t); if (c !== null) { fermatoPerGiri = true; ultimo = c; return false; } amb.pezzo(C.ripulisci(t)); return true; },
      });
      tempi = r.tempi || tempi;
      const testo = C.ripulisci(fermatoPerGiri ? ultimo : r.testo);
      if (r.fine === "fermato") return { testo: testo ? testo + " …" : "", fermato: true, verificata: true, inizio, sistema, strumenti: strumenti.length > 0, riusciti, tempi };
      if (!r.chiamate.length || chiamate >= CHIAMATE) { ultimo = testo; break; }
      messaggi.push({ role: "assistant", content: testo || "", tool_calls: r.chiamate.map((c) => ({ id: c.id, type: "function", function: { name: c.nome, arguments: c.argomenti || "{}" } })) });
      for (const c of r.chiamate) {
        let esito; const chiave = c.nome + c.argomenti;
        if (gia.has(chiave)) esito = { ok: false, error: "chiamata già fatta: non ripeterla, rispondi con quello che sai", prima: gia.get(chiave) };
        else if (++chiamate > CHIAMATE) esito = { ok: false, error: "troppe chiamate: rispondi adesso" };
        else {
          let a; try { a = JSON.parse(c.argomenti || "{}"); } catch { a = null; }
          esito = a ? await usa(c.nome, a, amb) : { ok: false, error: "parametri scritti male" };
          gia.set(chiave, esito);
        }
        messaggi.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(esito) });
      }
      ultimo = "";
    }
    if (componi) {
      const contenuto = senzaRecinto(ultimo);
      if (!contenuto) { motivo = "risposta vuota"; continue; }
      const r = await usa("write_file", { path: d.file, content: contenuto }, amb);
      return { testo: r.ok ? `Ho creato il file **${r.path}**:\n\n${/\.(txt|md)$/i.test(r.path) ? contenuto : "```\n" + contenuto + "\n```"}` : r.declined ? "Va bene, non tocco niente." : "Non ci sono riuscito: " + r.error + ".", verificata: true, inizio, sistema, strumenti: strumenti.length > 0, riusciti, tempi };
    }
    // strumenti riusciti in questo turno o in quelli appena passati: "sì, l'ho creato" e' vero anche dopo
    motivo = C.pappagallo(ultimo, { sistema, precedenti, domanda }) || C.bugia(ultimo, [...riusciti, ...(amb.fatti || [])], !!amb.conferma);
    if (!motivo) return { testo: ultimo, verificata: true, inizio, sistema, strumenti: strumenti.length > 0, riusciti, tempi };
    amb.attivita("[Controllo] " + motivo + (prova ? "" : ": riprovo"), "bad");
  }
  if (/copia|ripete|vuota|lingua/.test(motivo) || !ultimo) return { testo: "Non mi è venuta una risposta buona. Prova a dirmelo con altre parole, oppure scegli un modello più grande nella scheda Modelli.", verificata: true, fallita: true, inizio, sistema, strumenti: strumenti.length > 0, riusciti, tempi };
  return { testo: ultimo, verificata: false, inizio, sistema, strumenti: strumenti.length > 0, riusciti, tempi };
}
function senzaRecinto(t) { const m = /^\s*```[^\n]*\n([\s\S]*?)\n?```\s*$/.exec(t); return (m ? m[1] : t).trim(); }
