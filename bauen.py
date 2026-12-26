"""Baut die Webseite nach dist/. Nur Python-Standardbibliothek.

  python bauen.py                      Entwurf mit allen Projekten
  python bauen.py --veroeffentlichen   nur freigegebene Projekte; bricht ab,
                                       wenn noch etwas Noetiges fehlt
"""
import hashlib
import json
import re
import shutil
import sys
from html import escape
from pathlib import Path

from pixelzeichen import icon

WURZEL = Path(__file__).resolve().parent
DIST = WURZEL / "dist"
RELEASE = "--veroeffentlichen" in sys.argv


def data(name):
    return json.loads((WURZEL / "inhalt" / name).read_text(encoding="utf-8"))


def fill(template, values):
    text = (WURZEL / "vorlagen" / template).read_text(encoding="utf-8")
    text = re.sub(r"\{\{(\w+)\}\}", lambda m: values[m.group(1)], text)
    return text


def project_html(p):
    extra = f' <span class="zusatz">{escape(p["zusatz"])}</span>' if p.get("zusatz") else ""
    return (f'<li id="p-{p["id"]}"><h4>{escape(p["name"])}{extra}</h4>'
            f'<p>{escape(p["text"])}</p>'
            f'<p class="fakten"><span class="stand">{escape(p["stand"])}</span> '
            f'<span>{escape(p["technik"])}</span></p></li>')


def groups_html(groups):
    return "\n".join(
        f'<section class="gruppe"><h3>{escape(g["titel"])}</h3><ul>'
        + "\n".join(project_html(p) for p in g["projekte"]) + "</ul></section>"
        for g in groups)


def scenes_html(scenes, projects):
    out = []
    for i, s in enumerate(scenes):
        p = projects[s["projekt"]]
        on = i == 0
        out.append(
            f'<button class="modul {s["farbe"]}" role="tab" id="m-{s["id"]}" data-szene="{s["id"]}" '
            f'aria-controls="buehne" aria-selected="{str(on).lower()}" tabindex="{0 if on else -1}" '
            f'data-stand="{escape(p["stand"])}" data-text="{escape(p["text"])}">'
            f'<span class="etikett"><b>{escape(p["name"])}</b><span>{escape(s["tat"])}</span></span></button>')
    return "\n".join(out)


def card_html(card):
    out = []
    for i, block in enumerate(card["bloecke"]):
        rows = "".join(f"<div><dt>{escape(k)}</dt><dd>{escape(v)}</dd></div>" for k, v in block["zeilen"])
        out.append(f'<h3>{escape(block["titel"])}</h3><dl>{rows}</dl>')
    return "\n".join(out)


def soon_html(soon, projects):
    p = projects.get(soon["projekt"])
    if not p:
        return ""
    pictures = "".join(
        f'<img class="{s}" src="bilder/hof/titel_{s}.webp" width="640" height="326" loading="lazy" alt="{escape(soon["bild_text"])}">'
        for s in ("winter", "spring"))
    return (f'<section class="bald" aria-labelledby="t-bald"><div class="titelbild">{pictures}</div>'
            f'<div class="ansage"><h2 id="t-bald">{escape(soon["titel"])}</h2>'
            f'<p><b>{escape(p["name"])}</b></p><p>{escape(p["text"])}</p>'
            f'<p class="fakten">{escape(soon["zusatz"])}</p></div></section>')


def imprint_html(imprint, github):
    if not imprint["freigegeben"] and imprint["spaeter"]:
        return ('<p>Diese Seite geh&ouml;rt FiveHyperion. Die vollst&auml;ndigen Angaben folgen.</p>'
                f'<p>Du erreichst mich &uuml;ber <a href="{escape(github)}">GitHub</a>.</p>')
    if not imprint["freigegeben"]:
        return '<p class="fehlt">Entwurf: Die Angaben fehlen noch.</p>'
    lines = [imprint["name"], *imprint["anschrift"]]
    return ("<address>" + "<br>".join(escape(x) for x in lines) + "</address>"
            + f'<p>E-Mail: <a href="mailto:{escape(imprint["email"])}">{escape(imprint["email"])}</a></p>')


def main():
    site, content, card = data("seite.json"), data("projekte.json"), data("karte.json")
    groups, scenes = content["gruppen"], content["szenen"]
    if RELEASE:
        for g in groups:
            g["projekte"] = [p for p in g["projekte"] if p["freigegeben"]]
        groups = [g for g in groups if g["projekte"]]
        released = {p["id"] for g in groups for p in g["projekte"]}
        scenes = [s for s in scenes if s["projekt"] in released]
        if not scenes:
            sys.exit("Abbruch: keine Szene freigegeben (inhalt/projekte.json).")
        if not (site["impressum"]["freigegeben"] or site["impressum"]["spaeter"]):
            sys.exit("Abbruch: Impressum nicht freigegeben (inhalt/seite.json).")
    projects = {p["id"]: p for g in groups for p in g["projekte"]}
    first = projects[scenes[0]["projekt"]]
    portrait = json.loads((WURZEL / "statisch/bilder/portraet.json").read_text(encoding="utf-8"))

    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(WURZEL / "statisch", DIST)
    if RELEASE:  # Dateien nicht gezeigter Szenen bleiben draussen
        shown = {s["id"] for s in scenes}
        for s in content["szenen"]:
            if s["id"] not in shown:
                (DIST / f"js/{s['id']}.js").unlink()
                shutil.rmtree(DIST / "bilder" / s["id"], ignore_errors=True)

    stamp = hashlib.sha256()
    for f in sorted(DIST.rglob("*")):
        if f.is_file():
            stamp.update(f.read_bytes())
    url = site["adresse"]
    values = {
        "titel": escape(site["titel"]),
        "ueberschrift": escape(site["ueberschrift"]),
        "beschreibung": escape(site["beschreibung"]),
        "github": escape(site["github"]),
        "kanonisch": f'<link rel="canonical" href="{escape(url)}">' if url else "",
        "module": scenes_html(scenes, projects),
        "szene_name": escape(first["name"]),
        "szene_stand": escape(first["stand"]),
        "szene_text": escape(first["text"]),
        "bald": soon_html(content["bald"], projects),
        "karte": card_html(card),
        "portraet": escape("\n".join(portrait["dunkel"][0])),
        "projekte": groups_html(groups),
        "impressum": imprint_html(site["impressum"], site["github"]),
        "hosting": (WURZEL / "vorlagen" / f"hosting-{site['hosting']}.html").read_text(encoding="utf-8"),
        "z_jahreszeit": icon("fruehling", "spring") + icon("sonne", "summer") + icon("herbst", "autumn") + icon("winter"),
        "z_pause": icon("pause") + icon("los"),
        "stand": stamp.hexdigest()[:10],
    }
    for page in ("index", "impressum", "datenschutz", "404"):
        (DIST / f"{page}.html").write_text(fill(f"{page}.html", values), encoding="utf-8")
    (DIST / ".nojekyll").write_text("", encoding="utf-8")
    size = sum(f.stat().st_size for f in DIST.rglob("*") if f.is_file())
    print(f"dist/ gebaut: {len(projects)} Projekte, {len(scenes)} Szenen, {size // 1024} KB"
          + ("" if RELEASE else " (Entwurf, nicht zum Veroeffentlichen)"))


if __name__ == "__main__":
    main()
