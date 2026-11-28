"""One Glow: stations S1-S10, the camera flight and the frame compositor."""
import math

import cv2
import numpy as np

from .gfx import (Cam, Frame, Plane, hx, aura, mix, clamp, prog, smooth, ease_io, ease_out,
                  ease_in, ease_out_back, lerp, spring, bump, text, text_w, draw, blit, qres,
                  card_spr, rrect_spr, glow_spr, orb_spr, wordmark_spr, wordmark_w, rrect_path,
                  bezier, ellipse_path, with_z, VIOLET, CYAN, MAGENTA, GREEN, BLUE, AMBER, PINK,
                  WHITE)
from .ribbon import ribbon, path_point
from .assets import icon_spr, photo_spr, map_spr, streak_spr, stage_bg, grain

FPS = 60
DUR = 21.2
NFRAMES = int(round(DUR * FPS))  # 1272

# ------------------------------------------------------------ world layout ----
L1 = np.array([0.0, 0.0])
P2 = np.array([2300.0, 250.0])
CARD4 = np.array([3900.0, 820.0])
CNT4 = np.array([3900.0, 1095.0])
N5 = np.array([5500.0, 300.0])
C6 = np.array([7000.0, 1100.0])
A7 = np.array([8600.0, 300.0])
T8 = np.array([8600.0, 1550.0])
H9 = np.array([8600.0, 2800.0])

ORB_R = 95.0
WM_SIZE = 150.0
WM_GAP = 46.0


def lockup(center):
    total = 2 * ORB_R + WM_GAP + wordmark_w(WM_SIZE)
    ox = center[0] - total / 2 + ORB_R
    wx = ox + ORB_R + WM_GAP
    base = center[1] + WM_SIZE * 0.727 / 2
    return ox, center[1], wx, base, wx + wordmark_w(WM_SIZE)


O1 = lockup(L1)

# phone
PW, PH, PR = 430.0, 880.0, 64.0
SW, SH, SR = 404.0, 854.0, 50.0
BTN = (PW / 2, -170.0)

# ------------------------------------------------------------------ camera ----
VMUL = {"L": 1.0, "P": 1.45, "R": 1.3, "N": 1.2, "C": 1.3, "A": 1.0, "T": 1.25, "H": 1.0}
KEYS = [
    (0.00, "L", O1[0], 0, 2.84, None),
    (0.17, "L", O1[0], 0, 2.84, None),
    (0.95, "L", 0, 0, 1.0, "out"),
    (1.25, "L", 0, 0, 1.03, None),
    (1.80, "P", P2[0], P2[1], 0.92, None),
    (2.93, "P", P2[0], P2[1] + 30, 0.94, None),
    (3.40, "P", P2[0], P2[1] + 70, 1.22, None),
    (4.45, "P", P2[0] + 10, P2[1] + 100, 1.24, None),
    (4.72, "P", P2[0] + 10, P2[1] + 100, 1.24, None),
    (5.02, "R", CARD4[0], CARD4[1] + 40, 1.05, None),
    (5.95, "R", CARD4[0], CARD4[1] + 60, 1.08, None),
    (6.20, "R", CARD4[0], 1040, 1.0, None),
    (7.05, "R", CARD4[0], 1050, 1.03, None),
    (7.30, "N", N5[0], N5[1], 1.0, None),
    (8.20, "N", N5[0], N5[1] + 20, 1.06, None),
    (9.15, "N", N5[0], N5[1] - 10, 1.10, None),
    (9.50, "C", C6[0], C6[1], 1.05, None),
    (11.20, "C", C6[0] + 20, C6[1] + 10, 1.10, None),
    (11.42, "A", A7[0], A7[1] + 300, 1.7, None),
    (11.95, "A", A7[0], A7[1] - 20, 0.95, "out"),
    (14.55, "A", A7[0], A7[1] - 10, 1.0, None),
    (15.05, "T", T8[0], T8[1], 1.0, None),
    (16.30, "T", T8[0], T8[1], 1.05, None),
    (16.85, "H", H9[0], H9[1], 1.0, None),
    (19.20, "H", H9[0], H9[1], 1.06, None),
    (21.20, "H", H9[0], H9[1], 1.08, None),
]
VZOOM = {6: 1.55, 7: 1.55, 8: 1.55}  # 9:16 absolute zoom overrides (index -> zoom)
VKEYS_OVERRIDE = {  # 9:16 tweaks (index -> (x, y))
    7: (P2[0] + 10, P2[1] + 120),
    8: (P2[0] + 10, P2[1] + 120),
    10: (CARD4[0], CARD4[1] + 180),
    11: (CARD4[0], 1000), 12: (CARD4[0], 1010),
    18: (A7[0], A7[1] + 330), 19: (A7[0], A7[1] + 30), 20: (A7[0], A7[1] + 30),
}


def cam_state(t, vertical=False):
    ks = KEYS
    if t <= ks[0][0]:
        i = 0
        k0 = k1 = ks[0]
        u = 0.0
    else:
        i = next((j for j in range(1, len(ks)) if ks[j][0] >= t), len(ks) - 1)
        k0, k1 = ks[i - 1], ks[i]
        u = prog(t, k0[0], k1[0])
        u = ease_out(u, 3) if k1[5] == "out" else ease_io(u)

    def val(k, j):
        x, y, z = k[2], k[3], k[4]
        if vertical:
            if j in VKEYS_OVERRIDE:
                x, y = VKEYS_OVERRIDE[j]
            z = VZOOM[j] if j in VZOOM else z * VMUL[k[1]]
        return x, y, z
    x0, y0, z0 = val(k0, i - 1 if i > 0 else 0)
    x1, y1, z1 = val(k1, i)
    return lerp(x0, x1, u), lerp(y0, y1, u), math.exp(lerp(math.log(z0), math.log(z1), u))


def shake(t):
    sx = sy = 0.0
    for t0, amp, dec in ((0.17, 22.0, 7.0), (7.20, 6.0, 9.0), (16.80, 9.0, 8.0)):
        dt = t - t0
        if 0 <= dt < 1.2:
            e = amp * math.exp(-dec * dt)
            sx += e * (math.sin(dt * 71) * 0.7 + math.sin(dt * 133 + 1) * 0.3)
            sy += e * (math.cos(dt * 83) * 0.7 + math.sin(dt * 117 + 2) * 0.3)
    return sx, sy


def make_cam(t, W, H, vertical):
    x, y, z = cam_state(t, vertical)
    base = H / 1080.0 if not vertical else W / 1080.0
    s = shake(t)
    return Cam(W, H, x, y, z, roll=0.0, base=base, shake=(s[0] * base, s[1] * base))


# --------------------------------------------------------------- helpers ----
def P(x, y, z=0.0, **kw):
    return Plane((x, y, z), **kw)


def squash_plane(x, y, sx, sy, z=0.0):
    p = Plane((x, y, z))
    p.R = p.R.copy()
    p.R[:, 0] *= sx
    p.R[:, 1] *= sy
    return p


def glow(F, plane, x, y, r, color="#7C4DFF", alpha=1.0, g=0.6):
    draw(F, glow_spr, plane, x, y, 64.0, color, sc=r / 64.0, alpha=alpha, add=True, glow=g)


def card(F, plane, x, y, w, h, r=28, alpha=1.0, sc=1.0, top="#2A2C3A", bot="#161722", tint=None,
         lip=8.0, shadow=0.55):
    draw(F, card_spr, plane, x, y, w, h, r, top, bot, sc=sc, alpha=alpha, tint=tint, lip=lip,
         shadow=shadow)


def _blend(a, c, f):
    f = np.clip(np.asarray(f, np.float32), 0, 1)[..., None]
    f = f * f * (3 - 2 * f)
    return a * (1 - f) + np.asarray(c, np.float32) * f


def to_world(plane, uv):
    return plane.w(np.asarray(uv, np.float64))


