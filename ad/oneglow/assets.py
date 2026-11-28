"""Procedural assets: app icons, glyphs, photo, mini map, streak."""
import math
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw

from .gfx import hx, aura, _grid, _premul, font, orb_spr


def _from_pil(im, res_scale):
    a = np.asarray(im, np.float32) / 255.0
    return _premul(a.astype(np.float32))


@lru_cache(maxsize=256)
def icon_spr(kind, radius, color, res=1.0):
    """Glassy app icon: coloured orb with a white glyph. Anchor = centre."""
    c = hx(color)
    dark = "#%02x%02x%02x" % tuple(int(v * 255 * 0.55) for v in c)
    arr, ext = orb_spr(radius, res=res, label="", c1=dark, c2=color, lip=True)
    arr = arr.copy()
    S = arr.shape[0]
    ss = 4
    im = Image.new("L", (S * ss, S * ss), 0)
    d = ImageDraw.Draw(im)
    R = radius * res * ss
    cx = cy = S * ss / 2
    cy -= R * 0.04
    g = R * 0.46
    w = max(1, int(R * 0.09))
    if kind == "msg":
        d.rounded_rectangle([cx - g, cy - g * 0.75, cx + g, cy + g * 0.55], radius=g * 0.35, fill=255)
        d.polygon([(cx - g * 0.45, cy + g * 0.4), (cx - g * 0.65, cy + g * 0.95),
                   (cx - g * 0.05, cy + g * 0.5)], fill=255)
    elif kind == "cal":
        d.rounded_rectangle([cx - g, cy - g * 0.8, cx + g, cy + g * 0.9], radius=g * 0.2, fill=255)
        d.rectangle([cx - g, cy - g * 0.8, cx + g, cy - g * 0.35], fill=200)
        f = font("Bold", int(g * 1.05))
        d.text((cx, cy + g * 0.3), "7", font=f, fill=0, anchor="mm")
    elif kind == "photo":
        d.rounded_rectangle([cx - g, cy - g * 0.78, cx + g, cy + g * 0.78], radius=g * 0.2, fill=255)
        d.polygon([(cx - g * 0.8, cy + g * 0.6), (cx - g * 0.2, cy - g * 0.15),
                   (cx + g * 0.25, cy + g * 0.3), (cx + g * 0.45, cy + g * 0.1),
                   (cx + g * 0.8, cy + g * 0.6)], fill=0)
        d.ellipse([cx + g * 0.25, cy - g * 0.55, cx + g * 0.6, cy - g * 0.2], fill=0)
    elif kind == "pin":
        r = g * 0.62
        d.ellipse([cx - r, cy - g * 0.95, cx + r, cy - g * 0.95 + 2 * r], fill=255)
        d.polygon([(cx - r * 0.86, cy - g * 0.95 + r * 1.5), (cx + r * 0.86, cy - g * 0.95 + r * 1.5),
                   (cx, cy + g * 0.95)], fill=255)
        rr = r * 0.4
        d.ellipse([cx - rr, cy - g * 0.95 + r - rr, cx + rr, cy - g * 0.95 + r + rr], fill=0)
    elif kind == "bell":
        d.chord([cx - g * 0.7, cy - g * 0.9, cx + g * 0.7, cy + g * 0.5], 180, 360, fill=255)
        d.rectangle([cx - g * 0.7, cy - g * 0.2, cx + g * 0.7, cy + g * 0.45], fill=255)
        d.polygon([(cx - g * 0.7, cy + g * 0.3), (cx - g * 0.95, cy + g * 0.6),
                   (cx + g * 0.95, cy + g * 0.6), (cx + g * 0.7, cy + g * 0.3)], fill=255)
        d.ellipse([cx - g * 0.22, cy + g * 0.6, cx + g * 0.22, cy + g * 0.98], fill=255)
    elif kind == "check":
        d.line([(cx - g * 0.6, cy), (cx - g * 0.15, cy + g * 0.45), (cx + g * 0.65, cy - g * 0.45)],
               fill=255, width=int(R * 0.16), joint="curve")
    im = im.resize((S, S), Image.LANCZOS)
    a = np.asarray(im, np.float32)[..., None] / 255.0
    if kind == "cal":
        # "7" knocked out: re-tint the dark pixels inside the page with the colour
        pass
    arr[..., :3] = arr[..., :3] * (1 - a) + a * 1.0
    arr[..., 3:4] = np.maximum(arr[..., 3:4], a)
    return arr, ext


