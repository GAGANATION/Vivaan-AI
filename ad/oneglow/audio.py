"""Original score + sound design, all synthesized in code.

Music: 104 BPM, F minor. Glassy plucks, soft analog pads, a round sub from frame 0;
kick, claps and hats from the drop (7.20); a lift into the split (11.40); a breath at
16.50 with only a reversed swell; full chord + low hit at 16.80 ringing under the end card.
Hero cues: wake chime (2.40), done ticks (4.23, 8.70), sign-off chime (18.07).
"""
import os
import subprocess
import wave

import numpy as np
from scipy.signal import butter, sosfilt

from .scenes import DUR, APPS

SR = 48000
N = int(DUR * SR)
BPM = 104
BEAT = 60 / BPM
rng = np.random.default_rng(3)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(n):
    return np.arange(n) / SR


def lp(x, fc, order=2):
    return sosfilt(butter(order, min(fc, SR * 0.45), "low", fs=SR, output="sos"), x)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, SR * 0.45)], "band", fs=SR, output="sos"), x)


def place(buf, x, t0, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i >= N:
        return
    if i < 0:
        x = x[-i:]
        i = 0
    n = min(len(x), N - i)
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[0, i:i + n] += x[:n] * gain * l
    buf[1, i:i + n] += x[:n] * gain * r


def env(n, a=0.005, d=0.2, s=0.0, r=0.1, hold=None):
    t = tt(n)
    e = np.minimum(t / max(a, 1e-4), 1.0)
    if hold is None:
        e = e * np.exp(-np.maximum(t - a, 0) / max(d, 1e-4))
    else:
        rel = np.clip(1 - (t - hold) / r, 0, 1)
        e = e * np.where(t < hold, 1.0, rel)
    return e


# ---------------------------------------------------------------- voices ----
def pluck(f, dur=0.6, bright=1.0):
    n = int(dur * SR)
    t = tt(n)
    x = (np.sin(2 * np.pi * f * t) + 0.35 * bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 18)
         + 0.18 * bright * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 30))
    return x * env(n, 0.002, 0.18)


def pad(freqs, dur, cutoff=1400):
    n = int(dur * SR)
    t = tt(n)
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.11):
            ff = f * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            for h in range(1, 9):  # band-limited saw
                x += np.sin(2 * np.pi * ff * h * t + ph * h) / h
    x = lp(x, cutoff) / (len(freqs) * 6)
    a = np.minimum(t / 0.6, 1) * np.minimum((dur - t) / 0.5, 1)
    return x * np.clip(a, 0, 1)


def sub(f0, dur=1.2, drop=0.5):
    n = int(dur * SR)
    t = tt(n)
    f = f0 * (1 + drop * np.exp(-t * 18))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(n, 0.003, dur * 0.45)


def kick():
    n = int(0.45 * SR)
    t = tt(n)
    f = 48 + 110 * np.exp(-t * 32)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    x += 0.3 * hp(rng.standard_normal(n), 2000) * np.exp(-t * 120)
    return x


def clap():
    n = int(0.3 * SR)
    t = tt(n)
    nz = bp(rng.standard_normal(n), 900, 5000)
    e = np.exp(-t * 22) + 0.6 * np.exp(-np.abs(t - 0.012) * 300) + 0.5 * np.exp(-np.abs(t - 0.024) * 300)
    return nz * e * 0.6


def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR)
    t = tt(n)
    return hp(rng.standard_normal(n), 7000) * np.exp(-t * (14 if open_ else 70)) * 0.35


def bell(f, dur=1.6, gain=1.0):
    n = int(dur * SR)
    t = tt(n)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.5)
         + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
         + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)
         + 0.15 * np.sin(2 * np.pi * f * 0.5 * t) * np.exp(-t * 2))
    return x * np.minimum(t / 0.002, 1) * gain


def whoosh(dur=0.45, lo=300, hi=5000, rev=False):
    n = int(dur * SR)
    t = tt(n)
    nz = rng.standard_normal(n)
    # sweep by blending two band-passes
    a = bp(nz, lo, lo * 3)
    b = bp(nz, hi / 3, hi)
    k = t / dur
    x = a * (1 - k) + b * k
    e = np.sin(np.pi * np.clip(k, 0, 1)) ** 2
    x = x * e
    return x[::-1] if rev else x


