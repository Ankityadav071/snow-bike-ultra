"""Offline seamless PBR texture baker for Saucer Slide Ultra.

Uses Pillow + pure Python (fast tileable noise + Sobel tangent-space normals)
so the project ships with crisp pre-baked PNG textures and zero CDN runtime calls.
"""
from __future__ import annotations

import math
import pathlib
import random
from PIL import Image, ImageDraw, ImageFilter

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "textures"
OUT.mkdir(parents=True, exist_ok=True)


def clamp8(v: float) -> int:
    if v <= 0:
        return 0
    if v >= 255:
        return 255
    return int(v)


def make_grid(period: int, seed: int) -> list[list[float]]:
    rng = random.Random(seed)
    return [[rng.random() for _ in range(period)] for _ in range(period)]


def sample_tile_noise(grid: list[list[float]], period: int, u: float, v: float) -> float:
    x = (u % 1.0) * period
    y = (v % 1.0) * period
    x0 = int(x) % period
    y0 = int(y) % period
    x1 = (x0 + 1) % period
    y1 = (y0 + 1) % period
    fx = x - math.floor(x)
    fy = y - math.floor(y)
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = grid[y0][x0]
    b = grid[y0][x1]
    c = grid[y1][x0]
    d = grid[y1][x1]
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def build_fbm_height(size: int, octaves: list[tuple[int, float]], seed: int) -> list[float]:
    grids = [(p, w, make_grid(p, seed + i * 31)) for i, (p, w) in enumerate(octaves)]
    w_sum = sum(w for _, w, _ in grids)
    buf = [0.0] * (size * size)
    inv = 1.0 / size
    for y in range(size):
        v = y * inv
        row = y * size
        for x in range(size):
            u = x * inv
            acc = 0.0
            for p, w, g in grids:
                acc += sample_tile_noise(g, p, u, v) * w
            buf[row + x] = acc / w_sum
    return buf


def save_normal_from_height(path: pathlib.Path, h: list[float], size: int, strength: float = 3.2) -> None:
    out = bytearray(size * size * 3)
    for y in range(size):
        ym = ((y - 1) % size) * size
        y0 = y * size
        yp = ((y + 1) % size) * size
        for x in range(size):
            xm = (x - 1) % size
            xp = (x + 1) % size
            # Sobel gradient (tileable)
            tl, t, tr = h[ym + xm], h[ym + x], h[ym + xp]
            l, r = h[y0 + xm], h[y0 + xp]
            bl, b, br = h[yp + xm], h[yp + x], h[yp + xp]
            dx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl)
            dy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr)
            nx = -dx * strength
            ny = -dy * strength
            nz = 1.0
            inv_len = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            idx = (y0 + x) * 3
            out[idx] = clamp8((nx * inv_len * 0.5 + 0.5) * 255.0)
            out[idx + 1] = clamp8((ny * inv_len * 0.5 + 0.5) * 255.0)
            out[idx + 2] = clamp8((nz * inv_len * 0.5 + 0.5) * 255.0)
    Image.frombytes("RGB", (size, size), bytes(out)).save(path)


def height_from_grayscale_image(img: Image.Image) -> list[float]:
    g = img.convert("L")
    data = g.tobytes()
    return [b / 255.0 for b in data]