@lru_cache(maxsize=64)
def photo_spr(w, h, res=1.0, layer="base"):
    """Sunset photo; layer 'base' (clean) or 'blob' (the stray photobomber)."""
    Wp, Hp = int(math.ceil(w * res)), int(math.ceil(h * res))
    X, Y = _grid(Wp, Hp)
    u, v = X / Wp, Y / Hp
    if layer == "base":
        sky = hx("#FFAA00") * (1 - v[..., None]) * 0.9 + hx("#7C4DFF") * v[..., None] * 0.8
        sun = np.clip(1 - np.hypot(u - 0.68, (v - 0.42) * Hp / Wp) / 0.09, 0, 1)[..., None]
        col = sky + sun * 0.9
        hill = 0.62 + 0.08 * np.sin(u * 9.0) + 0.05 * np.sin(u * 23 + 1)
        hm = np.clip((v - hill) * Hp, 0, 1)[..., None]
        col = col * (1 - hm) + hx("#1B1530") * hm
        hill2 = 0.78 + 0.05 * np.sin(u * 6 + 2)
        hm2 = np.clip((v - hill2) * Hp, 0, 1)[..., None]
        col = col * (1 - hm2) + hx("#0E0B1C") * hm2
        a = np.ones((Hp, Wp, 1), np.float32)
    else:
        # silhouette: head + shoulders, left-centre
        d1 = np.hypot((u - 0.32) * Wp, (v - 0.5) * Hp) / (0.11 * Hp)
        d2 = np.hypot((u - 0.32) * Wp / 2.0, (v - 1.05) * Hp) / (0.42 * Hp)
        a = np.clip((1 - np.minimum(d1, d2)) * 8, 0, 1)[..., None]
        col = np.broadcast_to(hx("#140F22"), (Hp, Wp, 3))
    # rounded corners
    from .gfx import sdf_rrect
    dd = sdf_rrect(X, Y, Wp / 2, Hp / 2, Wp / 2, Hp / 2, 14 * res)
    a = a * np.clip(0.5 - dd, 0, 1)[..., None]
    arr = np.concatenate([col * a, a], -1).astype(np.float32)
    return arr, (-w / 2, -h / 2, -w / 2 + Wp / res, -h / 2 + Hp / res)


@lru_cache(maxsize=32)
def map_spr(w, h, res=1.0):
    Wp, Hp = int(math.ceil(w * res)), int(math.ceil(h * res))
    im = Image.new("RGBA", (Wp * 2, Hp * 2), (24, 26, 38, 255))
    d = ImageDraw.Draw(im)
    s = 2 * res
    for x in (30, 95, 170, 230):
        d.line([(x * s, 0), (x * s - 20 * s, Hp * 2)], fill=(52, 56, 76, 255), width=int(5 * s))
    for y in (25, 60, 95):
        d.line([(0, y * s), (Wp * 2, y * s + 8 * s)], fill=(52, 56, 76, 255), width=int(5 * s))
    d.ellipse([150 * s, 5 * s, 230 * s, 45 * s], fill=(28, 52, 44, 255))
    im = im.resize((Wp, Hp), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255.0
    X, Y = _grid(Wp, Hp)
    from .gfx import sdf_rrect
    dd = sdf_rrect(X, Y, Wp / 2, Hp / 2, Wp / 2, Hp / 2, 14 * res)
    a[..., 3] *= np.clip(0.5 - dd, 0, 1)
    return _premul(a), (-w / 2, -h / 2, -w / 2 + Wp / res, -h / 2 + Hp / res)


@lru_cache(maxsize=16)
def streak_spr(w, h, res=1.0, color="#BFF6FF"):
    """Anamorphic horizontal streak. Anchor = centre."""
    Wp, Hp = int(math.ceil(w * res)), int(math.ceil(h * res))
    X, Y = _grid(Wp, Hp)
    x = (X - Wp / 2) / (Wp / 2)
    y = (Y - Hp / 2) / (Hp / 2)
    a = np.exp(-(y * 4.0) ** 2) * np.clip(1 - np.abs(x), 0, 1) ** 1.6
    a = a + 0.35 * np.exp(-(y * 1.4) ** 2) * np.clip(1 - np.abs(x) * 1.6, 0, 1) ** 2
    a = np.clip(a, 0, 1)[..., None]
    arr = np.concatenate([hx(color) * a, a], -1).astype(np.float32)
    return arr, (-w / 2, -h / 2, w / 2, h / 2)


@lru_cache(maxsize=8)
def stage_bg(W, H):
    """Near-black stage with one dim violet glow."""
    X, Y = _grid(W, H)
    cx, cy = W * 0.5, H * 0.42
    d = np.hypot((X - cx) / (max(W, H) * 0.55), (Y - cy) / (max(W, H) * 0.42))
    g = np.clip(1 - d, 0, 1) ** 2.2
    bg = hx("#06070E")[None, None] + hx("#7C4DFF")[None, None] * (g[..., None] * 0.13)
    # vignette factor stored separately
    vig = 1 - 0.38 * np.clip(np.hypot((X - W / 2) / (W * 0.62), (Y - H / 2) / (H * 0.62)) - 0.35, 0, 1) ** 1.5
    return bg.astype(np.float32), vig[..., None].astype(np.float32)


@lru_cache(maxsize=4)
def grain(W, H, n=6, amt=0.018):
    rng = np.random.default_rng(7)
    return [(rng.standard_normal((H, W, 1)).astype(np.float32) * amt) for _ in range(n)]
