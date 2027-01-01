"""Fast PBR texture baker for Level 2: Indian Subway / Rail Corridor."""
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


def bake_asphalt() -> None:
    sz = 512
    rng = random.Random(2101)
    rgb = bytearray(sz * sz * 3)
    ht = [0.5] * (sz * sz)
    for y in range(sz):
        for x in range(sz):
            idx = y * sz + x
            g = rng.random()
            # subtle tire-wear darker track bands
            wear = math.sin((x / sz) * math.tau * 2.0) * 0.5 + 0.5
            base = 46 + (g - 0.5) * 28 - wear * 10
            # tiny quartz aggregate sparkles
            sp = 26 if g > 0.96 else 0
            ht[idx] = max(0.0, min(1.0, 0.3 + g * 0.55))
            i = idx * 3
            rgb[i] = clamp8(base + sp)
            rgb[i + 1] = clamp8(base + sp + 1)
            rgb[i + 2] = clamp8(base + sp + 4)

    img = Image.frombytes("RGB", (sz, sz), bytes(rgb))
    draw = ImageDraw.Draw(img)
    # Crisp weathered white dashed center line + yellow curb strips
    draw.rectangle([0, 0, 14, sz], fill=(215, 168, 32))
    draw.rectangle([sz - 14, 0, sz, sz], fill=(215, 168, 32))
    for dash_y in range(0, sz, 128):
        draw.rectangle([sz // 2 - 5, dash_y + 12, sz // 2 + 5, dash_y + 76], fill=(226, 228, 224))
    img.save(OUT / "asphalt_albedo.png")
    save_normal_from_height(OUT / "asphalt_normal.png", ht, sz, strength=2.4)


def bake_ballast() -> None:
    sz = 512
    rng = random.Random(3209)
    img = Image.new("RGB", (sz, sz), (84, 78, 70))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 90)
    hd = ImageDraw.Draw(h_img)

    # Dense crushed grey-brown railway granite gravel
    stone_cols = [(118, 110, 98), (94, 88, 78), (72, 66, 60), (138, 128, 114), (62, 58, 54)]
    for _ in range(5200):
        x = rng.randint(0, sz - 1)
        y = rng.randint(0, sz - 1)
        rx = rng.randint(3, 8)
        ry = rng.randint(2, 6)
        c = rng.choice(stone_cols)
        hv = rng.randint(100, 230)
        draw.ellipse([x - rx, y - ry, x + rx, y + ry], fill=c)
        hd.ellipse([x - rx, y - ry, x + rx, y + ry], fill=hv)

    # Concrete / timber railway sleeper ties spanning horizontally across the track
    ties = 8
    step = sz // ties
    for t in range(ties):
        ty = t * step + 10
        tie_h = 22
        draw.rectangle([28, ty, sz - 28, ty + tie_h], fill=(122, 116, 108), outline=(56, 52, 48))
        hd.rectangle([28, ty, sz - 28, ty + tie_h], fill=215)
        # Rust-stained rail clamp plates
        for cx in (122, sz - 122):
            draw.rectangle([cx - 18, ty - 2, cx + 18, ty + tie_h + 2], fill=(82, 56, 38))
            hd.rectangle([cx - 18, ty - 2, cx + 18, ty + tie_h + 2], fill=245)

    img.save(OUT / "ballast_albedo.png")
    h_bytes = h_img.tobytes()
    save_normal_from_height(OUT / "ballast_normal.png", [b / 255.0 for b in h_bytes], sz, strength=4.2)


def bake_concrete() -> None:
    sz = 512
    rng = random.Random(4301)
    img = Image.new("RGB", (sz, sz), (144, 146, 148))
    draw = ImageDraw.Draw(img)
    h_img = Image.new("L", (sz, sz), 128)
    hd = ImageDraw.Draw(h_img)
    for _ in range(3200):
        x, y = rng.randint(0, sz - 1), rng.randint(0, sz - 1)
        r = rng.randint(2, 10)
        d = rng.randint(-18, 16)
        c = (clamp8(146 + d), clamp8(148 + d), clamp8(150 + d))
        draw.ellipse([x - r, y - r, x + r, y + r], fill=c)
        hd.ellipse([x - r, y - r, x + r, y + r], fill=clamp8(128 + d * 3))
    # Subtle expansion panel joints & soot streaks
    for p in range(0, sz, 128):
        draw.line([(p, 0), (p, sz)], fill=(96, 98, 102), width=3)
        draw.line([(0, p), (sz, p)], fill=(96, 98, 102), width=3)
        hd.line([(p, 0), (p, sz)], fill=40, width=3)
        hd.line([(0, p), (sz, p)], fill=40, width=3)
    img.save(OUT / "concrete_albedo.png")
    h_bytes = h_img.tobytes()
    save_normal_from_height(OUT / "concrete_normal.png", [b / 255.0 for b in h_bytes], sz, strength=3.0)


def bake_indian_coach_blue() -> None:
    """Iconic Indian Railways blue/sky-stripe express passenger coach livery."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (22, 68, 148))
    draw = ImageDraw.Draw(img)
    # Lighter blue window band + cream accent stripes
    draw.rectangle([0, 68, w, 152], fill=(56, 134, 212))
    draw.rectangle([0, 56, w, 66], fill=(232, 224, 200))
    draw.rectangle([0, 154, w, 164], fill=(232, 224, 200))
    # Subtle corrugated lower steel ribs
    for ry in range(174, 236, 10):
        draw.line([(0, ry), (w, ry)], fill=(14, 46, 104), width=2)
    # Dark roof edge & undercarriage band
    draw.rectangle([0, 0, w, 24], fill=(78, 84, 92))
    draw.rectangle([0, 236, w, h], fill=(38, 40, 44))
    # Coach windows with security bars
    for wx in range(28, w - 36, 62):
        draw.rounded_rectangle([wx, 78, wx + 46, 140], radius=6, fill=(24, 34, 48), outline=(196, 208, 224), width=2)
        # Subtle warm interior lamp glow hint
        draw.rectangle([wx + 8, 86, wx + 38, 102], fill=(92, 108, 128))
        # Iconic Indian Railways horizontal window bars
        for by in (98, 112, 126):
            draw.line([(wx + 2, by), (wx + 44, by)], fill=(176, 186, 198), width=2)
    # Yellow end door accent
    draw.rectangle([4, 36, 20, 232], fill=(228, 182, 42))
    draw.rectangle([w - 20, 36, w - 4, 232], fill=(228, 182, 42))
    img.save(OUT / "indian_coach_blue.png")


def bake_vande_bharat_side() -> None:
    """Modern Vande Bharat Express / Indian Metro sleek white-saffron-blue livery."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (234, 238, 244))
    draw = ImageDraw.Draw(img)
    # Continuous dark tinted glass band
    draw.rectangle([0, 68, w, 148], fill=(22, 28, 38))
    # Bold saffron-orange & royal blue modern speed stripes
    draw.rectangle([0, 154, w, 174], fill=(238, 118, 22))
    draw.rectangle([0, 176, w, 190], fill=(18, 72, 168))
    # Subtle silver lower skirt
    draw.rectangle([0, 212, w, h], fill=(78, 86, 98))
    draw.rectangle([0, 0, w, 26], fill=(162, 170, 180))
    # Window dividers & faint cyan-warm reflection glare
    for wx in range(0, w, 86):
        draw.rectangle([wx, 68, wx + 8, 148], fill=(34, 42, 54))
        draw.line([(wx + 20, 74), (wx + 58, 142)], fill=(68, 92, 118), width=3)
    # Automated plug sliding door near center
    draw.rectangle([226, 60, 286, 228], fill=(214, 222, 232), outline=(92, 102, 118), width=2)
    draw.rectangle([238, 76, 274, 142], fill=(26, 34, 46))
    img.save(OUT / "vande_bharat_side.png")


def main() -> None:
    print("Baking Indian Subway / Railway PBR textures into", OUT)
    bake_asphalt()
    bake_ballast()
    bake_concrete()
    bake_indian_coach_blue()
    bake_vande_bharat_side()
    print("Done! Indian Subway textures ready.")


if __name__ == "__main__":
    main()
