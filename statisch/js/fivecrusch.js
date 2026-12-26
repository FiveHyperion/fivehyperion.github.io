// FiveCrusch: zwei Steine tauschen, drei gleiche raeumen ab.
const N = 8, CELL = 20, KINDS = 7;
const COLORS = [
  ["#ffd9d2", "#f0584a", "#b3262e", "#5f1020"], ["#ffeec0", "#f7b733", "#c97a14", "#6b3a08"],
  ["#d9f7c9", "#5cc255", "#2b8a43", "#0f4a2c"], ["#d3ecff", "#4a9df0", "#2461bd", "#112f6b"],
  ["#f3dcff", "#b768e6", "#7a35b0", "#3d1563"], ["#ffffff", "#d5dde8", "#93a1b8", "#45516b"],
  ["#ffe0bf", "#f58a3c", "#bd5117", "#642406"],
];
const R = 8.4;
const SHAPES = [
  (x, y) => Math.max(Math.abs(x), Math.abs(y)) / 7.2,
  (x, y) => (Math.abs(x) + Math.abs(y)) / 9.2,
  (x, y) => Math.hypot(x, y) / 8.2,
  (x, y) => Math.max((y - 6) / 1.6 + 1, (Math.abs(x) * 1.75 - y) / 8.5, (y + 9) / 16.5 - 0.1),
  (x, y) => Math.max(Math.abs(x) * 1.0, Math.abs(x) * 0.5 + Math.abs(y) * 0.87) / 7.8,
  (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.72) / 8,
  (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) / (7.2 + 1.7 * Math.cos(a * 5 + Math.PI / 2)); },
];

function gem(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 18;
  const g = c.getContext("2d");
  for (let py = 0; py < 18; py++) {
    for (let px = 0; px < 18; px++) {
      const x = px - R, y = py - R, d = SHAPES[kind](x, y);
      if (d > 1.06) continue;
      const light = (-x - y) / 11;
      const tone = d > 0.9 ? 3 : d > 0.55 ? (light > 0.35 ? 0 : light > -0.35 ? 1 : 2) : (light > 0.1 ? 1 : 2);
      g.fillStyle = COLORS[kind][tone];
      g.fillRect(px, py, 1, 1);
    }
  }
  g.fillStyle = "#fff";
  g.fillRect(6, 6, 2, 1); g.fillRect(6, 7, 1, 1);
  return c;
}