def bake_snow() -> None:
    sz = 512
    h_macro = build_fbm_height(sz, [(4, 0.50), (8, 0.28), (16, 0.14), (32, 0.08)], seed=101)
    h_fine = build_fbm_height(sz, [(24, 0.45), (48, 0.35), (96, 0.20)], seed=207)
    rng = random.Random(309)

    albedo = bytearray(sz * sz * 3)
    rough = bytearray(sz * sz)
    height = [0.0] * (sz * sz)
    inv = 1.0 / sz

    for y in range(sz):
        v = y * inv
        row = y * sz
        for x in range(sz):
            u = x * inv
            idx = row + x
            # Wind-sculpted sastrugi ripples
            ripple = math.sin(v * math.tau * 5.0 + h_macro[idx] * 4.2) * 0.5 + 0.5
            h = h_macro[idx] * 0.52 + ripple * 0.26 + h_fine[idx] * 0.22
            spark = 1.0 if rng.random() > 0.9945 else 0.0
            height[idx] = h + spark * 0.08

            # Realistic cool-white snow with faint blue shadow crevices
            r = 216 + h * 34 + spark * 25
            g = 226 + h * 26 + spark * 20
            b = 240 + h * 15 + spark * 10
            o = idx * 3
            albedo[o] = clamp8(r)
            albedo[o + 1] = clamp8(g)
            albedo[o + 2] = clamp8(b)
            # Matte compacted snow (0.72–0.92) with sharp specular ice micro-crystals (0.12)
            rough[idx] = 28 if spark > 0.5 else clamp8(178 + (1.0 - h) * 62)

    Image.frombytes("RGB", (sz, sz), bytes(albedo)).save(OUT / "snow_albedo.png")
    Image.frombytes("L", (sz, sz), bytes(rough)).save(OUT / "snow_rough.png")
    save_normal_from_height(OUT / "snow_normal.png", height, sz, strength=2.6)


