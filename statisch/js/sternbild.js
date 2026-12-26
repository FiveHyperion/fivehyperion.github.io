// sternbild: Woerter als Sterne. Was aehnlich ist, steht nah beieinander.
// Die Lagen sind fuer diese Seite ausgedacht, kein echtes Modell.
const GROUPS = [
  ["#ffd27a", ["Kürbis", "Möhre", "Erbse", "Tomate", "Kohl", "Radieschen"]],
  ["#8fd0ff", ["Hund", "Katze", "Huhn", "Ente", "Fuchs", "Reh"]],
  ["#ff9d8a", ["Ofen", "Brot", "Mehl", "Kuchen", "Pfanne", "Salz"]],
  ["#b9f0a4", ["Birke", "Ahorn", "Kiefer", "Weide", "Eiche", "Apfelbaum"]],
  ["#d9b8ff", ["Schwert", "Schild", "Helm", "Ritter", "Burg", "Drache"]],
  ["#f5f7ff", ["Regen", "Schnee", "Nebel", "Wind", "Gewitter", "Sonne"]],
];
const rnd = (a, b) => a + Math.random() * (b - a);
const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

export async function create(stage) {
  let W = 320, H = 200, turn = 0.4, tilt = 0.25, spin = 0.16, picked = null, from = null, moved = 0, wait = 1.5;
  const stars = [];
  GROUPS.forEach(([color, words], i) => {
    const a = i * 2.4, y = 1 - (i + 0.5) / GROUPS.length * 2, r = Math.sqrt(1 - y * y);
    const c = [Math.cos(a) * r * 0.72, y * 0.62, Math.sin(a) * r * 0.72];
    words.forEach((word) => stars.push({ word, color, p: c.map((v) => v + bell() * 0.3), big: true }));
    for (let k = 0; k < 38; k++) stars.push({ color, p: c.map((v) => v + bell() * 0.42) });
  });
  const named = stars.filter((s) => s.word);
  const far = (a, b) => Math.hypot(...a.p.map((v, i) => v - b.p[i]));
  for (const s of named) s.near = named.filter((o) => o !== s).sort((a, b) => far(s, a) - far(s, b)).slice(0, 3);
  const dust = Array.from({ length: 130 }, () => [Math.random(), Math.random(), Math.random()]);

  function project() {
    const ct = Math.cos(turn), st = Math.sin(turn), cx = Math.cos(tilt), sx = Math.sin(tilt);
    const size = Math.min(H * 0.74, W * 0.5);
    for (const s of stars) {
      const [x, y, z] = s.p, x1 = x * ct - z * st, z1 = x * st + z * ct;
      const y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx, k = 2.6 / (2.6 + z2);
      s.x = Math.round(W / 2 + x1 * size * k); s.y = Math.round(H / 2 + y1 * size * k); s.z = z2;
    }
  }

  function choose(s) {
    picked = s;
    stage.say(s ? `${s.word}: nah bei ${s.near.map((n) => n.word).join(", ")}` : "");
  }

  function line(g, a, b) {
    const steps = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), 1);
    for (let i = 0; i <= steps; i += 2) g.fillRect(Math.round(a.x + (b.x - a.x) * i / steps), Math.round(a.y + (b.y - a.y) * i / steps), 1, 1);
  }

  return {
    hint: "Ziehen dreht den Himmel, Antippen zeigt die Nachbarn.",
    keys: "Tasten: Pfeile und Leertaste.",
    pixel: (w, h) => Math.max(1, Math.min(h / 165, w / 170)),
    resize(w, h) { W = w; H = h; project(); },
    update(dt) {
      if (!from) turn += spin * dt;
      if (!stage.playing && (wait -= dt) < 0) { wait = 2.6; choose(named[Math.floor(rnd(0, named.length))]); }
      project();
    },
    draw(g) {
      g.fillStyle = "#0b1026"; g.fillRect(0, 0, W, H);
      for (const [x, y, b] of dust) { g.fillStyle = b > 0.7 ? "#4b5a94" : "#27315f"; g.fillRect(Math.floor(x * W), Math.floor(y * H), 1, 1); }
      g.fillStyle = "#33407a";
      for (const s of named) if (s.z < 0.35) line(g, s, s.near[0]);
      for (const s of [...stars].sort((a, b) => b.z - a.z)) {
        g.globalAlpha = s.z > 0.4 ? 0.45 : s.z > 0 ? 0.75 : 1;
        g.fillStyle = s.color;
        if (s.big) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); } else g.fillRect(s.x, s.y, 1, 1);
      }
      g.globalAlpha = 1;
      if (picked) {
        g.fillStyle = "#fff";
        for (const n of picked.near) { line(g, picked, n); g.fillRect(n.x - 1, n.y - 1, 3, 3); }
        g.fillRect(picked.x - 2, picked.y - 2, 5, 5);
        g.fillStyle = picked.color; g.fillRect(picked.x - 1, picked.y - 1, 3, 3);
      }
    },
    begin() { choose(picked || named[0]); },
    release() { from = null; },
    pointer(type, x, y) {
      if (type === "down") { from = [x, y]; moved = 0; }
      else if (type === "drag" && from) {
        turn -= (x - from[0]) * 0.012; tilt = Math.max(-1.2, Math.min(1.2, tilt - (y - from[1]) * 0.01));
        moved += Math.abs(x - from[0]) + Math.abs(y - from[1]); from = [x, y];
      } else if (type === "up" && from) {
        from = null;
        if (moved > 5) return;
        let best = null, d = 22;
        for (const s of named) { const n = Math.hypot(s.x - x, s.y - y) + s.z * 3; if (n < d) { d = n; best = s; } }
        choose(best);
      }
    },
    key(key, on) {
      if (!on) return;
      if (key === "left") turn += 0.12; if (key === "right") turn -= 0.12;
      if (key === "up") tilt = Math.max(-1.2, tilt - 0.1); if (key === "down") tilt = Math.min(1.2, tilt + 0.1);
      if (key === "act") choose(named[(named.indexOf(picked) + 1) % named.length]);
    },
  };
}
