"""Packt eine kleine Auswahl der Spielgrafik fuer die Szene "Hof".

Liest nur aus dem Spielordner und schreibt nach statisch/bilder/hof/.
Aufruf:  python werkzeuge/sprites_packen.py <Ordner game/assets/sprites>
Braucht Pillow. Nur noetig, wenn sich die Grafik im Spiel aendert.
"""
import json
import random
import sys
from pathlib import Path

from PIL import Image

QUELLE = Path(sys.argv[1])
ZIEL = Path(__file__).resolve().parent.parent / "statisch" / "bilder" / "hof"
SEASONS = ["spring", "summer", "autumn", "winter"]
BARN_W, BARN_H = 304, 236
TREES = [("apple", "a"), ("maple", "a"), ("birch", "a"), ("pine", "a")]
CROPS = {
    "spring": ["radish", "pea"],
    "summer": ["tomato", "carrot"],
    "autumn": ["pumpkin", "carrot"],
    "winter": ["kale", "heavyheart"],
}
CROP_W, CROP_H, CROP_ROOT = 64, 72, (32, 56)
VARIANTS = 4
DOG_TAGS = ["side_idle", "side_run", "side_sniff", "side_sit", "side_wag",
            "down_run", "up_run"]
HEN_TAGS = ["side_eat", "side_walk", "side_run"]


def read(path):
    return Image.open(QUELLE / path).convert("RGBA")


def save(image, name):
    path = ZIEL / name
    image.save(path, "WEBP", lossless=True, quality=60, method=3)
    print(f"{name:24} {image.width}x{image.height} {path.stat().st_size // 1024} KB")


def faded(image, opacity):
    out = image.copy()
    out.putalpha(image.getchannel("A").point(lambda a: int(a * opacity)))
    return out


def barn(season):
    col = SEASONS.index(season)
    box = (col * BARN_W, 0, (col + 1) * BARN_W, BARN_H * 4)
    save(read("homestead/barn.png").crop(box), f"scheune_{season}.webp")


def trees(season):
    sheet = Image.new("RGBA", (128 * len(TREES), 160))
    for i, (kind, form) in enumerate(TREES):
        base = f"trees/{kind}/{form}"
        cell = Image.new("RGBA", (128, 160))
        cell.alpha_composite(faded(read(f"{base}_shadow.png").crop((0, 0, 128, 160)), 0.25))
        cell.alpha_composite(read(f"{base}_{season}_trunk.png").crop((0, 0, 128, 160)))
        cell.alpha_composite(read(f"{base}_{season}_crown.png").crop((0, 0, 128, 160)))
        sheet.alpha_composite(cell, (128 * i, 0))
    save(sheet, f"baeume_{season}.webp")


def meadow(season):
    """Eine Kachel 256x256 aus Wiesenkacheln, nahtlos wiederholbar."""
    source = read(f"tiles/grass_{season}.png")
    rng = random.Random(7)
    sheet = Image.new("RGBA", (256, 256))
    for y in range(8):
        for x in range(8):
            variant = rng.choices(range(6), [60, 60, 60, 50, 45, 14])[0]
            column = variant + 8 * ((x + y) % 2)
            sheet.paste(source.crop((column * 32, 0, column * 32 + 32, 32)), (x * 32, y * 32))
    save(sheet, f"wiese_{season}.webp")


def crops(season):
    """Zeilen: Sorte * 5 + Stufe, Spalten: Fassungen."""
    sheet = Image.new("RGBA", (CROP_W * VARIANTS, CROP_H * 10))
    for c, name in enumerate(CROPS[season]):
        meta = json.loads((QUELLE / f"crops/varianten/{name}.json").read_text(encoding="utf-8"))
        (w, h), (rx, ry) = meta["frame"], meta["root"]
        fresh = read(f"crops/varianten/{meta['layers']['fresh']['file']}")
        shadow = read(f"crops/varianten/{meta['layers']['shadow']['file']}")
        for stage in range(5):
            for v in range(VARIANTS):
                box = (v * w, stage * h, (v + 1) * w, (stage + 1) * h)
                cell = faded(shadow.crop(box), meta["shadow_opacity"])
                cell.alpha_composite(fresh.crop(box))
                at = (v * CROP_W + CROP_ROOT[0] - rx,
                      (c * 5 + stage) * CROP_H + CROP_ROOT[1] - ry)
                sheet.paste(cell, at, cell)
    save(sheet, f"pflanzen_{season}.webp")


def field(columns, rows, name):
    meta = json.loads((QUELLE / "tiles/field_tilled.json").read_text(encoding="utf-8"))
    source = read("tiles/field_tilled.png")
    bits = meta["bits"]
    around = {"n": (0, -1), "e": (1, 0), "s": (0, 1), "w": (-1, 0),
              "ne": (1, -1), "se": (1, 1), "sw": (-1, 1), "nw": (-1, -1)}
    rng = random.Random(3)
    sheet = Image.new("RGBA", (columns * 32, rows * 32))
    for y in range(rows):
        for x in range(columns):
            inside = {k for k, (dx, dy) in around.items()
                      if 0 <= x + dx < columns and 0 <= y + dy < rows}
            mask = sum(bits[k] for k in inside
                       if len(k) == 1 or (k[0] in inside and k[1] in inside))
            place = x % 2 + 2 * (y % 2)
            fits = [t for t in meta["tiles"] if t[2] == mask and t[3] == 1 and t[4] == place]
            fits = fits or [t for t in meta["tiles"] if t[2] == mask and t[3] == 1]
            tile = rng.choice(fits)
            box = (tile[0] * 32, tile[1] * 32, tile[0] * 32 + 32, tile[1] * 32 + 32)
            sheet.paste(source.crop(box), (x * 32, y * 32))
    save(sheet, name)


def animal(name, tags):
    meta = json.loads((QUELLE / f"animals/{name}.json").read_text(encoding="utf-8"))
    source = read(f"animals/{name}.png")
    spans = {t["name"]: (t["from"], t["to"]) for t in meta["meta"]["frameTags"]}
    w, h = meta["frames"][0]["frame"]["w"], meta["frames"][0]["frame"]["h"]
    longest = max(spans[t][1] - spans[t][0] + 1 for t in tags)
    sheet = Image.new("RGBA", (w * longest, h * len(tags)))
    info = {"w": w, "h": h, "tags": {}}
    for row, tag in enumerate(tags):
        first, last = spans[tag]
        times = []
        for i in range(first, last + 1):
            f = meta["frames"][i]
            r = f["frame"]
            sheet.paste(source.crop((r["x"], r["y"], r["x"] + w, r["y"] + h)), ((i - first) * w, row * h))
            times.append(f["duration"])
        info["tags"][tag] = {"row": row, "times": times}
    save(sheet, f"{name}.webp")
    return info


if __name__ == "__main__":
    ZIEL.mkdir(parents=True, exist_ok=True)
    for s in SEASONS:
        barn(s)
        trees(s)
        meadow(s)
        crops(s)
    # leuchtende Fenster, fuer die oberen zwei Ausbaustufen gleich
    save(read("homestead/barn_night.png").crop((0, BARN_H * 3, BARN_W, BARN_H * 4)), "licht.webp")
    field(9, 6, "acker_breit.webp")
    field(8, 4, "acker_schmal.webp")
    tiere = {"dog": animal("farm_dog", DOG_TAGS), "hen": animal("hen", HEN_TAGS)}
    (ZIEL / "tiere.json").write_text(json.dumps(tiere), encoding="utf-8")