# ======================================================= S1  HOOK  0-1.67 ====
def s1_hook(F, t):
    if t > 1.75:
        return
    ox, oy, wx, base, wend = O1
    # --- dark phone + power click (screen space, before the slam) ---
    if t < 0.32:
        a = 1 - prog(t, 0.16, 0.30)
        s = F.H / 1080 * (1 + 0.6 * ease_in(prog(t, 0.05, 0.3)))
        if F.vertical:
            s = F.W / 1080 * 1.25 * (1 + 0.6 * ease_in(prog(t, 0.05, 0.3)))
        press = 4 * bump(t, 0.0, 0.08)
        draw(F, rrect_spr, F.screen, (170 + 4 - press) * s, -150 * s, 10, 70, 4, "#2A2C3A",
             cam=F.screen_cam, alpha=a, sc=s)
        draw(F, card_spr, F.screen, 0, 0, 340, 690, 54, "#171824", "#0C0D15", cam=F.screen_cam,
             sc=s, alpha=a)
        # burst path: up the right edge, over the top, then into the centre
        edge = rrect_path(346, 696, 57, n=200, start=0.182)
        edge = edge[::-1][:70]  # counter-clockwise from the button
        tail = bezier(edge[-1], edge[-1] + [-160, -60], [-120, -40], [0, 0], 40)
        path = np.concatenate([edge, tail]) * s
        path = with_z(path + [F.W / 2, F.H / 2])
        bb = ease_in(prog(t, 0.0, 0.17), 2)
        aa = max(0.0, bb - 0.55) + ease_out(prog(t, 0.17, 0.26)) * 0.5
        if t < 0.27:
            ribbon(F, path, aa, bb, width=7 * s, head=36 * s, cam=F.screen_cam, intensity=1.4)
    if t < 0.17:
        return
    # --- the 7 orb slams ---
    ti = t - 0.17
    sq = spring(ti, 3.0, 6.5) * 0.38
    pulse = 0.08 * bump(t, 1.0, 1.22)
    dive = ease_in(prog(t, 1.28, 1.62), 2)
    r_scale = (1 + pulse) * (1 - dive * 0.9)
    # dive path into the phone's power button
    ph = phone_plane(1.62)
    btn = to_world(ph, BTN)
    dpath = bezier([ox, oy, 0], [ox + 500, oy - 500, 0], [btn[0] - 400, btn[1] - 500, 0], btn, 60)
    pos = path_point(dpath, dive) if dive > 0 else np.array([ox, oy, 0])
    if dive < 1:
        orbp = squash_plane(pos[0], pos[1], 1 + sq, 1 - sq)
        glow(F, P(pos[0], pos[1]), 0, 0, ORB_R * 2.8 * r_scale, "#7C4DFF", 0.55 + 0.4 * pulse * 10)
        draw(F, orb_spr, orbp, 0, 0, ORB_R, sc=r_scale, alpha=1.0, glow=0.06)
        if dive > 0:
            ribbon(F, dpath, max(0, dive - 0.35), dive, width=8, head=30)
    # flash, rings, shards
    fl = 1 - prog(t, 0.17, 0.42)
    if fl > 0:
        glow(F, P(ox, oy), 0, 0, ORB_R * 3.2, "#E8E0FF", fl ** 3 * 0.55, g=0.5)
    for k, t0 in enumerate((0.17, 0.25, 0.36)):
        p = prog(t, t0, t0 + 0.6)
        if 0 < p < 1:
            rr = ORB_R * (1.15 + 3.2 * ease_out(p))
            ribbon(F, with_z(ellipse_path(ox, oy, rr, rr, n=90)), 0, 1, width=5 * (1 - p) + 1,
                   phase=k * 0.3 + p, intensity=(1 - p) ** 1.5 * 1.3, taper=0, core=0.5)
    p = prog(t, 0.17, 0.55)
    if 0 < p < 1:
        for k in range(16):
            ang = k / 16 * 2 * math.pi + 0.3
            r0 = ORB_R * (1.2 + 3.5 * ease_out(p))
            r1 = r0 + ORB_R * 0.8 * (1 - p)
            seg = [[ox + math.cos(ang) * r0, oy + math.sin(ang) * r0, 0],
                   [ox + math.cos(ang) * r1, oy + math.sin(ang) * r1, 0]]
            ribbon(F, seg, 0, 1, width=4, colors=aura(k / 16), intensity=(1 - p) * 1.5, taper=0.3)
    # --- wordmark revealed by the ribbon running under it ---
    wa = 1 - prog(t, 1.22, 1.42)
    rv = ease_io(prog(t, 0.50, 0.95))
    if rv > 0 and wa > 0:
        upath = with_z(bezier([ox + ORB_R * 0.6, oy + ORB_R * 0.85], [wx, base + 60],
                              [wx + 200, base + 34], [wend + 30, base + 34], 80))
        hx_ = path_point(upath, rv)[0]
        lift = 14 * (1 - ease_out(prog(t, 0.5, 1.1)))
        draw(F, wordmark_spr, P(wx, base + lift), 0, 0, WM_SIZE, alpha=wa,
             clip=(-50, -400, hx_ - wx + 4, 200))
        ua = (1 - prog(t, 0.95, 1.35)) * wa
        ribbon(F, upath, max(0, rv - 0.65), rv, width=5, head=26 * (1 - prog(t, 0.9, 1.0)),
               alpha=ua, phase=t * 0.5)


# ================================================ phone (S2-S3, S4 start) ====
def phone_plane(t):
    yaw = -0.32 + 0.20 * ease_io(prog(t, 1.5, 4.8))
    pitch = 0.07 - 0.04 * ease_io(prog(t, 1.5, 4.8))
    bob = 10 * math.sin(t * 1.9)
    return Plane((P2[0], P2[1] + bob, 0), yaw=yaw, pitch=pitch, roll=0.02 * math.sin(t * 1.3))


MENU = [("Café solo", "2,00 €"), ("Cortado", "2,40 €"), ("Latte de avena helado", "4,50 €"),
        ("Croissant", "2,80 €"), ("Tostada con tomate", "3,20 €"), ("Zumo de naranja", "3,00 €")]
MENU_Y0, MENU_DY, TARGET = -245.0, 52.0, 2
SHEET_C, SHEET_W, SHEET_H = (0.0, 296.0), 386.0, 250.0
RING = (150.0, 244.0)
SRC_WORDS = ["Latte", "de", "avena", "helado", "4,50 €"]
DST_WORDS = ["Iced", "oat", "latte", "·", "€4.50"]
MAP_SD = {0: 2, 1: 3, 2: 1, 3: 0, 4: 4}
RES_X, RES_Y, RES_SIZE = -170.0, 316.0, 28.0


def _src_positions():
    y = MENU_Y0 + TARGET * MENU_DY
    x = -150.0
    out = []
    for wd in SRC_WORDS[:4]:
        w = text_w(wd, "Medium", 20)
        out.append((x + w / 2, y, w))
        x += w + text_w(" ", "Medium", 20)
    w = text_w(SRC_WORDS[4], "Bold", 20)
    out.append((150 - w / 2, y, w))
    return out


def _dst_positions():
    x = RES_X
    out = []
    for wd in DST_WORDS:
        w = text_w(wd, "Bold", RES_SIZE)
        out.append((x + w / 2, RES_Y, w))
        x += w + text_w(" ", "Bold", RES_SIZE)
    return out


SRC_POS, DST_POS = _src_positions(), _dst_positions()