def bake_wood(prefix: str, base_rgb: tuple[int, int, int], dark_rgb: tuple[int, int, int], planks: int, frost_base: bool, seed: int) -> None:
    sz = 512
    img = Image.new("RGB", (sz, sz), base_rgb)
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 140)
    h_draw = ImageDraw.Draw(h_img)
    rng = random.Random(seed)
    pw = sz / planks

    for p in range(planks):
        x0 = int(p * pw)
        x1 = int((p + 1) * pw)
        var = (rng.random() - 0.5) * 0.20
        col = tuple(clamp8(c * (1.0 + var)) for c in base_rgb)
        draw.rectangle([x0, 0, x1 - 3, sz], fill=col)
        h_draw.rectangle([x0, 0, x1 - 3, sz], fill=clamp8(148 + var * 70))

        # Wood grain fibers
        for _ in range(42):
            gx = x0 + rng.random() * max(2, (x1 - x0 - 4))
            shade = rng.random()
            if shade < 0.58:
                t = 0.25 + rng.random() * 0.45
                gc = tuple(clamp8(col[i] * (1 - t) + dark_rgb[i] * t) for i in range(3))
                hv = clamp8(110 - rng.random() * 45)
            else:
                gc = tuple(clamp8(col[i] * 1.12) for i in range(3))
                hv = clamp8(168 + rng.random() * 32)
            draw.line([(gx, 0), (gx + rng.uniform(-2, 2), sz)], fill=gc, width=rng.choice([1, 1, 2]))
            h_draw.line([(gx, 0), (gx + rng.uniform(-1, 1), sz)], fill=hv, width=1)

        # Occasional wood knots
        if rng.random() > 0.35:
            kx = x0 + rng.uniform(0.25, 0.75) * (x1 - x0 - 3)
            ky = rng.uniform(35, sz - 35)
            kr = rng.uniform(4, 9)
            draw.ellipse([kx - kr * 0.7, ky - kr * 1.3, kx + kr * 0.7, ky + kr * 1.3], fill=dark_rgb)
            h_draw.ellipse([kx - kr * 0.7, ky - kr * 1.3, kx + kr * 0.7, ky + kr * 1.3], fill=55)

        # Deep plank shadow seam & subtle batten lip
        draw.rectangle([x1 - 3, 0, x1, sz], fill=(12, 18, 26))
        h_draw.rectangle([x1 - 3, 0, x1, sz], fill=14)
        # Nail heads near top/mid/bottom
        for ny in (36, sz // 2, sz - 36):
            nx = int((x0 + x1 - 3) * 0.5)
            draw.ellipse([nx - 2, ny - 2, nx + 2, ny + 2], fill=(28, 34, 42))

    # Optional winter frost creeping up the bottom planks
    if frost_base:
        px = img.load()
        noise = build_fbm_height(sz, [(8, 0.55), (24, 0.45)], seed=seed + 55)
        for y in range(int(sz * 0.62), sz):
            grad = max(0.0, (y - sz * 0.62) / (sz * 0.38)) ** 1.4
            for x in range(sz):
                a = max(0.0, min(0.75, grad * (0.45 + noise[y * sz + x] * 0.95)))
                if a > 0.01:
                    r, g, b = px[x, y]
                    px[x, y] = (
                        clamp8(r * (1 - a) + 225 * a),
                        clamp8(g * (1 - a) + 236 * a),
                        clamp8(b * (1 - a) + 248 * a),
                    )

    img.save(OUT / f"{prefix}_albedo.png")
    save_normal_from_height(OUT / f"{prefix}_normal.png", height_from_grayscale_image(h_img), sz, strength=4.2)


def bake_hay() -> None:
    sz = 512
    img = Image.new("RGB", (sz, sz), (168, 128, 52))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 115)
    h_draw = ImageDraw.Draw(h_img)
    rng = random.Random(412)
    colors = [(208, 168, 76), (176, 134, 52), (146, 108, 38), (222, 186, 98), (124, 90, 30)]

    for _ in range(3600):
        x = rng.random() * sz
        y = rng.random() * sz
        length = rng.uniform(20, 62)
        ang = rng.uniform(-0.22, 0.22)
        x2 = x + math.cos(ang) * length
        y2 = y + math.sin(ang) * length
        c = rng.choice(colors)
        hv = rng.randint(155, 240) if c[0] > 170 else rng.randint(40, 110)
        w = rng.choice([1, 2, 2])
        for ox in (0, -sz, sz):
            draw.line([(x + ox, y), (x2 + ox, y2)], fill=c, width=w)
            h_draw.line([(x + ox, y), (x2 + ox, y2)], fill=hv, width=w)

    img.save(OUT / "hay_albedo.png")
    save_normal_from_height(OUT / "hay_normal.png", height_from_grayscale_image(h_img), sz, strength=4.5)

    # Coiled end-cap texture for cylindrical hay bale faces
    es = 256
    eimg = Image.new("RGB", (es, es), (142, 106, 40))
    ed = ImageDraw.Draw(eimg)
    eh = Image.new("L", (es, es), 110)
    ehd = ImageDraw.Draw(eh)
    cx = cy = es * 0.5
    for i in range(1800):
        rad = rng.uniform(4, es * 0.49)
        ang = rng.uniform(0, math.tau)
        span = rng.uniform(0.18, 0.46)
        x1 = cx + math.cos(ang) * rad
        y1 = cy + math.sin(ang) * rad
        x2 = cx + math.cos(ang + span) * (rad + rng.uniform(-2, 2))
        y2 = cy + math.sin(ang + span) * (rad + rng.uniform(-2, 2))
        c = rng.choice(colors)
        ed.line([(x1, y1), (x2, y2)], fill=c, width=rng.choice([1, 2]))
        ehd.line([(x1, y1), (x2, y2)], fill=rng.randint(80, 235), width=2)
    eimg.save(OUT / "hay_end_albedo.png")
    save_normal_from_height(OUT / "hay_end_normal.png", height_from_grayscale_image(eh), es, strength=4.0)


