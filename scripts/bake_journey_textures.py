"""Bake cohesive high-detail PBR textures for the continuous 5-biome bike journey:
1. Delhi Roads: dark monsoon-damp highway asphalt + yellow curb shoulders + dashed lane lines
2. Green Farms: dusty warm country lane + green grass verge
3. Sacred Temples: carved warm sandstone flagstone road
4. Himalayan Mountains: dark wet basalt mountain road
5. Normal-mapped Delhi haveli/apartment facades, lush neem tree RGBA, marigold garlands RGBA, highway sign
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


def bake_road(name: str, base_rgb: tuple[int, int, int], edge_rgb: tuple[int, int, int], dash_rgb: tuple[int, int, int], seed: int, cracks: bool = True) -> None:
    sz = 512
    rng = random.Random(seed)
    rgb = bytearray(sz * sz * 3)
    ht = [0.5] * (sz * sz)
    for y in range(sz):
        for x in range(sz):
            idx = y * sz + x
            u = x / sz
            g = rng.random()
            wear = (math.exp(-((u - 0.30) ** 2) / 0.009) + math.exp(-((u - 0.70) ** 2) / 0.009)) * 13.0
            noise_d = (g - 0.5) * 22 - wear
            sp = 16 if g > 0.975 else 0
            ht[idx] = max(0.0, min(1.0, 0.38 + g * 0.44))
            i = idx * 3
            rgb[i] = clamp8(base_rgb[0] + noise_d + sp)
            rgb[i + 1] = clamp8(base_rgb[1] + noise_d + sp)
            rgb[i + 2] = clamp8(base_rgb[2] + noise_d + sp + 2)
    img = Image.frombytes("RGB", (sz, sz), bytes(rgb))
    d = ImageDraw.Draw(img)
    if cracks:
        for _ in range(8):
            cx, cy = rng.randint(48, sz - 48), rng.randint(0, sz - 1)
            pts = [(cx, cy)]
            for _ in range(5):
                cx += rng.randint(-12, 12)
                cy += rng.randint(14, 28)
                pts.append((cx, cy % sz))
            d.line(pts, fill=(22, 22, 24), width=2)
    # Shoulder lines & crisp center dashes
    d.rectangle([10, 0, 26, sz], fill=edge_rgb)
    d.rectangle([sz - 26, 0, sz - 10, sz], fill=edge_rgb)
    for dy in range(0, sz, 128):
        d.rectangle([sz // 2 - 6, dy + 12, sz // 2 + 6, dy + 80], fill=dash_rgb)
    img.save(OUT / f"{name}_albedo.png")
    save_normal(OUT / f"{name}_normal.png", ht, sz, strength=2.8)


def bake_temple_stone() -> None:
    sz = 512
    rng = random.Random(4242)
    img = Image.new("RGB", (sz, sz), (84, 62, 46))
    h_img = Image.new("L", (sz, sz), 52)
    d = ImageDraw.Draw(img)
    hd = ImageDraw.Draw(h_img)
    rows = 8
    rh = sz // rows
    for r in range(rows):
        y0, y1 = r * rh + 3, (r + 1) * rh - 3
        x = -((r % 2) * 32)
        while x < sz:
            sw = rng.randint(58, 92)
            x0, x1 = x + 3, x + sw - 3
            dt = rng.randint(-18, 22)
            col = (clamp8(168 + dt), clamp8(122 + dt * 0.8), clamp8(84 + dt * 0.6))
            d.rounded_rectangle([x0, y0, x1, y1], radius=5, fill=col, outline=(74, 52, 36), width=2)
            hd.rounded_rectangle([x0, y0, x1, y1], radius=5, fill=rng.randint(170, 225))
            x += sw
    # Decorative gold-saffron border trim along outer edges
    d.rectangle([10, 0, 26, sz], fill=(238, 178, 42))
    d.rectangle([sz - 26, 0, sz - 10, sz], fill=(238, 178, 42))
    img.save(OUT / "temple_stone_albedo.png")
    save_normal(OUT / "temple_stone_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=4.2)


def bake_delhi_facade(filename: str, wall_rgb: tuple[int, int, int], trim_rgb: tuple[int, int, int], seed: int) -> None:
    sz = 512
    rng = random.Random(seed)
    img = Image.new("RGB", (sz, sz), wall_rgb)
    d = ImageDraw.Draw(img)
    for _ in range(1200):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(6, 28)
        dt = rng.randint(-18, 14)
        d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(clamp8(wall_rgb[i] + dt) for i in range(3)))
    fh = 98
    for fl in range(4):
        y_top = fl * fh
        d.rectangle([0, y_top, sz, y_top + 10], fill=trim_rgb)
        for col in range(4):
            wx, wy, ww, wh = col * 128 + 20, y_top + 26, 86, 60
            d.rectangle([wx - 4, wy - 4, wx + ww + 4, wy + wh + 6], fill=trim_rgb)
            d.rectangle([wx, wy, wx + ww, wy + wh], fill=(20, 28, 40))
            if rng.random() > 0.48:
                d.rectangle([wx + 8, wy + 8, wx + ww - 8, wy + wh - 12], fill=(238, 184, 96))
            else:
                d.rectangle([wx + 6, wy + 6, wx + ww // 2 - 3, wy + wh - 8], fill=(42, 66, 92))
            ry = wy + wh - 18
            d.rectangle([wx - 2, ry, wx + ww + 2, ry + 3], fill=(42, 48, 56))
    gy = 4 * fh
    d.rectangle([0, gy, sz, gy + 12], fill=trim_rgb)
    shops = [(196, 46, 36), (22, 98, 176), (34, 134, 68)]
    for col in range(3):
        sx, sw = col * 170 + 8, 154
        d.rectangle([sx, gy + 12, sx + sw, gy + 36], fill=shops[col % 3], outline=(24, 22, 20), width=2)
        d.rectangle([sx + 6, gy + 38, sx + sw - 6, sz - 4], fill=(116, 122, 132))
    img.save(OUT / f"{filename}.png")


def bake_facade_normal() -> None:
    sz = 512
    h_img = Image.new("L", (sz, sz), 165)
    hd = ImageDraw.Draw(h_img)
    fh = 98
    for fl in range(4):
        y_top = fl * fh
        hd.rectangle([0, y_top, sz, y_top + 10], fill=245)
        for col in range(4):
            wx, wy, ww, wh = col * 128 + 20, y_top + 26, 86, 60
            hd.rectangle([wx - 5, wy - 5, wx + ww + 5, wy + wh + 6], fill=225)
            hd.rectangle([wx, wy, wx + ww, wy + wh], fill=40)
    save_normal(OUT / "delhi_facade_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=4.0)


def bake_neem_leaf() -> None:
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(8842)
    cx, cy = sz * 0.5, sz * 0.52
    for a_deg in range(0, 360, 36):
        a = math.radians(a_deg + rng.uniform(-10, 10))
        d.line([(cx, cy), (cx + math.cos(a) * rng.uniform(110, 185), cy + math.sin(a) * rng.uniform(110, 185))], fill=(52, 36, 22, 255), width=7)
    for count, col, max_r, min_w, max_w in [
        (160, (20, 48, 22, 255), 0.72, 22, 38),
        (260, (34, 80, 30, 255), 0.88, 18, 30),
        (220, (54, 114, 38, 255), 0.96, 15, 26),
        (110, (92, 156, 52, 250), 0.94, 13, 22),
    ]:
        for _ in range(count):
            ang = rng.uniform(0, math.tau)
            dist = math.sqrt(rng.random()) * 210 * max_r
            lx, ly = cx + math.cos(ang) * dist, cy + math.sin(ang) * dist * 0.88
            if col[0] > 75 and ly > sz * 0.48:
                continue
            la, lw = ang + rng.uniform(-0.85, 0.85), rng.uniform(min_w, max_w)
            lh = lw * 0.45
            d.polygon([
                (lx - math.cos(la) * lw, ly - math.sin(la) * lw),
                (lx - math.sin(la) * lh, ly + math.cos(la) * lh),
                (lx + math.cos(la) * lw, ly + math.sin(la) * lw),
                (lx + math.sin(la) * lh, ly - math.cos(la) * lh),
            ], fill=col)
    img.save(OUT / "neem_leaf_rgba.png")


def bake_marigold() -> None:
    w, h = 512, 128
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rng = random.Random(7731)
    # Draw green hanging mango leaves behind flowers at regular intervals
    for i in range(6):
        x = int((i + 0.5) * (w / 6))
        sag = int(math.sin(((i + 0.5) / 6) * math.pi) * 58) + 26
        d.polygon([(x - 9, sag + 8), (x + 9, sag + 8), (x, sag + 46)], fill=(34, 112, 40, 255))
        d.polygon([(x - 5, sag + 10), (x + 5, sag + 10), (x, sag + 40)], fill=(54, 146, 52, 255))
    # Layered lush marigold flower puffs (warm saffron + golden yellow)
    for i in range(24):
        x = int((i + 0.5) * (w / 24))
        sag = int(math.sin((i / 23) * math.pi) * 58) + 24
        base_col = (232, 108, 12, 255) if i % 3 != 0 else (244, 178, 16, 255)
        hi_col = (255, 162, 42, 255) if i % 3 != 0 else (255, 224, 92, 255)
        r = 16 + (i % 2) * 3
        d.ellipse([x - r, sag - r, x + r, sag + r], fill=base_col)
        for _ in range(7):
            ox, oy = rng.randint(-8, 8), rng.randint(-8, 6)
            pr = rng.randint(5, 9)
            d.ellipse([x + ox - pr, sag + oy - pr, x + ox + pr, sag + oy + pr], fill=hi_col)
    img.save(OUT / "marigold_rgba.png")


def bake_highway_sign() -> None:
    w, h = 512, 160
    img = Image.new("RGB", (w, h), (12, 92, 52))
    d = ImageDraw.Draw(img)
    d.rectangle([6, 6, w - 7, h - 7], outline=(245, 248, 246), width=6)
    # Crisp ASCII + vector right arrow (zero missing-glyph tofu boxes!)
    d.text((150, 56), "DELHI", fill=(255, 255, 255), anchor="mm", font_size=44)
    # Vector arrow between DELHI and FARMS
    d.rectangle([232, 50, 266, 62], fill=(252, 214, 68))
    d.polygon([(262, 36), (290, 56), (262, 76)], fill=(252, 214, 68))
    d.text((374, 56), "FARMS", fill=(255, 255, 255), anchor="mm", font_size=44)
    # Bottom line with painted circular gold dots
    d.text((112, 114), "TEMPLES", fill=(252, 214, 68), anchor="mm", font_size=24)
    d.ellipse([180, 110, 188, 118], fill=(255, 255, 255))
    d.text((280, 114), "MOUNTAINS", fill=(252, 214, 68), anchor="mm", font_size=24)
    d.ellipse([370, 110, 378, 118], fill=(255, 255, 255))
    d.text((428, 114), "SNOW", fill=(252, 214, 68), anchor="mm", font_size=24)
    img.save(OUT / "highway_sign.png")


def main() -> None:
    print("Baking 5-biome journey PBR textures...")
    bake_road("delhi_asphalt", (42, 44, 48), (226, 174, 26), (236, 238, 236), seed=101, cracks=True)
    bake_road("farm_road", (128, 106, 80), (96, 128, 48), (218, 206, 168), seed=202, cracks=False)
    bake_road("mountain_road", (48, 52, 58), (224, 198, 44), (212, 222, 232), seed=303, cracks=True)
    bake_temple_stone()
    bake_delhi_facade("delhi_facade_ochre", (214, 166, 102), (236, 222, 194), 401)
    bake_delhi_facade("delhi_facade_terracotta", (188, 110, 82), (230, 210, 188), 402)
    bake_delhi_facade("delhi_facade_teal", (112, 158, 162), (224, 230, 226), 403)
    bake_facade_normal()
    bake_neem_leaf()
    bake_marigold()
    bake_highway_sign()
    print("Done! Journey PBR textures ready.")


if __name__ == "__main__":
    main()