def s23_phone(F, t):
    if t < 1.30 or t > 5.4:
        return
    ph = phone_plane(t)
    appear = ease_out(prog(t, 1.30, 1.70))
    away = ease_in(prog(t, 4.85, 5.30))
    alpha = appear * (1 - away)
    if alpha <= 0:
        return
    # body, lip, side button
    draw(F, rrect_spr, ph, PW / 2 + 3, BTN[1], 10, 76, 4, "#2A2C3A", alpha=alpha)
    card(F, ph, 0, 0, PW, PH, PR, alpha=alpha, top="#1E1F2B", bot="#0E0F17", lip=12)
    # screen
    draw(F, rrect_spr, ph, 0, 0, SW, SH, SR, "#17130F", alpha=alpha)
    # menu photo
    menu_a = alpha
    card(F, ph, 0, -150, 340, 490, 18, alpha=menu_a, top="#F3EADB", bot="#E6DAC6", lip=4,
         shadow=0.4)
    text(F, ph, "Café Luna", 0, -330, 34, "Bold", "#2B2118", alpha=menu_a)
    text(F, ph, "CARTA", 0, -302, 13, "SemiBold", "#8B735A", alpha=menu_a, tracking=0.25)
    lift = prog(t, 3.55, 3.62)
    for i, (nm, pr) in enumerate(MENU):
        y = MENU_Y0 + i * MENU_DY
        la = menu_a * ((1 - lift) if i == TARGET else 1.0)
        text(F, ph, nm, -150, y, 20, "Medium", "#3A2E24", align="l", alpha=la)
        text(F, ph, pr, 150, y, 20, "Bold", "#3A2E24", align="r", alpha=la)
    text(F, ph, "9:41", -168, -400, 15, "SemiBold", "#FFFFFF", align="l", alpha=alpha * 0.9)
    # dim behind sheet once awake
    wake = prog(t, 2.40, 2.70)
    if wake > 0:
        draw(F, rrect_spr, ph, 0, 0, SW, SH, SR, "#05060B", alpha=alpha * 0.35 * wake)

    # --- edge race then full edge glow ---
    edge = rrect_path(PW + 8, PH + 8, PR + 4, n=320, start=0.182)
    edge3 = to_world(ph, edge)
    two = to_world(ph, np.concatenate([edge, edge[1:]]))
    if 1.60 <= t < 2.42:
        h = ease_io(prog(t, 1.60, 2.40)) * 0.75
        ribbon(F, two, max(0, h - 0.24), h, width=7, head=34, cycles=2, phase=-t, alpha=alpha,
               intensity=1.3)
    if t >= 2.38:
        fl = math.exp(-6 * max(0, t - 2.40))
        lit = 0.55 + 1.3 * fl
        lit *= (1 - 0.5 * prog(t, 3.0, 3.3)) * (1 - away)
        ribbon(F, edge3, 0, 1, width=6 + 6 * fl, cycles=1, phase=-(t - 2.4) * 0.6,
               intensity=lit, taper=0, core=0.6 + 0.3 * fl, alpha=min(1, prog(t, 2.38, 2.41) + 0.0))
    # --- assistant sheet ---
    sp = prog(t, 2.45, 2.82)
    if sp > 0:
        oy = 150 * (1 - ease_out_back(sp, 1.2))
        sa = smooth(sp * 1.6) * alpha
        sx, sy = SHEET_C
        card(F, ph, sx, sy + oy, SHEET_W, SHEET_H, 40, alpha=sa, top="#262838", bot="#12131C",
             lip=6)
        draw(F, orb_spr, ph, -158, 196 + oy, 14, alpha=sa, label="7")
        text(F, ph, "Aura", -136, 202 + oy, 18, "SemiBold", "#C9CCE0", align="l", alpha=sa)
        heyA = sa * (1 - prog(t, 2.90, 2.98))
        what = sa * prog(t, 2.95, 3.05)
        text(F, ph, "Hey Aura", -170, 252 + oy, 24, "Medium", "#FFFFFF", align="l", alpha=heyA)
        text(F, ph, "What's this?", -170, 252 + oy, 24, "Medium", "#FFFFFF", align="l", alpha=what)
        # listening wave bars before the question resolves
        lw = sa * (1 - prog(t, 3.5, 3.7))
        if lw > 0:
            for k in range(5):
                hh = 6 + 14 * abs(math.sin(t * 9 + k * 1.3))
                draw(F, rrect_spr, ph, 70 + k * 12, 245 + oy, 5, hh, 2.5, "#9FB4FF", alpha=lw)
        # progress ring + done tick
        rp = ease_io(prog(t, 3.62, 4.23))
        if rp > 0:
            rx, ry = RING
            circ = to_world(ph, ellipse_path(rx, ry + oy, 17, 17, n=80))
            draw(F, rrect_spr, ph, rx, ry + oy, 34, 34, 17, "#3A3D52", stroke=3, alpha=sa)
            ribbon(F, circ, 0, rp, width=3.5, taper=0, phase=t * 0.3, core=0.5)
        if t >= 4.23:
            tp = prog(t, 4.23, 4.36)
            pop = 1 + 0.25 * bump(t, 4.23, 4.45)
            rx, ry = RING
            draw(F, rrect_spr, ph, rx, ry + oy, 34 * pop, 34 * pop, 17 * pop, "#00C88C",
                 alpha=sa * smooth(tp * 2))
            ck = to_world(ph, np.array([[rx - 8, ry + oy], [rx - 2, ry + oy + 7],
                                        [rx + 9, ry + oy - 7]]))
            ribbon(F, ck, 0, tp, width=3.2, colors=WHITE, taper=0, core=0)
            glow(F, ph, rx, ry + oy, 70, "#00C88C", 0.7 * math.exp(-5 * (t - 4.23)))
        # translated result (after tiles settle)
        fin = prog(t, 4.05, 4.15)
        if fin > 0:
            for i, wd in enumerate(DST_WORDS):
                x, y, w = DST_POS[i]
                text(F, ph, wd, x, y + oy, RES_SIZE, "Bold", "#FFFFFF", alpha=sa * fin)
        text(F, ph, "Translated from Spanish", RES_X, 350 + oy, 16, "Medium", "#8A8FA8",
             align="l", alpha=sa * prog(t, 4.10, 4.35))

    # --- S3: circle one line ---
    if 2.98 <= t < 3.85:
        y = MENU_Y0 + TARGET * MENU_DY - 7
        start = np.array([[SW / 2 + 4, y - 120], [SW / 2 - 30, y - 60]])
        ell = ellipse_path(0, y, 186, 34, a0=-0.2, turns=1.08, n=120)
        lead = bezier([SW / 2 + 4, y - 160], [SW / 2 - 10, y - 80], [200, y - 40], ell[0], 30)
        path = to_world(ph, np.concatenate([lead, ell]))
        b = ease_io(prog(t, 3.00, 3.45))
        a = 0.0 if t < 3.5 else ease_in(prog(t, 3.5, 3.8))
        ribbon(F, path, a, b, width=5.5, head=24 * (1 - prog(t, 3.4, 3.5)), phase=t * 0.4,
               intensity=1.3, alpha=alpha)
    # --- words lift into 3D tiles and re-settle as the translation ---
    if 3.55 <= t < 4.15:
        sx_, sy_ = SHEET_C
        for si in range(5):
            di = MAP_SD[si]
            st = 0.035 * si
            p = ease_io(prog(t, 3.55 + st, 4.02 + st))
            x0, y0, w0 = SRC_POS[si]
            x1, y1, w1 = DST_POS[di]
            x = lerp(x0, x1, p)
            y = lerp(y0 - 7, y1 - 10, p)
            lift = 170 * math.sin(math.pi * p)
            sz = lerp(20, RES_SIZE, p)
            tp = ph.sub(x, y, lift=lift, roll=0.35 * math.sin(math.pi * p) * (1 if si % 2 else -1),
                        pitch=-0.5 * math.sin(math.pi * p))
            ta = smooth(p / 0.12) * (1 - smooth((p - 0.85) / 0.15))
            tw = lerp(w0, w1, p) + 22
            card(F, tp, 0, 0, tw, sz * 1.6, 10, alpha=ta * alpha, top="#3B3E55", bot="#23253A",
                 lip=4, shadow=0.35)
            ribbon(F, to_world(tp, rrect_path(tw, sz * 1.6, 10, n=60)), 0, 1, width=1.6, taper=0,
                   phase=si * 0.2 + t, intensity=0.8 * ta, core=0.3)
            sw_ = smooth((p - 0.35) / 0.3)
            src_col = "#3A2E24" if p < 0.15 else "#FFFFFF"
            text(F, tp, SRC_WORDS[si], 0, sz * 0.36, sz, "Medium" if si < 4 else "Bold",
                 src_col, alpha=(1 - sw_) * alpha)
            text(F, tp, DST_WORDS[di], 0, sz * 0.36, sz, "Bold", "#FFFFFF", alpha=sw_ * alpha)


