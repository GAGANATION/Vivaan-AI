"""Core graphics: perspective camera, planes, cached sprites, compositing, bloom."""
import math
from functools import lru_cache

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

cv2.setNumThreads(1)

FONT_DIR = "/usr/share/fonts/opentype/inter/"
D = 1600.0  # camera distance to the z=0 plane (world units)


# ----------------------------------------------------------------- colour ----
def hx(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], np.float32)


STAGE = hx("#06070E")
VIOLET, CYAN, MAGENTA = hx("#7C4DFF"), hx("#00E5FF"), hx("#FF40A0")
GREEN, BLUE, AMBER, PINK = hx("#00C88C"), hx("#4285F4"), hx("#FFAA00"), hx("#FF40A0")
UI0, UI1 = hx("#12131C"), hx("#2A2C3A")
WHITE = np.ones(3, np.float32)
AURA_STOPS = [VIOLET, CYAN, MAGENTA]


def aura(u):
    """Cyclic aura gradient Violet -> Cyan -> Magenta -> Violet, u any float."""
    u = np.asarray(u, np.float32) % 1.0
    x = u * 3.0
    i = np.floor(x).astype(int) % 3
    f = (x - np.floor(x))[..., None]
    a = np.stack(AURA_STOPS)[i]
    b = np.stack(AURA_STOPS)[(i + 1) % 3]
    return a * (1 - f) + b * f


def mix(a, b, f):
    return np.asarray(a, np.float32) * (1 - f) + np.asarray(b, np.float32) * f


def rgb255(c):
    return tuple(int(round(float(v) * 255)) for v in c)


# ----------------------------------------------------------------- easing ----
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def prog(t, t0, t1):
    return clamp((t - t0) / (t1 - t0)) if t1 > t0 else float(t >= t1)


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease_io(x):
    x = clamp(x)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out(x, p=3):
    x = clamp(x)
    return 1 - (1 - x) ** p


def ease_in(x, p=3):
    return clamp(x) ** p


def ease_out_back(x, s=1.70158):
    x = clamp(x)
    return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


def lerp(a, b, f):
    return a + (b - a) * f


def spring(t, freq=4.0, damp=6.0):
    """Damped oscillation starting at 1 when t=0, decaying to 0."""
    if t < 0:
        return 0.0
    return math.exp(-damp * t) * math.cos(2 * math.pi * freq * t)


def bump(t, t0, t1):
    """0 -> 1 -> 0 sine bump over [t0, t1]."""
    x = prog(t, t0, t1)
    return math.sin(math.pi * x) if 0 < x < 1 else 0.0


# ----------------------------------------------------------------- camera ----
class Cam:
    def __init__(self, W, H, cx, cy, zoom, roll=0.0, base=1.0, shake=(0.0, 0.0)):
        self.W, self.H = W, H
        self.cx, self.cy, self.zoom = cx, cy, zoom
        self.f = D * zoom * base
        self.cr, self.sr = math.cos(roll), math.sin(roll)
        self.sx, self.sy = shake

    def proj(self, P):
        P = np.asarray(P, np.float64)
        x = P[..., 0] - self.cx
        y = P[..., 1] - self.cy
        k = self.f / np.maximum(P[..., 2] + D, 1.0)
        X, Y = x * k, y * k
        Xr = X * self.cr - Y * self.sr
        Yr = X * self.sr + Y * self.cr
        return np.stack([Xr + self.W / 2 + self.sx, Yr + self.H / 2 + self.sy], -1), k


def rot(yaw=0.0, pitch=0.0, roll=0.0):
    cy, sy = math.cos(yaw), math.sin(yaw)
    cp, sp = math.cos(pitch), math.sin(pitch)
    cr, sr = math.cos(roll), math.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Rz @ Ry @ Rx


class Plane:
    """A flat face in the 3D world. Local (u, v) units, v pointing down."""

    def __init__(self, center, yaw=0.0, pitch=0.0, roll=0.0, scale=1.0):
        self.c = np.asarray(center, np.float64)
        if self.c.shape[0] == 2:
            self.c = np.array([self.c[0], self.c[1], 0.0])
        self.R = rot(yaw, pitch, roll)
        self.s = scale

    def w(self, uv):
        uv = np.asarray(uv, np.float64)
        return self.c + (uv[..., :1] * self.R[:, 0] + uv[..., 1:2] * self.R[:, 1]) * self.s

    def normal(self):
        return self.R[:, 2]

    def sub(self, u, v, lift=0.0, yaw=0.0, pitch=0.0, roll=0.0, scale=1.0):
        """Child plane anchored at local (u,v), lifted toward camera by `lift`."""
        c = self.w(np.array([u, v])) - self.normal() * lift * self.s
        p = Plane(c, scale=self.s * scale)
        p.R = self.R @ rot(yaw, pitch, roll)
        return p


