"""Bake high-resolution real-world PBR textures for Dilli Chai Lab (Schedule-I style empire sim):
- Weathered Old Delhi sandstone cobblestone slabs (albedo + normal + roughness)
- Authentic flaking lime-plaster haveli walls in ochre, terracotta & cream + rough trowel normal
- Rustic terracotta courtyard/kitchen floor tiles (albedo + normal)
- Aged sheesham/teak carved wood grain (albedo + normal)
- Rich dark damp potting soil (albedo + normal)
- Lush alpha-cutout mint/tulsi herb plant card
- Alpha-cutout marigold (genda phool) garland strand
- Photorealistic painted Old Delhi shop & Khari Baoli Mandi signboards
- Subtle chalkboard menu texture
"""
from __future__ import annotations

import math
import pathlib
import random
from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "textures" / "empire"
OUT.mkdir(parents=True, exist_ok=True)


def clamp8(v: float) -> int:
    return 0 if v <= 0 else 255 if v >= 255 else int(v)


def save_normal(path: pathlib.Path, h: list[float], sz: int, strength: float = 4.0) -> None:
    out = bytearray(sz * sz * 3)
    for y in range(sz):
        ym = ((y - 1) % sz) * sz
        y0 = y * sz
        yp = ((y + 1) % sz) * sz
        for x in range(sz):
            xm = (x - 1) % sz
            xp = (x + 1) % sz
            dx = (h[ym + xp] + 2 * h[y0 + xp] + h[yp + xp]) - (h[ym + xm] + 2 * h[y0 + xm] + h[yp + xm])
            dy = (h[yp + xm] + 2 * h[yp + x] + h[yp + xp]) - (h[ym + xm] + 2 * h[ym + x] + h[ym + xp])
            nx, ny, nz = -dx * strength, -dy * strength, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            i = (y0 + x) * 3
            out[i] = clamp8((nx * inv * 0.5 + 0.5) * 255)
            out[i + 1] = clamp8((ny * inv * 0.5 + 0.5) * 255)
            out[i + 2] = clamp8((nz * inv * 0.5 + 0.5) * 255)
    Image.frombytes("RGB", (sz, sz), bytes(out)).save(path)


