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


# The game's collision bank and the lengths of its clips, the fatal ones first.
def collisions():
    return read(root / "public/audio/crashes.wav"), json.loads((root / "src/audio/crashbank.json").read_text())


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
    def engine(self, name, start, curve, amp, pan=((0, 0),)):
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
        side = ramp(q, pan)
        self.add(start, np.stack([y * np.minimum(1, 1 - side), y * np.minimum(1, 1 + side)], axis=1), amp, 0.34, 0.8)

    # Tyres spinning on asphalt: two unsteady tones with their overtones over a hiss.
    def squeal(self, t, dur, amp):
        q = np.arange(samples(dur)) / rate
        wander = np.cumsum(self.rng.normal(size=len(q)))
        wander = (wander - np.linspace(0, wander[-1], len(q))) / (abs(wander).max() + 1)
        y = 0.22 * self.rng.normal(size=len(q))
        for hz in (870, 1130):
            phase = 2 * np.pi * np.cumsum(hz * (1 + 0.05 * wander - 0.12 * q / dur)) / rate
            y += np.sin(phase + 0.9 * np.sin(2 * np.pi * 61 * q)) + 0.4 * np.sin(2 * phase) + 0.2 * np.sin(3 * phase)
        y *= (1 - q / dur) ** 0.7
        self.add(t, np.column_stack((y, y)), amp, 0.03, 0.15)

    # The air of a car going by at t, left to right.
    def passing(self, t, amp):
        q = np.arange(samples(1.1)) / rate - 0.55
        noise = self.rng.normal(size=len(q) + 24)
        y = np.convolve(noise, np.hanning(25), "valid") * np.exp(-((q / np.where(q < 0, 0.16, 0.24)) ** 2))
        side = np.tanh(q * 9) * 0.8
        self.add(t - 0.55, np.column_stack((y * np.minimum(1, 1 - side), y * np.minimum(1, 1 + side))), amp)

    # Use the third fatal collision from the game's bank, with the playback rate and
    # exponential chassis kick from src/audio/crashsound.js.
    def crash(self, t, amp, kick_amp):
        bank, layout = collisions()
        at = sum(layout["fatal"][:2])
        wreck = bank[samples(at) : samples(at + layout["fatal"][2])]
        index = np.arange(0, len(wreck), 0.9)
        pitched = np.column_stack([np.interp(index, np.arange(len(wreck)), channel) for channel in wreck.T])
        self.add(t - 0.018, pitched, amp, 0.002)
        q = np.arange(samples(0.65)) / rate
        hz = 72 * (24 / 72) ** np.minimum(1, q / 0.55)
        gain = np.exp(ramp(q, [(0, np.log(0.0001)), (0.006, np.log(0.75)), (0.6, np.log(0.0001))]))
        kick = np.sin(np.cumsum(hz) * 2 * np.pi / rate) * gain
        self.add(t, np.column_stack((kick, kick)), kick_amp, 0.002)

    def write(self):
        audio = self.audio
        print("peak", abs(audio).max())
        audio *= 0.93 / max(0.94, abs(audio).max())
        sp.run(
            ff("-f", "f32le", "-ar", rate, "-ac", 2, "-i", "-", "-c:a", "pcm_s24le", "-y", "mix.wav"),
            input=audio.tobytes(),
            check=True,
        )