# ------------------------------------------------------------------ frame ----
class Frame:
    def __init__(self, W, H, cam, t, vertical=False):
        self.W, self.H, self.cam, self.t = W, H, cam, t
        self.vertical = vertical
        self.img = None
        self.glow = np.zeros((H, W, 3), np.float32)
        self.screen_cam = Cam(W, H, W / 2, H / 2, 1.0)
        self.screen = Plane((W / 2, H / 2, 0))

    def px_scale(self, plane, u, v, cam=None):
        cam = cam or self.cam
        _, k = cam.proj(plane.w(np.array([u, v])))
        return float(k) * plane.s


def qres(r):
    r = max(0.2, min(4.5, r))
    return round(2 ** (math.ceil(math.log2(r) * 4) / 4), 4)


# -------------------------------------------------------------- compositing ----
def blit(F, spr, plane, ax, ay, sc=1.0, alpha=1.0, add=False, glow=0.0, clip=None, cam=None):
    """Draw sprite (arr, ext) on `plane`, anchor at local (ax, ay), scaled by sc."""
    if alpha <= 0.002:
        return
    arr, (x0, y0, x1, y1) = spr
    X0, Y0, X1, Y1 = ax + x0 * sc, ay + y0 * sc, ax + x1 * sc, ay + y1 * sc
    if clip is not None:
        cx0, cy0, cx1, cy1 = clip
        ix0, iy0, ix1, iy1 = max(X0, cx0), max(Y0, cy0), min(X1, cx1), min(Y1, cy1)
        if ix0 >= ix1 or iy0 >= iy1:
            return
        sh, sw = arr.shape[:2]
        c0 = int(math.floor((ix0 - X0) / (X1 - X0) * sw))
        c1 = int(math.ceil((ix1 - X0) / (X1 - X0) * sw))
        r0 = int(math.floor((iy0 - Y0) / (Y1 - Y0) * sh))
        r1 = int(math.ceil((iy1 - Y0) / (Y1 - Y0) * sh))
        nX0 = X0 + c0 / sw * (X1 - X0)
        nX1 = X0 + c1 / sw * (X1 - X0)
        nY0 = Y0 + r0 / sh * (Y1 - Y0)
        nY1 = Y0 + r1 / sh * (Y1 - Y0)
        arr = arr[r0:r1, c0:c1]
        X0, X1, Y0, Y1 = nX0, nX1, nY0, nY1
        if arr.size == 0:
            return
    cam = cam or F.cam
    loc = np.array([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]])
    dst, _ = cam.proj(plane.w(loc))
    if not np.all(np.isfinite(dst)):
        return
    bx0 = int(max(0, math.floor(dst[:, 0].min())))
    by0 = int(max(0, math.floor(dst[:, 1].min())))
    bx1 = int(min(F.W, math.ceil(dst[:, 0].max()) + 1))
    by1 = int(min(F.H, math.ceil(dst[:, 1].max()) + 1))
    if bx1 <= bx0 or by1 <= by0:
        return
    sh, sw = arr.shape[:2]
    src = np.float32([[-0.5, -0.5], [sw - 0.5, -0.5], [sw - 0.5, sh - 0.5], [-0.5, sh - 0.5]])
    d = (dst - [bx0 + 0.5, by0 + 0.5]).astype(np.float32)
    M = cv2.getPerspectiveTransform(src, d)
    wp = cv2.warpPerspective(arr, M, (bx1 - bx0, by1 - by0), flags=cv2.INTER_LINEAR,
                             borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    rgb = wp[..., :3] * alpha
    roi = F.img[by0:by1, bx0:bx1]
    if add:
        roi += rgb
    else:
        a = wp[..., 3:4] * alpha
        roi *= (1 - a)
        roi += rgb
    if glow:
        F.glow[by0:by1, bx0:bx1] += rgb * glow


def draw(F, gen, plane, ax, ay, *args, sc=1.0, alpha=1.0, add=False, glow=0.0, clip=None,
         cam=None, **kw):
    if alpha <= 0.002:
        return
    r = qres(F.px_scale(plane, ax, ay, cam) * sc)
    spr = gen(*args, res=r, **kw)
    blit(F, spr, plane, ax, ay, sc=sc, alpha=alpha, add=add, glow=glow, clip=clip, cam=cam)


# ---------------------------------------------------------------- sprites ----
@lru_cache(maxsize=64)
def font(weight, size):
    return ImageFont.truetype(FONT_DIR + f"Inter-{weight}.otf", size)


@lru_cache(maxsize=4096)
def text_w(s, weight="Bold", size=40.0, tracking=0.0):
    f = font(weight, 200)
    return (f.getlength(s) + tracking * 200 * max(0, len(s) - 1)) * size / 200.0


def _premul(rgba):
    a = rgba[..., 3:4]
    out = rgba.copy()
    out[..., :3] *= a
    return out


@lru_cache(maxsize=4096)
def text_spr(s, weight, size, color, res, align="c", tracking=0.0, grad=None):
    """Text sprite; anchor = baseline at left/center/right. color = hex str."""
    fs = max(2, int(round(size * res)))
    f = font(weight, fs)
    tr = tracking * fs
    adv = f.getlength(s) + tr * max(0, len(s) - 1)
    asc, desc = f.getmetrics()
    pad = int(3 + fs * 0.08)
    Wp = int(math.ceil(adv)) + 2 * pad + int(fs * 0.2)
    Hp = asc + desc + 2 * pad
    im = Image.new("L", (Wp, Hp), 0)
    dr = ImageDraw.Draw(im)
    if tr == 0:
        dr.text((pad, pad + asc), s, font=f, fill=255, anchor="ls")
    else:
        x = pad
        for ch in s:
            dr.text((x, pad + asc), ch, font=f, fill=255, anchor="ls")
            x += f.getlength(ch) + tr
    a = np.asarray(im, np.float32)[..., None] / 255.0
    if grad is None:
        rgb = np.broadcast_to(hx(color), (Hp, Wp, 3))
    else:  # horizontal aura gradient across the glyph run
        u = np.linspace(grad[0], grad[1], Wp, dtype=np.float32)
        rgb = np.broadcast_to(aura(u)[None], (Hp, Wp, 3))
    arr = np.concatenate([rgb * a, a], -1).astype(np.float32)
    ox = {"l": 0.0, "c": adv / 2, "r": adv}[align]
    x0 = (-pad - ox) / res
    y0 = (-pad - asc) / res
    return arr, (x0, y0, x0 + Wp / res, y0 + Hp / res)


def text(F, plane, s, x, y, size, weight="Bold", color="#FFFFFF", align="c", alpha=1.0,
         sc=1.0, tracking=0.0, grad=None, glow=0.0, add=False, clip=None, cam=None):
    draw(F, text_spr, plane, x, y, s, weight, size, color, sc=sc, alpha=alpha, glow=glow,
         align=align, tracking=tracking, grad=grad, add=add, clip=clip, cam=cam)


def _grid(Wp, Hp):
    ys, xs = np.mgrid[0:Hp, 0:Wp].astype(np.float32)
    return xs + 0.5, ys + 0.5


def sdf_rrect(X, Y, cx, cy, hw, hh, r):
    qx = np.abs(X - cx) - (hw - r)
    qy = np.abs(Y - cy) - (hh - r)
    out = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))
    ins = np.minimum(np.maximum(qx, qy), 0)
    return out + ins - r


