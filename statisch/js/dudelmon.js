// Dudelmon: hochspringen und unterwegs Monster fangen, in vier Graugruentoenen.
const TONES = ["#dfe8b8", "#a5bb66", "#4f7d49", "#1d3a32"];
const GRAVITY = 430, JUMP = 236;
const ART = {
  hero: [
    "....3333....", "...333333...", "..33222233..", "..32111123..", "..31311313..", "..31111113..",
    "...311113...", "..33333333..", ".3122222213.", ".3132222313.", "...322223...", "...33..33...", "..333..333..",
  ],
  mon0: [
    "..3......3..", ".313....313.", ".3113333113.", ".3111111113.", "311311113113", "311111111113",
    "311113311113", ".3211111123.", "..32222223..", "..33.33.33..",
  ],
  mon1: [
    ".....33.....", "....3223....", "...322223...", "..32222223..", ".3213223123.", ".3222222223.",
    "322233332223", "322211112223", ".3322222233.", "...333333...",
  ],
  mon2: [
    "3..........3", "33...33...33", "323.3113.323", "322311113223", "322131131223", "322111111223",
    ".3321111233.", "...311113...", "....3113....", ".....33.....",
  ],
};
const rnd = (a, b) => a + Math.random() * (b - a);

function paint(rows, swap) {
  const c = document.createElement("canvas");
  c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === ".") return;
    g.fillStyle = TONES[swap ? swap[ch] : ch];
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}

