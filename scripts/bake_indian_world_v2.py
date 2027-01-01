"""Bake rich authentic Indian urban facades, alpha-cutout neem foliage,
Indian Railways yellow/black station boards, striped shop awnings,
cross-braced OHE steel lattice truss, and richer coach livery textures.
"""
from __future__ import annotations

import math
import pathlib
import random
from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "textures"
OUT.mkdir(parents=True, exist_ok=True)


def clamp8(v: float) -> int:
    return 0 if v <= 0 else 255 if v >= 255 else int(v)


def bake_indian_facade(name: str, wall_rgb: tuple[int, int, int], trim_rgb: tuple[int, int, int], shop_colors: list[tuple[int, int, int]], seed: int) -> None:
    sz = 512
    rng = random.Random(seed)
    img = Image.new("RGB", (sz, sz), wall_rgb)
    draw = ImageDraw.Draw(img)

    # Subtle weathered plaster blotches & rain streaks
    for _ in range(1400):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(6, 28)
        d = rng.randint(-20, 14)
        c = tuple(clamp8(wall_rgb[i] + d) for i in range(3))
        draw.ellipse([x - r, y - r, x + r, y + r], fill=c)
    for _ in range(55):
        sx = rng.randint(0, sz - 1)
        sy = rng.randint(0, sz // 2)
        ln = rng.randint(40, 180)
        sc = tuple(clamp8(c - 22) for c in wall_rgb)
        draw.line([(sx, sy), (sx, min(sz - 1, sy + ln))], fill=sc, width=rng.choice([1, 2]))

    # 4 apartment floors + ground floor shops
    floors = 4
    fh = 98
    for fl in range(floors):
        y_top = fl * fh
        # Concrete floor slab cornice ledge + drop shadow
        draw.rectangle([0, y_top, sz, y_top + 10], fill=trim_rgb)
        draw.rectangle([0, y_top + 10, sz, y_top + 17], fill=tuple(clamp8(c - 44) for c in wall_rgb))

        for col in range(4):
            wx = col * 128 + 20
            wy = y_top + 26
            ww, wh = 86, 60

            # Recessed dark balcony alcove / window frame
            draw.rectangle([wx - 4, wy - 4, wx + ww + 4, wy + wh + 6], fill=trim_rgb)
            draw.rectangle([wx, wy, wx + ww, wy + wh], fill=(22, 30, 42))

            # Subtle interior curtain / warm room glow variation
            if rng.random() > 0.55:
                glow = (232, 178, 92) if rng.random() > 0.3 else (196, 152, 108)
                draw.rectangle([wx + 8, wy + 8, wx + ww - 8, wy + wh - 12], fill=glow)
            else:
                draw.rectangle([wx + 6, wy + 6, wx + ww // 2 - 4, wy + wh - 8], fill=(42, 62, 86))
                draw.rectangle([wx + ww // 2 + 4, wy + 6, wx + ww - 6, wy + wh - 8], fill=(28, 42, 60))

            # Balcony metal railing bars
            ry = wy + wh - 18
            draw.rectangle([wx - 2, ry, wx + ww + 2, ry + 3], fill=(46, 52, 60))
            for bx in range(wx + 2, wx + ww, 10):
                draw.line([(bx, ry), (bx, wy + wh + 2)], fill=(38, 44, 52), width=2)

            # Split AC outdoor condenser box mounted beside some windows
            if rng.random() > 0.52:
                ax = wx + ww + 8
                ay = wy + 34
                if ax + 22 < sz:
                    draw.rectangle([ax, ay, ax + 22, ay + 18], fill=(214, 218, 222), outline=(92, 98, 106))
                    draw.ellipse([ax + 4, ay + 3, ax + 16, ay + 15], fill=(64, 68, 76))

    # Ground floor colorful Indian street shops (shutters + painted signage + awnings)
    gy = floors * fh
    draw.rectangle([0, gy, sz, gy + 12], fill=trim_rgb)
    for col in range(3):
        sx = col * 170 + 8
        sw = 154
        scol = shop_colors[col % len(shop_colors)]
        # Vivid shop signboard band
        draw.rectangle([sx, gy + 12, sx + sw, gy + 36], fill=scol, outline=(28, 24, 20), width=2)
        draw.rectangle([sx + 16, gy + 20, sx + sw - 16, gy + 28], fill=(250, 244, 222))
        # Corrugated metal shop shutter / warm interior
        if rng.random() > 0.35:
            draw.rectangle([sx + 6, gy + 38, sx + sw - 6, sz - 4], fill=(120, 126, 134))
            for ly in range(gy + 44, sz - 6, 8):
                draw.line([(sx + 6, ly), (sx + sw - 6, ly)], fill=(76, 82, 90), width=2)
        else:
            draw.rectangle([sx + 6, gy + 38, sx + sw - 6, sz - 4], fill=(56, 38, 24))
            draw.rectangle([sx + 20, gy + 50, sx + sw - 20, gy + 82], fill=(238, 186, 102))

    img.save(OUT / f"{name}.png")


def bake_neem_foliage() -> None:
    """Alpha-cutout lush sunlit Indian neem/banyan leaf cluster card."""
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(7123)

    cx, cy = sz * 0.5, sz * 0.52
    # Branch veins fanning outward
    for a_deg in range(0, 360, 40):
        a = math.radians(a_deg + rng.uniform(-10, 10))
        ln = rng.uniform(115, 195)
        draw.line([(cx, cy), (cx + math.cos(a) * ln, cy + math.sin(a) * ln)], fill=(66, 48, 30, 255), width=6)

    leaf_colors = [
        (36, 94, 38, 255),
        (52, 122, 44, 255),
        (74, 146, 52, 255),
        (98, 166, 62, 255),
        (28, 76, 34, 255),
        (124, 184, 72, 245)  # sunlit warm upper tip leaves
    ]
    for _ in range(420):
        ang = rng.uniform(0, math.tau)
        dist = math.sqrt(rng.random()) * 212
        lx = cx + math.cos(ang) * dist
        ly = cy + math.sin(ang) * dist * 0.92
        la = ang + rng.uniform(-0.8, 0.8)
        lw = rng.uniform(18, 34)
        lh = rng.uniform(8, 15)
        pts = [
            (lx - math.cos(la) * lw, ly - math.sin(la) * lw),
            (lx - math.sin(la) * lh, ly + math.cos(la) * lh),
            (lx + math.cos(la) * lw, ly + math.sin(la) * lw),
            (lx + math.sin(la) * lh, ly - math.cos(la) * lh),
        ]
        # Brighter leaves toward top/sun
        col = leaf_colors[5] if ly < sz * 0.34 and rng.random() > 0.4 else rng.choice(leaf_colors[:5])
        draw.polygon(pts, fill=col)

    img.save(OUT / "neem_foliage_rgba.png")


def bake_station_board(filename: str, name: str, sub: str) -> None:
    w, h = 512, 128
    img = Image.new("RGB", (w, h), (242, 194, 32))
    draw = ImageDraw.Draw(img)
    draw.rectangle([4, 4, w - 5, h - 5], outline=(24, 24, 28), width=6)
    draw.rectangle([12, 12, w - 13, h - 13], outline=(24, 24, 28), width=2)
    # Clean bold block text centered
    draw.text((w // 2, 46), name, fill=(18, 18, 22), anchor="mm", font_size=44)
    draw.text((w // 2, 92), sub, fill=(38, 34, 28), anchor="mm", font_size=22)
    img.save(OUT / filename)


def bake_steel_truss_rgba() -> None:
    """Alpha-cutout cross-braced Indian Railway OHE steel lattice girder."""
    w, h = 512, 96
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    col = (94, 106, 118, 255)
    hi = (152, 164, 178, 255)
    draw.rectangle([0, 0, w, 12], fill=col)
    draw.rectangle([0, 2, w, 6], fill=hi)
    draw.rectangle([0, h - 12, w, h], fill=col)
    step = 64
    for x in range(0, w, step):
        draw.line([(x, 6), (x + step, h - 6)], fill=col, width=7)
        draw.line([(x + step, 6), (x, h - 6)], fill=col, width=7)
        draw.rectangle([x - 3, 0, x + 3, h], fill=col)
    img.save(OUT / "steel_truss_rgba.png")


def bake_richer_coach_blue() -> None:
    """Deep high-contrast photorealistic Indian Railways royal blue express coach."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (16, 48, 118))
    draw = ImageDraw.Draw(img)
    # Crisp sky-blue window band + warm ivory accent stripes + saffron pinstripe
    draw.rectangle([0, 62, w, 148], fill=(38, 108, 196))
    draw.rectangle([0, 50, w, 60], fill=(242, 232, 202))
    draw.rectangle([0, 150, w, 160], fill=(242, 232, 202))
    draw.rectangle([0, 162, w, 170], fill=(232, 110, 22))
    # Corrugated steel shadow ribs
    for ry in range(178, 236, 9):
        draw.line([(0, ry), (w, ry)], fill=(8, 26, 72), width=2)
        draw.line([(0, ry + 2), (w, ry + 2)], fill=(28, 72, 152), width=1)
    # Dark skirt & roof trim
    draw.rectangle([0, 0, w, 18], fill=(56, 62, 72))
    draw.rectangle([0, 234, w, h], fill=(24, 26, 32))
    # Barred coach windows with rich dark glass & warm amber interior reflection
    for wx in range(26, w - 34, 62):
        draw.rounded_rectangle([wx, 72, wx + 46, 138], radius=6, fill=(14, 22, 34), outline=(212, 220, 232), width=3)
        draw.rectangle([wx + 6, 80, wx + 40, 102], fill=(218, 174, 102))
        for by in (94, 110, 126):
            draw.line([(wx + 2, by), (wx + 44, by)], fill=(188, 198, 210), width=2)
    # Bright safety-yellow door handles/stripe
    draw.rectangle([4, 28, 20, 232], fill=(238, 186, 32))
    draw.rectangle([w - 20, 28, w - 4, 232], fill=(238, 186, 32))
    img.save(OUT / "indian_coach_blue.png")


def bake_richer_vande_bharat() -> None:
    """Crisp high-contrast Vande Bharat stainless white / obsidian glass / saffron livery."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (224, 230, 238))
    draw = ImageDraw.Draw(img)
    # Subtle brushed stainless gradient sheen
    for y in range(h):
        d = int(math.sin((y / h) * math.pi) * 18)
        if y < 60 or y > 192:
            draw.line([(0, y), (w, y)], fill=(clamp8(208 + d), clamp8(216 + d), clamp8(226 + d)))
    # Continuous glossy obsidian tinted window ribbon
    draw.rectangle([0, 62, w, 148], fill=(12, 18, 28))
    for wx in range(0, w, 86):
        draw.rectangle([wx, 62, wx + 10, 148], fill=(28, 36, 48))
        draw.line([(wx + 22, 68), (wx + 60, 142)], fill=(72, 108, 148), width=4)
        draw.line([(wx + 32, 68), (wx + 70, 142)], fill=(128, 168, 210), width=2)
    # Vibrant saffron & cobalt speed stripes
    draw.rectangle([0, 154, w, 176], fill=(242, 108, 18))
    draw.rectangle([0, 178, w, 194], fill=(16, 68, 164))
    draw.rectangle([0, 214, w, h], fill=(56, 64, 76))
    # Automated sliding door outline
    draw.rectangle([226, 54, 286, 228], fill=(208, 218, 228), outline=(64, 74, 88), width=3)
    draw.rectangle([238, 72, 274, 140], fill=(16, 24, 36))
    img.save(OUT / "vande_bharat_side.png")


def main() -> None:
    print("Baking Indian Subway v2 ultra-detailed textures...")
    bake_indian_facade(
        "facade_ochre", (218, 172, 108), (238, 224, 196),
        [(196, 46, 36), (22, 98, 176), (34, 134, 68)], seed=101
    )
    bake_indian_facade(
        "facade_terracotta", (196, 118, 92), (232, 212, 192),
        [(232, 154, 26), (18, 112, 124), (176, 42, 62)], seed=202
    )
    bake_indian_facade(
        "facade_teal", (118, 162, 164), (228, 232, 228),
        [(224, 96, 28), (34, 76, 158), (208, 168, 30)], seed=303
    )
    bake_neem_foliage()
    bake_station_board("station_dadar.png", "DADAR JN.", "CENTRAL & WESTERN  •  MUMBAI")
    bake_station_board("station_rajiv.png", "RAJIV CHOWK", "METRO CORRIDOR  •  NEW DELHI")
    bake_steel_truss_rgba()
    bake_richer_coach_blue()
    bake_richer_vande_bharat()
    print("Done! v2 textures baked.")


if __name__ == "__main__":
    main()
