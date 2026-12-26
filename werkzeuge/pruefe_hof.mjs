// Prueft die Aufteilung der Hof-Szene fuer viele Fenstergroessen.
// Aufruf: node werkzeuge/pruefe_hof.mjs
import { pixel, place } from "../statisch/js/hof.js";

let count = 0;
const errors = new Map();
const fail = (text, where) => errors.set(text, errors.get(text) || where);
for (const ratio of [1, 1.25, 1.5, 2, 2.625, 3]) {
  for (let width = 320; width <= 2560; width += 10) {
    for (let height = 480; height <= 1440; height += 40) {
      // gleiche Hoehen wie .buehne in stil.css
      const css = width <= 640 ? Math.min(544, Math.max(384, height * 0.66)) : Math.min(704, Math.max(352, height * 0.64));
      const w = Math.round(width * ratio), h = Math.round(css * ratio), size = pixel(w, h);
      const W = Math.ceil(w / size), H = Math.ceil(h / size), { field, barn } = place(W, H);
      const at = `${width}x${height} bei ${ratio}: Bild ${W}x${H}`;
      const roof = { l: barn.x - 142, r: barn.x + 142, t: barn.y - 222, b: barn.y + 8 };
      count++;
      if (field.x + field.w > roof.l && field.x < roof.r && field.y + field.h > roof.t && field.y < roof.b) fail("Scheune steht auf dem Feld", at);
      if (field.x < 0 || field.x + field.w > W || field.y < 0 || field.y + field.h > H) fail("Feld ragt hinaus", at);
      if (roof.r > W + 14 || roof.l < -14) fail("Scheune ragt seitlich hinaus", at);
      if (roof.t < -90) fail("Scheune oben zu stark abgeschnitten", at);
      if (field.ox + (field.cols - 1) * field.dx > field.w - 20) fail("Pflanze neben dem Feld", at);
    }
  }
}
for (const [text, where] of errors) console.log(`FEHLER ${text}, zuerst bei ${where}`);
console.log(`${count} Groessen geprueft, ${errors.size} Fehlerarten`);
process.exit(errors.size ? 1 : 0);
