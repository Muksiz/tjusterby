# Local recording, 48 kHz stereo mix and engine loops shared by mix.py and teaser.py.
import json
import subprocess as sp
from pathlib import Path

import numpy as np
from cut import F, ff, frame, root

rate = 48000
first_drop = 66.244


def read(f, ss=0, dur=100):
    return np.frombuffer(
        sp.check_output(ff("-ss", ss, "-t", dur, "-i", f, "-ar", rate, "-ac", 2, "-f", "f32le", "-")),
        dtype="f",
    ).reshape(-1, 2)


def samples(t):
    return round(t * rate)


song = next((Path.home() / "Music" / "Pendulum - Hold Your Colour").glob("* - Slam.flac"), None)
if not song:
    raise SystemExit("Missing Slam.flac in ~/Music/Pendulum - Hold Your Colour/")


def ramp(t, pairs):
    return np.interp(t, *zip(*pairs))


class Mix:
    def __init__(self, end):
        self.audio = np.zeros((samples(frame(end) / F), 2), dtype="f")
        self.rng = np.random.default_rng(42)

    def add(self, t, y, amp, fade=0.02, tail=0.1):
        start = samples(t)
        q = np.arange(len(y)) / rate
        env = ramp(q, [(0, 0), (fade, 1), (q[-1] - tail, 1), (q[-1], 0)])
        y = y / (np.max(abs(y)) + 0.00001) * amp
        self.audio[start : start + len(y)] += y * env[:, None]

    def thump(self, t, amp):
        q = np.arange(samples(0.55)) / rate
        y = np.sin(2 * np.pi * (44 * q - 3 * np.exp(-42 * q))) * np.exp(-8 * q) + 0.28 * self.rng.normal(
            size=len(q)
        ) * np.exp(-100 * q)
        self.add(t, np.tile(y[:, None], (1, 2)), amp, 0.002)

    # Accelerate using the actual engine loops, crossfading neighbours as RPM rises.
    def engine(self, name, start, curve, amp):
        bank = json.loads((root / f"src/audio/{name}bank.json").read_text())
        sound = read(root / f"public/audio/{name}-exterior.wav").mean(axis=1)
        offset = 0
        regions = [bank["idle"]] + bank["power"]
        q = np.arange(samples(curve[-1][0])) / rate
        rpm = ramp(q, curve)
        phase = np.cumsum(rpm)
        y = np.zeros_like(q)
        for j, (r, d) in enumerate(regions):
            g = ramp(
                rpm,
                [
                    (regions[j - 1][0] if j else 0, 0),
                    (r, 1),
                    (regions[j + 1][0] if j < len(regions) - 1 else 17000, 0),
                ],
            )
            ix = samples(offset) + (phase / r) % samples(d)
            if g.any():
                y += sound[ix.astype(int)] * g
            offset += d
        self.add(start, np.stack([y, y], axis=1), amp, 0.34, 0.8)

    def write(self):
        audio = self.audio
        print("peak", abs(audio).max())
        audio *= 0.93 / max(0.94, abs(audio).max())
        sp.run(
            ff("-f", "f32le", "-ar", rate, "-ac", 2, "-i", "-", "-c:a", "pcm_s24le", "-y", "mix.wav"),
            input=audio.tobytes(),
            check=True,
        )
