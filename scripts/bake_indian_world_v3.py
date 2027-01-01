"""Bake Indian Subway v3 photorealistic textures:
- High-contrast dark crushed granite ballast with aligned concrete PSC sleepers & Pandrol clips
- Rich monsoon-damp Indian asphalt with tyre tracks, micro-cracks & subtle puddle gloss
- Three authentic crisp Indian Railways coach liveries: Royal Blue ICF, Rajdhani Crimson/Silver, Vande Bharat Saffron/White
- Animated glowing warning chevron strip texture
- Indian commercial billboard / hoarding banners
- Better deep-shadowed cross-braced steel lattice truss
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


def bake_single_track_ballast() -> None:
    """Single broad-gauge track bed (width 4.0m) with crisp centered PSC sleepers & granite ballast."""
    sz = 512
    rng = random.Random(3311)
    img = Image.new("RGB", (sz, sz), (62, 56, 50))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 85)
    hd = ImageDraw.Draw(h_img)

    # Fine dark-to-warm granite gravel stones (less white-speckle noise, much more realistic!)
    stone_cols = [
        (78, 70, 62), (62, 56, 50), (50, 46, 42),
        (92, 82, 72), (44, 40, 38), (104, 92, 80)
    ]
    for _ in range(7500):
        x = rng.randint(0, sz - 1)
        y = rng.randint(0, sz - 1)
        rx = rng.randint(2, 6)
        ry = rng.randint(2, 5)
        c = rng.choice(stone_cols)
        hv = rng.randint(95, 215)
        draw.ellipse([x - rx, y - ry, x + rx, y + ry], fill=c)
        hd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=hv)

    # Oil / brake-dust darkening band down the center of the track
    for x in range(sz):
        dist = abs((x / sz) - 0.5) * 2.0
        if dist < 0.72:
            dark = int((1.0 - dist / 0.72) ** 1.6 * 22)
            for y in range(0, sz, 2):
                px = img.getpixel((x, y))
                img.putpixel((x, y), (clamp8(px[0] - dark), clamp8(px[1] - dark - 2), clamp8(px[2] - dark - 4)))
                if y + 1 < sz:
                    px2 = img.getpixel((x, y + 1))
                    img.putpixel((x, y + 1), (clamp8(px2[0] - dark), clamp8(px2[1] - dark - 2), clamp8(px2[2] - dark - 4)))

    # 8 aligned Pre-Stressed Concrete (PSC) sleepers spanning across the single track
    ties = 8
    step = sz // ties
    # Rails sit at x = ±0.84 inside a 3.6m bed -> UV 0.5 ± (0.84 / 3.6) = 0.267 and 0.733
    rail_uv_xs = (int(sz * 0.267), int(sz * 0.733))
    for t in range(ties):
        ty = t * step + 16
        tie_h = 26
        # Soft drop shadow under sleeper
        draw.rectangle([42, ty + tie_h, sz - 42, ty + tie_h + 6], fill=(28, 25, 22))
        # Tapered concrete sleeper body
        draw.rectangle([44, ty, sz - 44, ty + tie_h], fill=(108, 102, 95), outline=(48, 44, 40), width=2)
        draw.rectangle([46, ty + 2, sz - 46, ty + 8], fill=(128, 122, 114))
        hd.rectangle([44, ty, sz - 44, ty + tie_h], fill=225)
        # Rust-brown steel baseplates + Pandrol clip ears exactly under the two rails!
        for rx in rail_uv_xs:
            draw.rectangle([rx - 22, ty - 3, rx + 22, ty + tie_h + 3], fill=(78, 46, 28), outline=(38, 22, 14), width=2)
            draw.rectangle([rx - 14, ty - 5, rx + 14, ty + 4], fill=(102, 62, 34))
            draw.rectangle([rx - 14, ty + tie_h - 4, rx + 14, ty + tie_h + 5], fill=(102, 62, 34))
            hd.rectangle([rx - 20, ty - 3, rx + 20, ty + tie_h + 3], fill=250)

    # Dark edge shadow so adjacent tracks separate cleanly
    for x in range(24):
        fade = (1.0 - x / 24.0) * 0.42
        for y in range(sz):
            for px_x in (x, sz - 1 - x):
                r, g, b = img.getpixel((px_x, y))
                img.putpixel((px_x, y), (int(r * (1 - fade)), int(g * (1 - fade)), int(b * (1 - fade))))

    img.save(OUT / "ballast_albedo.png")
    save_normal_from_height(OUT / "ballast_normal.png", [b / 255.0 for b in h_img.tobytes()], sz, strength=4.6)


def bake_wet_asphalt() -> None:
    """Rich dark Indian asphalt road with tyre tracks, subtle wet puddles & crisp lane markings."""
    sz = 512
    rng = random.Random(2244)
    rgb = bytearray(sz * sz * 3)
    ht = [0.5] * (sz * sz)
    for y in range(sz):
        for x in range(sz):
            idx = y * sz + x
            u = x / sz
            v = y / sz
            g = rng.random()
            # Realistic twin dark tyre wear tracks
            t1 = math.exp(-((u - 0.30) ** 2) / 0.008)
            t2 = math.exp(-((u - 0.70) ** 2) / 0.008)
            wear = (t1 + t2) * 14.0
            # Gentle wet-patch macro variation
            patch = math.sin(v * math.tau * 2.0 + u * math.tau) * math.cos(v * math.tau * 3.0 - u * 4.0)
            base = 40 + (g - 0.5) * 18 - wear + patch * 6
            sp = 20 if g > 0.975 else 0
            ht[idx] = max(0.0, min(1.0, 0.35 + g * 0.45 - (t1 + t2) * 0.15))
            i = idx * 3
            rgb[i] = clamp8(base + sp)
            rgb[i + 1] = clamp8(base + sp + 2)
            rgb[i + 2] = clamp8(base + sp + 6)

    img = Image.frombytes("RGB", (sz, sz), bytes(rgb))
    draw = ImageDraw.Draw(img)
    # Subtle tar-filled hairline cracks
    for _ in range(10):
        cx, cy = rng.randint(40, sz - 40), rng.randint(0, sz - 1)
        pts = [(cx, cy)]
        for _ in range(6):
            cx += rng.randint(-14, 14)
            cy += rng.randint(12, 28)
            pts.append((cx, cy % sz))
        draw.line(pts, fill=(22, 24, 28), width=2)

    # Bold golden shoulder lines + crisp reflective white dashed lane divider
    draw.rectangle([8, 0, 22, sz], fill=(226, 174, 26))
    draw.rectangle([sz - 22, 0, sz - 8, sz], fill=(226, 174, 26))
    for dash_y in range(0, sz, 128):
        draw.rectangle([sz // 2 - 6, dash_y + 10, sz // 2 + 6, dash_y + 78], fill=(236, 238, 236))

    img.save(OUT / "asphalt_albedo.png")
    save_normal_from_height(OUT / "asphalt_normal.png", ht, sz, strength=2.6)


def bake_coach_blue_v3() -> None:
    """Deep royal-blue ICF/LHB Indian Express livery with rich contrast & warm lit windows."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (10, 38, 102))
    draw = ImageDraw.Draw(img)
    # Deep steel-blue lower/upper body + vibrant cyan-blue window band + cream/saffron stripes
    draw.rectangle([0, 62, w, 150], fill=(24, 92, 182))
    draw.rectangle([0, 48, w, 58], fill=(244, 236, 208))
    draw.rectangle([0, 152, w, 162], fill=(244, 236, 208))
    draw.rectangle([0, 164, w, 172], fill=(238, 108, 18))
    # Subtle corrugated lower steel ribs
    for ry in range(180, 232, 9):
        draw.line([(0, ry), (w, ry)], fill=(6, 20, 60), width=2)
        draw.line([(0, ry + 2), (w, ry + 2)], fill=(22, 66, 146), width=1)
    # Clean dark roof skirt & lower frame
    draw.rectangle([0, 0, w, 20], fill=(34, 40, 50))
    draw.rectangle([0, 230, w, h], fill=(16, 18, 24))
    # Detailed passenger windows with warm interior light & bars
    for wx in range(30, w - 36, 62):
        draw.rounded_rectangle([wx, 72, wx + 46, 138], radius=5, fill=(10, 18, 30), outline=(224, 230, 238), width=3)
        draw.rectangle([wx + 6, 79, wx + 40, 102], fill=(242, 186, 98))
        draw.rectangle([wx + 6, 104, wx + 40, 132], fill=(42, 54, 72))
        for by in (92, 108, 124):
            draw.line([(wx + 2, by), (wx + 44, by)], fill=(196, 204, 214), width=2)
    # Bright safety-yellow boarding door panels at both ends
    draw.rectangle([4, 26, 22, 228], fill=(244, 192, 28))
    draw.rectangle([w - 22, 26, w - 4, 228], fill=(244, 192, 28))
    draw.rectangle([8, 42, 18, 120], fill=(28, 36, 48))
    draw.rectangle([w - 18, 42, w - 8, 120], fill=(28, 36, 48))
    img.save(OUT / "indian_coach_blue.png")


