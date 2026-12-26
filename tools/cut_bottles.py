# Cuts the bottles out of the product photos (images/<id>.jpg, 1500 x 2000, all shot from the same place) and lays the pictures of the shop.
# usage: python3 tools/cut_bottles.py      (needs Pillow)   writes images/bottles/
from PIL import Image, ImageDraw, ImageFilter
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + "/images/bottles"; S = 4
IDS = ["blanc-royal", "reve-paradoxe", "noir-prestige", "rouge-absolu", "bleu-eternel"]
GROUND, SHADOW = (181, 164, 222), (59, 7, 24)
TINT = {p["id"]: tuple(bytes.fromhex(p["tint"][1:])) for p in json.load(open(ROOT + "/products.json")) if "tint" in p}
os.makedirs(OUT, exist_ok=True)

def cut(i):
    im = Image.open(f"{ROOT}/images/{i}.jpg").convert("RGB"); assert im.size == (1500, 2000), im.size
    m = Image.new("L", (520 * S, 900 * S), 0); d = ImageDraw.Draw(m); f = lambda a, b, c, e: [(a - 490) * S, (b - 379) * S, (c - 490) * S, (e - 379) * S]
    d.rounded_rectangle(f(626, 381, 874, 597), 7 * S, fill=255); d.rectangle(f(668, 590, 831, 640), fill=255); d.rounded_rectangle(f(491, 638, 1009, 1277), 9 * S, fill=255)
    c = im.crop((490, 379, 1010, 1279)); c.putalpha(m.resize((520, 900), Image.LANCZOS)); return c

def put(base, b, cx, cy, h, a):
    b = b.resize((round(520 * h / 900), h), Image.LANCZOS).rotate(a, Image.BICUBIC, expand=True); x, y = round(cx - b.width / 2), round(cy - b.height / 2)
    sh = Image.new("RGBA", base.size, SHADOW + (0,)); k = Image.new("L", base.size, 0); k.paste(b.getchannel("A").point(lambda v: v * 95 // 255), (x, y + h // 26)); sh.putalpha(k.filter(ImageFilter.GaussianBlur(h / 26)))
    base.alpha_composite(sh); base.alpha_composite(b, (x, y))

def fan(w, h, bh, step, ground=None):
    im = Image.new("RGBA", (w, h), (ground or GROUND) + (255 if ground else 0,))
    for n in (0, 4, 1, 3, 2):
        k = n - 2; put(im, bottles[ORDER[n]], w / 2 + k * step, h * .47 + abs(k) * abs(k) * bh * .03, bh, -k * 7)
    return im

bottles = {i: cut(i) for i in IDS}; ORDER = ["bleu-eternel", "reve-paradoxe", "blanc-royal", "rouge-absolu", "noir-prestige"]
for i, b in bottles.items():
    b.save(f"{OUT}/{i}.webp", quality=88, method=6)
    t = Image.new("RGBA", (900, 1200), TINT.get(i, GROUND) + (255,)); put(t, b, 450, 610, 900, -5); t.convert("RGB").save(f"{OUT}/{i}-tile.webp", quality=84, method=6)
s = fan(1800, 1000, 680, 285); s.save(f"{OUT}/set.webp", quality=86, method=6)
fan(900, 1200, 520, 135, GROUND).convert("RGB").save(f"{OUT}/set-tile.webp", quality=84, method=6)
