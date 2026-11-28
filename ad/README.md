# One Glow: AURA 7 ad (rendered entirely in code)

A 21.2 s, 60 fps ad: one continuous camera flight past 10 stations, linked by a single aura ribbon
of light. Python (numpy, Pillow, OpenCV) drives a real perspective camera. No stock footage and no AI video.

```bash
pip install numpy pillow opencv-python-headless scipy   # plus ffmpeg and the Inter font
python ad/render.py audio                    # score + SFX -> out/oneglow_mix.wav (-14 LUFS)
python ad/render.py video --fmt 16x9         # 1920x1080 -> out/oneglow_16x9_silent.mp4
python ad/render.py video --fmt 9x16         # 1080x1920 re-layout
python ad/render.py mux --fmt 16x9           # -> out/AURA7_OneGlow_16x9.mp4
python ad/render.py stills 0.2 4.3 17.6      # PNG frames for checking
```

Flags: `--scale 0.5` for fast previews, `--from/--to` (seconds) for a range, `--no-captions`.

| File | What it does |
|---|---|
| `oneglow/gfx.py` | Camera, 3D planes, cached sprites (glass cards, 7 orb, wordmark, text), compositing |
| `oneglow/ribbon.py` | `ribbon()`: the one shared function that draws every appearance of the light |
| `oneglow/scenes.py` | Stations S1–S10, camera keyframes, captions, bloom/motion blur/grain compositor |
| `oneglow/assets.py` | Procedural app icons, photo, mini map, anamorphic streak, stage, grain |
| `oneglow/audio.py` | 104 BPM F-minor score, ~100 SFX cues, hero chimes, ducking, loudnorm |

## Placeholders to swap
- **Wordmark / 7 orb**: stand-ins drawn in Inter Bold (`wordmark_spr`, `orb_spr` in `gfx.py`).
  Replace these with the official vector art.
- **Voice-over**: none yet. On-screen captions carry the script at its anchor times (`CAPTIONS` in
  `scenes.py`). Drop in an ElevenLabs read and mux it with the mix.
- **Sounds**: all synthesized. To use a real library, replace the cues in `audio.sfx()`.
- **Brand colours**: `VIOLET/CYAN/MAGENTA` in `gfx.py`.
