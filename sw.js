// =============================================================================
//  SERVICE WORKER DI TOBY
// =============================================================================
//  1. Tiene una copia della pagina nel telefono: Toby si apre senza internet.
//  2. Aggiunge due intestazioni (COOP e COEP) che GitHub Pages non manda: con
//     quelle il motore puo' usare piu' processori insieme.
//  I modelli NON passano di qui: li conserva il motore nella sua memoria.
//  Quando cambi un file di Toby cambia VERSIONE (lo fa prove/versione.mjs).
// =============================================================================
const VERSIONE = "toby-96b450146b";
const GUSCIO = /*elenco*/["./","manifest.webmanifest","css/toby.css","fonts/bricolage-grotesque-400-normal.woff2","fonts/bricolage-grotesque-700-normal.woff2","fonts/crimson-pro-400-italic.woff2","fonts/crimson-pro-400-normal.woff2","fonts/crimson-pro-600-normal.woff2","fonts/geist-mono-400-normal.woff2","fonts/geist-mono-600-normal.woff2","fonts/instrument-sans-400-normal.woff2","fonts/instrument-sans-600-normal.woff2","fonts/instrument-serif-400-italic.woff2","fonts/instrument-serif-400-normal.woff2","fonts/tektur-500-normal.woff2","fonts/tektur-700-normal.woff2","icone/apple-touch-icon.png","icone/icona-192.png","icone/icona-512.png","js/abiti.js","js/amici.js","js/amiciui.js","js/app.js","js/ascolta.js","js/avventura.js","js/avventuraui.js","js/cervello.js","js/concentrazione.js","js/crescita.js","js/dati.js","js/faccine.js","js/foto.js","js/giochi.js","js/giornata.js","js/giro.js","js/guardaroba.js","js/immagini.js","js/laboratorio.js","js/lampo.js","js/livelli.js","js/luoghi.js","js/mappe.js","js/mappeui.js","js/motore.js","js/nucleo3d.js","js/pannelli.js","js/partite.js","js/programmi.js","js/sartoria.js","js/scena.js","js/schermo.js","js/scuola.js","js/strumenti.js","js/studio.js","js/tartaruga.js","js/temi.js","js/temiui.js","js/testofoto.js","js/timer.js","js/vivo.js","js/voce.js","js/web.js","motore/wllama.js"]/*fine*/;
self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(GUSCIO.map((u) => new Request(u, { cache: "reload" }))))));
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("toby-") && k !== VERSIONE && k !== "toby-motore-4.1.0" && k !== "toby-lettura-7.0.0") await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("message", (e) => { if (e.data === "aggiorna") self.skipWaiting(); });
function isola(r) {
  if (!r || r.status === 0 || r.type === "opaque") return r;
  const h = new Headers(r.headers); h.set("Cross-Origin-Opener-Policy", "same-origin"); h.set("Cross-Origin-Embedder-Policy", "require-corp"); h.set("Cross-Origin-Resource-Policy", "same-origin");
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const wasm = u.pathname.endsWith(".wasm"), foto = u.pathname.includes("/lettura/"), c = await caches.open(wasm ? "toby-motore-4.1.0" : foto ? "toby-lettura-7.0.0" : VERSIONE);   // lettura/ = lettore di foto, si conserva al primo uso
    const c1 = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === "navigate" ? await c.match("./") : null); if (c1) return isola(c1);
    const r = await fetch(e.request); if ((wasm || foto) && r.ok && r.status === 200) { const copia = r.clone(); e.waitUntil(c.put(e.request, copia).catch(() => {})); } return isola(r);
  })());
});