def tick(f=3200, dur=0.03):
    n = int(dur * SR)
    t = tt(n)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 180)


def pop(f=700):
    n = int(0.12 * SR)
    t = tt(n)
    fr = f * (1 + 1.5 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 30)


def impact(dur=0.5):
    n = int(dur * SR)
    t = tt(n)
    return lp(rng.standard_normal(n), 400) * np.exp(-t * 12) * 2 + sub(60, dur, 0.8) * 0.6


def riser(dur=0.6):
    n = int(dur * SR)
    t = tt(n)
    k = t / dur
    nz = rng.standard_normal(n)
    x = bp(nz, 800, 8000) * k ** 2
    f = 200 * 2 ** (k * 3)
    x += 0.2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * k
    return x


def reverb(x, mix=0.25):
    """Cheap stereo-ish feedback-delay reverb."""
    out = x.copy()
    for d, g in ((0.031, 0.5), (0.047, 0.45), (0.071, 0.4), (0.113, 0.33), (0.167, 0.26),
                 (0.229, 0.2), (0.311, 0.14)):
        k = int(d * SR)
        y = np.zeros_like(x)
        y[..., k:] = x[..., :-k] * g
        out += lp(y, 5000) * mix if y.ndim == 1 else np.stack([lp(y[0], 5000), lp(y[1], 5000)]) * mix
    return out


# ----------------------------------------------------------------- score ----
CHORDS = [  # F minor: i - VI - III - VII (midi)
    [53, 56, 60, 65], [49, 53, 56, 61], [56, 60, 63, 68], [51, 55, 58, 63],
]
BAR = 4 * BEAT