@lru_cache(maxsize=512)
def card_spr(w, h, r, top="#2A2C3A", bot="#161722", res=1.0, lip=8.0, border=0.10,
             shadow=0.55, hilite=0.10, tint=None):
    """Glassy rounded card with a darker lip under it. Anchor = centre."""
    pad = lip + 34
    Wp = int(math.ceil((w + 2 * pad) * res))
    Hp = int(math.ceil((h + 2 * pad) * res))
    X, Y = _grid(Wp, Hp)
    cx, cy = Wp / 2, Hp / 2 - lip * res / 2
    hw, hh, rr = w * res / 2, h * res / 2, r * res
    out = np.zeros((Hp, Wp, 4), np.float32)
    # soft shadow
    if shadow:
        ds = sdf_rrect(X, Y, cx, cy + lip * res * 1.8, hw, hh, rr)
        sa = np.clip(1 - ds / (26 * res), 0, 1) ** 2 * shadow
        out[..., 3] = sa
    # lip
    dl = sdf_rrect(X, Y, cx, cy + lip * res, hw, hh, rr)
    la = np.clip(0.5 - dl, 0, 1)[..., None]
    lipc = hx(bot) * 0.45
    out[..., :3] = out[..., :3] * (1 - la) + lipc * la
    out[..., 3:4] = out[..., 3:4] * (1 - la) + la
    # body
    d = sdf_rrect(X, Y, cx, cy, hw, hh, rr)
    ba = np.clip(0.5 - d, 0, 1)[..., None]
    g = np.clip((Y - (cy - hh)) / (2 * hh), 0, 1)[..., None]
    body = hx(top) * (1 - g) + hx(bot) * g
    if tint is not None:
        body = body * 0.8 + hx(tint) * 0.2
    # rim light: thin border + top highlight
    rim = np.clip(1 - np.abs(d + 1.0 * res) / (1.2 * res), 0, 1)[..., None]
    topw = np.clip(1 - (Y - (cy - hh)) / (hh * 0.9), 0, 1)[..., None]
    body = body + rim * (border + hilite * topw * 3)
    out[..., :3] = out[..., :3] * (1 - ba) + body * ba
    out[..., 3:4] = out[..., 3:4] * (1 - ba) + ba
    out = _premul(np.clip(out, 0, 1))
    return out, (-w / 2 - pad, -h / 2 - pad + lip / 2, w / 2 + pad, h / 2 + pad + lip / 2)


