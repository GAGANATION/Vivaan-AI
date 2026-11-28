"""The aura ribbon: ONE shared function draws every appearance of the light."""
import math

import cv2
import numpy as np

from .gfx import aura, glow_spr, blit, qres, WHITE


def _resample(P, n):
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    if s[-1] <= 1e-9:
        return np.repeat(P[:1], n, 0), s[-1]
    u = np.linspace(0, s[-1], n)
    out = np.stack([np.interp(u, s, P[:, i]) for i in range(P.shape[1])], -1)
    return out, s[-1]


def ribbon(F, P, a=0.0, b=1.0, width=6.0, phase=0.0, cycles=1.0, intensity=1.0,
           colors=None, taper=0.25, head=0.0, core=0.85, cam=None, glow=1.0, alpha=1.0):
    """Draw the visible portion [a, b] (arc-length fractions) of world path P (N,3).

    colors: None -> aura gradient; callable(u)->(n,3); or an (3,) colour.
    head: size of the bright glow at the leading end (0 = none).
    """
    a, b = max(0.0, a), min(1.0, b)
    if b - a <= 1e-4 or alpha <= 0.003:
        return None
    cam = cam or F.cam
    P = np.asarray(P, np.float64)
    if P.shape[1] == 2:
        P = np.concatenate([P, np.zeros((len(P), 1))], 1)
    dense, L = _resample(P, 600)
    i0, i1 = int(a * 599), max(int(a * 599) + 2, int(math.ceil(b * 599)) + 1)
    sub = dense[i0:i1]
    scr, k = cam.proj(sub)
    pxlen = np.sum(np.linalg.norm(np.diff(scr, axis=0), axis=1))
    n = int(np.clip(pxlen / 5, 6, 500))
    tt = np.linspace(0, 1, n)
    idx = tt * (len(sub) - 1)
    scr = np.stack([np.interp(idx, np.arange(len(sub)), scr[:, j]) for j in range(2)], -1)
    kk = np.interp(idx, np.arange(len(sub)), k)
    u_abs = a + tt * (b - a)
    if colors is None:
        col = aura(u_abs * cycles + phase)
    elif callable(colors):
        col = np.asarray(colors(u_abs), np.float32)
    else:
        col = np.broadcast_to(np.asarray(colors, np.float32), (n, 3))
    # taper both ends of the visible piece
    tp = np.ones(n)
    if taper > 0:
        tp = np.clip(np.minimum(tt, 1 - tt) / taper, 0, 1) ** 0.6
        tp = np.maximum(tp, 0.15)
    thick = width * kk * tp
    pad = int(np.max(thick) * 2 + 8)
    x0 = int(max(0, np.floor(scr[:, 0].min()) - pad))
    y0 = int(max(0, np.floor(scr[:, 1].min()) - pad))
    x1 = int(min(F.W, np.ceil(scr[:, 0].max()) + pad))
    y1 = int(min(F.H, np.ceil(scr[:, 1].max()) + pad))
    if x1 > x0 and y1 > y0:
        layer = np.zeros((y1 - y0, x1 - x0, 3), np.uint8)
        pts = np.round((scr - [x0, y0]) * 16).astype(np.int64)
        lum = np.clip(alpha, 0, 1)
        for i in range(n - 1):
            th = int(max(1, round(thick[i])))
            c = tuple(float(v) * 255 * lum for v in col[i])
            cv2.line(layer, tuple(pts[i]), tuple(pts[i + 1]), c, th, cv2.LINE_AA, 4)
        if core > 0:
            for i in range(n - 1):
                th = int(max(1, round(thick[i] * 0.38)))
                c = tuple(float(v) * 255 * lum for v in (col[i] * (1 - core) + WHITE * core))
                cv2.line(layer, tuple(pts[i]), tuple(pts[i + 1]), c, th, cv2.LINE_AA, 4)
        lf = layer.astype(np.float32) * (intensity / 255.0)
        F.img[y0:y1, x0:x1] += lf
        F.glow[y0:y1, x0:x1] += lf * (1.6 * glow)
    hp = scr[-1]
    if head > 0:
        r = head * float(kk[-1])
        g = glow_spr(64.0, "#FFFFFF", res=qres(r / 64))
        blit(F, g, F.screen, hp[0] - F.W / 2, hp[1] - F.H / 2, sc=r / 64,
             alpha=0.9 * alpha, add=True, glow=0.8, cam=F.screen_cam)
        g2 = glow_spr(64.0, "#9FD8FF", res=qres(r * 0.35 / 64))
        blit(F, g2, F.screen, hp[0] - F.W / 2, hp[1] - F.H / 2, sc=r * 0.35 / 64,
             alpha=1.0 * alpha, add=True, glow=1.0, cam=F.screen_cam)
    return hp


def path_point(P, f):
    """World point at arc-length fraction f along P."""
    P = np.asarray(P, np.float64)
    if P.shape[1] == 2:
        P = np.concatenate([P, np.zeros((len(P), 1))], 1)
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.concatenate([[0], np.cumsum(seg)])
    u = np.clip(f, 0, 1) * s[-1]
    return np.array([np.interp(u, s, P[:, i]) for i in range(3)])