def bake_rock() -> None:
    sz = 512
    h1 = build_fbm_height(sz, [(4, 0.45), (8, 0.25), (16, 0.16), (32, 0.09), (64, 0.05)], seed=511)
    h2 = build_fbm_height(sz, [(12, 0.5), (36, 0.3), (72, 0.2)], seed=613)
    rng = random.Random(709)
    rgb = bytearray(sz * sz * 3)
    ht = [0.0] * (sz * sz)
    for i in range(sz * sz):
        # Craggy alpine granite strata
        ridge = 1.0 - abs(h2[i] * 2.0 - 1.0)
        h = h1[i] * 0.65 + ridge * 0.35
        sp = (rng.random() - 0.5) * 0.12
        ht[i] = max(0.0, min(1.0, h + sp * 0.4))
        v = 72 + h * 102 + sp * 46
        # Slight cool slate tint + faint mossy lichen specks
        lichen = 1.0 if h1[i] > 0.72 and h2[i] > 0.65 else 0.0
        o = i * 3
        rgb[o] = clamp8(v * 0.94 - lichen * 10)
        rgb[o + 1] = clamp8(v * 0.98 + lichen * 8)
        rgb[o + 2] = clamp8(v * 1.06 - lichen * 16)
    Image.frombytes("RGB", (sz, sz), bytes(rgb)).save(OUT / "rock_albedo.png")
    save_normal_from_height(OUT / "rock_normal.png", ht, sz, strength=5.0)


def bake_pumpkin() -> None:
    sz = 512
    n = build_fbm_height(sz, [(8, 0.55), (20, 0.30), (48, 0.15)], seed=809)
    rgb = bytearray(sz * sz * 3)
    ht = [0.0] * (sz * sz)
    inv = 1.0 / sz
    for y in range(sz):
        v = y * inv
        row = y * sz
        for x in range(sz):
            u = x * inv
            idx = row + x
            rib = math.pow(abs(math.sin(u * math.pi * 10.0)), 0.55)
            h = rib * 0.80 + n[idx] * 0.20
            ht[idx] = h
            crevice = 0.65 + 0.35 * rib
            # Natural burnt autumn orange with dark crevices & subtle mottling
            r = (176 + n[idx] * 50) * crevice
            g = (68 + n[idx] * 30) * crevice
            b = (16 + n[idx] * 14) * crevice
            o = idx * 3
            rgb[o] = clamp8(r)
            rgb[o + 1] = clamp8(g)
            rgb[o + 2] = clamp8(b)
    Image.frombytes("RGB", (sz, sz), bytes(rgb)).save(OUT / "pumpkin_albedo.png")
    save_normal_from_height(OUT / "pumpkin_normal.png", ht, sz, strength=4.6)


def bake_roof_slate() -> None:
    sz = 512
    img = Image.new("RGB", (sz, sz), (84, 34, 30))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 120)
    hd = ImageDraw.Draw(h_img)
    rng = random.Random(907)
    rows, cols = 12, 8
    rh, cw = sz / rows, sz / cols

    for r in range(rows):
        off = (cw * 0.5) if r % 2 else 0
        for c in range(-1, cols + 1):
            x0 = int(c * cw + off)
            y0 = int(r * rh)
            x1 = int(x0 + cw - 2)
            y1 = int(y0 + rh - 2)
            tone = rng.uniform(-0.18, 0.16)
            col = (
                clamp8(116 * (1 + tone)),
                clamp8(42 * (1 + tone)),
                clamp8(36 * (1 + tone)),
            )
            draw.rectangle([x0, y0, x1, y1], fill=col)
            # Subtle overlap shadow along bottom edge
            draw.rectangle([x0, y1 - 3, x1, y1 + 1], fill=(34, 14, 12))
            hd.rectangle([x0, y0, x1, y1], fill=clamp8(165 + tone * 60))
            hd.rectangle([x0, y1 - 3, x1, y1 + 1], fill=30)
            # Tiny frost speckles in tile seams
            if rng.random() > 0.4 and x0 < sz - 1 and x1 > 0:
                fx = rng.randint(max(0, x0), min(sz - 1, x1))
                draw.line([(fx, y1), (min(sz - 1, fx + rng.randint(6, 18)), y1)], fill=(210, 224, 238), width=1)

    img.save(OUT / "roof_slate_albedo.png")
    save_normal_from_height(OUT / "roof_slate_normal.png", height_from_grayscale_image(h_img), sz, strength=4.2)


