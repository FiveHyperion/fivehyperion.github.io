"""Prueft den Bau in dist/ und die Zeichenregeln. Aufruf: python werkzeuge/pruefen.py

Mit --veroeffentlichen auch, dass nichts Ungenehmigtes und kein Entwurf drin ist.
"""
import json
import re
import sys
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
DIST = WURZEL / "dist"
errors = []


def check(ok, text):
    if not ok:
        errors.append(text)


def luminance(color):
    parts = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    x, y = sorted((luminance(a), luminance(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


pages = {p.name: p.read_text(encoding="utf-8") for p in DIST.glob("*.html")}
check(len(pages) == 4, "dist/ ist unvollstaendig, erst python bauen.py")
for name, text in pages.items():
    ids = re.findall(r'\bid="([^"]+)"', text)
    check(len(ids) == len(set(ids)), f"{name}: doppelte id")
    check(not re.search(r"\{\{\w+\}\}", text), f"{name}: Platzhalter uebrig")
    for link in re.findall(r'(?:href|src)="([^"]+)"', text):
        if link.startswith("#"):
            check(link[1:] in ids, f"{name}: Sprungziel {link} fehlt")
        elif not link.startswith(("http", "mailto:")):
            check(not link.startswith("/"), f"{name}: {link} bricht in Unterordnern")
            check((DIST / link.split("?")[0]).exists(), f"{name}: {link} fehlt")
    check(not re.search(r"<(?:script|img|link|iframe)[^>]+(?:src|href)=\"https?:(?![^>]*canonical)", text)
          or 'rel="canonical"' in text, f"{name}: laedt von fremdem Server")

for f in [*WURZEL.glob("*.py"), *WURZEL.glob("werkzeuge/*.py")]:
    check(f.read_text(encoding="utf-8").isascii(), f"{f.name}: Code nur ASCII")
for f in [*WURZEL.glob("statisch/**/*.js"), *WURZEL.glob("statisch/*.css")]:
    code = f.read_text(encoding="utf-8")
    comments = re.findall(r"//[^\n]*|/\*.*?\*/", code, re.S)
    check(all(c.isascii() for c in comments), f"{f.name}: Kommentar nicht ASCII")
    check(not re.search(r"https?://|localStorage|document\.cookie", code), f"{f.name}: fremde Adresse oder Speicher")
for f in [*WURZEL.glob("*.md"), *WURZEL.glob("docs/*.md"), *WURZEL.glob("inhalt/*.json"), *WURZEL.glob("vorlagen/*.html")]:
    bad = set(re.findall("[\u2010-\u2027\u2190-\u21ff\u2500-\u27bf\U0001f000-\U0001faff]", f.read_text(encoding="utf-8")))
    check(not bad, f"{f.name}: verbotene Zeichen {bad}")

css = (WURZEL / "statisch/stil.css").read_text(encoding="utf-8")
light = dict(re.findall(r"--(\w+): (#\w{6})", css.split("[data-jahreszeit")[0]))
grounds = [light["grund"], light["flaeche"], *re.findall(r"\[data-jahreszeit=\"\w+\"\] \{ --grund: (#\w{6})", css)]
dark = dict(re.findall(r"--(\w+): (#\w{6})", css.split('[data-licht="nacht"]')[1]))
for tone, areas in ((light, grounds), (dark, [dark["grund"], dark["flaeche"]])):
    for area in areas:
        for key in ("tinte", "leise", "akzent", "wert"):
            value = contrast(tone[key], area)
            check(value >= 4.5, f"Kontrast {key} auf {area} nur {value:.2f}")

if "--veroeffentlichen" in sys.argv:
    everything = "\n".join(p.read_text(encoding="utf-8") for p in DIST.rglob("*") if p.suffix in (".html", ".js", ".json"))
    for g in json.loads((WURZEL / "inhalt/projekte.json").read_text(encoding="utf-8"))["gruppen"]:
        for p in g["projekte"]:
            check(p["freigegeben"] or p["name"] not in everything, f"{p['name']} ist nicht freigegeben, steht aber drin")
    check("Entwurf:" not in everything, "Impressum ist noch Entwurf")

size = sum(f.stat().st_size for f in DIST.rglob("*") if f.is_file()) // 1024
check(size < 1024, f"Seite ist {size} KB gross, Grenze 1024")
print("\n".join("FEHLER " + e for e in errors) or f"Alles gut ({len(pages)} Seiten, {size} KB)")
sys.exit(bool(errors))
