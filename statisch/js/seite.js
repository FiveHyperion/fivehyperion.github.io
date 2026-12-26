// Verbindet die Seite mit der Buehne: Module, Jahreszeit, Licht, Portraet.
import { show, mood, start } from "./buehne.js";

const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)");
const night = matchMedia("(prefers-color-scheme: dark)");
const $ = (id) => document.getElementById(id);

const SEASONS = ["spring", "summer", "autumn", "winter"];
const LABELS = { spring: "Frühling", summer: "Sommer", autumn: "Herbst", winter: "Winter" };
let season = SEASONS[Math.floor(((new Date().getMonth() + 10) % 12) / 3)];
let dark = night.matches;

function paint() {
  root.dataset.licht = dark ? "nacht" : "tag";
  root.dataset.jahreszeit = season;
  $("licht").setAttribute("aria-checked", dark);
  $("jahreszeit-name").textContent = LABELS[season];
  $("jahreszeit").setAttribute("aria-label", `Jahreszeit: ${LABELS[season]}. Zur nächsten wechseln`);
  drawPortrait();
  return mood({ dark, season });
}

$("licht").hidden = false;
$("licht").addEventListener("click", () => { dark = !dark; paint(); });
night.addEventListener("change", (e) => { dark = e.matches; paint(); });
$("jahreszeit").addEventListener("click", () => { season = SEASONS[(SEASONS.indexOf(season) + 1) % 4]; paint(); });

// Module waehlen: Klick oder Pfeiltasten
const tabs = [...document.querySelectorAll(".modul")];
function select(tab) {
  for (const t of tabs) {
    t.setAttribute("aria-selected", t === tab);
    t.tabIndex = t === tab ? 0 : -1;
  }
  const name = tab.querySelector("b").textContent;
  $("buehne").setAttribute("aria-labelledby", tab.id);
  $("szene-name").textContent = name;
  $("szene-stand").textContent = tab.dataset.stand;
  $("szene-text").textContent = tab.dataset.text;
  $("jahreszeit").hidden = tab.dataset.szene !== "hof";
  return show(tab.dataset.szene, `${name}, spielbare Szene`);
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => select(tab));
  tab.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    next.focus();
    select(next);
  });
});

// Portraet aus Zeichen: Bilder erst holen, wenn die Karte in Sicht kommt
let art = null, index = 0, seen = false, timer = 0;
function drawPortrait() {
  if (art) $("portraet").textContent = art[dark ? "dunkel" : "hell"][index].join("\n");
}
function turn() {
  clearTimeout(timer);
  if (!art || !seen || still.matches) return;
  timer = setTimeout(() => { index = (index + 1) % art.zeiten.length; drawPortrait(); turn(); }, art.zeiten[index] * 1000);
}
new IntersectionObserver(async ([entry]) => {
  seen = entry.isIntersecting;
  if (seen && !art) { art = await (await fetch("bilder/portraet.json")).json(); drawPortrait(); }
  turn();
}).observe($("portraet"));
still.addEventListener("change", turn);

paint();
start(still.matches);
select(tabs[0]);
