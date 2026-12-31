"""Rebuild the car crash SFX bank with Python 3, NumPy and FFmpeg.

python3 scripts/crashaudio.py <dir-with-m4a-clips>
Packs 4 fatal car-crash recordings (pkmcHCh0RhM, royvrIJoHdY, eOoZ_FBehtg,
OTtT3RcFoFA) and 4 heavy collision/bounce crunches (pVQsr_OARDQ, N84yQNl_jI8,
CHaJWY_1MYw x2) into public/audio/crashes.wav matching src/audio/crashbank.json.
Each clip is trimmed right to its impact transient (zero lag) and cleanly faded.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

RATE = 44100
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "audio" / "crashes.wav"
BANK = json.loads((ROOT / "src/audio/crashbank.json").read_text())

# (filename, start_seconds, duration_seconds, gain_scale)
CLIPS = [
    # fatal crashes: metal crunch, concrete smash, glass shatter, rolling wreckage
    ("pkmcHCh0RhM.m4a", 0.14, 3.2, 1.0),
    ("royvrIJoHdY.m4a", 0.79, 2.6, 1.0),
    ("eOoZ_FBehtg.m4a", 0.18, 3.5, 1.0),
    ("OTtT3RcFoFA.m4a", 0.50, 1.7, 1.0),
    # heavy bumps & secondary wreck bounces
    ("pVQsr_OARDQ.m4a", 0.09, 1.1, 0.96),
    ("N84yQNl_jI8.m4a", 0.08, 1.3, 0.96),
    ("CHaJWY_1MYw.m4a", 0.04, 1.1, 0.96),
    ("CHaJWY_1MYw.m4a", 2.33, 1.2, 0.96),
]


def decode(path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path),
                                   "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"])
    return np.frombuffer(raw, "<f4").astype(np.float64)


def slice_clip(audio, start, duration, gain):
    n = round(duration * RATE)
    s0 = round(start * RATE)
    seg = np.zeros(n, dtype=np.float64)
    avail = min(n, max(0, len(audio) - s0))
    if avail > 0:
        seg[:avail] = audio[s0:s0 + avail]
    # Remove DC offset and sub-25 Hz rumble while keeping full chest-punch bass and glass sparkle
    f = np.fft.rfftfreq(n, 1 / RATE)
    seg = np.fft.irfft(np.fft.rfft(seg) * np.minimum(1.0, (f / 28.0) ** 3), n)
    # Tight 2 ms onset ramp (instant impact, zero click) and smooth tail fade to zero
    att = min(n, round(0.002 * RATE))
    rel = min(n, round(0.18 * RATE))
    seg[:att] *= np.linspace(0.0, 1.0, att)
    seg[-rel:] *= np.linspace(1.0, 0.0, rel) ** 1.5
    # Punchy peak + loudness normalization with gentle soft-clip glue
    peak = np.max(np.abs(seg)) + 1e-9
    seg = seg / peak * 1.15
    seg = np.tanh(seg * 1.15) * (0.94 * gain)
    seg[0] = 0.0
    seg[-1] = 0.0
    return seg


def bake(src_dir):
    durations = [*BANK["fatal"], *BANK["bump"]]
    assert len(durations) == len(CLIPS)
    cache = {}
    parts = []
    for (fname, start, dur, gain), expected_dur in zip(CLIPS, durations):
        assert abs(dur - expected_dur) < 1e-6
        if fname not in cache:
            cache[fname] = decode(src_dir / fname)
        parts.append(slice_clip(cache[fname], start, dur, gain))
    pcm = np.clip(np.concatenate(parts), -0.99, 0.99)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUTPUT), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes((pcm * 32767).astype("<i2").tobytes())
    print(f"Wrote {OUTPUT} ({len(pcm) / RATE:.2f}s, {OUTPUT.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: python3 scripts/crashaudio.py <dir-with-m4a-clips>")
    bake(Path(sys.argv[1]))
