// Der Hof: Ein Hund saet und erntet. Mit jeder Ernte wird die Scheune besser.
const PATH = "bilder/hof/";
const BARN = { w: 304, h: 236, ax: 152, ay: 226 };
const CROP = { w: 64, h: 72, ax: 32, ay: 56 };
const NEXT = [6, 14, 24]; // Ernten bis zur naechsten Ausbaustufe
const BUILT = ["", "Geflickt!", "Wieder stabil!", "Wie neu!"];
const DOG_FEET = 56, HEN_FEET = 41;

const cache = new Map();
function image(name) {
  if (!cache.has(name)) {
    const img = new Image();
    img.src = `${PATH}${name}.webp`;
    cache.set(name, img.decode().then(() => img));
  }
  return cache.get(name);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const isWide = (w, h) => w > h * 1.25;

// Groesse eines Spielpixels in Geraetepixeln, so dass die Aufteilung hineinpasst
export function pixel(w, h) {
  const fit = isWide(w, h) ? Math.min(h / 280, w / 500) : Math.min(h / 340, w / 276);
  return Math.max(1, Math.floor(fit));
}

// Wo Feld, Scheune und Baeume stehen. Feld und Scheune duerfen sich nie beruehren.
export function place(W, H) {
  const wide = isWide(W, H), trees = [];
  let field, barn;
  if (wide) {
    // Breite in Kacheln, immer ungerade: so passt der rechte Rand an die Mitte
    const tiles = W >= 636 ? 9 : W >= 572 ? 7 : 5;
    const width = tiles * 32, cols = { 9: 6, 7: 4, 5: 3 }[tiles];
    const left = Math.max(8, Math.round((W - width - 24 - BARN.w) / 2));
    field = { x: left, y: H - 206, w: width, h: 192, cols, rows: 5, dx: Math.floor((width - 58) / (cols - 1)), dy: 35, ox: 29, oy: 34 };
    barn = { x: left + width + 24 + BARN.ax, y: H - 58 };
    const back = field.y - 6;
    for (let x = left - 180, i = 0; x < W + 60; x += 86, i++) {
      if (Math.abs(x - barn.x) >= 175) trees.push({ kind: (i * 7 + 1) % 4, x, y: back - ((i * 13) % 12) });
    }
    if (back > 190) for (let x = 30, i = 2; x < W + 60; x += 97, i++) trees.unshift({ kind: (i * 3) % 4, x, y: Math.min(back, barn.y - BARN.ay) - 60 - ((i * 17) % 20) });
    if (left > 90) trees.push({ kind: 3, x: left - 60, y: H - 70 }, { kind: 1, x: barn.x + 215, y: H - 50 });
  } else {
    field = { x: Math.round((W - 256) / 2), y: H - 146, w: 256, h: 128, cols: 5, rows: 3, dx: 49, dy: 38, ox: 30, oy: 38 };
    barn = { x: Math.round(W / 2), y: H - 196 };
    const side = Math.max(W / 2 - 6, 190);
    trees.push({ kind: 3, x: Math.round(W / 2 - side), y: barn.y - 14 }, { kind: 0, x: Math.round(W / 2 + side), y: barn.y - 8 });
    if (barn.y > 240) for (let x = 24, i = 1; x < W + 40; x += 92, i++) trees.push({ kind: i % 4, x, y: barn.y - 168 - (i * 11) % 14 });
  }
  return { wide, field, barn, trees };
}

export async function create(stage) {
  const beasts = await (await fetch(PATH + "tiere.json")).json();
  const pics = {};
  let W = 480, H = 300, wide = true;
  let plots = [], hens = [], flakes = [], sparks = [], trees = [];
  let field, barn, harvest = 0, level = 0, note = "", noteTime = 0, idle = 1;
  const keys = { left: 0, right: 0, up: 0, down: 0 };
  const dog = { x: 200, y: 200, face: 1, tag: "side_idle", t: 0, goal: null, work: 0 };

  async function mood() {
    const s = stage.season;
    const names = ["scheune", "baeume", "wiese", "pflanzen"];
    const loaded = await Promise.all(names.map((n) => image(`${n}_${s}`)));
    names.forEach((n, i) => { pics[n] = loaded[i]; });
    flakes = [];
  }
  [pics.acker_breit, pics.acker_schmal, pics.licht, pics.dog, pics.hen] = await Promise.all(
    ["acker_breit", "acker_schmal", "licht", "farm_dog", "hen"].map(image));
  await mood();

  function resize(w, h) {
    const before = plots;
    W = w; H = h;
    ({ wide, field, barn, trees } = place(W, H));
    field.img = wide ? pics.acker_breit : pics.acker_schmal;
    plots = [];
    for (let r = 0; r < field.rows; r++) {
      for (let c = 0; c < field.cols; c++) {
        const old = before[plots.length];
        plots.push({
          x: field.x + field.ox + c * field.dx, y: field.y + field.oy + r * field.dy,
          kind: old ? old.kind : r % 2, v: (c * 3 + r) % 4,
          stage: old ? old.stage : pick([-1, 0, 1, 2, 3, 4, 4]), t: rnd(0, 3),
        });
      }
    }
    if (!hens.length) {
      for (let i = 0; i < 4; i++) hens.push({ x: 0, y: 0, face: 1, tag: "side_eat", t: rnd(0, 2), wait: rnd(0, 3), tx: 0, ty: 0, i });
    }
    for (const hen of hens) { [hen.x, hen.y] = henSpot(); hen.tx = hen.x; hen.ty = hen.y; }
    dog.x = Math.min(Math.max(dog.x, 20), W - 20);
    dog.y = barn.y + 26;
    dog.x = wide ? barn.x - 120 : barn.x + 30;
    dog.goal = null;
  }

  function henSpot() {
    return [barn.x + rnd(-120, 120), barn.y + rnd(12, wide ? Math.max(20, H - barn.y - 6) : 40)];
  }

  function send(plot, x, y) {
    dog.goal = { plot, x, y };
    dog.work = 0;
  }

  function tend(plot) {
    if (plot.stage < 0) {
      plot.stage = 0; plot.t = 0; plot.kind = Math.random() < 0.5 ? 0 : 1;
      burst(plot.x, plot.y, "#8a5a3a", 6);
    } else if (plot.stage === 4) {
      plot.stage = -1; harvest++;
      burst(plot.x, plot.y - 14, "#ffd76a", 14);
      if (level < 3 && harvest >= NEXT[level]) {
        level++; note = BUILT[level]; noteTime = 3;
        for (let i = 0; i < 8; i++) burst(barn.x + rnd(-120, 120), barn.y - rnd(10, 160), "#efe6d2", 8);
      }
    }
    speak();
  }

  function speak() {
    const left = level < 3 ? `noch ${NEXT[level] - harvest} bis zum Ausbau` : "Scheune fertig";
    if (stage.playing) stage.say(noteTime > 0 ? note : `Ernte ${harvest}, ${left}`);
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) sparks.push({ x, y, vx: rnd(-40, 40), vy: rnd(-70, -15), life: rnd(0.4, 0.9), color });
  }

  function chooseWork() {
    const jobs = plots.filter((p) => p.stage === 4 || p.stage < 0);
    if (!jobs.length) return;
    jobs.sort((a, b) => Math.hypot(a.x - dog.x, a.y - dog.y) - Math.hypot(b.x - dog.x, b.y - dog.y));
    const p = jobs[Math.floor(Math.random() * Math.min(5, jobs.length))];
    send(p, p.x, p.y);
  }

  function setTag(who, tag) { if (who.tag !== tag) { who.tag = tag; who.t = 0; } }

  function moveDog(dt) {
    let dx = keys.right - keys.left, dy = keys.down - keys.up;
    if (dx || dy) {
      dog.goal = null; dog.work = 0;
    } else if (dog.work > 0) {
      dog.work -= dt;
      setTag(dog, "side_sniff");
      if (dog.work <= 0) { if (dog.goal?.plot) tend(dog.goal.plot); dog.goal = null; idle = rnd(0.2, 0.8); }
      return;
    } else if (dog.goal) {
      // vor der Pflanze stehen, nicht darauf
      const side = dog.x < dog.goal.x ? -1 : 1;
      const gx = dog.goal.plot ? dog.goal.x + side * 20 : dog.goal.x;
      const gy = dog.goal.plot ? dog.goal.y + 3 : dog.goal.y;
      dx = gx - dog.x; dy = gy - dog.y;
      if (Math.hypot(dx, dy) < 4) {
        if (dog.goal.plot) { dog.face = -side; dog.work = 0.55; } else { dog.goal = null; idle = 2.5; }
        return;
      }
    } else {
      idle -= dt;
      setTag(dog, idle < -4 ? "side_sit" : "side_wag");
      if (!stage.playing && idle < 0) chooseWork();
      return;
    }
    const len = Math.hypot(dx, dy), step = Math.min(130 * dt, dog.goal ? len : 1e9);
    dog.x = Math.min(W - 16, Math.max(16, dog.x + dx / len * step));
    dog.y = Math.min(H - 2, Math.max(Math.min(field.y, barn.y + 8), dog.y + dy / len * step));
    if (dog.y < barn.y + 8 && Math.abs(dog.x - barn.x) < 142) { // nicht durch die Scheune
      if (wide && dog.x < barn.x - 125) dog.x = barn.x - 142; else dog.y = barn.y + 8;
    }
    if (Math.abs(dx) > Math.abs(dy) * 0.45) { setTag(dog, "side_run"); dog.face = dx > 0 ? 1 : -1; }
    else setTag(dog, dy > 0 ? "down_run" : "up_run");
  }

  function moveHen(hen, dt) {
    const near = Math.hypot(dog.x - hen.x, (dog.y - hen.y) * 1.5);
    if (near < 34 && hen.tag !== "side_run") {
      const away = hen.x > dog.x ? 1 : -1;
      hen.tx = Math.min(W - 14, Math.max(14, hen.x + away * rnd(50, 90)));
      hen.ty = Math.min(H - 6, Math.max(barn.y + 10, hen.y + rnd(-14, 14)));
      setTag(hen, "side_run");
    }
    const dx = hen.tx - hen.x, dy = hen.ty - hen.y, len = Math.hypot(dx, dy);
    if (len > 2) {
      const step = Math.min(len, (hen.tag === "side_run" ? 95 : 16) * dt);
      hen.x += dx / len * step; hen.y += dy / len * step;
      hen.face = dx > 0 ? 1 : -1;
      if (hen.tag === "side_eat") setTag(hen, "side_walk");
    } else {
      setTag(hen, "side_eat");
      hen.wait -= dt;
      if (hen.wait < 0) { hen.wait = rnd(2, 6); [hen.tx, hen.ty] = henSpot(); }
    }
  }

  function weather(dt) {
    const s = stage.season, many = s === "winter" ? W * H / 1500 : s === "summer" ? (stage.dark ? 26 : 0) : W * H / 7000;
    while (flakes.length < many) flakes.push({ x: rnd(0, W), y: rnd(-H * 0.1, H), v: rnd(14, 34), p: rnd(0, 7) });
    flakes.length = Math.min(flakes.length, Math.ceil(many));
    for (const f of flakes) {
      f.p += dt;
      if (s === "summer") { f.x += Math.sin(f.p * 1.3) * 8 * dt; f.y += Math.cos(f.p * 0.9) * 8 * dt; continue; }
      f.y += f.v * dt; f.x += Math.sin(f.p * 1.4) * 12 * dt;
      if (f.y > H) { f.y = -4; f.x = rnd(0, W); }
    }
  }

  function update(dt) {
    for (const p of plots) {
      if (p.stage >= 0 && p.stage < 4 && (p.t += dt) > 2.6) { p.stage++; p.t = rnd(-0.8, 0.4); }
    }
    if (noteTime > 0 && (noteTime -= dt) <= 0) speak();
    moveDog(dt);
    dog.t += dt * 1000;
    for (const hen of hens) { moveHen(hen, dt); hen.t += dt * 1000; }
    for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 190 * dt; }
    sparks = sparks.filter((s) => s.life > 0);
    weather(dt);
  }

  function animal(g, who, sheet, img, feet) {
    const tag = sheet.tags[who.tag], total = tag.times.reduce((a, b) => a + b, 0);
    let t = who.t % total, i = 0;
    while (t >= tag.times[i]) t -= tag.times[i++];
    const x = Math.round(who.x), y = Math.round(who.y);
    g.fillStyle = "rgba(20,24,50,.22)";
    g.fillRect(x - sheet.w / 6, y - 2, sheet.w / 3, 3);
    g.save();
    g.translate(x, y - feet);
    g.scale(who.face, 1);
    g.drawImage(img, i * sheet.w, tag.row * sheet.h, sheet.w, sheet.h, -sheet.w / 2, 0, sheet.w, sheet.h);
    g.restore();
  }

  function glow(g, x, y, r, strength) {
    // Lichtkreis in Stufen, damit er zu den Pixeln passt
    g.fillStyle = `rgba(255,176,88,${strength})`;
    for (let k = 3; k > 0; k--) {
      const rr = Math.round(r * k / 3);
      for (let dy = -rr; dy <= rr; dy += 2) {
        const half = Math.round(Math.sqrt(rr * rr - dy * dy) / 2) * 2;
        g.fillRect(x - half, y + dy, half * 2, 2);
      }
    }
  }

  function draw(g) {
    if (!field) return;
    for (let y = 0; y < H; y += 256) for (let x = 0; x < W; x += 256) g.drawImage(pics.wiese, x, y);
    // schmaleres Feld: linker Teil des Bildes plus dessen rechter Rand
    const edge = field.w - 32, img = field.img;
    g.drawImage(img, 0, 0, edge, field.h, field.x, field.y, edge, field.h);
    g.drawImage(img, img.width - 32, 0, 32, field.h, field.x + edge, field.y, 32, field.h);

    const things = [];
    for (const t of trees) things.push([t.y, () => g.drawImage(pics.baeume, t.kind * 128, 0, 128, 160, t.x - 64, t.y - 152, 128, 160)]);
    things.push([barn.y, () => {
      g.fillStyle = "rgba(20,24,50,.2)";
      for (let i = 0; i < 6; i++) g.fillRect(barn.x - 138 + i * i, barn.y - 4 + i * 2, 276 - 2 * i * i, 2);
      g.drawImage(pics.scheune, 0, level * BARN.h, BARN.w, BARN.h, barn.x - BARN.ax, barn.y - BARN.ay, BARN.w, BARN.h);
    }]);
    for (const p of plots) {
      if (p.stage < 0) continue;
      things.push([p.y, () => g.drawImage(pics.pflanzen, p.v * CROP.w, (p.kind * 5 + p.stage) * CROP.h, CROP.w, CROP.h,
        p.x - CROP.ax, p.y - CROP.ay, CROP.w, CROP.h)]);
    }
    for (const hen of hens) things.push([hen.y, () => animal(g, hen, beasts.hen, pics.hen, HEN_FEET)]);
    things.push([dog.y, () => animal(g, dog, beasts.dog, pics.dog, DOG_FEET)]);
    things.sort((a, b) => a[0] - b[0]);
    for (const t of things) t[1]();

    for (const s of sparks) { g.fillStyle = s.color; g.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }

    if (stage.dark) {
      g.globalCompositeOperation = "multiply";
      g.fillStyle = stage.season === "winter" ? "#4e61a2" : "#465a9c";
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "source-over";
      if (level > 1) {
        g.drawImage(pics.licht, barn.x - BARN.ax, barn.y - BARN.ay);
        for (const wx of [-83, 81]) glow(g, barn.x + wx, barn.y - 70, 30, 0.07);
      }
      glow(g, Math.round(dog.x), Math.round(dog.y) - 12, 34, 0.06);
    }
    const s = stage.season;
    for (const f of flakes) {
      const x = Math.round(f.x), y = Math.round(f.y);
      if (s === "winter") { g.fillStyle = "#fff"; g.fillRect(x, y, f.v > 26 ? 2 : 1, f.v > 26 ? 2 : 1); }
      else if (s === "summer") { if (Math.sin(f.p * 2) > 0) { g.fillStyle = "#e8ff8a"; g.fillRect(x, y, 1, 1); } }
      else { g.fillStyle = s === "spring" ? "#ffd3e4" : (f.v > 24 ? "#d9772b" : "#b8432f"); g.fillRect(x, y, 2, Math.sin(f.p * 5) > 0 ? 2 : 1); }
    }
  }

  function nearest(x, y, reach) {
    let best = null, d = reach;
    for (const p of plots) {
      const n = Math.hypot(p.x - x, p.y - 8 - y);
      if (n < d) { d = n; best = p; }
    }
    return best;
  }

  return {
    hint: "Tippe auf ein Beet: Der Hund sät und erntet.",
    keys: "Tasten: Pfeile und Leertaste.",
    pixel,
    resize, update, draw, mood,
    begin: speak,
    release() { keys.left = keys.right = keys.up = keys.down = 0; },
    pointer(type, x, y) {
      if (type !== "down") return;
      const p = nearest(x, y, 26);
      if (p && (p.stage === 4 || p.stage < 0)) send(p, p.x, p.y); else send(null, x, y);
    },
    key(key, down) {
      if (key in keys) { keys[key] = down ? 1 : 0; return; }
      if (key === "act" && down) {
        const p = nearest(dog.x + dog.face * 14, dog.y - 6, 34);
        if (p && (p.stage === 4 || p.stage < 0)) { send(p, p.x, p.y); }
      }
    },
  };
}