export async function create(stage) {
  const pics = SHAPES.map((_, k) => gem(k));
  let W = 300, H = 200, ox = 0, oy = 0, grid = [], phase = "still", timer = 0, wait = 1;
  let swap = null, picked = null, cursor = null, score = 0, chain = 0, bits = [];
  const at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? grid[y][x] : null);
  const roll = () => Math.floor(Math.random() * KINDS);

  function matches() {
    const hit = new Set();
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const k = grid[y][x]?.k;
        if (k === undefined) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          if (at(x + dx, y + dy)?.k === k && at(x + 2 * dx, y + 2 * dy)?.k === k) {
            for (let i = 0; i < 3; i++) hit.add(grid[y + i * dy][x + i * dx]);
          }
        }
      }
    }
    return hit;
  }

  function exchange(a, b) {
    const t = grid[a[1]][a[0]];
    grid[a[1]][a[0]] = grid[b[1]][b[0]];
    grid[b[1]][b[0]] = t;
  }

  function moves() {
    const list = [];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          if (!at(x + dx, y + dy)) continue;
          const a = [x, y], b = [x + dx, y + dy];
          exchange(a, b);
          const size = matches().size;
          exchange(a, b);
          if (size) list.push([a, b, size]);
        }
      }
    }
    return list;
  }

  function fresh() {
    do {
      grid = [];
      for (let y = 0; y < N; y++) grid.push(Array.from({ length: N }, () => ({ k: roll(), fall: 0 })));
      for (let hit = matches(); hit.size; hit = matches()) for (const s of hit) s.k = roll();
    } while (!moves().length);
    grid.forEach((row, y) => row.forEach((s, x) => { s.fall = -(N - y) * CELL - x * 6 - 20; }));
    phase = "fall"; picked = null;
  }

  function attempt(a, b) {
    if (phase !== "still") return;
    swap = { a, b, back: false }; phase = "swap"; timer = 0; picked = null; chain = 0;
  }

  function clear(hit) {
    chain++;
    score += hit.size * 10 * chain;
    if (stage.playing) stage.say(chain > 1 ? `${score} Punkte, Kette mal ${chain}` : `${score} Punkte`);
    grid.forEach((row, y) => row.forEach((s, x) => {
      if (!hit.has(s)) return;
      s.gone = true;
      for (let i = 0; i < 5; i++) {
        bits.push({ x: ox + x * CELL + 10, y: oy + y * CELL + 10, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, t: 0.5, c: COLORS[s.k][1] });
      }
    }));
    phase = "clear"; timer = 0;
  }

  function drop() {
    for (let x = 0; x < N; x++) {
      let write = N - 1;
      for (let y = N - 1; y >= 0; y--) {
        const s = grid[y][x];
        if (s.gone) continue;
        grid[write][x] = s;
        s.fall = (y - write) * CELL;
        write--;
      }
      for (let y = write, i = 1; y >= 0; y--, i++) grid[y][x] = { k: roll(), fall: -(write + 1) * CELL - 4 };
    }
    phase = "fall";
  }

  function update(dt) {
    timer += dt;
    for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; }
    bits = bits.filter((b) => b.t > 0);
    if (phase === "swap" && timer > 0.16) {
      exchange(swap.a, swap.b);
      const hit = matches();
      if (swap.back) phase = "still";
      else if (hit.size) clear(hit);
      else { swap.back = true; timer = 0; }
    } else if (phase === "clear" && timer > 0.2) {
      drop();
    } else if (phase === "fall") {
      let busy = false;
      for (const row of grid) for (const s of row) if (s.fall < 0) { s.v = (s.v || 60) + 620 * dt; s.fall = Math.min(0, s.fall + s.v * dt); if (s.fall < 0) busy = true; else s.v = 0; }
      if (!busy) {
        const hit = matches();
        if (hit.size) clear(hit);
        else { phase = "still"; if (!moves().length) fresh(); }
      }
    } else if (phase === "still" && !stage.playing && (wait -= dt) < 0) {
      wait = 0.7;
      const list = moves().sort((a, b) => b[2] - a[2]).slice(0, 4);
      const m = list[Math.floor(Math.random() * list.length)];
      if (m) attempt(m[0], m[1]);
    }
  }

  function draw(g) {
    g.fillStyle = "#1c1430"; g.fillRect(0, 0, W, H);
    for (let y = -10, r = 0; y < H; y += 26, r++) { // ruhige Steine im Hintergrund
      for (let x = (r % 2) * 17 - 10, i = r; x < W; x += 34, i++) {
        if (x > ox - 24 && x < ox + N * CELL + 4) continue;
        g.globalAlpha = 0.16; g.drawImage(pics[i % KINDS], x, y); g.globalAlpha = 1;
      }
    }
    g.fillStyle = "#0e0a1c"; g.fillRect(ox - 4, oy - 4, N * CELL + 8, N * CELL + 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      g.fillStyle = (x + y) % 2 ? "#2a2045" : "#32274f";
      g.fillRect(ox + x * CELL, oy + y * CELL, CELL, CELL);
    }
    g.save(); g.beginPath(); g.rect(ox, oy, N * CELL, N * CELL); g.clip();
    const slide = phase === "swap" ? Math.min(1, timer / 0.16) * CELL : 0;
    grid.forEach((row, y) => row.forEach((s, x) => {
      let px = ox + x * CELL + 1, py = oy + y * CELL + 1 + Math.round(s.fall);
      if (slide) {
        const { a, b } = swap, dx = b[0] - a[0], dy = b[1] - a[1];
        if (x === a[0] && y === a[1]) { px += Math.round(dx * slide); py += Math.round(dy * slide); }
        if (x === b[0] && y === b[1]) { px -= Math.round(dx * slide); py -= Math.round(dy * slide); }
      }
      if (s.gone) { if (Math.floor(timer * 25) % 2) return; }
      g.drawImage(pics[s.k], px, py);
    }));
    g.restore();
    const frame = (spot, color) => {
      const x = ox + spot[0] * CELL, y = oy + spot[1] * CELL;
      g.fillStyle = color;
      g.fillRect(x, y, CELL, 1); g.fillRect(x, y + CELL - 1, CELL, 1);
      g.fillRect(x, y, 1, CELL); g.fillRect(x + CELL - 1, y, 1, CELL);
    };
    if (cursor && stage.playing) frame(cursor, "#ffe08a");
    if (picked) frame(picked, "#ffffff");
    for (const b of bits) { g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
  }

  const beside = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
  let drag = null;

  return {
    hint: "Tippe zwei Steine nebeneinander an.",
    keys: "Tasten: Pfeile, mit Leertaste wählen.",
    pixel: (w, h) => Math.max(1, Math.min(h / 176, w / 172)),
    resize(w, h) { W = w; H = h; ox = Math.floor((W - N * CELL) / 2); oy = Math.floor((H - N * CELL) / 2); if (!grid.length) fresh(); },
    update, draw,
    begin() { score = 0; stage.say("0 Punkte"); },
    release() { drag = null; },
    pointer(type, x, y) {
      const spot = [Math.floor((x - ox) / CELL), Math.floor((y - oy) / CELL)];
      if (type === "up") { drag = null; return; }
      if (!at(...spot) || type === "hover") return;
      if (type === "drag") {
        if (drag && beside(drag, spot)) { attempt(drag, spot); drag = null; }
        return;
      }
      cursor = null;
      if (picked && beside(picked, spot)) { attempt(picked, spot); return; }
      picked = picked && picked[0] === spot[0] && picked[1] === spot[1] ? null : spot;
      drag = spot;
    },
    key(key, on) {
      if (!on) return;
      if (!cursor) { cursor = [3, 3]; if (key !== "act") return; }
      if (key === "act") { picked = picked ? null : [...cursor]; return; }
      const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[key];
      const to = [cursor[0] + d[0], cursor[1] + d[1]];
      if (!at(...to)) return;
      if (picked) attempt(picked, to);
      cursor = to;
    },
  };
}