@lru_cache(maxsize=512)
def rrect_spr(w, h, r, color="#FFFFFF", res=1.0, a=1.0, stroke=0.0):
    """Flat rounded rect (fill, or stroke if stroke>0). Anchor = centre."""
    pad = 2 + stroke
    Wp = int(math.ceil((w + 2 * pad) * res))
    Hp = int(math.ceil((h + 2 * pad) * res))
    X, Y = _grid(Wp, Hp)
    d = sdf_rrect(X, Y, Wp / 2, Hp / 2, w * res / 2, h * res / 2, r * res)
    if stroke:
        al = np.clip(stroke * res / 2 + 0.5 - np.abs(d), 0, 1)
    else:
        al = np.clip(0.5 - d, 0, 1)
    al = (al * a)[..., None]
    arr = np.concatenate([hx(color) * al, al], -1).astype(np.float32)
    return arr, (-w / 2 - pad, -h / 2 - pad, w / 2 + pad, h / 2 + pad)


@lru_cache(maxsize=256)
def glow_spr(radius, color="#FFFFFF", res=1.0, power=2.0):
    """Soft radial glow (additive). Anchor = centre."""
    Rp = max(2, int(math.ceil(radius * res)))
    X, Y = _grid(2 * Rp, 2 * Rp)
    d = np.hypot(X - Rp, Y - Rp) / Rp
    a = np.clip(1 - d, 0, 1) ** power
    arr = np.concatenate([hx(color) * a[..., None], a[..., None]], -1).astype(np.float32)
    return arr, (-radius, -radius, radius, radius)


@lru_cache(maxsize=256)
def orb_spr(radius, res=1.0, label="7", c1="#7C4DFF", c2="#00B8FF", lip=True):
    """The glassy 7 orb: gradient sphere, darker lip, highlight, white 7."""
    pad = radius * 0.25
    S = int(math.ceil((radius + pad) * 2 * res))
    X, Y = _grid(S, S)
    R = radius * res
    cx = cy = S / 2
    cy_body = cy - R * 0.04
    out = np.zeros((S, S, 4), np.float32)
    if lip:
        dl = np.hypot(X - cx, Y - (cy_body + R * 0.09)) - R
        la = np.clip(0.5 - dl, 0, 1)[..., None]
        out[..., :3] = hx("#2A1A6E") * la
        out[..., 3:4] = la
    d = np.hypot(X - cx, Y - cy_body)
    ba = np.clip(R + 0.5 - d, 0, 1)[..., None]
    # diagonal gradient + spherical shading
    g = np.clip(((X - cx) * 0.6 - (Y - cy_body) * 0.8) / (2 * R) + 0.5, 0, 1)[..., None]
    col = hx(c1) * (1 - g) + hx(c2) * g
    shade = np.clip(1 - (d / R) ** 3 * 0.45, 0, 1)[..., None]
    col = col * (0.75 + 0.35 * shade)
    # top specular
    hd = np.hypot((X - cx) / (R * 0.62), (Y - (cy_body - R * 0.52)) / (R * 0.3))
    spec = np.clip(1 - hd, 0, 1)[..., None] ** 1.5 * 0.55
    col = col + spec
    rim = np.clip(1 - np.abs(d - R + 1.2 * res) / (1.5 * res), 0, 1)[..., None] * 0.25
    col = col + rim
    out[..., :3] = out[..., :3] * (1 - ba) + col * ba
    out[..., 3:4] = out[..., 3:4] * (1 - ba) + ba
    if label:
        fs = int(R * 1.15)
        im = Image.new("L", (S, S), 0)
        ImageDraw.Draw(im).text((cx + R * 0.02, cy_body + R * 0.04), label,
                                font=font("Bold", fs), fill=255, anchor="mm")
        ta = np.asarray(im, np.float32)[..., None] / 255.0
        out[..., :3] = out[..., :3] * (1 - ta) + 1.0 * ta
    out = _premul(np.clip(out, 0, 1))
    h = S / res / 2
    return out, (-h, -h, h, h)


