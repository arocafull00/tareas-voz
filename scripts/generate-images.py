from pathlib import Path

import numpy as np
from PIL import Image

ASSETS = Path(__file__).parent.parent / "assets" / "390x450-amazfit-bip-6"
ORB = 208
SCALE = 3

DEEP = (22, 20, 116)
INDIGO = (84, 82, 242)
SKY = (104, 176, 255)
ICE = (236, 247, 255)
VIOLET = (170, 104, 255)


def grid(size):
    n = size * SCALE
    axis = (np.arange(n) + 0.5) / n * 2 - 1
    u, v = np.meshgrid(axis, axis)
    return u, v, np.sqrt(u * u + v * v)


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def noise(n, cells, seed):
    spectrum = np.fft.fft2(np.random.default_rng(seed).normal(size=(n, n)))
    freq = np.fft.fftfreq(n) * n
    fx, fy = np.meshgrid(freq, freq)
    field = np.fft.ifft2(spectrum * np.exp(-(fx**2 + fy**2) / (2 * cells**2))).real
    return field / field.std()


def ramp(t, stops):
    positions = [p for p, _ in stops]
    return np.stack([np.interp(t, positions, [c[i] for _, c in stops]) for i in range(3)], axis=-1)


def save(name, size, rgb, alpha):
    pixels = np.concatenate([np.broadcast_to(rgb, alpha.shape + (3,)), alpha[..., None] * 255], axis=-1)
    premultiplied = pixels.copy()
    premultiplied[..., :3] *= alpha[..., None]
    small = premultiplied.reshape(size, SCALE, size, SCALE, 4).mean(axis=(1, 3))
    small[..., :3] = np.where(small[..., 3:] > 0, small[..., :3] / np.maximum(small[..., 3:] / 255, 1e-6), 0)
    Image.fromarray(small.clip(0, 255).round().astype("uint8"), "RGBA").save(ASSETS / name)


def orb():
    u, v, r = grid(ORB)
    n = len(u)
    disc = (r <= 0.985).astype(float)

    theta = np.arctan2(v, u)
    arms = smooth(0.02, 0.5, r)
    drift = noise(n, 1.1, 11) * 0.45
    wave = np.sin(theta + 2.4 * r + drift) * arms
    curl = np.sin(2 * theta - 3.2 * r + drift * 1.4 + 1.1) * arms
    field = 0.4 + 0.25 * wave + 0.13 * curl
    color = ramp(field, [(0, DEEP), (0.36, INDIGO), (0.62, SKY), (0.86, ICE)])
    tint = smooth(0.15, 0.95, np.sin(theta + 2.4 * r + drift + 2.5) * arms)[..., None] * 0.6
    shade = 1 - 0.42 * smooth(0.55, 1, r)[..., None]
    save("orb-flow.png", ORB, (color * (1 - tint) + np.array(VIOLET) * tint) * shade, disc)

    veil = noise(n, 1.1, 73) * 0.4
    ribbon = np.exp(-(((r - 0.5 - 0.16 * np.sin(theta + veil)) / 0.17) ** 2)) * smooth(-0.5, 1, np.sin(theta + 1.2 + veil))
    save("orb-mist.png", ORB, np.array(ICE, dtype=float), ribbon * smooth(0.98, 0.7, r) * 0.8)

    rim = np.exp(-(((r - 0.955) / 0.022) ** 2)) * (0.3 + 0.7 * smooth(0.1, -0.95, v * 0.85 + u * 0.4))
    bounce = np.exp(-(((r - 0.9) / 0.06) ** 2)) * smooth(0.35, 1, v * 0.9 - u * 0.35) * 0.5
    gloss = np.exp(-(((u + 0.2) / 0.42) ** 2 + ((v + 0.66) / 0.17) ** 2)) * 0.5
    light = np.clip(rim * 0.95 + bounce + gloss, 0, 1)
    save("orb-glass.png", ORB, np.array((228, 238, 255), dtype=float), light * disc)


def glow(name, size, color, strength, power):
    _, _, r = grid(size)
    inner = (ORB / 2 - 4) / (size / 2)
    fade = np.clip((1 - r) / (1 - inner), 0, 1) ** power
    save(name, size, np.array(color, dtype=float), fade * strength * (r >= inner - 0.03))


ASSETS.mkdir(parents=True, exist_ok=True)
np.seterr(all="ignore")
orb()
glow("glow-near.png", 272, (98, 104, 248), 0.6, 2.0)
glow("glow-far.png", 352, (88, 92, 246), 0.6, 1.7)

icon = Image.open(ASSETS.parent / "icon.png").convert("RGBA")
icon.resize((124, 124), Image.LANCZOS).save(ASSETS / "icon.png")
