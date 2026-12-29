from pathlib import Path

import numpy as np
from PIL import Image

ASSETS = Path(__file__).parent.parent / "assets" / "390x450-amazfit-bip-6"
SCALE = 4


def bubble(size, edge, body, light, rim):
    n = size * SCALE
    y, x = np.mgrid[0:n, 0:n]
    u = (x + 0.5) / n * 2 - 1
    v = (y + 0.5) / n * 2 - 1
    r = np.sqrt(u * u + v * v)
    glow = np.clip(1 - np.sqrt((u + 0.28) ** 2 + (v + 0.36) ** 2) / 1.25, 0, 1)[..., None]
    shade = np.clip((r - 0.55) / 0.45, 0, 1)[..., None] ** 2
    color = np.array(body) * (1 - glow) + np.array(light) * glow
    color = color * (1 - shade) + np.array(edge) * shade
    bounce = (np.clip((u * 0.5 + v * 0.85 - 0.55) / 0.45, 0, 1) * np.clip((r - 0.7) / 0.3, 0, 1))[..., None]
    color = color * (1 - bounce) + np.array(rim) * bounce
    alpha = np.where(r <= 1, 255, 0)[..., None]
    pixels = np.concatenate([color, alpha], axis=2).clip(0, 255).astype("uint8")
    return Image.fromarray(pixels, "RGBA").resize((size, size), Image.LANCZOS)


idle = dict(edge=(18, 27, 56), body=(30, 45, 92), light=(66, 88, 150), rim=(48, 66, 122))
lit = dict(edge=(32, 74, 226), body=(52, 108, 255), light=(172, 214, 255), rim=(116, 170, 255))

ASSETS.mkdir(parents=True, exist_ok=True)
bubble(200, **idle).save(ASSETS / "bubble-idle.png")
bubble(200, **lit).save(ASSETS / "bubble-lit.png")

icon = Image.new("RGBA", (124, 124), (0, 0, 0, 0))
icon.alpha_composite(bubble(124, edge=(10, 14, 30), body=(12, 17, 36), light=(20, 27, 54), rim=(14, 20, 42)))
icon.alpha_composite(bubble(76, **lit), (24, 24))
icon.save(ASSETS / "icon.png")
