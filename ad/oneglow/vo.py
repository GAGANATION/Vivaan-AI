"""Lay the ElevenLabs read onto the picture: cut only at the read's own pauses,
then place each phrase on its beat (hard anchors are picture hits)."""
import json
import subprocess

import numpy as np

SR = 48000
# (phrase text as in the script, target second, hard?)
PHRASES = [
    ("Your phone, finally listening.", 0.50, False),
    ("Hey Aura...", 2.40, True),
    ("what's this?", 2.98, False),
    ("Done.", 4.18, True),
    ("Remind me at seven?", 4.80, True),
    ("Done.", 6.05, False),
    ("Forty-seven notifications...", 7.20, True),
    ("just the one that matters.", 8.30, False),
    ("And then, call anyone, in any language.", 9.33, False),
    ("Messages,", 12.20, True),
    ("calendar,", 12.80, True),
    ("photos,", 13.32, True),
    ("maps...", 13.82, True),
    ("all of it.", 14.30, False),
    ("Just ask.", 15.02, True),
    ("It's done.", 15.78, True),
    ("Aura Seven.", 17.33, True),
]
PRE, POST, GAP = 0.03, 0.10, 0.12


def load_mp3(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1",
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def stretch(x, rate):
    """Tempo change without pitch change (ffmpeg atempo)."""
    if abs(rate - 1) < 0.01:
        return x
    p = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1",
                        "-i", "-", "-af", f"atempo={rate:.4f}", "-f", "f32le", "-"],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def build(mp3, align_json, total):
    a = json.load(open(align_json))
    txt = "".join(a["characters"])
    st, en = a["character_start_times_seconds"], a["character_end_times_seconds"]
    src = load_mp3(mp3)
    spans, pos = [], 0
    for ph, _, _ in PHRASES:
        i = txt.index(ph, pos)
        j = i + len(ph) - 1
        pos = j + 1
        spans.append([st[i], en[j]])
    # cut points sit inside the pauses: never cross into the neighbour phrase
    cuts = []
    for k, (s, e) in enumerate(spans):
        s0 = max(s - PRE, (spans[k - 1][1] + s) / 2 if k else 0)
        e0 = min(e + POST, (e + spans[k + 1][0]) / 2 if k + 1 < len(spans) else e + POST)
        cuts.append((s0, e0, s - s0))
    out = np.zeros(int(total * SR), np.float32)
    placed, prev_end = [], 0.0
    hard_next = [next((PHRASES[j][1] for j in range(k + 1, len(PHRASES)) if PHRASES[j][2]), total)
                 for k in range(len(PHRASES))]
    for k, ((ph, tgt, hard), (s0, e0, lead)) in enumerate(zip(PHRASES, cuts)):
        clip = src[int(s0 * SR):int(e0 * SR)].copy()
        f = int(0.012 * SR)
        clip[:f] *= np.linspace(0, 1, f)
        clip[-f:] *= np.linspace(1, 0, f)
        t_word = tgt if hard else max(tgt, prev_end + GAP)
        if hard and prev_end + GAP > tgt:
            t_word = tgt  # hard hits win; the previous phrase was already squeezed to fit
        dur = len(clip) / SR
        room = hard_next[k] - (t_word - lead) - GAP
        rate = 1.0
        if dur > room and room > 0:
            rate = min(1.15, dur / room)
            clip = stretch(clip, rate)
            lead /= rate
        t0 = t_word - lead
        i0 = int(round(t0 * SR))
        n = min(len(clip), len(out) - i0)
        out[i0:i0 + n] += clip[:n]
        prev_end = t0 + n / SR - POST / rate
        placed.append((ph, round(t_word, 2), round(prev_end, 2), round(rate, 3)))
    return out, placed