@lru_cache(maxsize=256)
def wordmark_spr(size, res=1.0):
    """'AURA 7' wordmark: AURA white, 7 in the aura gradient. Anchor = left baseline."""
    fs = max(4, int(round(size * res)))
    f = font("Bold", fs)
    tr = -0.01 * fs
    asc, desc = f.getmetrics()
    w1 = f.getlength("AURA") + tr * 3
    gap = f.getlength(" ") * 0.9
    w7 = f.getlength("7")
    pad = int(4 + fs * 0.06)
    Wp = int(w1 + gap + w7) + 2 * pad + 4
    Hp = asc + desc + 2 * pad
    m1 = Image.new("L", (Wp, Hp), 0)
    m2 = Image.new("L", (Wp, Hp), 0)
    x = pad
    d1 = ImageDraw.Draw(m1)
    for ch in "AURA":
        d1.text((x, pad + asc), ch, font=f, fill=255, anchor="ls")
        x += f.getlength(ch) + tr
    x7 = pad + w1 + gap
    ImageDraw.Draw(m2).text((x7, pad + asc), "7", font=f, fill=255, anchor="ls")
    a1 = np.asarray(m1, np.float32)[..., None] / 255
    a2 = np.asarray(m2, np.float32)[..., None] / 255
    X, Y = _grid(Wp, Hp)
    u = np.clip(((X - x7) / max(w7, 1)) * 0.55 + ((Y - pad) / (asc)) * 0.45, 0, 1)
    g7 = aura(u * 0.66)
    rgb = a1 * 1.0 + a2 * g7
    a = np.clip(a1 + a2, 0, 1)
    arr = np.concatenate([rgb, a], -1).astype(np.float32)
    x0, y0 = -pad / res, (-pad - asc) / res
    return arr, (x0, y0, x0 + Wp / res, y0 + Hp / res)


def wordmark_w(size):
    f = font("Bold", 400)
    tr = -0.01 * 400
    return (f.getlength("AURA") + tr * 3 + f.getlength(" ") * 0.9 + f.getlength("7")) * size / 400


# ------------------------------------------------------------------ paths ----
def rrect_path(w, h, r, n=240, start=0.0):
    """Clockwise rounded-rect perimeter (local units), starting at top-centre + start*perimeter."""
    hw, hh = w / 2, h / 2
    r = min(r, hw, hh)
    straight_h = 2 * (hw - r)
    straight_v = 2 * (hh - r)
    arc = math.pi * r / 2
    P = 2 * straight_h + 2 * straight_v + 4 * arc
    segs = [("l", (0, -hh), (hw - r, -hh), straight_h / 2),
            ("a", (hw - r, -hh + r), -math.pi / 2, arc),
            ("l", (hw, -hh + r), (hw, hh - r), straight_v),
            ("a", (hw - r, hh - r), 0.0, arc),
            ("l", (hw - r, hh), (-hw + r, hh), straight_h),
            ("a", (-hw + r, hh - r), math.pi / 2, arc),
            ("l", (-hw, hh - r), (-hw, -hh + r), straight_v),
            ("a", (-hw + r, -hh + r), math.pi, arc),
            ("l", (-hw + r, -hh), (0, -hh), straight_h / 2)]
    pts = []
    for i in range(n + 1):
        s = ((i / n + start) % 1.0) * P
        for kind, a, b, L in segs:
            if s <= L + 1e-9:
                f = s / L if L > 0 else 0
                if kind == "l":
                    pts.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
                else:
                    ang = b + f * math.pi / 2
                    pts.append((a[0] + r * math.cos(ang), a[1] + r * math.sin(ang)))
                break
            s -= L
    return np.array(pts)


def bezier(p0, p1, p2, p3, n=80):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = (np.asarray(p, np.float64) for p in (p0, p1, p2, p3))
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3


def ellipse_path(cx, cy, rx, ry, a0=-math.pi / 2, turns=1.0, n=120):
    a = a0 + np.linspace(0, 2 * math.pi * turns, n)
    return np.stack([cx + rx * np.cos(a), cy + ry * np.sin(a)], -1)


def with_z(uv, z=0.0):
    uv = np.asarray(uv, np.float64)
    return np.concatenate([uv, np.full(uv.shape[:-1] + (1,), z)], -1)