def bake_ramp_chevron() -> None:
    sz = 512
    img = Image.new("RGB", (sz, sz), (222, 174, 30))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 145)
    hd = ImageDraw.Draw(h_img)
    rng = random.Random(1013)

    # Scratched painted steel/plywood streaks
    for _ in range(900):
        x = rng.random() * sz
        y = rng.random() * sz
        length = rng.uniform(12, 46)
        c = (242, 212, 108) if rng.random() > 0.5 else (152, 108, 18)
        draw.line([(x, y), (x + rng.uniform(-3, 3), y + length)], fill=c, width=1)

    # Bold dark-brown chevrons pointing UP (forward along ramp)
    step = sz // 4
    for i in range(-1, 6):
        y = i * step
        poly = [(0, y + 72), (sz // 2, y), (sz, y + 72), (sz, y + 122), (sz // 2, y + 50), (0, y + 122)]
        draw.polygon(poly, fill=(84, 42, 14))
        hd.polygon(poly, fill=100)

    # Brushed steel side plates + embossed rivets
    for x0, x1 in ((0, 30), (sz - 30, sz)):
        draw.rectangle([x0, 0, x1, sz], fill=(92, 98, 106))
        hd.rectangle([x0, 0, x1, sz], fill=190)
        for ry in range(28, sz, 64):
            rx = (x0 + x1) // 2
            draw.ellipse([rx - 6, ry - 6, rx + 6, ry + 6], fill=(168, 174, 182), outline=(44, 48, 54))
            hd.ellipse([rx - 6, ry - 6, rx + 6, ry + 6], fill=245)

    img.save(OUT / "ramp_chevron_albedo.png")
    save_normal_from_height(OUT / "ramp_chevron_normal.png", height_from_grayscale_image(h_img), sz, strength=4.0)


def bake_silo_metal() -> None:
    sz = 256
    img = Image.new("RGB", (sz, sz), (168, 176, 184))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 128)
    hd = ImageDraw.Draw(h_img)
    for y in range(sz):
        wave = math.sin((y / sz) * math.tau * 18.0)
        v = clamp8(168 + wave * 28)
        draw.line([(0, y), (sz, y)], fill=(v, clamp8(v * 1.03), clamp8(v * 1.07)))
        hd.line([(0, y), (sz, y)], fill=clamp8(128 + wave * 100))
    for sy in range(0, sz, 64):
        draw.line([(0, sy), (sz, sy)], fill=(88, 94, 102), width=2)
        hd.line([(0, sy), (sz, sy)], fill=40, width=2)
    img.save(OUT / "silo_metal_albedo.png")
    save_normal_from_height(OUT / "silo_metal_normal.png", height_from_grayscale_image(h_img), sz, strength=3.6)


def bake_finish_check() -> None:
    w, h = 512, 128
    img = Image.new("RGB", (w, h), (235, 240, 245))
    draw = ImageDraw.Draw(img)
    sq = 32
    for y in range(0, h, sq):
        for x in range(0, w, sq):
            dark = ((x // sq) + (y // sq)) % 2 == 0
            draw.rectangle([x, y, x + sq, y + sq], fill=(22, 26, 32) if dark else (238, 242, 246))
    # Subtle woven cloth lines
    for y in range(0, h, 2):
        draw.line([(0, y), (w, y)], fill=(120, 125, 130), width=0)
    img.save(OUT / "finish_check_albedo.png")


def bake_spruce_branch_rgba() -> None:
    """High-detail alpha-cutout frosted spruce needle bough card."""
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(1207)

    # Central woody stem fanning downward from top-center mount point
    stem_pts = [(sz * 0.5, 28), (sz * 0.505, 175), (sz * 0.495, 340), (sz * 0.5, 484)]
    draw.line(stem_pts, fill=(68, 46, 28, 255), width=10)

    def draw_twig(x0: float, y0: float, angle: float, length: float, snow_prob: float) -> None:
        steps = int(length / 7)
        dx = math.cos(angle)
        dy = math.sin(angle)
        px, py = -dy, dx
        end_x = x0 + dx * length
        end_y = y0 + dy * length
        draw.line([(x0, y0), (end_x, end_y)], fill=(62, 44, 28, 255), width=4)

        for i in range(steps):
            t = i / max(1, steps - 1)
            bx = x0 + dx * length * t
            by = y0 + dy * length * t
            n_len = (26 + rng.uniform(-5, 10)) * (1.0 - t * 0.52)
            for side in (-1, 1):
                for sub in range(2):
                    na = angle + side * (0.68 + rng.uniform(-0.18, 0.22))
                    nx = bx + math.cos(na) * n_len * (0.85 + sub * 0.25)
                    ny = by + math.sin(na) * n_len * (0.85 + sub * 0.25)
                    g_tone = rng.randint(56, 94)
                    r_tone = rng.randint(24, 44)
                    b_tone = rng.randint(36, 62)
                    draw.line([(bx, by), (nx, ny)], fill=(r_tone, g_tone, b_tone, 255), width=3)
                    # Frosted snow tips clinging to upper needles
                    if rng.random() < snow_prob * (0.55 + t * 0.45):
                        sx = bx + (nx - bx) * 0.42
                        sy = by + (ny - by) * 0.42
                        draw.line([(sx, sy), (nx, ny)], fill=(230, 238, 248, 235), width=3)
            # Soft interior needle body fill along twig
            draw.ellipse(
                [bx + px * -4 - 4, by + py * -4 - 4, bx + px * 4 + 4, by + py * 4 + 4],
                fill=(28, 62, 42, 210),
            )

    # Secondary fanning branchlets
    for i in range(11):
        t = i / 10.0
        sy = 48 + t * 380
        spread = 0.98 - t * 0.55
        length = (175 + rng.uniform(-18, 22)) * (0.62 + 0.58 * math.sin(t * math.pi * 0.85))
        draw_twig(sz * 0.5, sy, math.pi * 0.5 - spread, length, 0.42)
        draw_twig(sz * 0.5, sy, math.pi * 0.5 + spread, length, 0.42)
    draw_twig(sz * 0.5, 290, math.pi * 0.5, 195, 0.52)

    img.save(OUT / "spruce_branch_rgba.png")


def bake_particle_puff() -> None:
    sz = 128
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    px = img.load()
    cx = cy = sz * 0.5
    h = build_fbm_height(sz, [(4, 0.6), (8, 0.4)], seed=1553)
    for y in range(sz):
        for x in range(sz):
            d = math.hypot(x - cx, y - cy) / (sz * 0.48)
            if d >= 1.0:
                continue
            falloff = (1.0 - d * d) ** 1.8
            alpha = clamp8(falloff * (165 + h[y * sz + x] * 120))
            px[x, y] = (242, 248, 255, alpha)
    img.filter(ImageFilter.GaussianBlur(1.5)).save(OUT / "particle_puff.png")


def main() -> None:
    print("Baking seamless PBR & foliage textures into", OUT)
    bake_snow()
    bake_wood("barn_wood", (42, 82, 134), (18, 38, 66), planks=10, frost_base=True, seed=41)
    bake_wood("timber", (96, 66, 42), (42, 26, 14), planks=6, frost_base=False, seed=83)
    bake_hay()
    bake_rock()
    bake_pumpkin()
    bake_roof_slate()
    bake_ramp_chevron()
    bake_silo_metal()
    bake_finish_check()
    bake_spruce_branch_rgba()
    bake_particle_puff()
    files = sorted(p.name for p in OUT.glob("*.png"))
    print(f"Done! Generated {len(files)} textures:", ", ".join(files))


if __name__ == "__main__":
    main()