export async function create(stage) {
  const hero = paint(ART.hero), mons = [paint(ART.mon0), paint(ART.mon1), paint(ART.mon2)];
  const shades = mons.map((_, i) => paint(ART["mon" + i], { 1: 1, 2: 1, 3: 1 }));
  let W = 320, H = 200, FW = 200, left = 60;
  let me, steps, top, cam, best = 0, caught = [0, 0, 0], aim = null, down = 0, dead = 0;
  const keys = { left: 0, right: 0 };

  function reset() {
    me = { x: FW / 2, y: 30, vx: 0, vy: JUMP, face: 1 };
    steps = [{ x: FW / 2 - 22, y: 10, w: 44 }];
    top = 10; cam = 0; dead = 0; best = 0; caught = [0, 0, 0];
    grow();
  }

  function grow() {
    while (top < cam + H + 40) {
      const hard = Math.min(1, top / 3000);
      top += rnd(24, 34 + hard * 16);
      const w = Math.round(rnd(30, 42) - hard * 10);
      const s = { x: rnd(2, FW - w - 2), y: top, w, move: Math.random() < 0.1 + hard * 0.25 ? rnd(14, 34) : 0 };
      if (Math.random() < 0.3) s.mon = Math.floor(rnd(0, 3));
      steps.push(s);
    }
    steps = steps.filter((s) => s.y > cam - 20);
  }

  function resize(w, h) {
    W = w; H = h; FW = Math.min(W, 220); left = Math.floor((W - FW) / 2);
    reset();
  }

  function pilot() {
    // im Leerlauf spielt die Seite selbst: naechste erreichbare Stufe anpeilen
    const reach = me.vy > 0 ? me.y + me.vy * me.vy / (2 * GRAVITY) - 4 : me.y - 2;
    let goal = null, value = -1e9;
    for (const s of steps) {
      if (s.y > reach || s.y < me.y - 90) continue;
      const v = s.y * 1.4 - Math.abs(s.x + s.w / 2 - me.x) * 0.55 + (s.mon !== undefined ? 14 : 0);
      if (v > value) { value = v; goal = s; }
    }
    return goal ? goal.x + goal.w / 2 : FW / 2;
  }

  function update(dt) {
    if (dead > 0) { if ((dead -= dt) <= 0) reset(); return; }
    let want = keys.right - keys.left;
    if (!want) {
      const target = stage.playing ? aim : pilot();
      if (target !== null) want = Math.max(-1, Math.min(1, (target - me.x) / 14));
    }
    me.vx += (want * 135 - me.vx) * Math.min(1, dt * 11);
    if (Math.abs(me.vx) > 8) me.face = me.vx > 0 ? 1 : -1;
    me.x = (me.x + me.vx * dt + FW) % FW;
    const old = me.y;
    me.vy -= GRAVITY * dt;
    me.y += me.vy * dt;
    for (const s of steps) {
      if (s.move) { s.x += s.move * dt; if (s.x < 2 || s.x + s.w > FW - 2) { s.move *= -1; s.x = Math.max(2, Math.min(FW - 2 - s.w, s.x)); } }
      if (s.mon !== undefined && Math.abs(s.x + s.w / 2 - me.x) < 13 && Math.abs(s.y + 6 - me.y - 6) < 14) {
        caught[s.mon]++; s.mon = undefined;
      }
      if (me.vy < 0 && old >= s.y && me.y <= s.y && me.x > s.x - 4 && me.x < s.x + s.w + 4) {
        me.y = s.y; me.vy = JUMP; s.hit = 0.12;
      }
      if (s.hit > 0) s.hit -= dt;
    }
    cam = Math.max(cam, me.y - H * 0.45);
    best = Math.max(best, Math.floor(me.y / 10));
    grow();
    if (stage.playing) stage.say(`Höhe ${best} m, gefangen ${caught[0] + caught[1] + caught[2]}`);
    if (me.y < cam - 16) {
      dead = 1.1;
      if (stage.playing) stage.say(`Runtergefallen bei ${best} m. Gleich geht es weiter.`);
    }
  }

  function draw(g) {
    g.fillStyle = TONES[1];
    g.fillRect(0, 0, W, H);
    g.fillStyle = TONES[2];
    for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 * 4; x < W; x += 8) if (x < left || x >= left + FW) g.fillRect(x, y, 1, 1);
    g.save();
    g.beginPath(); g.rect(left, 0, FW, H); g.clip();
    g.fillStyle = TONES[0];
    g.fillRect(left, 0, FW, H);
    // ferne Huegel und Wolken in Punktmuster
    g.fillStyle = TONES[1];
    for (let i = 0; i < 9; i++) {
      const y = Math.floor(((i * 61 + cam * 0.35) % (H + 40)) - 20), x = left + (i * 83) % FW - 14;
      g.fillRect(x + 6, y, 18, 3); g.fillRect(x, y + 3, 32, 4);
    }
    for (const s of steps) {
      const x = left + Math.round(s.x), y = H - Math.round(s.y - cam) + (s.hit > 0 ? 1 : 0);
      g.fillStyle = TONES[3]; g.fillRect(x, y, s.w, 6); g.fillRect(x + 1, y + 6, s.w - 2, 1);
      g.fillStyle = s.move ? TONES[1] : TONES[2]; g.fillRect(x + 1, y + 1, s.w - 2, 2);
      if (s.mon !== undefined) g.drawImage(mons[s.mon], x + Math.round(s.w / 2) - 6, y - 10);
    }
    const x = left + Math.round(me.x), y = H - Math.round(me.y - cam);
    for (const off of [0, -FW, FW]) {
      g.save(); g.translate(x + off, y - 13); g.scale(me.face, 1); g.drawImage(hero, -6, 0); g.restore();
    }
    g.restore();
    g.fillStyle = TONES[3];
    if (left > 0) { g.fillRect(left - 2, 0, 2, H); g.fillRect(left + FW, 0, 2, H); }
    if (left > 44) { // Sammlung am Rand
      mons.forEach((m, i) => {
        const py = Math.round(H / 2) - 40 + i * 28, px = left + FW + Math.round(left / 2) - 18;
        g.drawImage(caught[i] ? m : shades[i], px, py);
        g.fillStyle = TONES[3];
        for (let k = 0; k < Math.min(caught[i], 5); k++) g.fillRect(px + 17 + k * 4, py + 4, 3, 3);
      });
    }
  }

  return {
    hint: "Finger oder Maus lenkt.",
    keys: "Tasten: links und rechts.",
    pixel: (w, h) => Math.max(1, Math.min(h / 170, w / 160)),
    resize, update, draw,
    begin() { reset(); aim = null; },
    release() { keys.left = keys.right = 0; down = 0; },
    pointer(type, x) {
      if (type === "down") down = 1;
      if (type === "up") { down = 0; return; }
      if (stage.playing || down) aim = Math.max(0, Math.min(FW, x - left));
    },
    key(key, on) { if (key in keys) { keys[key] = on ? 1 : 0; aim = null; } },
  };
}