def bake_rajdhani_side() -> None:
    """Iconic Rajdhani Express crimson-red & brushed silver LHB stainless livery!"""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (168, 24, 30))
    draw = ImageDraw.Draw(img)
    # Brushed silver upper/lower LHB band
    draw.rectangle([0, 20, w, 54], fill=(196, 202, 210))
    draw.rectangle([0, 190, w, 232], fill=(182, 190, 200))
    # Dark obsidian window band + warm gold pinstripe
    draw.rectangle([0, 62, w, 148], fill=(14, 18, 26))
    draw.rectangle([0, 152, w, 160], fill=(248, 202, 52))
    draw.rectangle([0, 0, w, 20], fill=(56, 62, 72))
    draw.rectangle([0, 232, w, h], fill=(20, 22, 28))
    # Flush tinted AC coach windows with sunlit sky reflections
    for wx in range(18, w - 24, 78):
        draw.rounded_rectangle([wx, 70, wx + 64, 140], radius=6, fill=(10, 16, 26), outline=(218, 224, 232), width=2)
        draw.line([(wx + 12, 74), (wx + 40, 136)], fill=(96, 136, 178), width=4)
        draw.line([(wx + 24, 74), (wx + 50, 136)], fill=(238, 198, 132), width=2)
    # Sliding stainless door
    draw.rectangle([226, 28, 286, 226], fill=(176, 28, 36), outline=(228, 232, 238), width=3)
    draw.rectangle([240, 68, 272, 136], fill=(14, 22, 34), outline=(228, 232, 238), width=2)
    img.save(OUT / "rajdhani_side.png")


