# Doku der Webseite

## Was wo steht

| Ich will ... | Datei |
|---|---|
| einen Spielnamen oder Text ändern | `inhalt/projekte.json` |
| Überschrift, Adresse oder Impressum ändern | `inhalt/seite.json` |
| das Aussehen ändern | `statisch/stil.css` |
| eine Szene ändern | `statisch/js/<szene>.js` |
| Zahlen der Profilkarte holen | `python werkzeuge/karte_holen.py` |
| neue Grafik aus dem Spiel holen | `python werkzeuge/sprites_packen.py <Ordner>` |

Den Namen des Farming-Spiels gibt es genau einmal: Feld `name` beim Projekt
`hof`. Er steht außerdem im Titelbild: bei einem neuen Namen das neue Bild mit
`werkzeuge/titelbild_holen.py` holen.

## Aufbau

- `bauen.py` füllt `vorlagen/` mit `inhalt/` und legt alles in `dist/`.
- `buehne.js` kennt Größe, Takt und Eingaben; jede Szene liefert `resize`,
  `update`, `draw`, `pointer` und `key`. Eine Szene lädt erst, wenn sie
  gewählt wird. Außer Sicht steht alles still.
- Solange niemand spielt, spielen die Szenen sich selbst.

## Umzug auf den eigenen Server

In `inhalt/seite.json` `hosting` auf `eigener-server` stellen,
`python bauen.py --veroeffentlichen` laufen lassen und den Inhalt von `dist/`
in den Ordner des Webservers kopieren. Für frische Zahlen `karte_holen.py` und
`bauen.py` einmal am Tag starten.