def bake_cobblestone() -> None:
    sz = 512
    rng = random.Random(9001)
    img = Image.new("RGB", (sz, sz), (64, 58, 52))
    h_img = Image.new("L", (sz, sz), 36)
    r_img = Image.new("L", (sz, sz), 228)
    d = ImageDraw.Draw(img)
    hd = ImageDraw.Draw(h_img)
    rd = ImageDraw.Draw(r_img)

    rows = 8
    rh = sz // rows
    for row in range(rows):
        y0 = row * rh + 4
        y1 = (row + 1) * rh - 4
        offset = (row % 2) * 36
        x = -offset
        while x < sz:
            sw = rng.randint(58, 86)
            x0, x1 = x + 4, x + sw - 4
            # Warm sandstone / weathered granite Delhi alley tones
            tone = rng.randint(-18, 22)
            warm = rng.randint(-6, 12)
            base = (clamp8(108 + tone + warm), clamp8(98 + tone + warm // 2), clamp8(86 + tone))
            hv = rng.randint(155, 220)
            rv = rng.randint(135, 195)
            d.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=base, outline=(48, 42, 38), width=2)
            hd.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=hv)
            rd.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=rv)
            # Fine stone grain speckles
            for _ in range(28):
                px = rng.randint(x0 + 4, max(x0 + 4, x1 - 4))
                py = rng.randint(y0 + 4, max(y0 + 4, y1 - 4))
                pr = rng.randint(1, 3)
                pd = rng.randint(-18, 16)
                d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(clamp8(base[0] + pd), clamp8(base[1] + pd), clamp8(base[2] + pd)))
            x += sw

    img.save(OUT / "cobble_albedo.png")
    save_normal(OUT / "cobble_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=5.0)
    r_img.save(OUT / "cobble_rough.png")


def bake_plaster_wall(filename: str, base_rgb: tuple[int, int, int], brick_hint: bool, seed: int) -> None:
    sz = 512
    rng = random.Random(seed)
    img = Image.new("RGB", (sz, sz), base_rgb)
    h_img = Image.new("L", (sz, sz), 145)
    d = ImageDraw.Draw(img)
    hd = ImageDraw.Draw(h_img)

    # Organic weathered lime-plaster trowel blotches
    for _ in range(1800):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(8, 34)
        delta = rng.randint(-20, 18)
        col = tuple(clamp8(base_rgb[i] + delta) for i in range(3))
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
        hd.ellipse([x - r, y - r, x + r, y + r], fill=clamp8(145 + delta * 1.8))

    # Monsoon rainwater vertical patina streaks
    for _ in range(42):
        sx = rng.randint(0, sz - 1)
        sy = rng.randint(0, sz // 2)
        ln = rng.randint(60, 220)
        sc = tuple(clamp8(c - 28) for c in base_rgb)
        d.line([(sx, sy), (sx, min(sz - 1, sy + ln))], fill=sc, width=rng.choice([1, 2, 3]))

    # Subtle exposed weathered Delhi clay-brick patches
    if brick_hint:
        for _ in range(3):
            bx0, by0 = rng.randint(40, sz - 140), rng.randint(80, sz - 140)
            for row in range(4):
                for col_i in range(3):
                    x0 = bx0 + col_i * 28 + (row % 2) * 12
                    y0 = by0 + row * 14
                    bcol = (clamp8(148 + rng.randint(-15, 18)), clamp8(74 + rng.randint(-10, 12)), clamp8(56 + rng.randint(-10, 10)))
                    d.rectangle([x0, y0, x0 + 24, y0 + 11], fill=bcol, outline=(88, 72, 62))
                    hd.rectangle([x0, y0, x0 + 24, y0 + 11], fill=95)

    img.save(OUT / f"{filename}.png")
    if not (OUT / "plaster_normal.png").exists():
        save_normal(OUT / "plaster_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=3.4)


def bake_terracotta_tiles() -> None:
    sz = 512
    rng = random.Random(3033)
    img = Image.new("RGB", (sz, sz), (74, 58, 48))
    h_img = Image.new("L", (sz, sz), 50)
    d = ImageDraw.Draw(img)
    hd = ImageDraw.Draw(h_img)
    step = sz // 8
    for r in range(8):
        for c in range(8):
            x0, y0 = c * step + 3, r * step + 3
            x1, y1 = (c + 1) * step - 3, (r + 1) * step - 3
            dt = rng.randint(-18, 22)
            # Warm Old Delhi terracotta & cream checkerboard mosaic
            is_cream = (r + c) % 2 == 0
            col = (clamp8(204 + dt), clamp8(184 + dt), clamp8(148 + dt)) if is_cream else (clamp8(156 + dt), clamp8(82 + dt), clamp8(54 + dt))
            d.rounded_rectangle([x0, y0, x1, y1], radius=3, fill=col)
            hd.rounded_rectangle([x0, y0, x1, y1], radius=3, fill=200 + rng.randint(-12, 12))
    img.save(OUT / "terracotta_albedo.png")
    save_normal(OUT / "terracotta_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=3.8)


def bake_carved_wood() -> None:
    sz = 512
    rng = random.Random(4444)
    rgb = bytearray(sz * sz * 3)
    ht = [0.5] * (sz * sz)
    for y in range(sz):
        for x in range(sz):
            idx = y * sz + x
            u = x / sz
            v = y / sz
            grain = math.sin(v * 68.0 + math.sin(u * 12.0) * 1.4) * 0.5 + 0.5
            plank = 1.0 if (y % 128) > 4 else 0.25
            n = (rng.random() - 0.5) * 0.12
            val = (0.35 + grain * 0.45 + n) * plank
            ht[idx] = val
            i = idx * 3
            rgb[i] = clamp8(136 * val + 26)
            rgb[i + 1] = clamp8(84 * val + 16)
            rgb[i + 2] = clamp8(46 * val + 8)
    Image.frombytes("RGB", (sz, sz), bytes(rgb)).save(OUT / "wood_albedo.png")
    save_normal(OUT / "wood_normal.png", ht, sz, strength=3.2)


def bake_soil() -> None:
    sz = 256
    rng = random.Random(5555)
    img = Image.new("RGB", (sz, sz), (46, 32, 22))
    h_img = Image.new("L", (sz, sz), 110)
    d = ImageDraw.Draw(img)
    hd = ImageDraw.Draw(h_img)
    for _ in range(2800):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(1, 5)
        dt = rng.randint(-16, 22)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(clamp8(54 + dt), clamp8(38 + dt), clamp8(26 + dt)))
        hd.ellipse([x - r, y - r, x + r, y + r], fill=clamp8(120 + dt * 4))
    img.save(OUT / "soil_albedo.png")
    save_normal(OUT / "soil_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=4.2)


def bake_herb_sprig_rgba() -> None:
    """Realistic lush alpha-cutout mint / tulsi / adrak leafy sprig for planter pots."""
    sz = 256
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(6666)
    cx = sz // 2
    # Main curved stem
    pts = [(cx, sz - 12), (cx - 6, sz * 0.65), (cx + 4, sz * 0.35), (cx, 26)]
    d.line(pts, fill=(44, 96, 36, 255), width=6)
    for i in range(5):
        t = (i + 1) / 5.8
        sy = int(sz - 22 - t * (sz - 60))
        for side in (-1, 1):
            ang = -0.35 if side > 0 else math.pi + 0.35
            lw = rng.uniform(36, 56) * (1.15 - t * 0.55)
            lh = lw * 0.52
            tip_x = cx + side * lw
            tip_y = sy - lw * 0.28
            col = (clamp8(32 + i * 10), clamp8(116 + i * 14), clamp8(36 + i * 6), 255)
            poly = [
                (cx, sy),
                (cx + side * lw * 0.48, sy - lh),
                (tip_x, tip_y),
                (cx + side * lw * 0.48, sy + lh * 0.35),
            ]
            d.polygon(poly, fill=col)
            # Crisp central leaf vein
            d.line([(cx, sy), (tip_x, tip_y)], fill=(78, 174, 62, 235), width=2)
    img.save(OUT / "herb_sprig_rgba.png")


def bake_marigold_garland_rgba() -> None:
    """Lush festive Indian genda phool (orange/yellow marigold) hanging garland."""
    w, h = 512, 128
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(7777)
    for i in range(18):
        x = int((i + 0.5) * (w / 18))
        sag = int(math.sin((i / 17) * math.pi) * 68) + 28
        r = 18
        col = (248, 134, 18, 255) if i % 3 != 0 else (252, 198, 24, 255)
        d.ellipse([x - r, sag - r, x + r, sag + r], fill=col, outline=(182, 74, 8, 255), width=2)
        for p in range(6):
            a = rng.uniform(0, math.tau)
            d.ellipse([x + math.cos(a) * 6 - 5, sag + math.sin(a) * 6 - 5, x + math.cos(a) * 6 + 5, sag + math.sin(a) * 6 + 5], fill=(255, 172, 34, 255))
        if i % 5 == 0:
            # Tiny green mango leaf accent
            d.polygon([(x, sag + 14), (x - 8, sag + 38), (x + 8, sag + 38)], fill=(34, 118, 42, 255))
    img.save(OUT / "marigold_rgba.png")


def bake_sign(filename: str, bg: tuple[int, int, int], border: tuple[int, int, int], l1: str, l2: str) -> None:
    w, h = 512, 160
    img = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(img)
    d.rectangle([5, 5, w - 6, h - 6], outline=border, width=8)
    d.rectangle([15, 15, w - 16, h - 16], outline=border, width=2)
    d.text((w // 2, 62), l1, fill=border, anchor="mm", font_size=46)
    d.text((w // 2, 118), l2, fill=(248, 242, 224), anchor="mm", font_size=24)
    img.save(OUT / filename)


def main() -> None:
    print("Baking Dilli Chai Lab real-world PBR textures...")
    bake_cobblestone()
    bake_plaster_wall("plaster_ochre", (212, 162, 96), True, 101)
    bake_plaster_wall("plaster_terracotta", (184, 102, 74), True, 202)
    bake_plaster_wall("plaster_cream", (222, 206, 176), False, 303)
    bake_terracotta_tiles()
    bake_carved_wood()
    bake_soil()
    bake_herb_sprig_rgba()
    bake_marigold_garland_rgba()
    bake_sign("sign_chailab.png", (72, 22, 18), (246, 198, 56), "DILLI CHAI LAB", "ARTISAN MASALA  •  EST. 2027")
    bake_sign("sign_mandi.png", (18, 66, 52), (248, 204, 72), "KHARI BAOLI MANDI", "WHOLESALE SPICES & SEEDS")
    bake_sign("sign_menu.png", (28, 34, 32), (236, 188, 72), "SPECIAL BLENDS", "ADRAK • ELAICHI • KESAR • CHILI")
    print("Done! Empire PBR textures ready.")


if __name__ == "__main__":
    main()