# ===================================================== S4  DO  4.80-7.20 ====
CW4, CH4 = 640.0, 190.0


def s4_do(F, t):
    if t < 4.70 or t > 7.45:
        return
    cp = P(CARD4[0], CARD4[1])
    out = ease_in(prog(t, 7.05, 7.30))
    # leap from the sheet's ring to the card outline
    if t < 5.15:
        ph = phone_plane(t)
        p0 = to_world(ph, (RING[0], RING[1]))
        tgt = np.array([CARD4[0] - CW4 / 2 + 40, CARD4[1] - CH4 / 2, 0])
        leap = bezier(p0, p0 + [250, -500, -200], tgt + [-500, -450, 0], tgt, 80)
        b = ease_io(prog(t, 4.74, 4.99))
        a = max(0, b - 0.5) + ease_out(prog(t, 4.99, 5.10)) * 0.5
        ribbon(F, leap, a, min(1, b), width=8, head=40 * (1 - prog(t, 4.97, 5.02)), intensity=1.3,
               phase=t)
    # fold: trace the card outline
    perim = to_world(cp, rrect_path(CW4 + 6, CH4 + 6, 43, n=200, start=-0.37))
    fb = ease_out(prog(t, 4.97, 5.14))
    if fb > 0:
        rim = (1 - 0.8 * prog(t, 5.2, 5.8)) * (1 - out)
        ribbon(F, perim, 0, fb, width=5, taper=0.05 if fb < 1 else 0, intensity=1.4 * rim,
               phase=t * 0.4, head=30 * (1 - prog(t, 5.1, 5.16)))
    ca = smooth(prog(t, 5.02, 5.20)) * (1 - out)
    if ca > 0:
        s = lerp(0.94, 1.0, ease_out_back(prog(t, 5.02, 5.30)))
        card(F, cp, 0, 0, CW4, CH4, 40, alpha=ca, sc=s)
        draw(F, icon_spr, cp, -252 * s, 0, "bell", 44, "#7C4DFF", alpha=ca)
        text(F, cp, "REMINDER · TODAY", -182 * s, -46 * s, 15, "Bold", "#A98BFF", align="l",
             alpha=ca, tracking=0.12, sc=s)
        text(F, cp, "7:00 PM", -184 * s, 14 * s, 62, "Bold", "#FFFFFF", align="l", alpha=ca, sc=s)
        text(F, cp, "Call Mom", -182 * s, 56 * s, 28, "Medium", "#C9CCE0", align="l", alpha=ca,
             sc=s)
        draw(F, rrect_spr, cp, 238 * s, -40 * s, 92, 36, 18, "#2F3247", alpha=ca)
        text(F, cp, "Set", 238 * s, -33 * s, 17, "SemiBold", "#00E5FF", alpha=ca)
    # anamorphic streak at 5.00
    st = math.exp(-7 * (t - 5.0)) if t >= 5.0 else 0
    if st > 0.01:
        sp_, _ = F.cam.proj(np.array([CARD4[0] - CW4 / 2 + 40, CARD4[1] - CH4 / 2, 0]))
        y = sp_[1] - F.H / 2
        draw(F, streak_spr, F.screen, 0, y, F.W * 1.6, 70, cam=F.screen_cam, alpha=st, add=True,
             glow=0.8)
    # counter 1 -> 128
    cpp = P(CNT4[0], CNT4[1])
    vc = 1 + 127 * ease_io(prog(t, 6.13, 6.95)) if t >= 6.13 else 1.0
    for j, x in enumerate((-106, 0, 106)):
        ap = ease_out_back(prog(t, 5.95 + j * 0.04, 6.25 + j * 0.04)) * (1 - out)
        if ap <= 0:
            continue
        aa = clamp(ap)
        card(F, cpp, x, 30 * (1 - ap), 92, 120, 20, alpha=aa)
        place = 2 - j
        cont = vc / 10 ** place
        dgt = int(math.floor(cont)) % 10
        lower = vc % (10 ** place) if place else vc % 1
        thr = (10 ** place - 1) if place else 0
        frac = clamp(lower - thr) if place else (vc % 1)
        dim = "#FFFFFF" if vc >= 10 ** place or place == 0 else "#4A4E66"
        clipr = (x - 46, -60 + 30 * (1 - ap), x + 46, 60 + 30 * (1 - ap))
        y = 30 + 30 * (1 - ap)
        text(F, cpp, str(dgt), x, y - 120 * frac, 84, "Bold", dim, alpha=aa, clip=clipr)
        text(F, cpp, str((dgt + 1) % 10), x, y + 120 * (1 - frac), 84, "Bold", dim, alpha=aa,
             clip=clipr)
    text(F, cpp, "tasks done this month", 0, 104, 24, "Medium", "#9AA0B8",
         alpha=prog(t, 6.05, 6.3) * (1 - out))
    for i, ch in enumerate("MTWTFSS"):
        x = -216 + i * 72
        a0 = prog(t, 6.15 + i * 0.03, 6.35 + i * 0.03) * (1 - out)
        if a0 <= 0:
            continue
        draw(F, rrect_spr, P(CNT4[0] + x, CNT4[1] + 170), 0, 0, 58, 58, 16, "#1C1E2B", alpha=a0)
        fp = smooth(prog(t, 6.40 + i * 0.08, 6.55 + i * 0.08))
        if fp > 0:
            c = aura(i / 7 * 0.66)
            hc = "#%02x%02x%02x" % tuple(int(v * 255) for v in c)
            draw(F, rrect_spr, P(CNT4[0] + x, CNT4[1] + 170), 0, 0, 58, 58, 16, hc,
                 alpha=fp * a0, glow=0.35)
        text(F, P(CNT4[0] + x, CNT4[1] + 170), ch, 0, 7, 20, "Bold",
             "#FFFFFF" if fp > 0.5 else "#7A7F98", alpha=a0)


# =================================================== S5  SORT  7.20-9.33 ====
NOTIFS = [
    ("Group chat", "#00C88C", "Weekend plans", "14 new messages"),
    ("Shop", "#FFAA00", "Flash sale ends tonight", "Up to 40% off"),
    ("Mail", "#4285F4", "Invoice #2231 is ready", "From Studio Nova"),
    ("News", "#7C4DFF", "Morning briefing", "5 stories for you"),
    ("Bank", "#00E5FF", "Card used at Café Luna", "€4.50"),
    ("Updates", "#8A8FA8", "9 apps updated", "Tap to review"),
    ("Fitness", "#FF40A0", "Time to stand up", "You've been still for 1 h"),
    ("Delivery", "#FFAA00", "Package arrives tomorrow", "Between 10 and 12"),
    ("Group chat", "#00C88C", "Dinner moved to 8 PM", "Sam: works for me"),
    ("Photos", "#FFAA00", "New memory for you", "One year ago today"),
    ("Calendar", "#4285F4", "Standup in 10 min", "Room 4"),
    ("Music", "#FF40A0", "New release Friday", "From artists you follow"),
]
MOM_I = 13
NW5, NH5, NSP = 640.0, 92.0, 30.0


def notif(i):
    if i == MOM_I:
        return ("Mom", "#FF40A0", "Call me when you're free", "now")
    return NOTIFS[(i * 5) % len(NOTIFS)]


def _ncard(F, pl, x, y, i, alpha, sc=1.0):
    app, col, title, body = notif(i)
    card(F, pl, x, y, NW5, NH5, 24, alpha=alpha, sc=sc, lip=5, shadow=0.45)
    draw(F, rrect_spr, pl, x - 290 * sc, y - 26 * sc, 14, 14, 7, col, alpha=alpha, sc=sc)
    text(F, pl, f"{app} · {title}", x - 272 * sc, y - 20 * sc, 18, "SemiBold", "#E6E8F2",
         align="l", alpha=alpha, sc=sc)
    text(F, pl, body, x - 272 * sc, y + 12 * sc, 16, "Regular", "#8A8FA8", align="l",
         alpha=alpha, sc=sc)


