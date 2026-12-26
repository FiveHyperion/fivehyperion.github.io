// Buehne: eine Leinwand, wechselnde Szenen. Zustaendig fuer Groesse, Takt,
// Eingaben und Anhalten. Die Szenen selbst wissen davon nichts.
const canvas = document.getElementById("bild");
const g = canvas.getContext("2d");
const points = document.getElementById("punkte");
const hint = document.getElementById("hinweis");
const pauseButton = document.getElementById("pause");

const stage = {
  scene: null,
  playing: false,
  dark: false,
  season: "winter",
  say(text) { if (points.textContent !== text) points.textContent = text; },
  tell(text) { if (hint.textContent !== text) hint.textContent = text; },
};

let scale = 1, paused = false, visible = true, last = 0, frame = 0;

function resize() {
  const ratio = window.devicePixelRatio || 1;
  const box = canvas.parentElement.getBoundingClientRect();
  const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio);
  const size = Math.max(1, Math.floor(stage.scene ? stage.scene.pixel(w, h) : 2));
  // jedes Spielpixel ist genau size x size Geraetepixel gross
  canvas.width = Math.ceil(w / size);
  canvas.height = Math.ceil(h / size);
  scale = size / ratio;
  canvas.style.width = canvas.width * scale + "px";
  canvas.style.height = canvas.height * scale + "px";
  g.imageSmoothingEnabled = false;
  if (stage.scene) stage.scene.resize(canvas.width, canvas.height);
  draw();
}

function draw() {
  if (stage.scene) stage.scene.draw(g);
}

function tick(now) {
  frame = 0;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stage.scene.update(dt);
  draw();
  wake();
}

function wake() {
  if (frame || paused || !visible || document.hidden || !stage.scene) return;
  frame = requestAnimationFrame((now) => { last = Math.max(last, now - 50); tick(now); });
}

function setPaused(value) {
  paused = value;
  pauseButton.classList.toggle("steht", value);
  pauseButton.title = value ? "Abspielen" : "Anhalten";
  pauseButton.setAttribute("aria-label", pauseButton.title);
  if (value && frame) { cancelAnimationFrame(frame); frame = 0; }
  wake();
}

function begin() {
  if (paused) setPaused(false);
  if (!stage.playing) {
    stage.playing = true;
    hint.classList.add("still");
    if (stage.scene.begin) stage.scene.begin();
  }
}

function spot(event) {
  const box = canvas.getBoundingClientRect();
  return [(event.clientX - box.left) / scale, (event.clientY - box.top) / scale];
}

canvas.addEventListener("pointerdown", (event) => {
  if (!stage.scene || event.button > 0) return;
  begin();
  canvas.setPointerCapture(event.pointerId);
  stage.scene.pointer("down", ...spot(event));
});
canvas.addEventListener("pointermove", (event) => {
  if (stage.scene && !paused) stage.scene.pointer(event.buttons ? "drag" : "hover", ...spot(event));
});
for (const type of ["pointerup", "pointercancel"]) {
  canvas.addEventListener(type, (event) => {
    if (stage.scene) stage.scene.pointer("up", ...spot(event));
  });
}

const KEYS = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  a: "left", d: "right", w: "up", s: "down", " ": "act", Enter: "act",
};
canvas.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { stage.playing = false; stage.scene.release?.(); canvas.blur(); return; }
  const key = KEYS[event.key];
  if (!key || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  begin();
  stage.scene.key(key, true, event.repeat);
});
canvas.addEventListener("keyup", (event) => {
  const key = KEYS[event.key];
  if (key && stage.scene) stage.scene.key(key, false, false);
});
canvas.addEventListener("blur", () => stage.scene?.release?.());

new ResizeObserver(resize).observe(canvas.parentElement);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(canvas);
document.addEventListener("visibilitychange", wake);
pauseButton.addEventListener("click", () => setPaused(!paused));

export async function show(name, label) {
  canvas.parentElement.dataset.szene = name;
  const { create } = await import(`./${name}.js`);
  const scene = await create(stage);
  if (canvas.parentElement.dataset.szene !== name) return; // schon weitergeschaltet
  stage.playing = false;
  stage.say("");
  stage.scene = scene;
  // auf reinen Touch-Geraeten nichts von Tasten erzaehlen
  stage.tell(matchMedia("(hover: none)").matches ? scene.hint : `${scene.hint} ${scene.keys}`);
  hint.classList.remove("still");
  canvas.setAttribute("aria-label", label);
  resize();
  wake();
}

export async function mood(values) {
  Object.assign(stage, values);
  if (stage.scene?.mood) await stage.scene.mood();
  draw();
}

export function start(still) {
  pauseButton.hidden = false;
  setPaused(still);
}
