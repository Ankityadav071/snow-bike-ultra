"""Bake weathered, real-world PBR textures for Dilli to Himalaya v3 (3 levels, 8 biomes).
Pure Python + Pillow (zero external deps).
"""
from __future__ import annotations

import math
import pathlib
import random
from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "textures" / "journey"
OUT.mkdir(parents=True, exist_ok=True)


def clamp8(v: float) -> int:
    return 0 if v <= 0 else 255 if v >= 255 else int(v)


def save_normal(path: pathlib.Path, h: list[float], sz: int, strength: float = 2.6) -> None:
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


def bake_road_roughness() -> None:
    from PIL import ImageFilter
    sz = 512
    img = Image.new("L", (sz, sz), 192)
    d = ImageDraw.Draw(img)
    rng = random.Random(5512)
    # Soft organic damp patches blurred smoothly for real photographic wet-tarmac sheen
    for _ in range(42):
        x, y = rng.randint(20, sz - 20), rng.randint(0, sz - 1)
        rx, ry = rng.randint(36, 95), rng.randint(48, 128)
        v = rng.randint(120, 175)
        d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=v)
    for tx in (int(sz * 0.29), int(sz * 0.71)):
        d.rectangle([tx - 30, 0, tx + 30, sz], fill=148)
    d.rectangle([0, 0, 28, sz], fill=232)
    d.rectangle([sz - 28, 0, sz, sz], fill=232)
    img = img.filter(ImageFilter.GaussianBlur(radius=28))
    img.save(OUT / "road_rough_wet.png")


