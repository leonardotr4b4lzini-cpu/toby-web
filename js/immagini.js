// =============================================================================
//  IMMAGINI: aprire una foto e rimpicciolirla (non esce mai dal telefono)
// =============================================================================
export async function apriFoto(f) {
  if (!f || (f.type && !f.type.startsWith("image/"))) throw new Error("non è una foto"); const u = URL.createObjectURL(f);
  try { const i = new Image(); i.src = u; await i.decode(); if (!i.naturalWidth) throw new Error("vuota"); return i; } catch { throw new Error("non riesco ad aprire questa foto"); } finally { setTimeout(() => URL.revokeObjectURL(u), 60000); }
}
// gira = quarti di giro; lato = lato lungo massimo in pixel; cresci = quanto si puo' ingrandire una foto piccola
export function suTela(i, lato, gira = 0, cresci = 1) {
  const W = i.naturalWidth || i.width, H = i.naturalHeight || i.height, k = Math.min(cresci, lato / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), t = document.createElement("canvas"), g = ((gira % 4) + 4) % 4;
  t.width = g % 2 ? h : w; t.height = g % 2 ? w : h; const c = t.getContext("2d", { willReadFrequently: true }); c.fillStyle = "#fff"; c.fillRect(0, 0, t.width, t.height); c.translate(t.width / 2, t.height / 2); c.rotate(g * Math.PI / 2); c.imageSmoothingQuality = "high"; c.drawImage(i, -w / 2, -h / 2, w, h); return t;
}
// Una foto da usare come sfondo: leggera, cosi' sta nella memoria del telefono.
export async function perSfondo(f, massimo) {
  const i = await apriFoto(f); for (const [lato, q] of [[1400, .78], [1200, .68], [1000, .55], [700, .5]]) { const d = suTela(i, lato).toDataURL("image/jpeg", q); if (d.length <= massimo) return d; } throw new Error("la foto è troppo pesante");
}
