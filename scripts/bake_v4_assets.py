"""Bake premium v4 PBR textures for:
- Indian Subway & Night Express: rich normal-mapped urban facade depth maps + weathered concrete
- Icy Mountain Canyon: layered dark basalt/slate rock cliff albedo/normal, translucent glacial blue ice albedo/normal, lush tropical jungle fern/palm frond RGBA alpha-cutout card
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


def save_normal_from_height(path: pathlib.Path, h: list[float], size: int, strength: float = 3.5) -> None:
    out = bytearray(size * size * 3)
    for y in range(size):
        ym = ((y - 1) % size) * size
        y0 = y * size
        yp = ((y + 1) % size) * size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            dx = (h[ym + xp] + 2 * h[y0 + xp] + h[yp + xp]) - (h[ym + xm] + 2 * h[y0 + xm] + h[yp + xm])
            dy = (h[yp + xm] + 2 * h[yp + x] + h[yp + xp]) - (h[ym + xm] + 2 * h[ym + x] + h[ym + xp])
            nx, ny, nz = -dx * strength, -dy * strength, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            i = (y0 + x) * 3
            out[i] = clamp8((nx * inv * 0.5 + 0.5) * 255)
            out[i + 1] = clamp8((ny * inv * 0.5 + 0.5) * 255)
            out[i + 2] = clamp8((nz * inv * 0.5 + 0.5) * 255)
    Image.frombytes("RGB", (size, size), bytes(out)).save(path)


def bake_facade_normal() -> None:
    """Shared tangent-space normal map giving real recessed balcony & window ledge depth to Indian facades!"""
    sz = 512
    h_img = Image.new("L", (sz, sz), 165)
    hd = ImageDraw.Draw(h_img)
    fh = 98
    for fl in range(4):
        y_top = fl * fh
        # Raised cornice slab ledge
        hd.rectangle([0, y_top, sz, y_top + 10], fill=245)
        hd.rectangle([0, y_top + 10, sz, y_top + 16], fill=115)
        for col in range(4):
            wx = col * 128 + 20
            wy = y_top + 26
            ww, wh = 86, 60
            # Raised window frame border, deep recessed window glass alcove
            hd.rectangle([wx - 5, wy - 5, wx + ww + 5, wy + wh + 6], fill=225)
            hd.rectangle([wx, wy, wx + ww, wy + wh], fill=42)
            # Balcony rail bars
            ry = wy + wh - 18
            hd.rectangle([wx - 2, ry, wx + ww + 2, ry + 4], fill=210)
            for bx in range(wx + 2, wx + ww, 10):
                hd.line([(bx, ry), (bx, wy + wh + 2)], fill=195, width=2)
    # Ground floor shop shutters
    gy = 4 * fh
    hd.rectangle([0, gy, sz, gy + 12], fill=245)
    for col in range(3):
        sx = col * 170 + 8
        sw = 154
        hd.rectangle([sx, gy + 12, sx + sw, gy + 36], fill=218)
        hd.rectangle([sx + 6, gy + 38, sx + sw - 6, sz - 4], fill=95)
        for ly in range(gy + 44, sz - 6, 8):
            hd.line([(sx + 6, ly), (sx + sw - 6, ly)], fill=150, width=2)
    save_normal_from_height(OUT / "facade_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=4.2)


def bake_canyon_ice() -> None:
    """Glacial blue crystalline compacted ice track texture with pressure cracks & frosted seams."""
    sz = 512
    rng = random.Random(5151)
    img = Image.new("RGB", (sz, sz), (162, 206, 228))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 140)
    hd = ImageDraw.Draw(h_img)

    # Soft glacier blue-white density clouds
    for _ in range(950):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        rx = rng.randint(12, 46)
        ry = rng.randint(14, 54)
        d = rng.randint(-28, 30)
        c = (clamp8(162 + d), clamp8(204 + d * 0.8), clamp8(226 + d * 0.6))
        draw.ellipse([x - rx, y - ry, x + rx, y + ry], fill=c)
        hd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=clamp8(140 + d * 1.6))

    # Crisp diagonal glacial shear fissures / bright frost veins
    for _ in range(38):
        cx, cy = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        pts = [(cx, cy)]
        for _ in range(6):
            cx += rng.randint(-28, 28)
            cy += rng.randint(18, 42)
            pts.append((cx % sz, cy % sz))
        draw.line(pts, fill=(224, 246, 255), width=rng.choice([1, 2]))
        draw.line([(p[0] + 2, p[1] + 2) for p in pts], fill=(92, 148, 182), width=1)
        hd.line(pts, fill=55, width=2)

    img.save(OUT / "canyon_ice_albedo.png")
    save_normal_from_height(OUT / "canyon_ice_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=3.4)


def bake_canyon_cliff() -> None:
    """Stratified dark volcanic basalt/slate canyon cliff rock with frost-dusted ledges & mineral bands."""
    sz = 512
    rng = random.Random(6262)
    img = Image.new("RGB", (sz, sz), (58, 66, 76))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 120)
    hd = ImageDraw.Draw(h_img)

    # Horizontal geological strata bands with moss/jade mineral hint
    for y in range(0, sz, 10):
        bh = rng.randint(6, 18)
        d = rng.randint(-22, 24)
        moss = rng.random() > 0.78
        if moss:
            col = (clamp8(52 + d), clamp8(88 + d), clamp8(68 + d))
        else:
            col = (clamp8(62 + d), clamp8(68 + d), clamp8(78 + d))
        draw.rectangle([0, y, sz, min(sz, y + bh)], fill=col)
        hd.rectangle([0, y, sz, min(sz, y + bh)], fill=clamp8(120 + d * 2.5))

    # Jagged vertical rock fracture chips
    for _ in range(1400):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        rx = rng.randint(4, 22)
        ry = rng.randint(3, 14)
        d = rng.randint(-24, 28)
        c = (clamp8(68 + d), clamp8(76 + d), clamp8(86 + d))
        draw.polygon([(x - rx, y), (x, y - ry), (x + rx, y + 2), (x - 4, y + ry)], fill=c)
        hd.polygon([(x - rx, y), (x, y - ry), (x + rx, y + 2), (x - 4, y + ry)], fill=clamp8(130 + d * 2.2))

    # Frosted icy shelf highlights
    for _ in range(18):
        fy = rng.randint(0, sz - 10)
        fx = rng.randint(0, sz - 120)
        fw = rng.randint(45, 130)
        draw.line([(fx, fy), (fx + fw, fy + rng.randint(-4, 4))], fill=(184, 224, 242), width=rng.choice([2, 3]))
        hd.line([(fx, fy), (fx + fw, fy)], fill=230, width=2)

    img.save(OUT / "canyon_cliff_albedo.png")
    save_normal_from_height(OUT / "canyon_cliff_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=5.0)


def bake_jungle_frond_rgba() -> None:
    """Alpha-cutout lush emerald-tropical canyon fern / palm cluster card."""
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(7373)

    cx, cy = sz * 0.5, sz * 0.88
    # 7 arching tropical palm/fern stems fanning outward
    for f_i in range(7):
        ang = -math.pi * 0.5 + (f_i - 3) * 0.34 + rng.uniform(-0.06, 0.06)
        flen = rng.uniform(250, 390)
        steps = 22
        px, py = cx, cy
        for s in range(1, steps + 1):
            t = s / steps
            bend = (f_i - 3) * 28.0 * (t ** 1.8)
            nx = cx + math.cos(ang) * flen * t + bend
            ny = cy + math.sin(ang) * flen * t + (t ** 2) * 85.0
            draw.line([(px, py), (nx, ny)], fill=(34, 86, 36, 255), width=max(2, int((1 - t) * 8)))

            # Paired glossy tropical leaflets along stem
            if s >= 3:
                lw = (1.0 - abs(t - 0.45) * 1.45) * 68.0
                lw = max(14.0, lw)
                dx, dy = nx - px, ny - py
                ln = math.hypot(dx, dy) + 1e-4
                tx, ty = -dy / ln, dx / ln
                for side in (-1, 1):
                    tip_x = nx + tx * side * lw + dx * 1.4
                    tip_y = ny + ty * side * lw + dy * 1.4
                    mid_x = nx + tx * side * lw * 0.48
                    mid_y = ny + ty * side * lw * 0.48
                    shade = clamp8(56 + t * 58 + (12 if side > 0 else -8))
                    leaf_col = (
                        clamp8(22 + t * 28),
                        shade + 48,
                        clamp8(38 + t * 22),
                        255,
                    )
                    draw.polygon([(nx, ny), (mid_x - dx * 0.5, mid_y - dy * 0.5), (tip_x, tip_y), (mid_x + dx * 0.8, mid_y + dy * 0.8)], fill=leaf_col)
            px, py = nx, ny

    img.save(OUT / "jungle_frond_rgba.png")


def bake_night_billboard(filename: str, bg: tuple[int, int, int], neon: tuple[int, int, int], l1: str, l2: str) -> None:
    w, h = 512, 192
    img = Image.new("RGB", (w, h), bg)
    draw = ImageDraw.Draw(img)
    draw.rectangle([4, 4, w - 5, h - 5], outline=neon, width=6)
    draw.rectangle([14, 14, w - 15, h - 15], outline=(255, 255, 255), width=2)
    draw.text((w // 2, 74), l1, fill=neon, anchor="mm", font_size=52)
    draw.text((w // 2, 134), l2, fill=(242, 248, 255), anchor="mm", font_size=26)
    img.save(OUT / filename)


def main() -> None:
    print("Baking v4 premium textures for Indian Subway, Icy Canyon & Night Express...")
    bake_facade_normal()
    bake_canyon_ice()
    bake_canyon_cliff()
    bake_jungle_frond_rgba()
    bake_night_billboard("neon_mumbai.png", (10, 14, 34), (48, 232, 255), "MUMBAI NIGHT", "HIGH SPEED  •  LINE 4")
    bake_night_billboard("neon_express.png", (28, 8, 34), (255, 76, 178), "EXPRESS METRO", "24×7  •  NON-STOP")
    print("Done! v4 textures ready.")


if __name__ == "__main__":
    main()
