#!/usr/bin/env python3
"""Render "One Glow" (AURA 7 ad).

  python ad/render.py stills 0.2 2.5 5.1          # PNG stills at given seconds
  python ad/render.py video --fmt 16x9 [--scale 0.5] [--from 0 --to 21.2]
  python ad/render.py audio                         # synthesize music + SFX
  python ad/render.py mux --fmt 16x9                # video + audio -> final mp4
"""
import argparse
import os
import subprocess
import sys
import time
from multiprocessing import Pool

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from oneglow import scenes  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
FMTS = {"16x9": (1920, 1080, False), "9x16": (1080, 1920, True)}
_cfg = {}


def _init(W, H, vertical, caps):
    _cfg.update(W=W, H=H, v=vertical, caps=caps)


def _job(fi):
    return scenes.render(fi, _cfg["W"], _cfg["H"], _cfg["v"], _cfg["caps"]).tobytes()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["stills", "video", "audio", "mux"])
    ap.add_argument("times", nargs="*", type=float)
    ap.add_argument("--fmt", default="16x9", choices=list(FMTS))
    ap.add_argument("--scale", type=float, default=1.0)
    ap.add_argument("--from", dest="t0", type=float, default=0.0)
    ap.add_argument("--to", dest="t1", type=float, default=scenes.DUR)
    ap.add_argument("--no-captions", action="store_true")
    ap.add_argument("--jobs", type=int, default=os.cpu_count() or 4)
    ap.add_argument("--outdir", default=OUT)
    ap.add_argument("--vo", default=None, help="ElevenLabs take basename (mp3 + alignment json)")
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    W, H, v = FMTS[a.fmt]
    W, H = int(W * a.scale) // 2 * 2, int(H * a.scale) // 2 * 2
    caps = not a.no_captions

    if a.cmd == "stills":
        import cv2
        for t in a.times:
            fi = int(round(t * scenes.FPS))
            img = scenes.render(fi, W, H, v, caps)
            p = os.path.join(a.outdir, f"still_{a.fmt}_{t:05.2f}.png")
            cv2.imwrite(p, img[..., ::-1])
            print(p)
    elif a.cmd == "video":
        f0, f1 = int(round(a.t0 * scenes.FPS)), min(scenes.NFRAMES, int(round(a.t1 * scenes.FPS)))
        path = os.path.join(a.outdir, f"oneglow_{a.fmt}_silent.mp4")
        ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo",
                               "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(scenes.FPS),
                               "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "15",
                               "-pix_fmt", "yuv420p", "-movflags", "+faststart", path],
                              stdin=subprocess.PIPE)
        st = time.time()
        with Pool(a.jobs, initializer=_init, initargs=(W, H, v, caps)) as pool:
            for i, buf in enumerate(pool.imap(_job, range(f0, f1), chunksize=2)):
                ff.stdin.write(buf)
                if i % 60 == 0:
                    print(f"frame {f0 + i}/{f1}  {time.time() - st:.0f}s", flush=True)
        ff.stdin.close()
        ff.wait()
        print(path, f"{time.time() - st:.0f}s")
    elif a.cmd == "audio":
        from oneglow import audio
        print(audio.build(a.outdir, a.vo))
    elif a.cmd == "mux":
        vid = os.path.join(a.outdir, f"oneglow_{a.fmt}_silent.mp4")
        wav = os.path.join(a.outdir, "oneglow_mix.wav")
        out = os.path.join(a.outdir, f"AURA7_OneGlow_{a.fmt}.mp4")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", vid, "-i", wav,
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest",
                        "-movflags", "+faststart", out], check=True)
        print(out)


if __name__ == "__main__":
    main()
