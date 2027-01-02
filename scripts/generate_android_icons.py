#!/usr/bin/env python3
"""Generate crisp adaptive launcher icons (mdpi..xxxhdpi) for Dilli to Himalaya: Heroes."""
import os
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RES_DIR = ROOT / "android" / "res"

DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}


def draw_icon(size: int, round_mask: bool = False) -> Image.Image:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background radial-inspired gradient (saffron top-glow to deep indigo)
    for y in range(s):
        t = y / s
        r = int(12 + (22 - 12) * t)
        g = int(28 + (16 - 28) * t)
        b = int(58 + (42 - 58) * t)
        draw.line([(0, y), (s, y)], fill=(r, g, b, 255))

    # Sunset saffron disc
    cx, cy = int(s * 0.5), int(s * 0.44)
    sun_r = int(s * 0.30)
    draw.ellipse((cx - sun_r, cy - sun_r, cx + sun_r, cy + sun_r), fill=(255, 168, 36, 255))
    inner_r = int(s * 0.22)
    draw.ellipse((cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r), fill=(255, 224, 96, 255))

    # Himalayan mountain silhouettes
    draw.polygon(
        [(0, int(s * 0.72)), (int(s * 0.26), int(s * 0.36)), (int(s * 0.54), int(s * 0.68)), (int(s * 0.78), int(s * 0.32)), (s, int(s * 0.66)), (s, s), (0, s)],
        fill=(18, 42, 74, 255),
    )
    # Snow caps
    draw.polygon(
        [(int(s * 0.26), int(s * 0.36)), (int(s * 0.18), int(s * 0.48)), (int(s * 0.24), int(s * 0.46)), (int(s * 0.30), int(s * 0.50)), (int(s * 0.34), int(s * 0.46))],
        fill=(238, 246, 255, 255),
    )
    draw.polygon(
        [(int(s * 0.78), int(s * 0.32)), (int(s * 0.70), int(s * 0.46)), (int(s * 0.76), int(s * 0.43)), (int(s * 0.82), int(s * 0.48)), (int(s * 0.86), int(s * 0.44))],
        fill=(238, 246, 255, 255),
    )

    # Highway perspective stripe
    draw.polygon(
        [(int(s * 0.42), int(s * 0.58)), (int(s * 0.58), int(s * 0.58)), (int(s * 0.86), s), (int(s * 0.14), s)],
        fill=(32, 36, 44, 255),
    )
    draw.polygon(
        [(int(s * 0.49), int(s * 0.61)), (int(s * 0.51), int(s * 0.61)), (int(s * 0.54), int(s * 0.94)), (int(s * 0.46), int(s * 0.94))],
        fill=(245, 200, 75, 255),
    )

    # Stylized hero silhouette + racing star emblem
    # Helmet / body crest
    draw.ellipse((int(s * 0.39), int(s * 0.48), int(s * 0.61), int(s * 0.70)), fill=(14, 96, 207, 255), outline=(255, 255, 255, 255), width=max(2, s // 48))
    # Visor
    draw.rounded_rectangle((int(s * 0.43), int(s * 0.55), int(s * 0.57), int(s * 0.61)), radius=s // 32, fill=(100, 232, 255, 255))
    # Golden lightning bolt / star accent
    bolt = [
        (int(s * 0.52), int(s * 0.17)),
        (int(s * 0.43), int(s * 0.31)),
        (int(s * 0.50), int(s * 0.31)),
        (int(s * 0.47), int(s * 0.42)),
        (int(s * 0.58), int(s * 0.27)),
        (int(s * 0.51), int(s * 0.27)),
    ]
    draw.polygon(bolt, fill=(255, 255, 255, 255))

    # Crisp border ring
    if round_mask:
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, s - 1, s - 1), fill=255)
        out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        out.paste(img, (0, 0), mask)
        ImageDraw.Draw(out).ellipse((s // 48, s // 48, s - s // 48, s - s // 48), outline=(245, 200, 75, 220), width=max(2, s // 32))
        img = out
    else:
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.22), fill=255)
        out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        out.paste(img, (0, 0), mask)
        ImageDraw.Draw(out).rounded_rectangle((s // 48, s // 48, s - s // 48, s - s // 48), radius=int(s * 0.21), outline=(245, 200, 75, 220), width=max(2, s // 32))
        img = out

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    for folder, px in DENSITIES.items():
        out_dir = RES_DIR / folder
        os.makedirs(out_dir, exist_ok=True)
        draw_icon(px, round_mask=False).save(out_dir / "ic_launcher.png")
        draw_icon(px, round_mask=True).save(out_dir / "ic_launcher_round.png")
    print(f"Generated launcher icons in {RES_DIR}")


if __name__ == "__main__":
    main()