def s5_sort(F, t):
    if t < 6.95 or t > 9.6:
        return
    out = ease_in(prog(t, 9.15, 9.45))
    # zig-zag sweep path
    zz = [[N5[0], N5[1] - 470]]
    for k in range(7):
        zz.append([N5[0] + (380 if k % 2 == 0 else -380), N5[1] - 380 + k * 140])
    zpts = []
    for k in range(len(zz) - 1):
        a, b = np.array(zz[k]), np.array(zz[k + 1])
        zpts.append(bezier(a, a + [0, 60], b - [0, 60], b, 24))
    sweep = with_z(np.concatenate(zpts))
    hb = ease_io(prog(t, 7.50, 8.10))
    head_y = path_point(sweep, hb)[1] - N5[1] if hb > 0 else -1e9
    # tower
    for i in range(47):
        yi = -376 + i * NSP + NH5 / 2
        ti = 7.04 + i * 0.0035
        fall = ease_in(prog(t, ti, ti + 0.16), 2)
        if fall <= 0:
            continue
        yy = yi - 900 * (1 - fall)
        land = t - (ti + 0.16)
        if land > 0:
            yy -= 14 * max(0.0, spring(land, 2.5, 9.0)) * (1 if i < 20 else 0.5)
        tc = 7.50 + 0.60 * clamp((yi + 470) / 1060) - 0.05
        c = ease_in(prog(t, tc, tc + 0.32), 2)
        if c >= 1:
            continue
        x = lerp(0, 0, c)
        y = lerp(yy, 70, c)
        z = lerp(i * 2.0, 400, c)
        a = (1 - c) * (1 - out)
        pl = P(N5[0] + x, N5[1] + y, z)
        _ncard(F, pl, 0, 0, i, a, sc=lerp(1, 0.5, c))
    # 47 badge
    bp = ease_out_back(prog(t, 7.24, 7.40))
    ba = clamp(bp) * (1 - prog(t, 7.6, 7.8))
    if ba > 0:
        draw(F, rrect_spr, P(N5[0] + 300, N5[1] - 384), 0, 0, 74, 44, 22, "#FF40A0",
             sc=max(0.01, bp), alpha=ba, glow=0.4)
        text(F, P(N5[0] + 300, N5[1] - 384), "47", 0, 8, 24, "Bold", "#FFFFFF", alpha=ba,
             sc=max(0.01, bp))
    if 7.45 < t < 8.30:
        ribbon(F, sweep, max(0, hb - 0.3), hb, width=8, head=40, intensity=1.4, phase=t,
               alpha=1 - prog(t, 8.1, 8.3))
    # summary card
    sp = ease_out_back(prog(t, 7.95, 8.25))
    sa = clamp(prog(t, 7.95, 8.10)) * (1 - out)
    if sa > 0:
        sp_ = P(N5[0], N5[1] + 70)
        card(F, sp_, 0, 0, 680, 250, 34, alpha=sa, sc=lerp(0.9, 1, sp))
        draw(F, orb_spr, sp_, -300, -86, 14, alpha=sa)
        text(F, sp_, "Summary", -276, -80, 20, "Bold", "#FFFFFF", align="l", alpha=sa)
        text(F, sp_, "47 notifications", -172, -80, 18, "Medium", "#8A8FA8", align="l", alpha=sa)
        lines = [("#00C88C", "Weekend plans: dinner moved to 8 PM"),
                 ("#FFAA00", "Package arrives tomorrow, 10 to 12"),
                 ("#8A8FA8", "12 promos and 9 updates, muted")]
        for k, (col, ln) in enumerate(lines):
            la = prog(t, 8.10 + k * 0.08, 8.30 + k * 0.08) * sa
            dx = 18 * (1 - ease_out(prog(t, 8.10 + k * 0.08, 8.35 + k * 0.08)))
            draw(F, rrect_spr, sp_, -296 + dx, -16 + k * 46, 10, 10, 5, col, alpha=la)
            text(F, sp_, ln, -276 + dx, -8 + k * 46, 22, "Medium", "#E6E8F2", align="l", alpha=la)
        # done tick at 8.70
        if t >= 8.70:
            tp = prog(t, 8.70, 8.82)
            pop = 1 + 0.3 * bump(t, 8.70, 8.92)
            draw(F, rrect_spr, sp_, 292, -86, 34 * pop, 34 * pop, 17 * pop, "#00C88C",
                 alpha=sa * smooth(tp * 2))
            ck = to_world(sp_, np.array([[284, -86], [290, -79], [301, -93]]))
            ribbon(F, ck, 0, tp, width=3.2, colors=WHITE, taper=0, core=0)
            glow(F, sp_, 292, -86, 80, "#00C88C", 0.7 * math.exp(-5 * (t - 8.70)))
    # the one that matters lifts out in 3D
    mp = ease_io(prog(t, 8.52, 8.90))
    if mp > 0:
        y = lerp(70, -150, mp)
        lift = 260 * math.sin(math.pi * mp)
        mpl = Plane((N5[0], N5[1] + y, -lift), pitch=0.9 * (1 - mp) * math.sin(math.pi * mp + 0.5))
        ma = smooth(mp * 3) * (1 - out)
        card(F, mpl, 0, 0, 640, 110, 30, alpha=ma, tint="#FF40A0")
        draw(F, orb_spr, mpl, -262, 0, 30, alpha=ma, label="M", c1="#B0206E", c2="#FF40A0",
             lip=False)
        text(F, mpl, "Mom", -216, -8, 24, "Bold", "#FFFFFF", align="l", alpha=ma)
        text(F, mpl, "Call me when you're free", -216, 26, 21, "Medium", "#E6D2DE", align="l",
             alpha=ma)
        text(F, mpl, "now", 290, -8, 16, "Medium", "#B9A0B0", align="r", alpha=ma)
        rim = to_world(mpl, rrect_path(646, 116, 33, n=160))
        rb = ease_out(prog(t, 8.62, 8.95))
        ribbon(F, rim, 0, rb, width=3.5, taper=0, intensity=(1.2 - 0.6 * prog(t, 9.0, 9.3)) * ma,
               phase=t * 0.5, colors=lambda u: mix(aura(u + t * 0.3), MAGENTA, 0.4))