def music():
    m = np.zeros((2, N))
    # sub from frame 0 + slam at 0.17
    place(m, sub(43.65, 1.6, 0.9), 0.0, 0.9)
    place(m, sub(43.65, 1.4, 1.5), 0.17, 1.1)
    # pads: start after the hook, ride to the breath
    t = 0.5
    k = 0
    while t < 16.4:
        d = min(BAR + 0.4, 16.5 - t)
        fr = [mtof(n) for n in CHORDS[k % 4]]
        cut = 900 if t < 7.2 else 1600
        place(m, pad(fr, d, cut), t, 0.55, pan=0.0)
        t += BAR
        k += 1
    # glassy plucks, 8ths arpeggio, from 1.67
    step = BEAT / 2
    t = 1.67
    i = 0
    while t < 16.45:
        ch = CHORDS[int((t - 0.5) // BAR) % 4]
        note = ch[[0, 2, 3, 1, 2, 3, 1, 2][i % 8]] + 12
        place(m, pluck(mtof(note), 0.5, 1.0 if t > 7.2 else 0.6), t, 0.22,
              pan=0.35 * np.sin(i * 1.7))
        t += step
        i += 1
    # bass under pads from 2.4
    t = 2.40
    while t < 16.45:
        root = CHORDS[int((t - 0.5) // BAR) % 4][0] - 12
        place(m, sub(mtof(root), BEAT * 1.9, 0.05) * 0.8, t, 0.5)
        t += BEAT * 2
    # drums from the drop
    b = 0
    t = 7.20
    while t < 16.40:
        place(m, kick(), t, 0.85)
        if b % 2 == 1:
            place(m, clap(), t, 0.5, pan=0.1)
        place(m, hat(), t + BEAT / 2, 0.35, pan=-0.3)
        if b % 4 == 3:
            place(m, hat(True), t + BEAT * 0.75, 0.2, pan=0.3)
        t += BEAT
        b += 1
    # lift into the split
    place(m, riser(0.7), 10.70, 0.35)
    # reversed swell into 16.80, then full chord + low hit ringing under the end card
    sw = pad([mtof(n) for n in (53, 60, 65, 68, 72)], 1.2, 3000)
    sw = sw * np.linspace(1, 0, len(sw)) ** 0.5
    place(m, sw[::-1], 16.80 - 1.2, 0.8)
    place(m, pad([mtof(n) for n in (41, 53, 60, 65, 68, 72)], 4.4, 2200), 16.80, 0.9)
    place(m, impact(1.4), 16.80, 0.8)
    place(m, sub(43.65, 3.0, 0.6), 16.80, 1.0)
    for j, n in enumerate((65, 72, 77)):
        place(m, pluck(mtof(n), 1.6, 0.8), 16.80 + j * 0.06, 0.25, pan=(j - 1) * 0.4)
    return reverb(m, 0.22)


# ------------------------------------------------------------------- sfx ----
def sfx():
    s = np.zeros((2, N))
    h = np.zeros((2, N))  # hero cues (music ducks under these)
    place(s, tick(1800, 0.04) + 0.6 * pop(300)[:int(0.04 * SR)], 0.0, 0.6)  # power button
    place(s, whoosh(0.18, 600, 9000), 0.0, 0.5)
    place(s, impact(0.7), 0.17, 1.0)
    place(s, hp(rng.standard_normal(int(0.5 * SR)), 5000) * np.exp(-tt(int(0.5 * SR)) * 10) * 0.4, 0.17, 0.6)
    place(s, whoosh(0.4, 500, 7000), 0.55, 0.25, pan=0.4)          # underline run
    place(s, pop(500), 1.0, 0.3)                                    # orb pulse
    place(s, whoosh(0.45, 300, 6000), 1.25, 0.5, pan=0.5)          # dive
    place(s, whoosh(0.7, 800, 9000), 1.65, 0.3, pan=0.2)           # edge race
    # wake chime (hero)
    place(h, bell(mtof(84), 1.4, 0.6), 2.40, 0.55)
    place(h, bell(mtof(91), 1.6, 0.6), 2.47, 0.5)
    place(s, whoosh(0.35, 300, 2500), 2.45, 0.25)                  # sheet rise
    place(s, whoosh(0.45, 600, 8000), 3.0, 0.3, pan=-0.3)          # circle draw
    for k in range(5):
        place(s, pop(900 + k * 110), 3.58 + k * 0.035, 0.18, pan=-0.4 + k * 0.2)  # tiles lift
        place(s, tick(2600 + k * 200), 4.0 + k * 0.035, 0.18)                     # tiles settle
    # done tick (hero)
    for t0 in (4.23, 8.70):
        place(h, tick(4200, 0.04) * 1.2, t0, 0.6)
        place(h, bell(mtof(96), 0.6, 0.5), t0 + 0.01, 0.35)
    place(s, whoosh(0.32, 400, 9000), 4.72, 0.5, pan=0.6)          # leap
    place(s, impact(0.35) * 0.6, 5.0, 0.6)
    place(s, whoosh(0.5, 3000, 12000, rev=True)[:int(0.3 * SR)], 4.75, 0.25)
    place(s, bell(mtof(88), 0.8, 0.4), 5.02, 0.2)                  # streak shimmer
    for k in range(3):
        place(s, pop(600 + k * 80), 5.96 + k * 0.04, 0.2)
    for k in range(26):                                            # counter ticks
        tk = 6.13 + 0.82 * (k / 25) ** 0.7
        place(s, tick(3000 + (k % 3) * 300, 0.02), tk, 0.12)
    for k in range(7):
        place(s, pluck(mtof(84 + [0, 2, 3, 5, 7, 8, 10][k]), 0.25, 0.4), 6.40 + k * 0.08, 0.08)
    place(s, whoosh(0.3, 400, 9000), 7.02, 0.5, pan=0.6)           # to S5
    for k in range(10):
        place(s, impact(0.2) * 0.3, 7.12 + k * 0.016, 0.3)         # tower lands
    place(s, pop(1100), 7.26, 0.25)
    place(s, whoosh(0.65, 300, 8000), 7.48, 0.45, pan=-0.2)        # sweep
    for k in range(14):
        place(s, tick(1500 + k * 120, 0.025), 7.55 + k * 0.04, 0.07, pan=np.sin(k))
    place(s, impact(0.3) * 0.5, 8.0, 0.4)
    place(s, whoosh(0.4, 400, 4000), 8.52, 0.3)                    # mom lifts
    place(s, whoosh(0.35, 400, 9000), 9.15, 0.45, pan=0.6)         # to S6
    place(s, bell(mtof(79), 0.5, 0.3) + bell(mtof(83), 0.5, 0.3), 9.40, 0.15)  # call blip
    place(s, whoosh(0.3, 2000, 9000), 9.80, 0.15)                  # translate shimmer
    place(s, whoosh(0.3, 2000, 9000), 10.75, 0.15)
    place(s, whoosh(0.5, 300, 9000), 11.18, 0.55, pan=0.3)         # pull-back
    for t0, pn in zip([a[3] for a in APPS], (-0.6, -0.2, 0.2, 0.6)):
        place(s, pop(800), t0, 0.35, pan=pn)
        place(s, bell(mtof(91), 0.5, 0.4), t0 + 0.01, 0.15, pan=pn)
    for k in range(10):                                            # reply types itself
        place(s, tick(5000, 0.012), APPS[0][3] + 0.11 + k * 0.055, 0.08, pan=-0.6)
    place(s, whoosh(0.5, 3000, 12000), APPS[2][3] + 0.08, 0.15, pan=0.2)       # photo clean
    place(s, pop(400), APPS[3][3] + 0.22, 0.3, pan=0.6)                        # pin lands
    place(s, whoosh(0.45, 300, 6000), 14.55, 0.4)                  # converge
    place(s, whoosh(0.35, 800, 9000), 14.88, 0.25, pan=-0.3)
    place(s, whoosh(0.35, 800, 9000), 15.68, 0.25, pan=0.3)
    place(s, whoosh(0.4, 400, 7000), 16.30, 0.3)                   # to hero
    place(s, whoosh(0.32, 2000, 10000, rev=True), 16.50, 0.3)      # drop
    place(s, whoosh(0.4, 500, 7000), 16.95, 0.2, pan=0.4)
    # sign-off chime (hero sonic button)
    for j, n in enumerate((77, 84, 89)):
        place(h, bell(mtof(n), 2.2, 0.6), 18.07 + j * 0.09, 0.5, pan=(j - 1) * 0.3)
    place(s, whoosh(0.8, 1000, 10000), 18.07, 0.15)
    return reverb(s, 0.15), reverb(h, 0.3)


def build(outdir, vo_take=None):
    m = music()
    s, h = sfx()
    # duck music under hero cues (~ -8 dB)
    env_h = np.abs(h).max(axis=0)
    k = int(0.08 * SR)
    env_h = np.convolve(env_h, np.ones(k) / k, mode="same")
    duck = 1 - 0.6 * np.clip(env_h / (env_h.max() + 1e-9) * 3, 0, 1)
    mix = m * duck * 0.55 + s * 0.8 + h
    if vo_take:
        from . import vo
        v, placed = vo.build(vo_take + ".mp3", vo_take + ".json", DUR)
        v = v[:N] if len(v) >= N else np.pad(v, (0, N - len(v)))
        # speech envelope -> keep music >= ~12 dB under every word, SFX a little under too
        k = int(0.15 * SR)
        ev = np.convolve(np.abs(v), np.ones(k) / k, mode="same")
        on = np.clip(ev / (np.percentile(ev[ev > 1e-4], 60) + 1e-9), 0, 1)
        duck_m = 1 - 0.72 * on
        duck_s = 1 - 0.35 * on
        rms_v = np.sqrt(np.mean(v[on > 0.5] ** 2) + 1e-12)
        rms_m = np.sqrt(np.mean((m * duck * 0.55)[:, on > 0.5] ** 2) + 1e-12)
        vg = (rms_m * 4.0) / rms_v  # voice ~12 dB over the (unducked) bed before ducking
        mix = m * duck * 0.55 * duck_m + s * 0.8 * duck_s + h + np.stack([v, v]) * vg
        with open(os.path.join(outdir, "vo_placement.txt"), "w") as fh:
            for r in placed:
                fh.write(f"{r}\n")
    # fade tail
    n = int(0.3 * SR)
    mix[:, -n:] *= np.linspace(1, 0, n)
    mix = mix / (np.abs(mix).max() + 1e-9) * 0.7
    raw = os.path.join(outdir, "oneglow_mix_raw.wav")
    with wave.open(raw, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
    out = os.path.join(outdir, "oneglow_mix.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af",
                    "loudnorm=I=-14:TP=-1.25:LRA=9", "-ar", str(SR), out], check=True)
    return out