def bake_vande_bharat_v3() -> None:
    """High-contrast gleaming Vande Bharat Express white / obsidian / vibrant saffron livery."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (228, 234, 242))
    draw = ImageDraw.Draw(img)
    for y in range(h):
        d = int(math.sin((y / h) * math.pi) * 20)
        if y < 60 or y > 192:
            draw.line([(0, y), (w, y)], fill=(clamp8(212 + d), clamp8(220 + d), clamp8(232 + d)))
    draw.rectangle([0, 60, w, 148], fill=(10, 14, 24))
    for wx in range(0, w, 86):
        draw.rectangle([wx, 60, wx + 10, 148], fill=(24, 32, 44))
        draw.line([(wx + 18, 66), (wx + 56, 142)], fill=(96, 146, 204), width=5)
        draw.line([(wx + 32, 66), (wx + 70, 142)], fill=(246, 206, 142), width=2)
    draw.rectangle([0, 154, w, 178], fill=(246, 102, 14))
    draw.rectangle([0, 180, w, 198], fill=(12, 62, 166))
    draw.rectangle([0, 216, w, h], fill=(42, 48, 58))
    draw.rectangle([226, 48, 286, 228], fill=(214, 224, 236), outline=(56, 66, 80), width=3)
    draw.rectangle([238, 70, 274, 140], fill=(12, 20, 32))
    img.save(OUT / "vande_bharat_side.png")


def bake_warning_chevron() -> None:
    """Clean glowing red/amber forward chevron arrows projected along the rail track ahead of oncoming trains."""
    w, h = 256, 512
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    # Soft outer lane glow edges
    draw.rectangle([10, 0, 20, h], fill=(255, 68, 32, 160))
    draw.rectangle([w - 20, 0, w - 10, h], fill=(255, 68, 32, 160))
    # Crisp repeated chevrons pointing toward bottom (toward the oncoming player!)
    for y in range(0, h, 128):
        pts = [(36, y + 18), (w // 2, y + 84), (w - 36, y + 18), (w - 36, y + 54), (w // 2, y + 118), (36, y + 54)]
        draw.polygon(pts, fill=(255, 58, 28, 215))
        inner = [(58, y + 26), (w // 2, y + 88), (w - 58, y + 26), (w - 58, y + 40), (w // 2, y + 100), (58, y + 40)]
        draw.polygon(inner, fill=(255, 200, 64, 235))
    img.save(OUT / "warning_chevron_rgba.png")


def bake_billboard(filename: str, bg: tuple[int, int, int], accent: tuple[int, int, int], line1: str, line2: str) -> None:
    w, h = 512, 192
    img = Image.new("RGB", (w, h), bg)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, w, 18], fill=accent)
    draw.rectangle([0, h - 18, w, h], fill=accent)
    draw.rectangle([8, 26, w - 9, h - 27], outline=(255, 255, 255), width=3)
    draw.text((w // 2, 74), line1, fill=(255, 255, 255), anchor="mm", font_size=54)
    draw.text((w // 2, 132), line2, fill=(255, 224, 112), anchor="mm", font_size=26)
    img.save(OUT / filename)


def bake_neem_v3() -> None:
    """Denser, more painterly sunlit tropical neem tree canopy with real dark interior depth."""
    sz = 512
    img = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(8842)
    cx, cy = sz * 0.5, sz * 0.52

    for a_deg in range(0, 360, 36):
        a = math.radians(a_deg + rng.uniform(-10, 10))
        ln = rng.uniform(110, 190)
        draw.line([(cx, cy), (cx + math.cos(a) * ln, cy + math.sin(a) * ln)], fill=(50, 36, 22, 255), width=7)

    # Dark interior shadows first, then mid greens, then sunlit olive-gold top tips
    layers = [
        (160, (18, 46, 20, 255), 0.72, 22, 38),
        (260, (30, 74, 28, 255), 0.88, 18, 30),
        (220, (48, 106, 36, 255), 0.96, 15, 26),
        (120, (86, 148, 48, 250), 0.95, 13, 22),
    ]
    for count, col, max_r, min_w, max_w in layers:
        for _ in range(count):
            ang = rng.uniform(0, math.tau)
            dist = math.sqrt(rng.random()) * 212 * max_r
            lx = cx + math.cos(ang) * dist
            ly = cy + math.sin(ang) * dist * 0.88
            # Bias bright layer to upper sun-lit crown
            if col[0] > 70 and ly > sz * 0.48:
                continue
            la = ang + rng.uniform(-0.85, 0.85)
            lw = rng.uniform(min_w, max_w)
            lh = lw * 0.45
            pts = [
                (lx - math.cos(la) * lw, ly - math.sin(la) * lw),
                (lx - math.sin(la) * lh, ly + math.cos(la) * lh),
                (lx + math.cos(la) * lw, ly + math.sin(la) * lw),
                (lx + math.sin(la) * lh, ly - math.cos(la) * lh),
            ]
            draw.polygon(pts, fill=col)
    img.save(OUT / "neem_foliage_rgba.png")


def main() -> None:
    print("Baking Indian Subway v3 photorealistic textures...")
    bake_single_track_ballast()
    bake_wet_asphalt()
    bake_coach_blue_v3()
    bake_rajdhani_side()
    bake_vande_bharat_v3()
    bake_warning_chevron()
    bake_billboard("billboard_metro.png", (14, 52, 128), (242, 120, 20), "MUMBAI EXPRESS", "NON-STOP  •  FAST LINE")
    bake_billboard("billboard_chai.png", (156, 44, 22), (248, 198, 42), "MASALA CHAI", "GARAM  •  PLATFORM 1")
    bake_neem_v3()
    print("Done! v3 textures ready.")


if __name__ == "__main__":
    main()
