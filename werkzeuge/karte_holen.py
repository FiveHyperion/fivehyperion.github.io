"""Holt die Zahlen der Profilkarte aus dem oeffentlichen Profil-Repo.

Schreibt inhalt/karte.json und statisch/bilder/portraet.json. Ist GitHub nicht
erreichbar, bleiben die alten Dateien stehen und die Seite baut trotzdem.
Aufruf:  python werkzeuge/karte_holen.py [Ordner eines Klons von FiveHyperion]
"""
import html
import json
import re
import sys
import urllib.request
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
QUELLE = "https://raw.githubusercontent.com/FiveHyperion/FiveHyperion/main/"


def load(name):
    if len(sys.argv) > 1:
        return (Path(sys.argv[1]) / name).read_text(encoding="utf-8")
    with urllib.request.urlopen(QUELLE + name, timeout=20) as answer:
        return answer.read().decode("utf-8")


def parse(svg):
    """Rechte Spalte der Karte: Bloecke mit Ueberschrift und Zeilen."""
    blocks = []
    for raw in re.findall(r'<text x="420"[^>]*>(.*?)</text>', svg):
        text = html.unescape(re.sub(r"<[^>]+>", "", raw)).strip()
        if "\u2500\u2500" in text:
            blocks.append({"titel": text.strip("\u2500 "), "zeilen": []})
            continue
        for part in text.split(" | "):
            key, value = part.split(":", 1)
            blocks[-1]["zeilen"].append([key.strip(), re.sub(r"^[ .]+", "", value).strip()])
    return blocks


def main():
    blocks = parse(load("dark_mode.svg"))
    if len(blocks) < 3 or not all(b["zeilen"] for b in blocks):
        raise ValueError("Karte sieht anders aus als erwartet")
    art = json.loads(load("art_frames.json"))
    slim = {"zeiten": art["durations"], "dunkel": art["dark"], "hell": art["light"]}
    (WURZEL / "inhalt/karte.json").write_text(
        json.dumps({"bloecke": blocks}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (WURZEL / "statisch/bilder/portraet.json").write_text(
        json.dumps(slim, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("Karte aktualisiert:", ", ".join(b["titel"] for b in blocks))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # die Seite soll auch ohne GitHub bauen
        print("Karte nicht aktualisiert, alter Stand bleibt:", error)