# =================================================== S6  TALK  9.33-11.40 ====
def s6_talk(F, t):
    if t < 9.15 or t > 11.6:
        return
    cp = P(C6[0], C6[1])
    ina = smooth(prog(t, 9.25, 9.55))
    out = ease_in(prog(t, 11.22, 11.45))
    a = ina * (1 - out)
    yo = 40 * (1 - ease_out(prog(t, 9.25, 9.6)))
    card(F, cp, 0, -190 + yo, 620, 190, 36, alpha=a)
    draw(F, orb_spr, cp, -236, -190 + yo, 46, alpha=a, label="R", c1="#B0206E", c2="#FFAA00",
         lip=False)
    text(F, cp, "Riya", -168, -196 + yo, 40, "Bold", "#FFFFFF", align="l", alpha=a)
    secs = 12 + int(max(0, t - 9.33))
    text(F, cp, f"Mobile · 00:{secs:02d}", -168, -160 + yo, 18, "Medium", "#8A8FA8", align="l",
         alpha=a)
    draw(F, rrect_spr, cp, 200, -214 + yo, 176, 38, 19, "#2E2350", alpha=a)
    text(F, cp, "Live translate", 200, -208 + yo, 16, "SemiBold", "#C3ADFF", alpha=a)
    text(F, cp, "Hindi ↔ English", 200, -164 + yo, 15, "Medium", "#8A8FA8", alpha=a)
    # caller line
    c1 = prog(t, 9.50, 9.62) * (1 - out)
    text(F, cp, "Riya", -300, -40, 16, "SemiBold", "#FF7FBF", align="l", alpha=c1)
    text(F, cp, "Kal shaam free ho?", -300, -6, 26, "Medium", "#AEB2C8", align="l", alpha=c1)
    tr = ease_io(prog(t, 9.80, 10.10))
    if tr > 0:
        w = text_w("Free tomorrow evening?", "Bold", 38)
        text(F, cp, "Free tomorrow evening?", -300, 42, 38, "Bold", "#FFFFFF", align="l",
             alpha=1 - out, clip=(-320, -40, -300 + w * tr + 2, 70))
        if tr < 1:
            ul = with_z(np.array([[C6[0] - 300, C6[1] + 56], [C6[0] - 300 + w, C6[1] + 56]]))
            ribbon(F, ul, max(0, tr - 0.4), tr, width=3, head=16, phase=t)
    # voice wave: caller (small), then your answer (the ribbon becomes the wave)
    wb = ease_out(prog(t, 9.30, 9.60))
    if wb > 0:
        xs = np.linspace(-400, 400, 200)
        amp = 12 * bump(t, 9.45, 10.05) + 34 * bump(t, 10.22, 11.18) + 2
        env = np.sin(np.linspace(0, math.pi, 200)) ** 1.5
        ys = (np.sin(xs * 0.045 - t * 14) * 0.6 + np.sin(xs * 0.11 + t * 9) * 0.4) * amp * env
        wave = with_z(np.stack([C6[0] + xs, C6[1] + 128 + ys], -1))
        ribbon(F, wave, 0, wb, width=5, head=0, phase=-t * 0.4, intensity=1.25, taper=0.1,
               alpha=1 - out)
    # your answer
    r1 = ease_io(prog(t, 10.30, 10.62))
    if r1 > 0:
        text(F, cp, "You", 300, 196, 16, "SemiBold", "#7FE9FF", align="r", alpha=(1 - out))
        w = text_w("Yes, 7 works!", "Bold", 38)
        text(F, cp, "Yes, 7 works!", 300, 240, 38, "Bold", "#FFFFFF", align="r", alpha=1 - out,
             clip=(300 - w - 4, 180, 300 - w + w * r1 + 4, 260))
    r2 = ease_io(prog(t, 10.75, 11.05))
    if r2 > 0:
        s = "Haan, saat baje theek hai!"
        w = text_w(s, "SemiBold", 28)
        text(F, cp, s, 300, 282, 28, "SemiBold", "#FFFFFF", align="r", grad=(0.0, 0.6),
             alpha=1 - out, clip=(300 - w - 4, 240, 300 - w + w * r2 + 4, 300))


# ============================================== S7  EVERYWHERE  11.40-14.67 ====
APPS = [("Messages", "msg", "#00C88C", 11.67), ("Calendar", "cal", "#4285F4", 12.42),
        ("Photos", "photo", "#FFAA00", 12.98), ("Maps", "pin", "#FF40A0", 13.70)]


def s7_layout(vertical):
    if not vertical:
        nodes = [(-640, -110), (-215, -250), (215, -250), (640, -110)]
        return nodes, (0, 300), (0, 600)
    nodes = [(-270, -560), (270, -560), (-270, -60), (270, -60)]
    return nodes, (0, 380), (0, 760)


def _branch(J, n):
    return bezier(J, (J[0], J[1] - 170), (n[0], n[1] + 330), (n[0], n[1] + 112), 60)


def s7_everywhere(F, t):
    if t < 11.15 or t > 15.4:
        return
    nodes, J, R = s7_layout(F.vertical)
    ox, oy = A7
    fade = 1 - smooth(prog(t, 14.75, 15.25))
    # trunk
    trunk = with_z(np.array([[ox + R[0], oy + R[1] + 500], [ox + J[0], oy + J[1]]]))
    tb = ease_out(prog(t, 11.20, 11.45))
    ribbon(F, trunk, 0, tb, width=7, head=30 * (1 - prog(t, 11.4, 11.5)), phase=t * 0.3,
           alpha=fade, intensity=1.2)
    # junction orb
    ja = ease_out_back(prog(t, 11.38, 11.60))
    if ja > 0:
        glow(F, P(ox + J[0], oy + J[1]), 0, 0, 120, "#7C4DFF", 0.6 * fade)
        draw(F, orb_spr, P(ox + J[0], oy + J[1]), 0, 0, 34, sc=max(0.01, ja), alpha=fade)
    for k, ((nm, kind, col, ton), n) in enumerate(zip(APPS, nodes)):
        br = with_z(_branch((ox + J[0], oy + J[1]), (ox + n[0], oy + n[1])))
        gb = ease_out(prog(t, 11.42 + k * 0.03, 11.78 + k * 0.03))
        lit = t >= ton
        li = math.exp(-4 * max(0, t - ton)) if lit else 0
        c = hx(col)
        ribbon(F, br, 0, gb, width=5 + 3 * li, phase=t * 0.3 + k * 0.2,
               colors=lambda u, c=c: _blend(aura(u * 0.5 + t * 0.3), c, u * 1.4),
               intensity=(0.7 + (0.5 if lit else 0) + 1.0 * li) * fade,
               head=24 * (1 - prog(t, 11.75, 11.85)))
        npl = P(ox + n[0], oy + n[1])
        na = prog(t, 11.62 + k * 0.03, 11.80 + k * 0.03) * fade
        if na <= 0:
            continue
        pop = 1 + 0.3 * bump(t, ton, ton + 0.3) if lit else 0.9
        glow(F, npl, 0, 0, 140, col, (0.25 + 0.5 * li + (0.25 if lit else 0)) * na)
        draw(F, icon_spr, npl, 0, 0, kind, 46, col, sc=pop, alpha=na * (1.0 if lit else 0.55))
        text(F, npl, nm, 0, 86, 24, "SemiBold", "#E6E8F2" if lit else "#7A7F98", alpha=na)
        if lit:
            _app_action(F, kind, P(ox + n[0], oy + n[1] - 170), t - ton, col, na)


def _app_action(F, kind, pl, dt, col, fade):
    ap = ease_out_back(clamp(dt / 0.35))
    a = clamp(dt / 0.2) * fade
    s = lerp(0.85, 1.0, ap)
    card(F, pl, 0, 0, 290, 128, 26, alpha=a, sc=s, lip=5)
    if kind == "msg":
        draw(F, rrect_spr, pl, -52, -30, 158, 34, 17, "#33364A", alpha=a)
        text(F, pl, "Running late?", -52, -24, 16, "Medium", "#E6E8F2", alpha=a)
        msg = "On my way, 10 min"
        n = int(clamp((dt - 0.1) / 0.55) * len(msg))
        draw(F, rrect_spr, pl, 34, 22, 200, 36, 18, "#00A877", alpha=a * clamp((dt - 0.05) / 0.1))
        text(F, pl, msg[:n] + ("|" if n < len(msg) and int(dt * 8) % 2 == 0 else ""), -58, 28, 17,
             "SemiBold", "#FFFFFF", align="l", alpha=a)
    elif kind == "cal":
        text(F, pl, "FRI 12", -118, -28, 15, "Bold", "#8FB4FF", align="l", alpha=a, tracking=0.1)
        text(F, pl, "Dinner with Riya", -118, 4, 21, "Bold", "#FFFFFF", align="l", alpha=a)
        text(F, pl, "8:00 PM · Added", -118, 34, 17, "Medium", "#9AA0B8", align="l", alpha=a)
        draw(F, rrect_spr, pl, -132, 2, 5, 70, 2.5, "#4285F4", alpha=a)
    elif kind == "photo":
        draw(F, photo_spr, pl, 0, -6, 250, 96, layer="base", alpha=a)
        sw = lerp(-125, 140, ease_io(clamp((dt - 0.1) / 0.5)))
        draw(F, photo_spr, pl, 0, -6, 250, 96, layer="blob", alpha=a, clip=(sw, -60, 130, 50))
        if -125 < sw < 125:
            ribbon(F, np.array([pl.w(np.array([sw, -54])), pl.w(np.array([sw, 42]))]), 0, 1, width=3, colors=WHITE, intensity=1.2 * a, taper=0.3)
        text(F, pl, "Cleaned up", 0, 58, 15, "SemiBold", "#FFD48A", alpha=a * clamp((dt - 0.5) / 0.2))
    elif kind == "pin":
        draw(F, map_spr, pl, 0, -6, 250, 96, alpha=a)
        route = pl.w(np.array([[-100, 30], [-60, 20], [-30, -12], [20, -10], [44, -24]], float))
        ribbon(F, route, 0, ease_out(clamp(dt / 0.4)), width=3.5, colors=hx("#FF40A0"),
               intensity=1.1 * a, taper=0)
        drop = ease_out_back(clamp((dt - 0.2) / 0.3), 2.5)
        draw(F, icon_spr, pl, 44, -24 - 40 * (1 - drop), "pin", 15, "#FF40A0",
             alpha=a * clamp((dt - 0.2) / 0.08))
        text(F, pl, "Café Luna · 6 min", 0, 58, 15, "SemiBold", "#FF9FCB", alpha=a)


