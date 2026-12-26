# Regelwerk - Webseite

Letzte Aktualisierung: 2026-12-26 03:03

Dieses Regelwerk konkretisiert mein portfolioweites Regelwerk.

## 1. Oberste Regel

**Auf der Seite steht nur, was ich ausdrücklich freigegeben habe.**

- Ein Projekt erscheint erst mit `"freigegeben": true` in
  `inhalt/projekte.json`. Name, Anschrift und E-Mail stehen nur im Impressum
  und nur mit `"freigegeben": true` in `inhalt/seite.json`.
- `python bauen.py --veroeffentlichen` lässt alles andere weg und bricht ab,
  wenn das Impressum fehlt. Ausnahme ist `"spaeter": true`: So habe ich die
  Seite bewusst ohne Angaben gestartet, bis das Gewerbe angemeldet ist.
- Das Repo ist öffentlich gedacht. Nicht freigegebene Einträge dürfen deshalb
  auch nicht in der Git-Geschichte stehen.

## 2. Besucher

- Keine Cookies, kein Tracking, kein Speicher im Browser, nichts von fremden
  Servern. Die Content-Security-Policy in den Vorlagen erzwingt das.
- Alles geht mit Tastatur und am Handy. Wer weniger Bewegung eingestellt hat,
  bekommt ein stehendes Bild und startet selbst.

## 3. Zeichen und Technik

- Code, Kommentare und Dateinamen nur ASCII; sichtbare Texte und Doku mit
  Umlauten. Keine Emojis, keine Gedankenstriche.
- Nur Python-Standardbibliothek zum Bauen, kein Paketmanager. Pillow braucht
  allein `werkzeuge/sprites_packen.py`.
- Alle Pfade sind relativ, damit die Seite in jedem Ordner läuft.

## 4. Git

- Ein Branch je Aufgabe, Pull Request nach `main`, nur Squash-Merge.
- Keine KI-Hinweise, keine Co-Authored-By-Zeilen.

## 5. Prüfen

- `python bauen.py`, `python werkzeuge/pruefen.py` und
  `node werkzeuge/pruefe_hof.mjs` vor jedem Commit.
- Ergebnisse stehen in `docs/VERIFIKATION.md`, Änderungen mit Zeitstempel in
  `docs/CHANGELOG.md`.
