"""Holt die Titelbilder fuer den Bereich "Coming Soon" und schneidet die Zeile
"Beliebige Taste" unten ab. Aufruf: python werkzeuge/titelbild_holen.py <Ordner>
Der Ordner ist assets/vorschau/titel im Spiel. Braucht Pillow.
"""
import sys
from pathlib import Path

from PIL import Image

ZIEL = Path(__file__).resolve().parent.parent / "statisch" / "bilder" / "hof"
for name, source in {"titel_winter": "titel_winter_red.png", "titel_spring": "titel_spring_wreath.png"}.items():
    image = Image.open(Path(sys.argv[1]) / source).convert("RGB")
    image.crop((0, 0, 640, 326)).save(ZIEL / f"{name}.webp", "WEBP", lossless=True, quality=60, method=3)
    print(name, image.size, (ZIEL / f"{name}.webp").stat().st_size // 1024, "KB")