# =================================================== S8  TYPE  14.67-16.50 ====
def s8_type(F, t):
    if t < 14.45 or t > 16.75:
        return
    ox, oy = T8
    fade = 1 - smooth(prog(t, 16.35, 16.65))
    v = F.vertical
    size = 116 if v else 120
    s1, s2 = "Just ask.", "It's done."
    w1, w2 = text_w(s1, "Bold", size), text_w(s2, "Bold", size)
    if not v:
        gap = 70
        x1 = -(w1 + gap + w2) / 2
        x2 = x1 + w1 + gap
        y1 = y2 = 0
        ly = 40
        lx0, lx1 = x1 - 20, x2 + w2 + 20
    else:
        x1, x2 = -w1 / 2, -w2 / 2
        y1, y2 = -92, 72
        ly = 112
        lx0, lx1 = -max(w1, w2) / 2 - 20, max(w1, w2) / 2 + 20
    # four lines converge from above into the baseline start
    cols = [GREEN, BLUE, AMBER, PINK]
    meet = np.array([ox + lx0, oy + ly])
    cv = ease_io(prog(t, 14.50, 14.92))
    calpha = (1 - prog(t, 15.15, 15.55)) * fade
    for k, c in enumerate(cols):
        sx = ox + (-330 + k * 220) * (0.6 if v else 1.0)
        path = with_z(bezier((sx, oy - 900), (sx, oy - 400), (meet[0] - 300, meet[1]), meet, 60))
        ribbon(F, path, max(0, cv - 0.6), cv, width=5, colors=c, intensity=1.2 * calpha,
               head=20 * (1 - prog(t, 14.85, 14.95)))
    # baseline: head under "Just ask." then under "It's done."
    if not v:
        xa = lerp(lx0, x1 + w1 + 30, ease_io(prog(t, 14.88, 15.18)))
        xb = lerp(x1 + w1 + 30, lx1, ease_io(prog(t, 15.45, 15.78)))
        hxp = xb if t >= 15.45 else xa
    else:
        hxp = lerp(lx0, lx1, ease_io(prog(t, 15.40, 15.78)))
    if t >= 14.88:
        L = lx1 - lx0
        bb = clamp((hxp - lx0) / L)
        sp = bump(t, 15.85, 16.40)
        if sp > 0.01:
            for k, c in enumerate(cols):
                off = (k - 1.5) * 9 * sp
                base = with_z(np.array([[ox + lx0, oy + ly + off], [ox + lx1, oy + ly + off]]))
                ribbon(F, base, 0, bb, width=3.5, colors=c, intensity=1.1 * fade, taper=0.02)
        base = with_z(np.array([[ox + lx0, oy + ly], [ox + lx1, oy + ly]]))
        ribbon(F, base, 0, bb, width=6, phase=t * 0.3, intensity=(1.2 - sp) * fade, taper=0.02,
               head=26 * (1 - prog(t, 15.78, 15.9)) if t < 15.9 else 0)
    tp = P(ox, oy)
    if not v:
        text(F, tp, s1, x1, y1, size, "Bold", "#FFFFFF", align="l", alpha=fade,
             clip=(x1 - 10, -200, hxp, 100))
        if t >= 15.45:
            text(F, tp, s2, x2, y2, size, "Bold", "#FFFFFF", align="l", alpha=fade,
                 grad=(0.0, 0.66), clip=(x2 - 10, -200, hxp, 100))
    else:
        a1 = prog(t, 14.90, 15.15) * fade
        text(F, tp, s1, 0, y1 + 20 * (1 - ease_out(prog(t, 14.9, 15.3))), size, "Bold",
             "#FFFFFF", alpha=a1)
        text(F, tp, s2, x2, y2, size, "Bold", "#FFFFFF", align="l", alpha=fade, grad=(0.0, 0.66),
             clip=(x2 - 10, -200, hxp, 200))


# ================================================ S9 HERO + S10 END 16.5-21.2 ====
def s9_hero(F, t):
    if t < 16.40:
        return
    ox, oy, wx, base, wend = lockup(H9)
    end = ease_io(prog(t, 19.20, 19.75))
    ly = -80 * end
    lsc = 1 - 0.18 * end
    cx = H9[0]

    def tx(x):  # scale lock-up around its centre for the end card
        return cx + (x - cx) * lsc
    # orb drop
    dp = ease_in(prog(t, 16.50, 16.80), 2.2)
    sq = spring(t - 16.80, 3.0, 7.0) * 0.32 if t >= 16.80 else 0
    yo = lerp(-950, 0, dp)
    pulse = 0.06 * bump(t, 18.07, 18.35)
    orb_x, orb_y = tx(ox), oy + yo + ly
    if dp > 0:
        if t < 16.85:
            trail = with_z(np.array([[ox, oy - 1200], [ox, oy + yo]]))
            ribbon(F, trail, max(0, dp - 0.35), dp, width=7, head=0, phase=t)
        glow(F, P(orb_x, orb_y), 0, 0, ORB_R * 2.8 * lsc, "#7C4DFF", 0.6 + 4 * pulse)
        draw(F, orb_spr, squash_plane(orb_x, orb_y, 1 + sq, 1 - sq), 0, 0, ORB_R,
             sc=lsc * (1 + pulse), glow=0.06)
    if t >= 16.80:
        fl = 1 - prog(t, 16.80, 17.05)
        glow(F, P(ox, oy), 0, 0, ORB_R * 3.0, "#E8E0FF", fl ** 3 * 0.45, g=0.4)
        for k, t0 in enumerate((16.80, 16.90)):
            p = prog(t, t0, t0 + 0.65)
            if 0 < p < 1:
                rr = ORB_R * (1.15 + 2.8 * ease_out(p))
                ribbon(F, with_z(ellipse_path(ox, oy, rr, rr, n=90)), 0, 1, width=4 * (1 - p) + 1,
                       phase=k * 0.3 + p, intensity=(1 - p) ** 1.5 * 1.2, taper=0, core=0.5)
    # wordmark reveal
    rv = ease_io(prog(t, 16.95, 17.33))
    if rv > 0:
        upath = with_z(bezier([ox + ORB_R * 0.6, oy + ORB_R * 0.85], [wx, base + 60],
                              [wx + 200, base + 34], [wend + 30, base + 34], 80))
        hxp = path_point(upath, rv)[0]
        lift = 14 * (1 - ease_out(prog(t, 16.95, 17.5)))
        draw(F, wordmark_spr, P(tx(wx), base + lift + ly), 0, 0, WM_SIZE, sc=lsc,
             clip=(-50, -400, (hxp - wx + 4), 200))
        ua = 1 - prog(t, 17.4, 17.8)
        ribbon(F, upath, max(0, rv - 0.65), rv, width=5, head=26 * (1 - prog(t, 17.28, 17.38)),
               alpha=ua, phase=t * 0.5)
    # end card text
    ta = smooth(prog(t, 19.45, 19.85))
    if ta > 0:
        text(F, P(H9[0], H9[1]), "Your phone, finally listening.", 0, 92 + 16 * (1 - ta), 44,
             "Medium", "#FFFFFF", alpha=ta * 0.92)
        tb = smooth(prog(t, 19.65, 20.0))
        text(F, P(H9[0], H9[1]), "AN ANDROID AI ASSISTANT", 0, 150, 18, "SemiBold", "#8A8FA8",
             alpha=tb, tracking=0.22)


