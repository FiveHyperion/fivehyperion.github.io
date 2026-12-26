# Changelog

## 2026-12-26 04:03 - Online

- Die Seite läuft auf https://fivehyperion.github.io/ und ist in meinem
  GitHub-Profil verlinkt. `docs/VERIFIKATION.md` nachgezogen.
- Geprüft: `pruefen.py` gut.

## 2026-12-26 03:50 - Coming Soon

- Neuer Bereich "Coming Soon" mit dem Titelbild, im Winter verschneit, sonst
  im Frühling (`werkzeuge/titelbild_holen.py`, Feld `bald` in
  `inhalt/projekte.json`).
- Die Seite geht zuerst ohne Impressum-Angaben online (`spaeter` in
  `inhalt/seite.json`). Sie folgen nach der Gewerbeanmeldung.

## 2026-12-26 03:28 - Projekte freigegeben

- 14 Projekte, die Spielgrafik und ein öffentliches Repo sind freigegeben.
  Offen ist nur das Impressum.
- Geprüft: `pruefen.py` gut.

## 2026-12-26 03:19 - Scheune steht nicht mehr auf dem Feld

- Bei mittlerer Fensterbreite lag die Scheune über dem Feld. Das Feld wird
  jetzt schmaler (9, 7 oder 5 Kacheln), der Hinweis steht dort oben.
- Neu: `node werkzeuge/pruefe_hof.mjs` rechnet 33750 Fenstergrößen durch.
- Geprüft: 0 Fehler, dazu 660, 805, 1024 und 1920 Pixel Breite angesehen.

## 2026-12-26 03:13 - Knöpfe im Pixel-Stil

- Tag und Nacht ist jetzt ein kleiner Himmel mit Sonne und Mond. Jahreszeit
  und Anhalten sitzen als Tasten mit Bild auf der Bühne (`pixelzeichen.py`).
- Geprüft: `pruefen.py` gut, 1440x900 und 390x844 im Browser angesehen.

## 2026-12-26 03:03 - Erste lokale Fassung

- Bühne mit vier Szenen (Hof, Dudelmon, FiveCrusch, sternbild), Profilkarte
  mit drehendem Porträt, Projektübersicht, Impressum und Datenschutz.
- Bauskript mit Freigabe-Sperre, Prüfskript, Ablauf für GitHub Pages.
- Geprüft: siehe `VERIFIKATION.md`.