def bake_real_road(
    name: str,
    base_rgb: tuple[int, int, int],
    edge_rgb: tuple[int, int, int],
    dash_rgb: tuple[int, int, int],
    seed: int,
    sand_drift: tuple[int, int, int] | None = None,
    cat_eyes: bool = False,
    patches: bool = True,
    norm_str: float = 1.9,
) -> None:
    sz = 512
    rng = random.Random(seed)
    rgb = bytearray(sz * sz * 3)
    ht = [0.5] * (sz * sz)
    for y in range(sz):
        wy = math.sin(y * 0.049) * 0.5 + math.cos(y * 0.11) * 0.5
        for x in range(sz):
            idx = y * sz + x
            u = x / sz
            g = rng.random()
            # Real-world twin wheel wear streaks + subtle asphalt grain
            wear = (math.exp(-((u - 0.29) ** 2) / 0.011) + math.exp(-((u - 0.71) ** 2) / 0.011)) * 16.0
            oil = math.exp(-((u - 0.5) ** 2) / 0.004) * 5.0
            noise_d = (g - 0.5) * 18.0 - wear - oil + wy * 3.0
            sp = 10 if g > 0.96 else 0
            r = base_rgb[0] + noise_d + sp
            gr = base_rgb[1] + noise_d + sp
            b = base_rgb[2] + noise_d + sp + 1
            # Optional blown desert sand encroaching from shoulders
            if sand_drift is not None:
                edge_d = min(u, 1.0 - u)
                drift = max(0.0, 1.0 - edge_d / (0.14 + 0.06 * math.sin(y * 0.037 + (0 if u < 0.5 else 2.2))))
                if drift > 0:
                    drift = min(1.0, drift * drift * (0.75 + 0.25 * g))
                    r = r * (1 - drift) + sand_drift[0] * drift
                    gr = gr * (1 - drift) + sand_drift[1] * drift
                    b = b * (1 - drift) + sand_drift[2] * drift
            ht[idx] = max(0.0, min(1.0, 0.42 + g * 0.34 - wear * 0.004))
            i = idx * 3
            rgb[i] = clamp8(r)
            rgb[i + 1] = clamp8(gr)
            rgb[i + 2] = clamp8(b)

    img = Image.frombytes("RGB", (sz, sz), bytes(rgb))
    d = ImageDraw.Draw(img)

    if patches:
        # Realistic dark tar repair patches & sealed cracks
        for _ in range(5):
            px = rng.randint(50, sz - 130)
            py = rng.randint(20, sz - 100)
            pw = rng.randint(36, 78)
            ph = rng.randint(28, 72)
            tone = rng.randint(-12, -5)
            d.rectangle(
                [px, py, px + pw, py + ph],
                fill=tuple(clamp8(base_rgb[k] + tone) for k in range(3)),
                outline=(26, 26, 28),
                width=2,
            )
        for _ in range(6):
            cx, cy = rng.randint(48, sz - 48), rng.randint(0, sz - 1)
            pts = [(cx, cy)]
            for _ in range(4):
                cx += rng.randint(-14, 14)
                cy += rng.randint(14, 28)
                pts.append((cx, cy % sz))
            d.line(pts, fill=(20, 20, 22), width=2)

    # Weathered edge shoulder lines & broken paint center dashes
    d.rectangle([12, 0, 25, sz], fill=edge_rgb)
    d.rectangle([sz - 25, 0, sz - 12, sz], fill=edge_rgb)
    for dy in range(0, sz, 128):
        d.rectangle([sz // 2 - 6, dy + 12, sz // 2 + 6, dy + 78], fill=dash_rgb)
        if cat_eyes:
            d.ellipse([sz // 2 - 4, dy + 96, sz // 2 + 4, dy + 104], fill=(255, 220, 96))
            d.ellipse([16, dy + 60, 22, dy + 66], fill=(255, 190, 52))
            d.ellipse([sz - 22, dy + 60, sz - 16, dy + 66], fill=(255, 190, 52))

    # Subtle grime specks chipping painted lines
    for _ in range(260):
        lx = rng.choice([rng.randint(12, 25), rng.randint(sz - 25, sz - 12), rng.randint(sz // 2 - 6, sz // 2 + 6)])
        ly = rng.randint(0, sz - 1)
        d.point((lx, ly), fill=base_rgb)

    img.save(OUT / f"{name}_albedo.png")
    save_normal(OUT / f"{name}_normal.png", ht, sz, strength=norm_str)


def bake_real_facade(filename: str, wall_rgb: tuple[int, int, int], trim_rgb: tuple[int, int, int], seed: int) -> None:
    sz = 512
    rng = random.Random(seed)
    img = Image.new("RGB", (sz, sz), wall_rgb)
    d = ImageDraw.Draw(img)
    # Multi-scale weathered plaster blotches
    for _ in range(1800):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(5, 30)
        dt = rng.randint(-22, 14)
        d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(clamp8(wall_rgb[i] + dt) for i in range(3)))
    # Vertical rainwater grime streaks
    for _ in range(90):
        sx = rng.randint(0, sz - 1)
        sy = rng.randint(0, sz // 2)
        slen = rng.randint(40, 180)
        d.line([(sx, sy), (sx + rng.randint(-2, 2), sy + slen)], fill=tuple(clamp8(wall_rgb[i] - 28) for i in range(3)), width=rng.randint(1, 3))
    # Lower ground-floor street dust darkening
    for y in range(340, sz):
        t = (y - 340) / (sz - 340)
        col = tuple(clamp8(wall_rgb[i] * (1 - t * 0.24)) for i in range(3))
        d.line([(0, y), (sz, y)], fill=col)

    fh = 96
    for fl in range(4):
        y_top = fl * fh
        d.rectangle([0, y_top, sz, y_top + 11], fill=trim_rgb)
        d.line([(0, y_top + 12), (sz, y_top + 12)], fill=(48, 42, 36), width=2)
        for col in range(4):
            wx, wy, ww, wh = col * 128 + 20, y_top + 25, 86, 58
            # Recessed concrete window sunshade (chhajja)
            d.rectangle([wx - 6, wy - 8, wx + ww + 6, wy - 1], fill=tuple(clamp8(trim_rgb[i] - 26) for i in range(3)))
            d.rectangle([wx - 3, wy - 1, wx + ww + 3, wy + wh + 5], fill=trim_rgb)
            d.rectangle([wx, wy, wx + ww, wy + wh], fill=(18, 26, 36))
            if rng.random() > 0.56:
                d.rectangle([wx + 8, wy + 8, wx + ww - 8, wy + wh - 12], fill=(232, 178, 92))
            else:
                d.rectangle([wx + 6, wy + 6, wx + ww // 2 - 2, wy + wh - 8], fill=(38, 60, 84))
                d.rectangle([wx + ww // 2 + 2, wy + 6, wx + ww - 6, wy + wh - 8], fill=(28, 46, 66))
            # Balcony iron grille bars
            ry = wy + wh - 20
            d.rectangle([wx - 2, ry, wx + ww + 2, ry + 3], fill=(36, 40, 46))
            for bx in range(wx + 4, wx + ww, 10):
                d.line([(bx, ry), (bx, wy + wh)], fill=(34, 38, 44), width=2)
            # Occasional outdoor AC unit box
            if rng.random() > 0.72:
                acx, acy = wx + ww - 26, wy + wh - 18
                d.rectangle([acx, acy, acx + 28, acy + 18], fill=(196, 198, 200), outline=(90, 92, 96))
                d.ellipse([acx + 4, acy + 3, acx + 16, acy + 15], fill=(42, 46, 52))

    # Realistic ground-floor Indian shop awnings & painted boards
    gy = 4 * fh
    d.rectangle([0, gy, sz, gy + 12], fill=trim_rgb)
    shops = [
        ((178, 36, 28), "CHAI & SNACKS"),
        ((18, 86, 152), "AUTO MOTORS"),
        ((24, 118, 56), "FRESH SWEETS"),
    ]
    for col in range(3):
        sx, sw = col * 170 + 6, 158
        scol, label = shops[col % 3]
        d.rectangle([sx, gy + 12, sx + sw, gy + 44], fill=scol, outline=(24, 22, 20), width=2)
        d.text((sx + sw // 2, gy + 28), label, fill=(255, 240, 186), anchor="mm", font_size=15)
        # Corrugated metal shutter door
        d.rectangle([sx + 6, gy + 46, sx + sw - 6, sz - 2], fill=(104, 110, 118))
        for sy in range(gy + 52, sz - 2, 7):
            d.line([(sx + 6, sy), (sx + sw - 6, sy)], fill=(78, 82, 90), width=2)
    img.save(OUT / f"{filename}.png")


def bake_desert_sand() -> None:
    sz = 512
    rng = random.Random(9001)
    rgb = bytearray(sz * sz * 3)
    ht = [0.5] * (sz * sz)
    for y in range(sz):
        for x in range(sz):
            idx = y * sz + x
            # Authentic wind-blown Thar desert sand ripples
            rip = math.sin((y * 0.22) + math.sin(x * 0.048) * 1.9) * 0.5 + 0.5
            g = rng.random()
            v = rip * 26.0 + (g - 0.5) * 14.0
            i = idx * 3
            rgb[i] = clamp8(212 + v)
            rgb[i + 1] = clamp8(168 + v * 0.85)
            rgb[i + 2] = clamp8(102 + v * 0.55)
            ht[idx] = max(0.0, min(1.0, rip * 0.72 + g * 0.28))
    Image.frombytes("RGB", (sz, sz), bytes(rgb)).save(OUT / "desert_sand_albedo.png")
    save_normal(OUT / "desert_sand_normal.png", ht, sz, strength=2.6)


def bake_desert_fort() -> None:
    sz = 512
    rng = random.Random(6123)
    img = Image.new("RGB", (sz, sz), (168, 124, 78))
    h_img = Image.new("L", (sz, sz), 68)
    d = ImageDraw.Draw(img)
    hd = ImageDraw.Draw(h_img)
    rows = 12
    rh = sz // rows
    for r in range(rows):
        y0, y1 = r * rh + 2, (r + 1) * rh - 2
        x = -((r % 2) * 32)
        while x < sz:
            sw = rng.randint(48, 86)
            dt = rng.randint(-18, 22)
            d.rectangle([x + 2, y0, x + sw - 2, y1], fill=(clamp8(198 + dt), clamp8(148 + dt * 0.8), clamp8(92 + dt * 0.6)))
            hd.rectangle([x + 2, y0, x + sw - 2, y1], fill=rng.randint(172, 226))
            x += sw
    img.save(OUT / "desert_fort_albedo.png")
    save_normal(OUT / "desert_fort_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=3.4)


def bake_grass_ground() -> None:
    sz = 512
    rng = random.Random(3141)
    img = Image.new("RGB", (sz, sz), (68, 108, 42))
    d = ImageDraw.Draw(img)
    for _ in range(2800):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(4, 24)
        pick = rng.random()
        if pick < 0.2:
            col = (rng.randint(86, 118), rng.randint(96, 118), rng.randint(42, 62))
        elif pick < 0.34:
            col = (rng.randint(128, 168), rng.randint(136, 152), rng.randint(52, 72))  # mustard patch tint!
        else:
            col = (rng.randint(46, 86), rng.randint(92, 134), rng.randint(32, 54))
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    img.save(OUT / "grass_ground_albedo.png")


def bake_palm_frond() -> None:
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Curved central spine
    cx = sz // 2
    d.line([(cx, sz - 12), (cx, 24)], fill=(76, 104, 38, 255), width=10)
    # Feathery radiating coconut palm leaflets
    for i in range(28):
        t = i / 27
        y = int(sz - 30 - t * (sz - 65))
        span = int(math.sin(t * math.pi) * 208) + 22
        droop = int(28 + t * 24)
        col = (34 + int(t * 28), 96 + int(t * 42), 28 + int(t * 14), 255)
        d.polygon([(cx, y - 5), (cx - span, y + droop), (cx, y + 6)], fill=col)
        d.polygon([(cx, y - 5), (cx + span, y + droop), (cx, y + 6)], fill=col)
    img.save(OUT / "palm_frond_rgba.png")


def bake_truck_rear_art() -> None:
    w, h = 512, 320
    img = Image.new("RGB", (w, h), (242, 178, 24))
    d = ImageDraw.Draw(img)
    d.rectangle([8, 8, w - 9, h - 9], outline=(168, 28, 20), width=12)
    d.rectangle([26, 26, w - 27, h - 27], fill=(22, 86, 134), outline=(248, 232, 152), width=6)
    d.rectangle([42, 42, w - 43, 104], fill=(214, 72, 18), outline=(255, 224, 96), width=4)
    d.text((w // 2, 73), "ALL INDIA PERMIT", fill=(255, 248, 210), anchor="mm", font_size=34)
    d.text((w // 2, 162), "HORN   OK   PLEASE", fill=(255, 214, 48), anchor="mm", font_size=44)
    # Iconic small green lotus/arch emblem
    d.ellipse([w // 2 - 28, 204, w // 2 + 28, 260], fill=(32, 148, 72), outline=(255, 232, 120), width=4)
    d.text((w // 2, 232), "OK", fill=(255, 255, 255), anchor="mm", font_size=26)
    d.text((92, 232), "USE", fill=(255, 240, 210), anchor="mm", font_size=28)
    d.text((420, 232), "DIPPER", fill=(255, 240, 210), anchor="mm", font_size=28)
    img.save(OUT / "truck_rear_art.png")


def bake_highway_sign_l2() -> None:
    w, h = 512, 160
    img = Image.new("RGB", (w, h), (12, 92, 52))
    d = ImageDraw.Draw(img)
    d.rectangle([6, 6, w - 7, h - 7], outline=(245, 248, 246), width=6)
    d.text((150, 56), "THAR", fill=(255, 255, 255), anchor="mm", font_size=44)
    d.rectangle([232, 50, 266, 62], fill=(252, 214, 68))
    d.polygon([(262, 36), (290, 56), (262, 76)], fill=(252, 214, 68))
    d.text((374, 56), "GOA", fill=(255, 255, 255), anchor="mm", font_size=44)
    d.text((146, 114), "ARABIAN SEA", fill=(252, 214, 68), anchor="mm", font_size=24)
    d.ellipse([246, 110, 254, 118], fill=(255, 255, 255))
    d.text((366, 114), "MONSOON GHATS", fill=(252, 214, 68), anchor="mm", font_size=24)
    img.save(OUT / "highway_sign_l2.png")


def main() -> None:
    print("Baking weathered real-world PBR textures...")
    bake_road_roughness()
    bake_real_road("delhi_asphalt", (46, 48, 52), (218, 168, 32), (228, 230, 226), seed=101, cat_eyes=True, patches=True, norm_str=1.8)
    bake_real_road("farm_road", (122, 102, 78), (94, 126, 48), (210, 198, 162), seed=202, patches=False, norm_str=1.6)
    bake_real_road("mountain_road", (44, 48, 54), (220, 192, 46), (212, 222, 232), seed=303, cat_eyes=True, patches=True, norm_str=1.9)
    bake_real_road("desert_road", (62, 56, 50), (224, 178, 56), (232, 220, 186), seed=404, sand_drift=(210, 168, 104), patches=True, norm_str=1.8)
    bake_real_road("coastal_road", (56, 60, 64), (236, 234, 226), (242, 210, 68), seed=505, sand_drift=(218, 198, 152), cat_eyes=True, patches=False, norm_str=1.6)
    bake_real_road("monsoon_road", (28, 32, 38), (224, 178, 36), (224, 232, 238), seed=606, cat_eyes=True, patches=True, norm_str=2.1)
    bake_real_facade("delhi_facade_ochre", (206, 158, 96), (228, 214, 186), 401)
    bake_real_facade("delhi_facade_terracotta", (180, 104, 78), (224, 204, 180), 402)
    bake_real_facade("delhi_facade_teal", (104, 148, 152), (216, 224, 220), 403)
    bake_desert_sand()
    bake_desert_fort()
    bake_grass_ground()
    bake_palm_frond()
    bake_truck_rear_art()
    bake_highway_sign_l2()
    print("Done! Real-world textures baked.")


if __name__ == "__main__":
    main()