def edge_ripple(F, t):
    """Sign-off: one bright ripple of the screen-edge glow (screen space)."""
    if not (18.0 <= t < 19.3):
        return
    m = 16
    path = rrect_path(F.W - 2 * m, F.H - 2 * m, 46, n=400, start=0.5)
    path = with_z(path + [F.W / 2, F.H / 2])
    p = ease_out(prog(t, 18.07, 18.75), 2)
    base_a = bump(t, 18.02, 19.2)
    ribbon(F, path, 0, 1, width=4, taper=0, phase=-p, intensity=0.6 * base_a, core=0.4,
           cam=F.screen_cam)
    # two bright heads racing from bottom centre around both sides
    half = 0.5
    for sgn in (1, -1):
        pth = path if sgn > 0 else path[::-1]
        ribbon(F, pth, max(0, p * half - 0.12), p * half, width=9, taper=0.4,
               intensity=1.6 * (1 - prog(t, 18.6, 19.0)), cam=F.screen_cam, phase=t)


# ============================================================== captions ====
CAPTIONS = [(0.50, 1.55, "Your phone, finally listening."), (2.40, 2.92, "Hey Aura…"),
            (2.95, 3.95, "…what's this?"), (4.20, 4.72, "Done."),
            (4.85, 5.90, "Remind me at seven?"), (6.05, 6.75, "Done."),
            (7.20, 8.22, "Forty-seven notifications…"), (8.25, 9.00, "…just the one that matters."),
            (9.05, 11.30, "And then, call anyone, in any language."),
            (11.67, 13.95, "Messages, calendar, photos, maps…"), (13.95, 14.75, "…all of it.")]


def captions(F, t):
    for t0, t1, s in CAPTIONS:
        if t0 <= t <= t1:
            a = smooth(prog(t, t0, t0 + 0.12)) * (1 - smooth(prog(t, t1 - 0.12, t1)))
            sz = 34 * F.H / 1080 if not F.vertical else 44 * F.W / 1080
            y = F.H / 2 - (88 * F.H / 1080 if not F.vertical else 330 * F.W / 1080)
            bw = text_w(s, "Medium", sz) + sz * 1.3
            draw(F, rrect_spr, F.screen, 0, y - sz * 0.36, bw, sz * 1.7, sz * 0.85, "#05060B",
                 cam=F.screen_cam, alpha=a * 0.62)
            text(F, F.screen, s, 0, y, sz, "Medium", "#E9EAF2", alpha=a * 0.92, cam=F.screen_cam)


# ============================================================== particles ====
_rng = np.random.default_rng(11)
PARTS = np.stack([_rng.uniform(-1800, 10600, 110), _rng.uniform(-1400, 3800, 110),
                  _rng.uniform(600, 3200, 110), _rng.uniform(5, 16, 110),
                  _rng.uniform(0, 1, 110)], -1)


def particles(F, t):
    pts = PARTS[:, :3].copy()
    pts[:, 1] += np.sin(t * 0.5 + PARTS[:, 4] * 6) * 30
    scr, k = F.cam.proj(pts)
    for i in range(len(PARTS)):
        x, y = scr[i]
        r = PARTS[i, 3] * k[i] * 3
        if -50 < x < F.W + 50 and -50 < y < F.H + 50:
            c = "#7C4DFF" if PARTS[i, 4] < 0.5 else ("#00E5FF" if PARTS[i, 4] < 0.75 else "#FF40A0")
            a = 0.10 + 0.10 * math.sin(t * 1.5 + i)
            draw(F, glow_spr, F.screen, x - F.W / 2, y - F.H / 2, 64.0, c, sc=max(r, 1.5) / 64,
                 alpha=a, add=True, cam=F.screen_cam, power=1.5)


# ============================================================ compositor ====
def bloom(G):
    H, W = G.shape[:2]
    acc = None
    for lv, wgt in ((4, 0.55), (8, 0.55), (16, 0.5), (32, 0.45)):
        s = cv2.resize(G, (max(1, W // lv), max(1, H // lv)), interpolation=cv2.INTER_AREA)
        s = cv2.GaussianBlur(s, (0, 0), 1.6)
        s = cv2.resize(s, (W // 4, H // 4), interpolation=cv2.INTER_LINEAR) * wgt
        acc = s if acc is None else acc + s
    return cv2.resize(acc, (W, H), interpolation=cv2.INTER_LINEAR)


def motion_blur(img, F, t):
    """Directional + zoom blur from the camera's motion over a half-frame shutter."""
    dt = 0.5 / FPS
    c0 = make_cam(t - dt, F.W, F.H, F.vertical)
    c1 = F.cam
    w = np.array([c1.cx, c1.cy, 0.0])
    p0, _ = c0.proj(w)
    p1, _ = c1.proj(w)
    v = p1 - p0
    z = c1.zoom / c0.zoom
    sp = float(np.hypot(*v))
    if sp > 3:
        L = int(min(sp, 90))
        L += 1 - L % 2
        H2, W2 = F.H // 2, F.W // 2
        small = cv2.resize(img, (W2, H2), interpolation=cv2.INTER_AREA)
        L2 = max(3, (L // 2) | 1)
        k = np.zeros((L2, L2), np.float32)
        ang = math.atan2(v[1], v[0])
        c = L2 // 2
        cv2.line(k, (int(round(c - math.cos(ang) * c)), int(round(c - math.sin(ang) * c))),
                 (int(round(c + math.cos(ang) * c)), int(round(c + math.sin(ang) * c))), 1.0, 1)
        k /= max(k.sum(), 1e-6)
        small = cv2.filter2D(small, -1, k)
        blurred = cv2.resize(small, (F.W, F.H), interpolation=cv2.INTER_LINEAR)
        mixf = clamp((sp - 3) / 25)
        img = img * (1 - mixf) + blurred * mixf
    if abs(math.log(z)) > 0.01:
        acc = img.copy()
        n = 5
        for i in range(1, n):
            s = 1 + (1 / z - 1) * i / (n - 1) * 0.9
            M = np.float32([[s, 0, (1 - s) * F.W / 2], [0, s, (1 - s) * F.H / 2]])
            acc += cv2.warpAffine(img, M, (F.W, F.H), flags=cv2.INTER_LINEAR,
                                  borderMode=cv2.BORDER_REFLECT)
        img = acc / n
    return img


SCENES = [s1_hook, s23_phone, s4_do, s5_sort, s6_talk, s7_everywhere, s8_type, s9_hero]


def render(fi, W=1920, H=1080, vertical=False, caps=True):
    t = fi / FPS
    cam = make_cam(t, W, H, vertical)
    F = Frame(W, H, cam, t, vertical)
    bg, vig = stage_bg(W, H)
    F.img = bg.copy()
    particles(F, t)
    for sc in SCENES:
        sc(F, t)
    edge_ripple(F, t)
    img = F.img + bloom(F.glow) * 0.9
    img = motion_blur(img, F, t)
    if caps:
        F.img = img
        F.glow[:] = 0
        captions(F, t)
        img = F.img
    # soft highlight roll-off, vignette, final fade, grain
    knee = 0.82
    hi = img > knee
    img = np.where(hi, knee + (1 - knee) * (1 - np.exp(-(img - knee) / (1 - knee))), img)
    img = img * vig
    fo = prog(t, 20.95, 21.2)
    if fo > 0:
        img = img * (1 - fo) + bg * fo
    img = img + grain(W, H)[fi % 6]
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)
